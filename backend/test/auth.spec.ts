import { buildTestApp, prisma, resetDatabase } from './helpers';

const alice = { name: 'Alice', email: 'alice@example.com', password: 'secret123' };

describe('Auth API', () => {
  beforeEach(resetDatabase);

  describe('POST /api/auth/register', () => {
    it('creates a user with the USER role and returns a token', async () => {
      const { api } = buildTestApp();

      const res = await api.post('/api/auth/register').send(alice);

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.token).toEqual(expect.any(String));
    });

    it('stores a hash, never the plain password', async () => {
      const { api } = buildTestApp();

      await api.post('/api/auth/register').send(alice);

      const stored = await prisma.user.findUniqueOrThrow({ where: { email: alice.email } });
      expect(stored.passwordHash).not.toBe(alice.password);
      expect(stored.passwordHash.length).toBeGreaterThan(20);
    });

    it('treats emails as case-insensitive', async () => {
      const { api } = buildTestApp();
      await api.post('/api/auth/register').send(alice);

      const res = await api
        .post('/api/auth/register')
        .send({ ...alice, email: 'ALICE@Example.com' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_TAKEN');
    });

    it('ignores a role sent by the client, so nobody can register as admin', async () => {
      const { api } = buildTestApp();

      const res = await api.post('/api/auth/register').send({ ...alice, role: 'ADMIN' });

      expect(res.body.user.role).toBe('USER');
    });

    it.each([
      ['missing name', { ...alice, name: '' }],
      ['invalid email', { ...alice, email: 'not-an-email' }],
      ['short password', { ...alice, password: 'short' }],
    ])('rejects %s with a validation error', async (_label, body) => {
      const { api } = buildTestApp();

      const res = await api.post('/api/auth/register').send(body);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns the user and a token for correct credentials', async () => {
      const { api } = buildTestApp();
      await api.post('/api/auth/register').send(alice);

      const res = await api
        .post('/api/auth/login')
        .send({ email: alice.email, password: alice.password });

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe(alice.email);
      expect(res.body.token).toEqual(expect.any(String));
    });

    it('rejects a wrong password and an unknown email with the same message', async () => {
      const { api } = buildTestApp();
      await api.post('/api/auth/register').send(alice);

      const wrongPassword = await api
        .post('/api/auth/login')
        .send({ email: alice.email, password: 'wrong-password' });
      const unknownEmail = await api
        .post('/api/auth/login')
        .send({ email: 'bob@example.com', password: alice.password });

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
    });
  });
});
