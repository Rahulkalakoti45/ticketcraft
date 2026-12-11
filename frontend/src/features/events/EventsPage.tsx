import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { api } from '../../api/client';
import type { EventFilters, TicketEvent } from '../../api/types';
import { CardSkeletons, EmptyState } from '../../components/States';
import { ErrorMessage, messageOf } from '../../components/ErrorMessage';
import { useToast } from '../../components/Toast';
import { useDebounced } from '../../lib/useDebounced';
import { plural } from '../../lib/format';
import { useAuth } from '../auth/AuthContext';
import { BookingDialog } from './BookingDialog';
import { EventCard } from './EventCard';
import { SearchFilters } from './SearchFilters';

export function EventsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<EventFilters>({});
  const [selected, setSelected] = useState<TicketEvent | null>(null);
  const debounced = useDebounced(filters);
  const queryClient = useQueryClient();
  const toast = useToast();

  const events = useQuery({
    queryKey: ['events', debounced],
    queryFn: () => api.searchEvents(debounced),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000, // keep seat counts fresh
  });

  const book = useMutation({
    mutationFn: ({ event, tickets }: { event: TicketEvent; tickets: number }) => api.book(event.id, tickets),
    onSuccess: (booking) => {
      setSelected(null);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.7 } });
      }
      toast(`Booked ${plural(booking.tickets, 'ticket')} for ${booking.event.name} 🎉`);
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });

  return (
    <main>
      <section className="relative overflow-hidden bg-slate-950 pb-10 text-white">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-fuchsia-600/30 blur-3xl" aria-hidden />
        <div className="absolute top-10 right-0 h-80 w-80 rounded-full bg-indigo-600/30 blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-6xl space-y-8 px-4 pt-10 sm:pt-14">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-widest text-fuchsia-300 uppercase">Hi {user?.name.split(' ')[0]} 👋</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Find your next{' '}
              <span className="bg-gradient-to-r from-fuchsia-400 via-pink-400 to-amber-300 bg-clip-text text-transparent">unforgettable</span> night.
            </h1>
          </div>
          <SearchFilters filters={filters} onChange={setFilters} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10" aria-labelledby="events-heading">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 id="events-heading" className="text-2xl font-extrabold text-slate-900">Upcoming events</h2>
          {events.data && <p className="text-sm text-slate-500">{plural(events.data.length, 'event')}</p>}
        </div>

        {events.isPending && <CardSkeletons />}
        {events.isError && <ErrorMessage message={messageOf(events.error)} />}
        {events.data?.length === 0 && (
          <EmptyState emoji="🔭" title="No events match">
            Try another search or clear the filters.
          </EmptyState>
        )}
        {events.data && events.data.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.data.map((event) => (
              <EventCard key={event.id} event={event} now={new Date()} onBook={setSelected} />
            ))}
          </div>
        )}
      </section>

      {selected && (
        <BookingDialog
          event={selected}
          onClose={() => setSelected(null)}
          onConfirm={(tickets) => book.mutateAsync({ event: selected, tickets })}
        />
      )}
    </main>
  );
}
