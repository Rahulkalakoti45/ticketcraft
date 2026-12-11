import type { BookingStatus } from '@prisma/client';
import type { Event } from '../events/event.types';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  event: Event;
}

export interface Reservation {
  userId: string;
  eventId: string;
  tickets: number;
  now: Date;
}
