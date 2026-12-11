import { vi } from 'vitest';
import type { Booking, TicketEvent } from '../api/types';
import { jsonResponse } from './renderWithProviders';

type Handler = (url: URL, init: RequestInit | undefined) => Promise<Response> | undefined;

/** Routes fetch calls to handlers by "METHOD /path"; unknown calls fail the test loudly. */
export function fakeApi(routes: Record<string, Handler | unknown>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost');
    const key = `${init?.method ?? 'GET'} ${url.pathname}`;
    if (!(key in routes)) throw new Error(`Unexpected request: ${key}`);
    const route = routes[key];
    return typeof route === 'function' ? (route as Handler)(url, init)! : jsonResponse(200, route);
  });
}

export const signInAs = (role: 'USER' | 'ADMIN', name = 'Asha Rao') => {
  localStorage.setItem('ticketcraft.token', 'token');
  localStorage.setItem('ticketcraft.user', JSON.stringify({ id: 'u1', name, email: 'a@x.dev', role }));
};

export const anEvent = (overrides: Partial<TicketEvent> = {}): TicketEvent => ({
  id: 'e1',
  code: 'ROCK',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'CONCERT',
  startsAt: '2099-02-01T19:00:00Z',
  ticketPrice: 500,
  seatsAvailable: 20,
  ...overrides,
});

export const aBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'b1abcdef',
  eventId: 'e1',
  tickets: 2,
  totalPrice: 1000,
  status: 'CONFIRMED',
  bookedAt: '2099-01-01T10:00:00Z',
  cancelledAt: null,
  canCancel: true,
  event: anEvent(),
  ...overrides,
});
