import type { EventRepository } from '../../src/events/event.repository';
import type { Event, EventChanges, NewEvent } from '../../src/events/event.types';
import type { BookingRepository } from '../../src/bookings/booking.repository';
import type { Booking, Reservation } from '../../src/bookings/booking.types';

/** In-memory stand-ins for the repositories, so service rules can be unit-tested fast. */
export class InMemoryEventRepository implements EventRepository {
  readonly events = new Map<string, Event>();
  private nextId = 1;

  add(event: Partial<NewEvent> = {}): Event {
    const e: Event = {
      id: `event-${this.nextId++}`,
      code: `CODE-${this.nextId}`,
      name: 'Show',
      venue: 'Hall',
      category: 'CONCERT',
      startsAt: new Date('2027-03-01T19:00:00Z'),
      ticketPrice: 10,
      seatsAvailable: 10,
      ...event,
    };
    this.events.set(e.id, e);
    return e;
  }

  async findById(id: string) {
    return this.events.get(id) ?? null;
  }
  async findByCode(code: string) {
    // Like Prisma, a lookup by an undefined unique field is a programming error.
    if (code === undefined) throw new Error('findByCode called without a code');
    return [...this.events.values()].find((e) => e.code === code) ?? null;
  }
  async listUpcoming(now: Date) {
    return [...this.events.values()].filter((e) => e.startsAt > now);
  }
  lastSearch: { filters: unknown; now: Date } | null = null;
  async search(filters: unknown, now: Date) {
    this.lastSearch = { filters, now };
    return this.listUpcoming(now);
  }
  /** Makes the next write fail, e.g. with a database error. */
  failNextWrite: Error | null = null;

  private maybeFail() {
    const error = this.failNextWrite;
    this.failNextWrite = null;
    if (error) throw error;
  }

  async create(event: NewEvent) {
    this.maybeFail();
    return this.add(event);
  }
  async update(id: string, changes: EventChanges) {
    this.maybeFail();
    const updated = { ...this.events.get(id)!, ...changes };
    this.events.set(id, updated);
    return updated;
  }
  async delete(id: string) {
    this.events.delete(id);
  }
  async addSeats(id: string, seats: number) {
    return this.update(id, { seatsAvailable: this.events.get(id)!.seatsAvailable + seats });
  }
  confirmedBookings = 0;
  async countConfirmedBookings() {
    return this.confirmedBookings;
  }
}

export class InMemoryBookingRepository implements BookingRepository {
  readonly bookings = new Map<string, Booking>();
  private nextId = 1;
  /** Simulates another request winning the race for the seats. */
  loseNextRace = false;

  constructor(private readonly events: InMemoryEventRepository) {}

  async reserve({ userId, eventId, tickets, now }: Reservation) {
    const event = this.events.events.get(eventId);
    if (this.loseNextRace || !event || event.startsAt <= now || event.seatsAvailable < tickets) {
      this.loseNextRace = false;
      return null;
    }
    const updated = await this.events.update(eventId, {
      seatsAvailable: event.seatsAvailable - tickets,
    });
    const booking: Booking = {
      id: `booking-${this.nextId++}`,
      userId,
      eventId,
      tickets,
      totalPrice: Math.round(event.ticketPrice * tickets * 100) / 100,
      status: 'CONFIRMED',
      bookedAt: now,
      cancelledAt: null,
      event: updated,
    };
    this.bookings.set(booking.id, booking);
    return booking;
  }

  /** Simulates a concurrent request cancelling the booking first. */
  loseNextCancelRace = false;

  async cancel(bookingId: string, now: Date) {
    const booking = this.bookings.get(bookingId);
    if (this.loseNextCancelRace || !booking || booking.status === 'CANCELLED') {
      this.loseNextCancelRace = false;
      return null;
    }
    const event = this.events.events.get(booking.eventId)!;
    await this.events.update(event.id, { seatsAvailable: event.seatsAvailable + booking.tickets });
    const cancelled: Booking = { ...booking, status: 'CANCELLED', cancelledAt: now };
    this.bookings.set(bookingId, cancelled);
    return cancelled;
  }

  async findById(id: string) {
    return this.bookings.get(id) ?? null;
  }

  async listForUser(userId: string) {
    return [...this.bookings.values()].filter((b) => b.userId === userId);
  }
}
