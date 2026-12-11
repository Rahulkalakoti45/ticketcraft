import { QRCodeSVG } from 'qrcode.react';
import type { Booking } from '../../api/types';
import { Button } from '../../components/Button';
import { categoryTheme } from '../../lib/categoryTheme';
import { formatEventDate, formatPrice, plural } from '../../lib/format';

interface Props {
  booking: Booking;
  onCancel: (booking: Booking) => void;
}

/** A booking shown as a ticket stub, with a QR code to scan at the door. */
export function BookingTicket({ booking, onCancel }: Props) {
  const { event } = booking;
  const theme = categoryTheme[event.category];
  const cancelled = booking.status === 'CANCELLED';

  return (
    <article
      className={`animate-rise flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 sm:flex-row ${
        cancelled ? 'opacity-60 grayscale' : ''
      }`}
    >
      <div className={`w-full bg-gradient-to-br sm:w-2 ${theme.gradient} h-2 sm:h-auto`} aria-hidden />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-2">
          <StatusBadge booking={booking} />
          <span className="font-mono text-xs text-slate-400">#{booking.id.slice(0, 8).toUpperCase()}</span>
        </div>
        <h3 className="text-lg font-bold text-slate-900">{event.name}</h3>
        <p className="text-sm text-slate-600">
          {event.venue} · {formatEventDate(event.startsAt)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
          <span className="font-semibold text-slate-700">{plural(booking.tickets, 'ticket')}</span>
          <span className="font-extrabold text-slate-900">{formatPrice(booking.totalPrice)}</span>
        </div>
        {booking.canCancel && (
          <div className="mt-3">
            <Button variant="secondary" onClick={() => onCancel(booking)} aria-label={`Cancel booking for ${event.name}`}>
              Cancel booking
            </Button>
          </div>
        )}
      </div>
      <div className="flex items-center justify-center border-t border-dashed border-slate-200 p-5 sm:border-t-0 sm:border-l">
        <QRCodeSVG
          value={`TICKETCRAFT:${booking.id}:${event.code}:${booking.tickets}`}
          size={96}
          role="img"
          aria-label={`QR code for booking ${booking.id.slice(0, 8)}`}
        />
      </div>
    </article>
  );
}

function StatusBadge({ booking }: { booking: Booking }) {
  if (booking.status === 'CANCELLED') {
    return <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Cancelled</span>;
  }
  if (!booking.canCancel) {
    return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Event started</span>;
  }
  return <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Confirmed</span>;
}
