import { type PrismaClient, type Event as EventRow } from '@prisma/client';
import type { Event, EventChanges, NewEvent } from './event.types';

/** What the events feature needs from storage. */
export interface EventRepository {
  findById(id: string): Promise<Event | null>;
  findByCode(code: string): Promise<Event | null>;
  listUpcoming(now: Date): Promise<Event[]>;
  create(event: NewEvent): Promise<Event>;
  update(id: string, changes: EventChanges): Promise<Event>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<Event>;
  countConfirmedBookings(id: string): Promise<number>;
}

export const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: row.startsAt,
  ticketPrice: row.ticketPrice.toNumber(),
  seatsAvailable: row.seatsAvailable,
});

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string) {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row && toEvent(row);
  }

  async findByCode(code: string) {
    const row = await this.prisma.event.findUnique({ where: { code } });
    return row && toEvent(row);
  }

  async listUpcoming(now: Date) {
    const rows = await this.prisma.event.findMany({
      where: { startsAt: { gt: now } },
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(toEvent);
  }

  async create(event: NewEvent) {
    return toEvent(await this.prisma.event.create({ data: event }));
  }

  async update(id: string, changes: EventChanges) {
    return toEvent(await this.prisma.event.update({ where: { id }, data: changes }));
  }

  async delete(id: string) {
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number) {
    const row = await this.prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
    return toEvent(row);
  }

  countConfirmedBookings(id: string) {
    return this.prisma.booking.count({ where: { eventId: id, status: 'CONFIRMED' } });
  }
}
