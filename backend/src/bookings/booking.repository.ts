import type { Booking as BookingRow, Event as EventRow, PrismaClient } from '@prisma/client';
import { toEvent } from '../events/event.repository';
import type { Booking, Reservation } from './booking.types';

export interface BookingRepository {
  /**
   * Takes the seats and records the booking in one transaction.
   * Returns null when the event no longer has enough seats or has started,
   * which can happen when another request got there first.
   */
  reserve(reservation: Reservation): Promise<Booking | null>;
  /** Cancels and returns the seats in one transaction; null if it was already cancelled. */
  cancel(bookingId: string, now: Date): Promise<Booking | null>;
  findById(id: string): Promise<Booking | null>;
  listForUser(userId: string): Promise<Booking[]>;
}

const toBooking = (row: BookingRow & { event: EventRow }): Booking => ({
  id: row.id,
  userId: row.userId,
  eventId: row.eventId,
  tickets: row.tickets,
  totalPrice: row.totalPrice.toNumber(),
  status: row.status,
  bookedAt: row.bookedAt,
  cancelledAt: row.cancelledAt,
  event: toEvent(row.event),
});

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  reserve({ userId, eventId, tickets, now }: Reservation) {
    return this.prisma.$transaction(async (tx) => {
      // A single conditional UPDATE: PostgreSQL re-checks the WHERE clause after
      // locking the row, so two buyers can never both take the last seats.
      const taken = await tx.event.updateMany({
        where: { id: eventId, startsAt: { gt: now }, seatsAvailable: { gte: tickets } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      if (taken.count === 0) return null;

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const row = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice: event.ticketPrice.mul(tickets),
          bookedAt: now,
        },
        include: { event: true },
      });
      return toBooking(row);
    });
  }

  cancel(bookingId: string, now: Date) {
    return this.prisma.$transaction(async (tx) => {
      const cancelled = await tx.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', cancelledAt: now },
      });
      if (cancelled.count === 0) return null;

      const booking = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      const row = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
      return toBooking(row);
    });
  }

  async findById(id: string) {
    const row = await this.prisma.booking.findUnique({ where: { id }, include: { event: true } });
    return row && toBooking(row);
  }

  async listForUser(userId: string) {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return rows.map(toBooking);
  }
}
