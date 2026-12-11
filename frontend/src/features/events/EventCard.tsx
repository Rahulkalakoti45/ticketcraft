import type { TicketEvent } from '../../api/types';
import { Button } from '../../components/Button';
import { categoryTheme } from '../../lib/categoryTheme';
import { bookingAvailability, isLowStock, seatsLabel } from '../../lib/eventStatus';
import { categoryLabel, dayAndMonth, formatEventDate, formatPrice } from '../../lib/format';

interface Props {
  event: TicketEvent;
  now: Date;
  onBook: (event: TicketEvent) => void;
}

const unavailableText = { SOLD_OUT: 'Sold out', STARTED: 'Already started' } as const;

export function EventCard({ event, now, onBook }: Props) {
  const theme = categoryTheme[event.category];
  const { canBook, reason } = bookingAvailability(event, now);
  const { day, month } = dayAndMonth(event.startsAt);
  const low = isLowStock(event.seatsAvailable);

  return (
    <article className="animate-rise group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl">
      <div className={`relative h-32 bg-gradient-to-br ${theme.gradient} p-4`}>
        <span className="absolute right-4 bottom-2 text-6xl opacity-90 drop-shadow transition group-hover:scale-110" aria-hidden>
          {theme.emoji}
        </span>
        <div className="inline-flex flex-col items-center rounded-2xl bg-white/90 px-3 py-1.5 text-slate-900 shadow">
          <span className="text-xl leading-none font-extrabold">{day}</span>
          <span className="text-[10px] font-bold tracking-widest text-slate-500">{month}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${theme.chip}`}>
            {categoryLabel(event.category)}
          </span>
          <span className="font-mono text-[11px] text-slate-400">{event.code}</span>
        </div>
        <h3 className="text-lg leading-snug font-bold text-slate-900">{event.name}</h3>
        <div className="space-y-1 text-sm text-slate-600">
          <p>{event.venue}</p>
          <p>{formatEventDate(event.startsAt)}</p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div>
            <p className="text-xl font-extrabold text-slate-900">{formatPrice(event.ticketPrice)}</p>
            <p
              className={`text-xs font-semibold ${
                event.seatsAvailable === 0 ? 'text-slate-400' : low ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {seatsLabel(event.seatsAvailable)}
            </p>
          </div>
          <Button onClick={() => onBook(event)} disabled={!canBook}>
            {reason ? unavailableText[reason] : 'Book'}
          </Button>
        </div>
      </div>
    </article>
  );
}
