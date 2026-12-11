import type { TicketEvent } from '../../api/types';
import { Button } from '../../components/Button';
import { bookingAvailability, isLowStock, seatsLabel } from '../../lib/eventStatus';
import { categoryLabel, dayAndMonth, formatEventDate, formatPrice } from '../../lib/format';

interface Props {
  event: TicketEvent;
  now: Date;
  onBook: (event: TicketEvent) => void;
}

const unavailableText = { SOLD_OUT: 'Sold out', STARTED: 'Already started' } as const;

export function EventCard({ event, now, onBook }: Props) {
  const { canBook, reason } = bookingAvailability(event, now);
  const { day, month } = dayAndMonth(event.startsAt);
  const low = isLowStock(event.seatsAvailable);

  return (
    <article className="animate-rise flex flex-col gap-4 rounded-2xl border border-brand-100 bg-white p-5 transition hover:border-brand-500 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col items-center rounded-xl bg-brand-50 px-3.5 py-2 text-brand-600">
          <span className="font-display text-2xl leading-none font-semibold">{day}</span>
          <span className="mt-1 text-[10px] font-bold tracking-widest">{month}</span>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="rounded-full bg-accent/60 px-3 py-0.5 text-xs font-semibold text-brand-700">
            {categoryLabel(event.category)}
          </span>
          <span className="font-mono text-[11px] text-slate-400">{event.code}</span>
        </div>
      </div>
      <h3 className="text-xl leading-snug font-semibold text-brand-900">{event.name}</h3>
      <div className="space-y-1 text-sm text-slate-600">
        <p>{event.venue}</p>
        <p>{formatEventDate(event.startsAt)}</p>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-brand-100 pt-4">
        <div>
          <p className="text-xl font-bold text-brand-900">{formatPrice(event.ticketPrice)}</p>
          <p
            className={`text-xs font-semibold ${
              event.seatsAvailable === 0 ? 'text-slate-400' : low ? 'text-rose-600' : 'text-brand-500'
            }`}
          >
            {seatsLabel(event.seatsAvailable)}
          </p>
        </div>
        <Button onClick={() => onBook(event)} disabled={!canBook}>
          {reason ? unavailableText[reason] : 'Book'}
        </Button>
      </div>
    </article>
  );
}
