import { BookingService } from '../../src/bookings/booking.service';
import { AppError } from '../../src/shared/errors';
import { FakeClock } from '../helpers';
import { InMemoryBookingRepository, InMemoryEventRepository } from '../fakes/inMemoryRepositories';

function setup() {
  const clock = new FakeClock(new Date('2027-01-01T10:00:00Z'));
  const events = new InMemoryEventRepository();
  const bookings = new InMemoryBookingRepository(events);
  const service = new BookingService(bookings, events, clock);
  return { clock, events, bookings, service };
}

/** Runs the action and returns the AppError it throws. */
async function errorOf(action: () => Promise<unknown>): Promise<AppError> {
  try {
    await action();
  } catch (err) {
    if (err instanceof AppError) return err;
    throw err;
  }
  throw new Error('Expected an AppError but nothing was thrown');
}

describe('BookingService (unit)', () => {
  describe('book', () => {
    it('books tickets at the current price', async () => {
      const { service, events } = setup();
      const event = events.add({ ticketPrice: 12.5, seatsAvailable: 4 });

      const booking = await service.book('u1', event.id, 2);

      expect(booking).toMatchObject({ tickets: 2, totalPrice: 25, status: 'CONFIRMED' });
      expect(events.events.get(event.id)!.seatsAvailable).toBe(2);
    });

    it('fails with 404 for an unknown event', async () => {
      const { service } = setup();

      const err = await errorOf(() => service.book('u1', 'missing', 1));

      expect(err.status).toBe(404);
    });

    it('fails when the event starts exactly now', async () => {
      const { service, events, clock } = setup();
      const event = events.add({ startsAt: clock.now() });

      const err = await errorOf(() => service.book('u1', event.id, 1));

      expect(err.code).toBe('EVENT_STARTED');
    });

    it.each([
      [0, 1, 'This event is sold out'],
      [1, 2, 'Only 1 seat left'],
      [3, 4, 'Only 3 seats left'],
    ])('with %i seats left, refuses %i tickets: "%s"', async (seats, tickets, message) => {
      const { service, events } = setup();
      const event = events.add({ seatsAvailable: seats });

      const err = await errorOf(() => service.book('u1', event.id, tickets));

      expect(err).toMatchObject({ status: 409, code: 'NOT_ENOUGH_SEATS', message });
    });

    it('reports the seats left when another buyer wins the race', async () => {
      const { service, events, bookings } = setup();
      const event = events.add({ seatsAvailable: 3 });
      bookings.loseNextRace = true;
      events.events.set(event.id, { ...event }); // still 3 seats when re-read

      const err = await errorOf(() => service.book('u1', event.id, 2));

      expect(err.code).toBe('NOT_ENOUGH_SEATS');
    });
  });

  describe('cancel', () => {
    it('cancels and returns the seats', async () => {
      const { service, events } = setup();
      const event = events.add({ seatsAvailable: 5 });
      const booking = await service.book('u1', event.id, 2);

      const cancelled = await service.cancel('u1', booking.id);

      expect(cancelled.status).toBe('CANCELLED');
      expect(events.events.get(event.id)!.seatsAvailable).toBe(5);
    });

    it.each([
      ['an unknown booking', 'u1', 'missing', 404, 'NOT_FOUND'],
      ["another user's booking", 'u2', 'booking-1', 403, 'FORBIDDEN'],
    ])('refuses %s', async (_label, userId, bookingId, status, code) => {
      const { service, events } = setup();
      await service.book('u1', events.add().id, 1);

      const err = await errorOf(() => service.cancel(userId, bookingId));

      expect(err).toMatchObject({ status, code });
    });

    it('refuses a second cancel', async () => {
      const { service, events } = setup();
      const booking = await service.book('u1', events.add().id, 1);
      await service.cancel('u1', booking.id);

      const err = await errorOf(() => service.cancel('u1', booking.id));

      expect(err.code).toBe('ALREADY_CANCELLED');
    });

    it('refuses once the event has started', async () => {
      const { service, events, clock } = setup();
      const event = events.add({ startsAt: new Date('2027-01-01T12:00:00Z') });
      const booking = await service.book('u1', event.id, 1);
      clock.set('2027-01-01T12:00:00Z');

      const err = await errorOf(() => service.cancel('u1', booking.id));

      expect(err.code).toBe('EVENT_STARTED');
    });
  });

  describe('canCancel', () => {
    it('is true for a confirmed booking of a future event and false otherwise', async () => {
      const { service, events, clock } = setup();
      const event = events.add({ startsAt: new Date('2027-01-01T12:00:00Z') });
      const booking = await service.book('u1', event.id, 1);

      expect(service.canCancel(booking)).toBe(true);
      expect(service.canCancel({ ...booking, status: 'CANCELLED' })).toBe(false);
      clock.set('2027-01-01T12:00:00Z');
      expect(service.canCancel(booking)).toBe(false);
    });
  });
});

