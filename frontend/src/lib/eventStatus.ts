import type { TicketEvent } from '../api/types';

/** Most tickets one booking may take, so one buyer cannot sweep a whole event. */
export const MAX_TICKETS_PER_BOOKING = 10;
const LOW_STOCK_LIMIT = 10;

export type Unavailable = 'SOLD_OUT' | 'STARTED';

export function hasStarted(event: TicketEvent, now: Date): boolean {
  return new Date(event.startsAt).getTime() <= now.getTime();
}

/** Mirrors the API's booking rules so the UI can disable Book up front. */
export function bookingAvailability(
  event: TicketEvent,
  now: Date,
): { canBook: boolean; reason: Unavailable | null } {
  if (hasStarted(event, now)) return { canBook: false, reason: 'STARTED' };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: 'SOLD_OUT' };
  return { canBook: true, reason: null };
}

export function seatsLabel(seats: number): string {
  if (seats <= 0) return 'Sold out';
  if (seats === 1) return 'Only 1 seat left';
  if (isLowStock(seats)) return `Only ${seats} seats left`;
  return `${seats} seats left`;
}

export function isLowStock(seats: number): boolean {
  return seats > 0 && seats <= LOW_STOCK_LIMIT;
}

export function maxTicketsFor(event: TicketEvent): number {
  return Math.min(event.seatsAvailable, MAX_TICKETS_PER_BOOKING);
}
