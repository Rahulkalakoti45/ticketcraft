import type {
  AuthResult,
  Booking,
  EventFilters,
  EventInput,
  SalesStats,
  TicketEvent,
} from './types';

/** An error the API returned, with its machine-readable code. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const BASE_URL = import.meta.env.VITE_API_URL ?? '';
const TOKEN_KEY = 'ticketcraft.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Called when the API says the session is no longer valid. */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    const error = body?.error ?? {};
    throw new ApiError(
      res.status,
      error.code ?? 'UNKNOWN',
      error.message ?? 'Something went wrong',
      error.details,
    );
  }
  return body as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) });

function toQuery(filters: EventFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === '') continue;
    // Date inputs give YYYY-MM-DD; the API wants full ISO date-times covering the whole day.
    if (key === 'from') params.set(key, new Date(`${value}T00:00:00`).toISOString());
    else if (key === 'to') params.set(key, new Date(`${value}T23:59:59`).toISOString());
    else params.set(key, value);
  }
  return params.toString();
}

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    post<AuthResult>('/api/auth/register', input),
  login: (input: { email: string; password: string }) =>
    post<AuthResult>('/api/auth/login', input),

  searchEvents: (filters: EventFilters) => {
    const query = toQuery(filters);
    return request<TicketEvent[]>(query ? `/api/events/search?${query}` : '/api/events');
  },
  createEvent: (input: EventInput) => post<TicketEvent>('/api/events', input),
  updateEvent: (id: string, input: Partial<EventInput>) =>
    request<TicketEvent>(`/api/events/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteEvent: (id: string) => request<void>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) => post<TicketEvent>(`/api/events/${id}/add-seats`, { seats }),

  book: (eventId: string, tickets: number) => post<Booking>(`/api/events/${eventId}/book`, { tickets }),
  myBookings: () => request<Booking[]>('/api/bookings/me'),
  cancelBooking: (id: string) => post<Booking>(`/api/bookings/${id}/cancel`),

  stats: () => request<SalesStats>('/api/admin/stats'),
};
