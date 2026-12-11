import type { Clock } from '../shared/clock';
import { conflict, forbidden, notFound } from '../shared/errors';
import type { EventRepository } from '../events/event.repository';
import type { Event } from '../events/event.types';
import type { BookingRepository } from './booking.repository';
import type { Booking } from './booking.types';

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async book(userId: string, eventId: string, tickets: number): Promise<Booking> {
    const now = this.clock.now();
    const event = await this.events.findById(eventId);
    if (!event) throw notFound('Event');
    this.assertBookable(event, tickets, now);

    const booking = await this.bookings.reserve({ userId, eventId, tickets, now });
    if (booking) return booking;

    // Another request took the seats between our check and our update.
    const latest = await this.events.findById(eventId);
    if (latest) this.assertBookable(latest, tickets, now);
    throw notEnoughSeats(latest?.seatsAvailable ?? 0);
  }

  async cancel(userId: string, bookingId: string): Promise<Booking> {
    const now = this.clock.now();
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw notFound('Booking');
    if (booking.userId !== userId) throw forbidden('You can only cancel your own bookings');
    if (booking.status === 'CANCELLED') throw alreadyCancelled();
    if (hasStarted(booking.event, now)) throw eventStarted('cancelled');

    const cancelled = await this.bookings.cancel(bookingId, now);
    if (!cancelled) throw alreadyCancelled();
    return cancelled;
  }

  listForUser(userId: string): Promise<Booking[]> {
    return this.bookings.listForUser(userId);
  }

  /** A booking can be cancelled while it is confirmed and its event has not started. */
  canCancel(booking: Booking): boolean {
    return booking.status === 'CONFIRMED' && !hasStarted(booking.event, this.clock.now());
  }

  private assertBookable(event: Event, tickets: number, now: Date) {
    if (hasStarted(event, now)) throw eventStarted('booked');
    if (tickets > event.seatsAvailable) throw notEnoughSeats(event.seatsAvailable);
  }
}

const hasStarted = (event: Event, now: Date) => event.startsAt <= now;

const notEnoughSeats = (left: number) =>
  conflict(
    'NOT_ENOUGH_SEATS',
    left === 0 ? 'This event is sold out' : `Only ${left} seat${left === 1 ? '' : 's'} left`,
  );

const eventStarted = (action: 'booked' | 'cancelled') =>
  conflict('EVENT_STARTED', `This event has already started and can no longer be ${action}`);

const alreadyCancelled = () => conflict('ALREADY_CANCELLED', 'This booking is already cancelled');
