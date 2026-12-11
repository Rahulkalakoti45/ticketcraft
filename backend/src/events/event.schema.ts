import { z } from 'zod';
import { CATEGORIES } from './event.types';

const hasAtMostTwoDecimals = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-9;

const requiredText = (label: string) =>
  z.string().trim().min(1, `${label} is required`).max(120);

export const categorySchema = z
  .string()
  .transform((s) => s.trim().toUpperCase())
  .pipe(z.enum(CATEGORIES, { errorMap: () => ({ message: `Category must be one of ${CATEGORIES.join(', ')}` }) }));

export const priceSchema = z
  .number()
  .min(0, 'Price cannot be negative')
  .max(1_000_000)
  .refine(hasAtMostTwoDecimals, 'Price can have at most two decimals');

export const createEventSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Code must be at least 2 characters')
    .max(30)
    .regex(/^[A-Za-z0-9-]+$/, 'Code may only contain letters, digits and dashes')
    .transform((s) => s.toUpperCase()),
  name: requiredText('Name'),
  venue: requiredText('Venue'),
  category: categorySchema,
  startsAt: z.string().datetime({ offset: true, message: 'Date must be an ISO date-time' }).transform((s) => new Date(s)),
  ticketPrice: priceSchema,
  seatsAvailable: z.number().int('Seats must be a whole number').min(0, 'Seats cannot be negative').max(1_000_000),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'Send at least one field to update');

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Add at least 1 seat').max(1_000_000),
});

const optionalText = z.string().trim().max(120).optional().transform((s) => s || undefined);
const queryNumber = z.coerce.number({ invalid_type_error: 'Must be a number' }).min(0).optional();
const queryDate = z
  .string()
  .datetime({ offset: true, message: 'Must be an ISO date-time' })
  .transform((s) => new Date(s))
  .optional();

/** Query string of GET /api/events/search. Every filter is optional. */
export const searchEventsSchema = z
  .object({
    q: optionalText,
    name: optionalText,
    venue: optionalText,
    category: categorySchema.optional(),
    from: queryDate,
    to: queryDate,
    minPrice: queryNumber,
    maxPrice: queryNumber,
  })
  .refine((f) => f.minPrice === undefined || f.maxPrice === undefined || f.minPrice <= f.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, {
    message: 'from cannot be after to',
    path: ['from'],
  })
  .transform(({ q, ...rest }) => ({ ...rest, text: q }));
