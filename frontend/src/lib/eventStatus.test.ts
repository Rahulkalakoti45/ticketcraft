import { bookingAvailability, isLowStock, maxTicketsFor, seatsLabel } from './eventStatus';
import type { TicketEvent } from '../api/types';

const now = new Date('2027-01-01T10:00:00Z');
const event = (overrides: Partial<TicketEvent> = {}): TicketEvent => ({
  id: 'e1',
  code: 'ROCK',
  name: 'Rock Night',
  venue: 'Arena',
  category: 'CONCERT',
  startsAt: '2027-02-01T19:00:00Z',
  ticketPrice: 50,
  seatsAvailable: 20,
  ...overrides,
});

describe('bookingAvailability', () => {
  it('allows booking a future event with seats', () => {
    expect(bookingAvailability(event(), now)).toEqual({ canBook: true, reason: null });
  });

  it('blocks a sold-out event', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0 }), now)).toEqual({
      canBook: false,
      reason: 'SOLD_OUT',
    });
  });

  it('blocks an event that starts now or has started, even with seats', () => {
    expect(bookingAvailability(event({ startsAt: now.toISOString() }), now)).toEqual({
      canBook: false,
      reason: 'STARTED',
    });
  });

  it('reports STARTED before SOLD_OUT when both are true', () => {
    const past = event({ startsAt: '2026-12-01T10:00:00Z', seatsAvailable: 0 });
    expect(bookingAvailability(past, now).reason).toBe('STARTED');
  });
});

describe('seatsLabel', () => {
  it.each([
    [0, 'Sold out'],
    [1, 'Only 1 seat left'],
    [7, 'Only 7 seats left'],
    [10, 'Only 10 seats left'],
    [11, '11 seats left'],
  ])('%i seats → "%s"', (seats, label) => {
    expect(seatsLabel(seats)).toBe(label);
  });
});

describe('isLowStock', () => {
  it.each([
    [0, false],
    [1, true],
    [10, true],
    [11, false],
  ])('%i seats → %s', (seats, expected) => {
    expect(isLowStock(seats)).toBe(expected);
  });
});

describe('maxTicketsFor', () => {
  it('caps one booking at 10 tickets or the seats left, whichever is smaller', () => {
    expect(maxTicketsFor(event({ seatsAvailable: 3 }))).toBe(3);
    expect(maxTicketsFor(event({ seatsAvailable: 500 }))).toBe(10);
  });
});
