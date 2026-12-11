import { toEventDto } from '../events/event.dto';
import type { Booking } from './booking.types';

/** JSON shape of a booking; canCancel saves the UI from re-implementing the rule. */
export const toBookingDto = (b: Booking, canCancel: boolean) => ({
  id: b.id,
  eventId: b.eventId,
  tickets: b.tickets,
  totalPrice: b.totalPrice,
  status: b.status,
  bookedAt: b.bookedAt.toISOString(),
  cancelledAt: b.cancelledAt?.toISOString() ?? null,
  canCancel,
  event: toEventDto(b.event),
});
