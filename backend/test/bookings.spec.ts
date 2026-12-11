import {
  bearer,
  buildTestApp,
  eventInput,
  loginAsAdmin,
  prisma,
  registerUser,
  resetDatabase,
} from './helpers';

async function setup(event: Record<string, unknown> = {}) {
  const { api, clock } = buildTestApp();
  const admin = await loginAsAdmin(api);
  const created = await api
    .post('/api/events')
    .set(bearer(admin.token))
    .send(eventInput({ seatsAvailable: 10, ticketPrice: 49.99, ...event }));
  const user = await registerUser(api, 'Alice');
  const eventId = created.body.id as string;
  const seatsLeft = async () =>
    (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;
  const book = (tickets: unknown, token = user.token) =>
    api.post(`/api/events/${eventId}/book`).set(bearer(token)).send({ tickets });
  return { api, clock, admin, user, eventId, seatsLeft, book };
}

describe('Booking API', () => {
  beforeEach(resetDatabase);

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores the total price and takes the seats', async () => {
      const { book, seatsLeft, eventId, clock } = await setup();

      const res = await book(3);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(String),
        eventId,
        tickets: 3,
        totalPrice: 149.97,
        status: 'CONFIRMED',
        bookedAt: clock.now().toISOString(),
        cancelledAt: null,
        canCancel: true,
      });
      expect(await seatsLeft()).toBe(7);
    });

    it('lets a user book every remaining seat', async () => {
      const { book, seatsLeft } = await setup({ seatsAvailable: 4 });

      const res = await book(4);

      expect(res.status).toBe(201);
      expect(await seatsLeft()).toBe(0);
    });

    it.each([
      ['zero', 0],
      ['a negative number', -1],
      ['a fraction', 1.5],
      ['a numeric string', '2'],
      ['null', null],
      ['nothing', undefined],
    ])('rejects %s tickets and leaves the seats unchanged', async (_label, tickets) => {
      const { book, seatsLeft } = await setup();

      const res = await book(tickets);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects more tickets than seats available, saying how many are left', async () => {
      const { book, seatsLeft } = await setup({ seatsAvailable: 5 });

      const res = await book(6);

      expect(res.status).toBe(409);
      expect(res.body.error).toEqual({ code: 'NOT_ENOUGH_SEATS', message: 'Only 5 seats left' });
      expect(await seatsLeft()).toBe(5);
    });

    it('rejects booking a sold-out event', async () => {
      const { book } = await setup({ seatsAvailable: 0 });

      const res = await book(1);

      expect(res.status).toBe(409);
      expect(res.body.error).toEqual({ code: 'NOT_ENOUGH_SEATS', message: 'This event is sold out' });
    });

    it('rejects booking an event that has already started', async () => {
      const { book, clock, seatsLeft } = await setup({ startsAt: '2027-02-01T19:00:00Z' });
      clock.set('2027-02-01T19:00:00Z');

      const res = await book(1);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
      expect(await seatsLeft()).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      const { api, user } = await setup();

      const res = await api
        .post('/api/events/00000000-0000-0000-0000-000000000000/book')
        .set(bearer(user.token))
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });

    it('requires a token', async () => {
      const { api, eventId } = await setup();

      const res = await api.post(`/api/events/${eventId}/book`).send({ tickets: 1 });

      expect(res.status).toBe(401);
    });

    it('keeps the price paid when the admin changes the ticket price later', async () => {
      const { api, admin, user, book, eventId } = await setup({ ticketPrice: 20 });
      await book(2);

      await api.put(`/api/events/${eventId}`).set(bearer(admin.token)).send({ ticketPrice: 99 });
      const mine = await api.get('/api/bookings/me').set(bearer(user.token));

      expect(mine.body[0].totalPrice).toBe(40);
    });
  });

  describe('concurrent bookings', () => {
    it('never sells more seats than exist when many users book at once', async () => {
      const { api, book, seatsLeft, eventId } = await setup({ seatsAvailable: 5 });
      const users = await Promise.all(
        Array.from({ length: 20 }, (_, i) => registerUser(api, `Fan ${i}`)),
      );

      const results = await Promise.all(users.map((u) => book(1, u.token)));

      const statuses = results.map((r) => r.status);
      expect(statuses.filter((s) => s === 201)).toHaveLength(5);
      expect(statuses.filter((s) => s === 409)).toHaveLength(15);
      expect(await seatsLeft()).toBe(0);
      expect(await prisma.booking.count({ where: { eventId } })).toBe(5);
    });
  });

  describe('GET /api/bookings/me', () => {
    it("lists only the user's own bookings, newest first, with event details", async () => {
      const { api, book, clock, user } = await setup({ name: 'Rock Night' });
      const other = await registerUser(api, 'Bob');
      await book(1);
      clock.set('2027-01-02T10:00:00Z');
      await book(2);
      await book(4, other.token);

      const res = await api.get('/api/bookings/me').set(bearer(user.token));

      expect(res.status).toBe(200);
      expect(res.body.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
      expect(res.body[0].event).toMatchObject({ name: 'Rock Night', code: expect.any(String) });
    });

    it('marks bookings of events that already started as not cancellable', async () => {
      const { api, book, clock, user } = await setup({ startsAt: '2027-02-01T19:00:00Z' });
      await book(1);
      clock.set('2027-02-02T00:00:00Z');

      const res = await api.get('/api/bookings/me').set(bearer(user.token));

      expect(res.body[0].canCancel).toBe(false);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels the booking and gives the seats back', async () => {
      const { api, book, seatsLeft, user, clock } = await setup();
      const booking = await book(3);
      clock.set('2027-01-05T10:00:00Z');

      const res = await api.post(`/api/bookings/${booking.body.id}/cancel`).set(bearer(user.token));

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        status: 'CANCELLED',
        cancelledAt: '2027-01-05T10:00:00.000Z',
        canCancel: false,
      });
      expect(await seatsLeft()).toBe(10);
    });

    it("forbids cancelling someone else's booking", async () => {
      const { api, book, seatsLeft } = await setup();
      const booking = await book(3);
      const intruder = await registerUser(api, 'Mallory');

      const res = await api
        .post(`/api/bookings/${booking.body.id}/cancel`)
        .set(bearer(intruder.token));

      expect(res.status).toBe(403);
      expect(await seatsLeft()).toBe(7);
    });

    it('rejects cancelling the same booking twice', async () => {
      const { api, book, seatsLeft, user } = await setup();
      const booking = await book(3);
      await api.post(`/api/bookings/${booking.body.id}/cancel`).set(bearer(user.token));

      const res = await api.post(`/api/bookings/${booking.body.id}/cancel`).set(bearer(user.token));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ALREADY_CANCELLED');
      expect(await seatsLeft()).toBe(10);
    });

    it('returns seats only once when the same cancel is sent twice at the same moment', async () => {
      const { api, book, seatsLeft, user } = await setup();
      const booking = await book(3);

      const results = await Promise.all([
        api.post(`/api/bookings/${booking.body.id}/cancel`).set(bearer(user.token)),
        api.post(`/api/bookings/${booking.body.id}/cancel`).set(bearer(user.token)),
      ]);

      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects cancelling once the event has started', async () => {
      const { api, book, seatsLeft, user, clock } = await setup({ startsAt: '2027-02-01T19:00:00Z' });
      const booking = await book(3);
      clock.set('2027-02-01T19:30:00Z');

      const res = await api.post(`/api/bookings/${booking.body.id}/cancel`).set(bearer(user.token));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');
      expect(await seatsLeft()).toBe(7);
    });

    it('returns 404 for an unknown booking', async () => {
      const { api, user } = await setup();

      const res = await api
        .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
        .set(bearer(user.token));

      expect(res.status).toBe(404);
    });
  });

  describe('deleting an event that has bookings', () => {
    it('is refused while confirmed bookings exist', async () => {
      const { api, admin, book, eventId } = await setup();
      await book(1);

      const res = await api.delete(`/api/events/${eventId}`).set(bearer(admin.token));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    });

    it('is allowed once every booking is cancelled', async () => {
      const { api, admin, user, book, eventId } = await setup();
      const booking = await book(1);
      await api.post(`/api/bookings/${booking.body.id}/cancel`).set(bearer(user.token));

      const res = await api.delete(`/api/events/${eventId}`).set(bearer(admin.token));

      expect(res.status).toBe(204);
    });
  });
});
