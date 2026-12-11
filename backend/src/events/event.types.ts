import type { Category } from '@prisma/client';

export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;

/** An event as the rest of the app sees it: prices are plain numbers. */
export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export type NewEvent = Omit<Event, 'id'>;
export type EventChanges = Partial<NewEvent>;

export interface EventFilters {
  text?: string;
  name?: string;
  venue?: string;
  category?: Category;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}
