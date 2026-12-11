import {
  bearer,
  buildTestApp,
  eventInput,
  loginAsAdmin,
  registerUser,
  resetDatabase,
} from './helpers';

describe('Events API', () => {
  beforeEach(resetDatabase);

  describe('access control', () => {
    it('requires a token to view events', async () => {
      const { api } = buildTestApp();

      const res = await api.get('/api/events');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects an invalid token', async () => {
      const { api } = buildTestApp();

      const res = await api.get('/api/events').set(bearer('not-a-real-token'));

      expect(res.status).toBe(401);
    });

    it.each([
      ['create', 'post', '/api/events'],
      ['update', 'put', '/api/events/some-id'],
      ['delete', 'delete', '/api/events/some-id'],
      ['add seats', 'post', '/api/events/some-id/add-seats'],
    ] as const)('forbids a normal user to %s events', async (_label, method, path) => {
      const { api } = buildTestApp();
      const user = await registerUser(api);

      const res = await api[method](path).set(bearer(user.token)).send(eventInput());

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);

      const res = await api
        .post('/api/events')
        .set(bearer(admin.token))
        .send(eventInput({ code: 'ROCK-2027', ticketPrice: 49.99 }));

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        id: expect.any(String),
        code: 'ROCK-2027',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'CONCERT',
        startsAt: '2027-03-01T19:00:00.000Z',
        ticketPrice: 49.99,
        seatsAvailable: 100,
      });
    });

    it('stores event codes in upper case', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);

      const res = await api
        .post('/api/events')
        .set(bearer(admin.token))
        .send(eventInput({ code: ' rock-2027 ' }));

      expect(res.body.code).toBe('ROCK-2027');
    });

    it('rejects a code that is already used, whatever its case', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);
      await api.post('/api/events').set(bearer(admin.token)).send(eventInput({ code: 'ROCK-1' }));

      const res = await api
        .post('/api/events')
        .set(bearer(admin.token))
        .send(eventInput({ code: 'rock-1' }));

      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({
        code: 'EVENT_CODE_TAKEN',
        message: 'An event with code ROCK-1 already exists',
      });
    });

    it.each([
      ['an unknown category', { category: 'CIRCUS' }],
      ['a negative price', { ticketPrice: -1 }],
      ['a price with more than two decimals', { ticketPrice: 10.555 }],
      ['fractional seats', { seatsAvailable: 10.5 }],
      ['negative seats', { seatsAvailable: -5 }],
      ['an invalid date', { startsAt: 'tomorrow' }],
      ['a date in the past', { startsAt: '2026-12-31T10:00:00.000Z' }],
      ['an empty name', { name: '   ' }],
    ])('rejects %s', async (_label, override) => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);

      const res = await api.post('/api/events').set(bearer(admin.token)).send(eventInput(override));

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('accepts a lower-case category', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);

      const res = await api
        .post('/api/events')
        .set(bearer(admin.token))
        .send(eventInput({ category: 'theatre' }));

      expect(res.status).toBe(201);
      expect(res.body.category).toBe('THEATRE');
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first', async () => {
      const { api, clock } = buildTestApp();
      const admin = await loginAsAdmin(api);
      const create = (code: string, startsAt: string) =>
        api.post('/api/events').set(bearer(admin.token)).send(eventInput({ code, startsAt }));
      await create('LATER', '2027-05-01T10:00:00.000Z');
      await create('SOON', '2027-02-01T10:00:00.000Z');
      await create('PASSING', '2027-01-15T10:00:00.000Z');
      clock.set('2027-01-20T00:00:00.000Z');
      const user = await registerUser(api);

      const res = await api.get('/api/events').set(bearer(user.token));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns one event', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);
      const created = await api.post('/api/events').set(bearer(admin.token)).send(eventInput());

      const res = await api.get(`/api/events/${created.body.id}`).set(bearer(admin.token));

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(created.body.id);
    });

    it('returns 404 for an unknown event', async () => {
      const { api } = buildTestApp();
      const user = await registerUser(api);

      const res = await api
        .get('/api/events/00000000-0000-0000-0000-000000000000')
        .set(bearer(user.token));

      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates the given fields and keeps the rest', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);
      const created = await api.post('/api/events').set(bearer(admin.token)).send(eventInput());

      const res = await api
        .put(`/api/events/${created.body.id}`)
        .set(bearer(admin.token))
        .send({ name: 'Jazz Night', ticketPrice: 75 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Jazz Night', ticketPrice: 75, venue: 'City Arena' });
    });

    it('allows keeping the event its own code', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);
      const created = await api
        .post('/api/events')
        .set(bearer(admin.token))
        .send(eventInput({ code: 'KEEP' }));

      const res = await api
        .put(`/api/events/${created.body.id}`)
        .set(bearer(admin.token))
        .send({ code: 'keep', name: 'Renamed' });

      expect(res.status).toBe(200);
    });

    it("rejects taking another event's code", async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);
      await api.post('/api/events').set(bearer(admin.token)).send(eventInput({ code: 'TAKEN' }));
      const other = await api.post('/api/events').set(bearer(admin.token)).send(eventInput());

      const res = await api
        .put(`/api/events/${other.body.id}`)
        .set(bearer(admin.token))
        .send({ code: 'TAKEN' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('returns 404 for an unknown event', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);

      const res = await api
        .put('/api/events/00000000-0000-0000-0000-000000000000')
        .set(bearer(admin.token))
        .send({ name: 'x' });

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);
      const created = await api.post('/api/events').set(bearer(admin.token)).send(eventInput());

      const res = await api.delete(`/api/events/${created.body.id}`).set(bearer(admin.token));
      const after = await api.get(`/api/events/${created.body.id}`).set(bearer(admin.token));

      expect(res.status).toBe(204);
      expect(after.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats to an event', async () => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);
      const created = await api
        .post('/api/events')
        .set(bearer(admin.token))
        .send(eventInput({ seatsAvailable: 10 }));

      const res = await api
        .post(`/api/events/${created.body.id}/add-seats`)
        .set(bearer(admin.token))
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it.each([0, -3, 2.5, '5'])('rejects %s seats', async (seats) => {
      const { api } = buildTestApp();
      const admin = await loginAsAdmin(api);
      const created = await api.post('/api/events').set(bearer(admin.token)).send(eventInput());

      const res = await api
        .post(`/api/events/${created.body.id}/add-seats`)
        .set(bearer(admin.token))
        .send({ seats });

      expect(res.status).toBe(400);
    });
  });
});
