import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingTicket } from './BookingTicket';
import type { Booking } from '../../api/types';

const booking: Booking = {
  id: 'b1',
  eventId: 'e1',
  tickets: 2,
  totalPrice: 2998,
  status: 'CONFIRMED',
  bookedAt: '2027-01-01T10:00:00Z',
  cancelledAt: null,
  canCancel: true,
  event: {
    id: 'e1',
    code: 'ROCK',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'CONCERT',
    startsAt: '2027-02-01T19:00:00Z',
    ticketPrice: 1499,
    seatsAvailable: 10,
  },
};

describe('BookingTicket', () => {
  it('shows the event, tickets, price paid and a QR code', () => {
    render(<BookingTicket booking={booking} onCancel={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('2 tickets')).toBeInTheDocument();
    expect(screen.getByText('₹2,998')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /qr code/i })).toBeInTheDocument();
  });

  it('offers Cancel when the booking can still be cancelled', async () => {
    const onCancel = vi.fn();
    render(<BookingTicket booking={booking} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole('button', { name: /cancel booking/i }));

    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it('hides Cancel and shows the status for a cancelled booking', () => {
    render(
      <BookingTicket
        booking={{ ...booking, status: 'CANCELLED', canCancel: false, cancelledAt: '2027-01-02T10:00:00Z' }}
        onCancel={() => {}}
      />,
    );

    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('hides Cancel once the event has started', () => {
    render(<BookingTicket booking={{ ...booking, canCancel: false }} onCancel={() => {}} />);

    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});
