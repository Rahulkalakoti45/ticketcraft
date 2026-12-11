import { buildTestApp } from './helpers';

describe('GET /api/health', () => {
  it('reports the API is up, using the injected clock', async () => {
    const { api } = buildTestApp();

    const res = await api.get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', time: '2027-01-01T10:00:00.000Z' });
  });

  it('answers unknown routes with the standard error format', async () => {
    const { api } = buildTestApp();

    const res = await api.get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});

describe('GET /api/docs', () => {
  it('serves the interactive API documentation', async () => {
    const { api } = buildTestApp();

    const res = await api.get('/api/docs/').redirects(1);

    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger');
  });
});
