import { ApiError, api, setUnauthorizedHandler, tokenStore } from './client';
import { jsonResponse } from '../test/renderWithProviders';

describe('api client', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('sends the stored token as a Bearer header', async () => {
    tokenStore.set('abc');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockReturnValue(jsonResponse(200, []));

    await api.myBookings();

    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer abc');
  });

  it('turns date filters into ISO bounds covering whole days', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockReturnValue(jsonResponse(200, []));

    await api.searchEvents({ q: 'jazz', from: '2027-02-01', to: '2027-02-03', category: '' });

    const url = new URL(String(fetchSpy.mock.calls[0][0]), 'http://x');
    expect(url.pathname).toBe('/api/events/search');
    expect(url.searchParams.get('q')).toBe('jazz');
    expect(url.searchParams.has('category')).toBe(false);
    expect(new Date(url.searchParams.get('from')!).getDate()).toBe(1);
    expect(new Date(url.searchParams.get('to')!).getHours()).toBe(23);
  });

  it('uses the plain list endpoint when there are no filters', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockReturnValue(jsonResponse(200, []));

    await api.searchEvents({});

    expect(fetchSpy.mock.calls[0][0]).toBe('/api/events');
  });

  it('throws an ApiError with the code and message from the API', async () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(
      jsonResponse(409, { error: { code: 'NOT_ENOUGH_SEATS', message: 'Only 2 seats left' } }),
    );

    const error = await api.book('e1', 5).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'NOT_ENOUGH_SEATS', message: 'Only 2 seats left' });
  });

  it('signals an expired session when a logged-in request gets 401', async () => {
    tokenStore.set('expired');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    vi.spyOn(globalThis, 'fetch').mockReturnValue(jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }));

    await api.myBookings().catch(() => {});

    expect(onUnauthorized).toHaveBeenCalled();
  });
});
