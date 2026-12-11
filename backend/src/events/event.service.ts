import { Prisma } from '@prisma/client';
import type { Clock } from '../shared/clock';
import { badRequest, conflict, notFound } from '../shared/errors';
import type { EventRepository } from './event.repository';
import type { Event, EventChanges, EventFilters, NewEvent } from './event.types';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  listUpcoming(): Promise<Event[]> {
    return this.events.listUpcoming(this.clock.now());
  }

  search(filters: EventFilters): Promise<Event[]> {
    return this.events.search(filters, this.clock.now());
  }

  async get(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw notFound('Event');
    return event;
  }

  async create(input: NewEvent): Promise<Event> {
    this.assertInFuture(input.startsAt);
    await this.assertCodeFree(input.code);
    return this.uniqueCode(input.code, () => this.events.create(input));
  }

  async update(id: string, changes: EventChanges): Promise<Event> {
    await this.get(id);
    if (changes.startsAt) this.assertInFuture(changes.startsAt);
    if (changes.code) await this.assertCodeFree(changes.code, id);
    return this.uniqueCode(changes.code, () => this.events.update(id, changes));
  }

  /** Events with confirmed bookings stay, so no customer silently loses a ticket. */
  async delete(id: string): Promise<void> {
    await this.get(id);
    if ((await this.events.countConfirmedBookings(id)) > 0) {
      throw conflict('EVENT_HAS_BOOKINGS', 'This event has confirmed bookings and cannot be deleted');
    }
    await this.events.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    await this.get(id);
    return this.events.addSeats(id, seats);
  }

  private assertInFuture(startsAt: Date) {
    if (startsAt <= this.clock.now()) {
      throw badRequest('VALIDATION_ERROR', 'Event date must be in the future', [
        { field: 'startsAt', message: 'Event date must be in the future' },
      ]);
    }
  }

  private async assertCodeFree(code: string, exceptEventId?: string) {
    const owner = await this.events.findByCode(code);
    if (owner && owner.id !== exceptEventId) throw codeTaken(code);
  }

  /** Two admins saving the same code at once: the database's unique index decides. */
  private async uniqueCode<T>(code: string | undefined, write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002' && code) {
        throw codeTaken(code);
      }
      throw err;
    }
  }
}

const codeTaken = (code: string) =>
  conflict('EVENT_CODE_TAKEN', `An event with code ${code} already exists`);
