import { useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { CATEGORIES, type Category, type EventInput, type TicketEvent } from '../../api/types';
import { Button } from '../../components/Button';
import { ErrorMessage, messageOf } from '../../components/ErrorMessage';
import { Modal } from '../../components/Modal';
import { categoryLabel } from '../../lib/format';
import { Field, inputClass } from '../../components/Field';

interface Props {
  event?: TicketEvent;
  onClose: () => void;
  onSave: (input: EventInput) => Promise<unknown>;
}

/** datetime-local works in local time without a zone; convert both ways. */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function EventFormDialog({ event, onClose, onSave }: Props) {
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? ('CONCERT' as Category),
    startsAt: event ? toLocalInput(event.startsAt) : '',
    ticketPrice: event ? String(event.ticketPrice) : '',
    seatsAvailable: event ? String(event.seatsAvailable) : '',
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await onSave({
        code: form.code,
        name: form.name,
        venue: form.venue,
        category: form.category,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : '',
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      });
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setFieldErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      }
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  const bind = (name: keyof typeof form) => ({
    id: name,
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value }),
    'aria-invalid': Boolean(fieldErrors[name]),
    className: inputClass,
  });

  return (
    <Modal title={event ? `Edit ${event.name}` : 'New event'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Code" name="code" error={fieldErrors.code}>
            <input {...bind('code')} placeholder="ROCK-2027" required />
          </Field>
          <Field label="Category" name="category" error={fieldErrors.category}>
            <select {...bind('category')}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{categoryLabel(c)}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Name" name="name" error={fieldErrors.name}>
          <input {...bind('name')} required />
        </Field>
        <Field label="Venue" name="venue" error={fieldErrors.venue}>
          <input {...bind('venue')} required />
        </Field>
        <Field label="Date and time" name="startsAt" error={fieldErrors.startsAt}>
          <input {...bind('startsAt')} type="datetime-local" required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ticket price (₹)" name="ticketPrice" error={fieldErrors.ticketPrice}>
            <input {...bind('ticketPrice')} type="number" min={0} step="0.01" required />
          </Field>
          <Field label="Seats" name="seatsAvailable" error={fieldErrors.seatsAvailable}>
            <input {...bind('seatsAvailable')} type="number" min={0} step={1} required />
          </Field>
        </div>
        <ErrorMessage message={error} />
        <Button type="submit" className="w-full" loading={saving}>
          {event ? 'Save changes' : 'Create event'}
        </Button>
      </form>
    </Modal>
  );
}
