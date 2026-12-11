export type Role = 'USER' | 'ADMIN';
export type Category = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export const CATEGORIES: Category[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResult {
  user: User;
  token: string;
}

export interface TicketEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type EventInput = Omit<TicketEvent, 'id'>;

export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: TicketEvent;
}

export interface EventFilters {
  q?: string;
  category?: Category | '';
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface SalesStats {
  totals: {
    events: number;
    upcomingEvents: number;
    ticketsSold: number;
    revenue: number;
    seatsAvailable: number;
  };
  events: Array<{
    id: string;
    code: string;
    name: string;
    startsAt: string;
    seatsAvailable: number;
    ticketsSold: number;
    revenue: number;
  }>;
}