describe('BookingService (unit): exact messages and edge cases', () => {
  it('names what was not found', async () => {
    const { service } = setup();

    expect(await errorOf(() => service.book('u1', 'missing', 1))).toMatchObject({ message: 'Event not found' });
    expect(await errorOf(() => service.cancel('u1', 'missing'))).toMatchObject({ message: 'Booking not found' });
  });

  it('allows booking exactly the seats that are left', async () => {
    const { service, events } = setup();
    const event = events.add({ seatsAvailable: 3 });

    const booking = await service.book('u1', event.id, 3);

    expect(booking.tickets).toBe(3);
    expect(events.events.get(event.id)!.seatsAvailable).toBe(0);
  });

  it('explains why a started event cannot be booked', async () => {
    const { service, events, clock } = setup();
    const event = events.add({ startsAt: clock.now() });

    const err = await errorOf(() => service.book('u1', event.id, 1));

    expect(err.message).toBe('This event has already started and can no longer be booked');
  });

  it('reports EVENT_STARTED when the event started before a lost race was re-checked', async () => {
    const { service, events, bookings, clock } = setup();
    const event = events.add({ startsAt: new Date('2027-01-01T10:00:01Z') });
    bookings.loseNextRace = true;
    clock.set('2027-01-01T10:00:01Z');

    const err = await errorOf(() => service.book('u1', event.id, 1));

    expect(err.code).toBe('EVENT_STARTED');
  });

  it('explains the cancel rules in its messages', async () => {
    const { service, events, clock } = setup();
    const event = events.add({ startsAt: new Date('2027-01-01T12:00:00Z') });
    const first = await service.book('u1', event.id, 1);
    const second = await service.book('u1', event.id, 1);
    await service.cancel('u1', first.id);

    expect(await errorOf(() => service.cancel('u2', second.id))).toMatchObject({
      message: 'You can only cancel your own bookings',
    });
    expect(await errorOf(() => service.cancel('u1', first.id))).toMatchObject({
      message: 'This booking is already cancelled',
    });
    clock.set('2027-01-01T12:00:00Z');
    expect(await errorOf(() => service.cancel('u1', second.id))).toMatchObject({
      message: 'This event has already started and can no longer be cancelled',
    });
  });

  it('says ALREADY_CANCELLED, not EVENT_STARTED, for a cancelled booking of a past event', async () => {
    const { service, events, clock } = setup();
    const event = events.add({ startsAt: new Date('2027-01-01T12:00:00Z') });
    const booking = await service.book('u1', event.id, 1);
    await service.cancel('u1', booking.id);
    clock.set('2027-01-02T00:00:00Z');

    const err = await errorOf(() => service.cancel('u1', booking.id));

    expect(err.code).toBe('ALREADY_CANCELLED');
  });

  it('reports ALREADY_CANCELLED when a concurrent request cancelled first', async () => {
    const { service, events, bookings } = setup();
    const booking = await service.book('u1', events.add().id, 1);
    bookings.loseNextCancelRace = true;

    const err = await errorOf(() => service.cancel('u1', booking.id));

    expect(err.code).toBe('ALREADY_CANCELLED');
  });

  it("lists only the user's bookings", async () => {
    const { service, events } = setup();
    const event = events.add();
    await service.book('u1', event.id, 1);
    await service.book('u2', event.id, 2);

    const mine = await service.listForUser('u1');

    expect(mine.map((b) => b.userId)).toEqual(['u1']);
  });
});
