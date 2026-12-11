import { useState, type FormEvent } from 'react';
import type { TicketEvent } from '../../api/types';
import { Button } from '../../components/Button';
import { ErrorMessage, messageOf } from '../../components/ErrorMessage';
import { Modal } from '../../components/Modal';
import { Field, inputClass } from '../../components/Field';

interface Props {
  event: TicketEvent;
  onClose: () => void;
  onAdd: (seats: number) => Promise<unknown>;
}

export function AddSeatsDialog({ event, onClose, onAdd }: Props) {
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onAdd(Number(seats));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">Currently {event.seatsAvailable} seats available.</p>
        <Field label="Seats to add" name="seats">
          <input id="seats" type="number" min={1} step={1} value={seats} onChange={(e) => setSeats(e.target.value)} className={inputClass} />
        </Field>
        <ErrorMessage message={error} />
        <Button type="submit" className="w-full" loading={saving}>Add seats</Button>
      </form>
    </Modal>
  );
}
