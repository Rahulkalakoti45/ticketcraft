import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
      toast(`Booked ${plural(booking.tickets, 'ticket')} for ${booking.event.name}`);
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });

  return (
    <main>
      <section className="border-b border-brand-100 bg-brand-50">
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:py-14">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-brand-500">Hi {user?.name.split(' ')[0]}</p>
            <h1 className="mt-2 text-4xl font-semibold text-brand-600 sm:text-5xl">Find your next event.</h1>
            <p className="mt-3 text-slate-600">Concerts, conferences, sports and theatre. Pick one and book your seats.</p>
          </div>
          <SearchFilters filters={filters} onChange={setFilters} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10" aria-labelledby="events-heading">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 id="events-heading" className="text-2xl font-semibold text-brand-900">Upcoming events</h2>
          {events.data && <p className="text-sm text-slate-500">{plural(events.data.length, 'event')}</p>}
        </div>

        {events.isPending && <CardSkeletons />}
        {events.isError && <ErrorMessage message={messageOf(events.error)} />}
        {events.data?.length === 0 && (
          <EmptyState title="No events match">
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
