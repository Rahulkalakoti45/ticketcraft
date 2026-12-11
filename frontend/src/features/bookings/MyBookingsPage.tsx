import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { Booking } from '../../api/types';
import { Button } from '../../components/Button';
import { ErrorMessage, messageOf } from '../../components/ErrorMessage';
import { Modal } from '../../components/Modal';
import { CardSkeletons, EmptyState } from '../../components/States';
import { useToast } from '../../components/Toast';
import { formatPrice, plural } from '../../lib/format';
import { BookingTicket } from './BookingTicket';

type Tab = 'upcoming' | 'past' | 'cancelled';

const inTab: Record<Tab, (b: Booking) => boolean> = {
  upcoming: (b) => b.status === 'CONFIRMED' && b.canCancel,
  past: (b) => b.status === 'CONFIRMED' && !b.canCancel,
  cancelled: (b) => b.status === 'CANCELLED',
};

export function MyBookingsPage() {
  const [tab, setTab] = useState<Tab>('upcoming');
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  const bookings = useQuery({ queryKey: ['bookings'], queryFn: api.myBookings });

  const cancel = useMutation({
    mutationFn: (booking: Booking) => api.cancelBooking(booking.id),
    onSuccess: (booking) => {
      setToCancel(null);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast(`Cancelled your booking for ${booking.event.name}`);
    },
  });

  const all = bookings.data ?? [];
  const shown = all.filter(inTab[tab]);
  const counts = { upcoming: all.filter(inTab.upcoming).length, past: all.filter(inTab.past).length, cancelled: all.filter(inTab.cancelled).length };

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">My bookings</h1>
      <p className="mt-1 text-slate-500">Your tickets, ready to scan at the door.</p>

      <div className="my-6 inline-flex rounded-2xl bg-slate-200/70 p-1" role="tablist" aria-label="Booking filter">
        {(Object.keys(inTab) as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition ${
              tab === t ? 'bg-white text-slate-900 shadow' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t} <span className="text-slate-400">{counts[t]}</span>
          </button>
        ))}
      </div>

      {bookings.isPending && <CardSkeletons count={2} />}
      {bookings.isError && <ErrorMessage message={messageOf(bookings.error)} />}
      {bookings.data && shown.length === 0 && (
        <EmptyState emoji="🎫" title={tab === 'upcoming' ? 'No upcoming bookings' : `No ${tab} bookings`}>
          {tab === 'upcoming' && (
            <>
              Find something you love on the <Link to="/" className="font-semibold text-brand-600 hover:underline">events page</Link>.
            </>
          )}
        </EmptyState>
      )}
      <div className="space-y-4">
        {shown.map((b) => (
          <BookingTicket key={b.id} booking={b} onCancel={setToCancel} />
        ))}
      </div>

      {toCancel && (
        <Modal title="Cancel this booking?" onClose={() => { setToCancel(null); cancel.reset(); }}>
          <p className="text-sm text-slate-600">
            {plural(toCancel.tickets, 'ticket')} for <strong>{toCancel.event.name}</strong> ({formatPrice(toCancel.totalPrice)}).
            The seats go back on sale.
          </p>
          <div className="mt-6 space-y-3">
            <ErrorMessage message={cancel.isError ? messageOf(cancel.error) : null} />
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setToCancel(null)}>Keep it</Button>
              <Button variant="danger" className="flex-1" loading={cancel.isPending} onClick={() => cancel.mutate(toCancel)}>
                Yes, cancel
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}
