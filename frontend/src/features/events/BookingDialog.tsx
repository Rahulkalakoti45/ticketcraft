import { useState } from 'react';
import type { TicketEvent } from '../../api/types';
import { Button } from '../../components/Button';
import { ErrorMessage, messageOf } from '../../components/ErrorMessage';
import { Modal } from '../../components/Modal';
import { MAX_TICKETS_PER_BOOKING, maxTicketsFor, seatsLabel } from '../../lib/eventStatus';
import { formatEventDate, formatPrice } from '../../lib/format';

interface Props {
  event: TicketEvent;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<unknown>;
}

export function BookingDialog({ event, onClose, onConfirm }: Props) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const max = maxTicketsFor(event);
  const total = Math.round(event.ticketPrice * tickets * 100) / 100;

  async function confirm() {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <p className="text-sm text-slate-600">
        {event.venue} · {formatEventDate(event.startsAt)}
      </p>

      <div className="my-6 flex items-center justify-between rounded-2xl bg-slate-50 p-4">
        <span className="text-sm font-medium text-slate-700">Tickets</span>
        <div className="flex items-center gap-3">
          <StepButton label="Remove a ticket" onClick={() => setTickets((t) => t - 1)} disabled={tickets <= 1}>
            −
          </StepButton>
          <output aria-label="Number of tickets" aria-live="polite" className="w-8 text-center text-xl font-bold">
            {tickets}
          </output>
          <StepButton label="Add a ticket" onClick={() => setTickets((t) => t + 1)} disabled={tickets >= max}>
            +
          </StepButton>
        </div>
      </div>

      <div className="mb-6 flex items-baseline justify-between">
        <span className="text-sm text-slate-500">
          {formatPrice(event.ticketPrice)} × {tickets}
        </span>
        <span data-testid="booking-total" className="text-2xl font-extrabold text-slate-900">
          {formatPrice(total)}
        </span>
      </div>

      <div className="space-y-3">
        <ErrorMessage message={error} />
        <Button className="w-full" onClick={confirm} loading={submitting}>
          Confirm booking
        </Button>
        <p className="text-center text-xs text-slate-400">
          {max < MAX_TICKETS_PER_BOOKING ? seatsLabel(event.seatsAvailable) : `Up to ${max} tickets per booking`}
        </p>
      </div>
    </Modal>
  );
}

function StepButton({ label, ...rest }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-lg font-bold text-slate-700 shadow ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
      {...rest}
    />
  );
}
