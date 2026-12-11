import { EventService } from '../../src/events/event.service';
import { FakeClock } from '../helpers';
import { InMemoryEventRepository } from '../fakes/inMemoryRepositories';

const future = new Date('2027-06-01T10:00:00Z');
const base = {
  code: 'A',
  name: 'n',
  venue: 'v',
  category: 'CONCERT' as const,
  startsAt: future,
  ticketPrice: 1,
  seatsAvailable: 1,
};

function setup() {
  const events = new InMemoryEventRepository();
  const service = new EventService(events, new FakeClock(new Date('2027-01-01T10:00:00Z')));
  return { events, service };
}

describe('EventService (unit)', () => {
  it('rejects an event that starts now or earlier', async () => {
    const { service } = setup();

    await expect(
      service.create({ ...base, startsAt: new Date('2027-01-01T10:00:00Z') }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('rejects moving an event into the past', async () => {
    const { service, events } = setup();
    const event = events.add();

    await expect(
      service.update(event.id, { startsAt: new Date('2026-01-01T00:00:00Z') }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('rejects a duplicate code with a message naming the code', async () => {
    const { service, events } = setup();
    events.add({ code: 'DUP' });

    await expect(service.create({ ...base, code: 'DUP' })).rejects.toMatchObject({
      status: 409,
      message: 'An event with code DUP already exists',
    });
  });

  it('refuses to delete an event with confirmed bookings', async () => {
    const { service, events } = setup();
    const event = events.add();
    events.confirmedBookings = 1;

    await expect(service.delete(event.id)).rejects.toMatchObject({ code: 'EVENT_HAS_BOOKINGS' });
    expect(events.events.has(event.id)).toBe(true);
  });

  it('returns 404 when adding seats to an unknown event', async () => {
    const { service } = setup();

    await expect(service.addSeats('missing', 5)).rejects.toMatchObject({ status: 404 });
  });
});

describe('EventService (unit): exact messages and edge cases', () => {
  it('creates an event with a future date and a free code', async () => {
    const { service, events } = setup();

    const created = await service.create({ ...base, code: 'NEW' });

    expect(events.events.get(created.id)?.code).toBe('NEW');
  });

  it('explains a past date as a validation error on startsAt', async () => {
    const { service } = setup();

    await expect(service.create({ ...base, startsAt: new Date('2026-01-01T00:00:00Z') })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Event date must be in the future',
      details: [{ field: 'startsAt', message: 'Event date must be in the future' }],
    });
  });

  it('says which event was not found', async () => {
    const { service } = setup();

    await expect(service.get('missing')).rejects.toMatchObject({ message: 'Event not found' });
  });

  it('lets an event keep its own code but not take another one', async () => {
    const { service, events } = setup();
    const own = events.add({ code: 'OWN' });
    events.add({ code: 'OTHER' });

    await expect(service.update(own.id, { code: 'OWN', name: 'x' })).resolves.toMatchObject({ name: 'x' });
    await expect(service.update(own.id, { code: 'OTHER' })).rejects.toMatchObject({ code: 'EVENT_CODE_TAKEN' });
  });

  it('turns a unique-index clash from the database into EVENT_CODE_TAKEN', async () => {
    const { service, events } = setup();
    const { Prisma } = await import('@prisma/client');
    events.failNextWrite = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: 'test',
    });

    await expect(service.create({ ...base, code: 'RACE' })).rejects.toMatchObject({
      status: 409,
      code: 'EVENT_CODE_TAKEN',
      message: 'An event with code RACE already exists',
    });
  });

  it('passes other database errors through untouched', async () => {
    const { service, events } = setup();
    const boom = new Error('connection lost');
    events.failNextWrite = boom;

    await expect(service.create({ ...base, code: 'X1' })).rejects.toBe(boom);
  });

  it('deletes an event without confirmed bookings', async () => {
    const { service, events } = setup();
    const event = events.add();

    await service.delete(event.id);

    expect(events.events.has(event.id)).toBe(false);
  });

  it('explains why an event with bookings cannot be deleted', async () => {
    const { service, events } = setup();
    const event = events.add();
    events.confirmedBookings = 2;

    await expect(service.delete(event.id)).rejects.toMatchObject({
      message: 'This event has confirmed bookings and cannot be deleted',
    });
  });

  it('lists and searches relative to the clock', async () => {
    const { service, events } = setup();
    events.add({ code: 'PAST', startsAt: new Date('2026-06-01T00:00:00Z') });
    events.add({ code: 'NEXT' });

    const upcoming = await service.listUpcoming();
    await service.search({ name: 'x' });

    expect(upcoming.map((e) => e.code)).toEqual(['NEXT']);
    expect(events.lastSearch).toEqual({ filters: { name: 'x' }, now: new Date('2027-01-01T10:00:00Z') });
  });
});

it('updates fields other than the code without checking codes', async () => {
  const { service, events } = setup();
  const event = events.add();

  await expect(service.update(event.id, { name: 'Renamed' })).resolves.toMatchObject({ name: 'Renamed' });
});
