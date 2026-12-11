import { Router } from 'express';
import { currentUser } from '../auth/auth.middleware';
import { toBookingDto } from './booking.dto';
import type { BookingService } from './booking.service';
import type { Booking } from './booking.types';
import { bookTicketsSchema } from './booking.schema';

const dtoFor = (bookings: BookingService) => (b: Booking) =>
  toBookingDto(b, bookings.canCancel(b));

/** POST /api/events/:id/book lives with the events URL but belongs to bookings. */
export function eventBookingRoutes(bookings: BookingService) {
  const router = Router();
  const dto = dtoFor(bookings);

  router.post('/:id/book', async (req, res) => {
    const { tickets } = bookTicketsSchema.parse(req.body);
    const booking = await bookings.book(currentUser(req).id, req.params.id, tickets);
    res.status(201).json(dto(booking));
  });

  return router;
}

export function bookingRoutes(bookings: BookingService) {
  const router = Router();
  const dto = dtoFor(bookings);

  router.get('/me', async (req, res) => {
    res.json((await bookings.listForUser(currentUser(req).id)).map(dto));
  });

  router.post('/:id/cancel', async (req, res) => {
    res.json(dto(await bookings.cancel(currentUser(req).id, req.params.id)));
  });

  return router;
}
