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
