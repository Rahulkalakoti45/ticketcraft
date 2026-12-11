import { bearer, buildTestApp, eventInput, loginAsAdmin, registerUser, resetDatabase } from './helpers';

describe('GET /api/admin/stats', () => {
  beforeEach(resetDatabase);

  it('is for admins only', async () => {
    const { api } = buildTestApp();
    const user = await registerUser(api);

    const res = await api.get('/api/admin/stats').set(bearer(user.token));

    expect(res.status).toBe(403);
  });

  it('sums tickets sold and revenue from confirmed bookings only', async () => {
    const { api } = buildTestApp();
    const admin = await loginAsAdmin(api);
    const user = await registerUser(api);
    const rock = await api
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventInput({ code: 'ROCK', ticketPrice: 25, seatsAvailable: 100 }));
    await api
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventInput({ code: 'JAZZ', ticketPrice: 10, seatsAvailable: 5 }));
    const book = (tickets: number) =>
      api.post(`/api/events/${rock.body.id}/book`).set(bearer(user.token)).send({ tickets });
    await book(2);
    const cancelled = await book(3);
    await api.post(`/api/bookings/${cancelled.body.id}/cancel`).set(bearer(user.token));

    const res = await api.get('/api/admin/stats').set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.totals).toEqual({
      events: 2,
      upcomingEvents: 2,
      ticketsSold: 2,
      revenue: 50,
      seatsAvailable: 103,
    });
    expect(res.body.events).toEqual([
      expect.objectContaining({ code: 'ROCK', ticketsSold: 2, revenue: 50, seatsAvailable: 98 }),
      expect.objectContaining({ code: 'JAZZ', ticketsSold: 0, revenue: 0, seatsAvailable: 5 }),
    ]);
  });
});
