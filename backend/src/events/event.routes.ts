import { Router } from 'express';
import { requireAdmin } from '../auth/auth.middleware';
import type { EventService } from './event.service';
import type { Event } from './event.types';
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from './event.schema';

/** JSON shape of an event in API responses. */
export const toEventDto = (e: Event) => ({ ...e, startsAt: e.startsAt.toISOString() });

export function eventRoutes(events: EventService) {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json((await events.listUpcoming()).map(toEventDto));
  });

  router.get('/search', async (req, res) => {
    res.json((await events.search(searchEventsSchema.parse(req.query))).map(toEventDto));
  });

  router.get('/:id', async (req, res) => {
    res.json(toEventDto(await events.get(req.params.id)));
  });

  router.post('/', requireAdmin, async (req, res) => {
    const event = await events.create(createEventSchema.parse(req.body));
    res.status(201).json(toEventDto(event));
  });

  router.put('/:id', requireAdmin, async (req, res) => {
    const event = await events.update(req.params.id, updateEventSchema.parse(req.body));
    res.json(toEventDto(event));
  });

  router.delete('/:id', requireAdmin, async (req, res) => {
    await events.delete(req.params.id);
    res.status(204).end();
  });

  router.post('/:id/add-seats', requireAdmin, async (req, res) => {
    const { seats } = addSeatsSchema.parse(req.body);
    res.json(toEventDto(await events.addSeats(req.params.id, seats)));
  });

  return router;
}
