import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import type { TicketEvent } from '../../api/types';

const now = new Date('2027-01-01T10:00:00Z');
const rock: TicketEvent = {
  id: 'e1',
  code: 'ROCK',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'CONCERT',
  startsAt: '2027-02-01T19:00:00Z',
  ticketPrice: 1499,
  seatsAvailable: 4,
};

describe('EventCard', () => {
  it('shows the event details and the seats left', () => {
    render(<EventCard event={rock} now={now} onBook={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText('₹1,499')).toBeInTheDocument();
    expect(screen.getByText('Only 4 seats left')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is clicked', async () => {
    const onBook = vi.fn();
    render(<EventCard event={rock} now={now} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(rock);
  });

  it('disables the button when the event is sold out', () => {
    render(<EventCard event={{ ...rock, seatsAvailable: 0 }} now={now} onBook={() => {}} />);

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('disables the button when the event has started', () => {
    render(
      <EventCard event={{ ...rock, startsAt: '2026-12-31T19:00:00Z' }} now={now} onBook={() => {}} />,
    );

    expect(screen.getByRole('button', { name: 'Already started' })).toBeDisabled();
  });
});
