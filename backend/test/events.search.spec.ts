import { bearer, buildTestApp, eventInput, loginAsAdmin, resetDatabase } from './helpers';

/** Runs a search against a fixed catalogue and returns the matching codes. */
async function setup() {
  const { api, clock } = buildTestApp();
  const admin = await loginAsAdmin(api);
  const catalogue = [
    { code: 'ROCK', name: 'Rock Night', venue: 'City Arena', category: 'CONCERT', startsAt: '2027-02-10T19:00:00Z', ticketPrice: 40 },
    { code: 'JAZZ', name: 'Jazz Evening', venue: 'Blue Hall', category: 'CONCERT', startsAt: '2027-03-05T19:00:00Z', ticketPrice: 80 },
    { code: 'DEVCON', name: 'DevCon', venue: 'Expo Center', category: 'CONFERENCE', startsAt: '2027-04-01T09:00:00Z', ticketPrice: 300 },
    { code: 'FINAL', name: 'Cup Final', venue: 'City Stadium', category: 'SPORTS', startsAt: '2027-05-20T15:00:00Z', ticketPrice: 120 },
    { code: 'HAMLET', name: 'Hamlet', venue: 'Royal Theatre', category: 'THEATRE', startsAt: '2027-01-15T19:00:00Z', ticketPrice: 60 },
  ];
  for (const e of catalogue) {
    await api.post('/api/events').set(bearer(admin.token)).send(eventInput(e));
  }
  const search = async (query: Record<string, string>) => {
    const res = await api.get('/api/events/search').query(query).set(bearer(admin.token));
    return { res, codes: Array.isArray(res.body) ? res.body.map((e: { code: string }) => e.code) : [] };
  };
  return { search, clock };
}

describe('GET /api/events/search', () => {
  beforeEach(resetDatabase);

  it('returns all upcoming events, soonest first, when no filter is given', async () => {
    const { search } = await setup();

    const { res, codes } = await search({});

    expect(res.status).toBe(200);
    expect(codes).toEqual(['HAMLET', 'ROCK', 'JAZZ', 'DEVCON', 'FINAL']);
  });

  it.each([
    ['name, ignoring case', { name: 'jazz' }, ['JAZZ']],
    ['venue, by part of the word', { venue: 'city' }, ['ROCK', 'FINAL']],
    ['category, ignoring case', { category: 'concert' }, ['ROCK', 'JAZZ']],
    ['free text across name, venue and code', { q: 'theatre' }, ['HAMLET']],
    ['date range', { from: '2027-02-01T00:00:00Z', to: '2027-04-01T23:59:59Z' }, ['ROCK', 'JAZZ', 'DEVCON']],
    ['minimum price', { minPrice: '100' }, ['DEVCON', 'FINAL']],
    ['maximum price', { maxPrice: '60' }, ['HAMLET', 'ROCK']],
    ['price range', { minPrice: '50', maxPrice: '120' }, ['HAMLET', 'JAZZ', 'FINAL']],
    ['several filters combined', { category: 'concert', maxPrice: '50' }, ['ROCK']],
  ])('filters by %s', async (_label, query, expected) => {
    const { search } = await setup();

    const { codes } = await search(query);

    expect(codes).toEqual(expected);
  });

  it('never returns events that have already started', async () => {
    const { search, clock } = await setup();
    clock.set('2027-02-15T00:00:00Z');

    const { codes } = await search({ category: 'concert' });

    expect(codes).toEqual(['JAZZ']);
  });

  it.each([
    ['an unknown category', { category: 'circus' }],
    ['a price that is not a number', { minPrice: 'cheap' }],
    ['a minimum price above the maximum', { minPrice: '100', maxPrice: '10' }],
    ['a start date after the end date', { from: '2027-05-01T00:00:00Z', to: '2027-01-01T00:00:00Z' }],
    ['an invalid date', { from: 'yesterday' }],
  ])('rejects %s', async (_label, query) => {
    const { search } = await setup();

    const { res } = await search(query);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
