/**
 * Source of "now". Injected everywhere time matters so tests can
 * freeze or move time instead of depending on the real clock.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};
