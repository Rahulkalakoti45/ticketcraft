import type { Event } from './event.types';

/** JSON shape of an event in API responses. */
export const toEventDto = (e: Event) => ({ ...e, startsAt: e.startsAt.toISOString() });
