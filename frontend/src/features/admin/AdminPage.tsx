import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { EventInput, TicketEvent } from '../../api/types';
import { Button } from '../../components/Button';
import { ErrorMessage, messageOf } from '../../components/ErrorMessage';
import { Modal } from '../../components/Modal';
import { EmptyState } from '../../components/States';
import { useToast } from '../../components/Toast';
import { categoryTheme } from '../../lib/categoryTheme';
import { formatEventDate, formatMoney, formatPrice } from '../../lib/format';
import { AddSeatsDialog } from './AddSeatsDialog';
import { EventFormDialog } from './EventFormDialog';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: TicketEvent }
  | { kind: 'seats'; event: TicketEvent }
  | { kind: 'delete'; event: TicketEvent }
  | null;

export function AdminPage() {
  const [dialog, setDialog] = useState<Dialog>(null);
  const queryClient = useQueryClient();
  const toast = useToast();
  const events = useQuery({ queryKey: ['events', 'admin'], queryFn: () => api.searchEvents({}) });
  const stats = useQuery({ queryKey: ['stats'], queryFn: api.stats });

  const refresh = (message: string) => {
    setDialog(null);
    queryClient.invalidateQueries({ queryKey: ['events'] });
    queryClient.invalidateQueries({ queryKey: ['stats'] });
    toast(message);
  };

  const remove = useMutation({
    mutationFn: (event: TicketEvent) => api.deleteEvent(event.id),
    onSuccess: (_r, event) => refresh(`Deleted ${event.name}`),
  });

  const soldByEvent = new Map(stats.data?.events.map((s) => [s.id, s]));
  const totals = stats.data?.totals;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Admin dashboard</h1>
          <p className="mt-1 text-slate-500">Manage events and watch sales.</p>
        </div>
        <Button onClick={() => setDialog({ kind: 'create' })}>＋ New event</Button>
      </div>

      <section className="my-8 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Sales summary">
        <Stat label="Revenue" value={totals ? formatMoney(totals.revenue) : '—'} accent="from-emerald-500 to-teal-500" />
        <Stat label="Tickets sold" value={totals?.ticketsSold ?? '—'} accent="from-fuchsia-500 to-pink-500" />
        <Stat label="Upcoming events" value={totals?.upcomingEvents ?? '—'} accent="from-indigo-500 to-sky-500" />
        <Stat label="Seats on sale" value={totals?.seatsAvailable ?? '—'} accent="from-amber-500 to-orange-500" />
      </section>

      {events.isError && <ErrorMessage message={messageOf(events.error)} />}
      {events.data?.length === 0 && <EmptyState emoji="🗓️" title="No upcoming events">Create the first one.</EmptyState>}
      {events.data && events.data.length > 0 && (
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3 text-right">Price</th>
                <th className="px-5 py-3 text-right">Sold</th>
                <th className="px-5 py-3 text-right">Left</th>
                <th className="px-5 py-3 text-right">Revenue</th>
                <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.data.map((e) => {
                const sold = soldByEvent.get(e.id);
                return (
                  <tr key={e.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${categoryTheme[e.category].gradient}`} aria-hidden>
                          {categoryTheme[e.category].emoji}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900">{e.name}</p>
                          <p className="font-mono text-xs text-slate-400">{e.code} · {e.venue}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-slate-600">{formatEventDate(e.startsAt)}</td>
                    <td className="px-5 py-3 text-right">{formatPrice(e.ticketPrice)}</td>
                    <td className="px-5 py-3 text-right">{sold?.ticketsSold ?? 0}</td>
                    <td className={`px-5 py-3 text-right font-semibold ${e.seatsAvailable === 0 ? 'text-rose-600' : ''}`}>{e.seatsAvailable}</td>
                    <td className="px-5 py-3 text-right font-semibold">{formatMoney(sold?.revenue ?? 0)}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Action label={`Edit ${e.name}`} onClick={() => setDialog({ kind: 'edit', event: e })}>Edit</Action>
                        <Action label={`Add seats to ${e.name}`} onClick={() => setDialog({ kind: 'seats', event: e })}>+ Seats</Action>
                        <Action label={`Delete ${e.name}`} danger onClick={() => setDialog({ kind: 'delete', event: e })}>Delete</Action>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.kind === 'create' && (
        <EventFormDialog
          onClose={() => setDialog(null)}
          onSave={async (input: EventInput) => refresh(`Created ${(await api.createEvent(input)).name}`)}
        />
      )}
      {dialog?.kind === 'edit' && (
        <EventFormDialog
          event={dialog.event}
          onClose={() => setDialog(null)}
          onSave={async (input: EventInput) => refresh(`Saved ${(await api.updateEvent(dialog.event.id, input)).name}`)}
        />
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsDialog
          event={dialog.event}
          onClose={() => setDialog(null)}
          onAdd={async (seats) => refresh(`${(await api.addSeats(dialog.event.id, seats)).seatsAvailable} seats now available`)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <Modal title={`Delete ${dialog.event.name}?`} onClose={() => { setDialog(null); remove.reset(); }}>
          <p className="text-sm text-slate-600">This cannot be undone. Events with confirmed bookings cannot be deleted.</p>
          <div className="mt-6 space-y-3">
            <ErrorMessage message={remove.isError ? messageOf(remove.error) : null} />
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setDialog(null)}>Keep it</Button>
              <Button variant="danger" className="flex-1" loading={remove.isPending} onClick={() => remove.mutate(dialog.event)}>Delete</Button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent: string }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`} aria-hidden />
      <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">{value}</p>
    </div>
  );
}

function Action({ label, danger, ...rest }: { label: string; danger?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      aria-label={label}
      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
        danger ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-600 hover:bg-slate-100'
      }`}
      {...rest}
    />
  );
}
