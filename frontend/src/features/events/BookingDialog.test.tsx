import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingDialog } from './BookingDialog';
import { ApiError } from '../../api/client';
import type { TicketEvent } from '../../api/types';

const jazz: TicketEvent = {
  id: 'e2',
  code: 'JAZZ',
  name: 'Jazz Evening',
  venue: 'Blue Hall',
  category: 'CONCERT',
  startsAt: '2027-02-01T19:00:00Z',
  ticketPrice: 250,
  seatsAvailable: 3,
};

function renderDialog(onConfirm = vi.fn().mockResolvedValue(undefined)) {
  render(<BookingDialog event={jazz} onClose={() => {}} onConfirm={onConfirm} />);
  return { onConfirm };
}

describe('BookingDialog', () => {
  it('starts at one ticket and shows the total', () => {
    renderDialog();

    expect(screen.getByLabelText('Number of tickets')).toHaveTextContent('1');
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹250');
  });

  it('updates the total as tickets are added', async () => {
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));

    expect(screen.getByLabelText('Number of tickets')).toHaveTextContent('2');
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹500');
  });

  it('cannot go below one or above the seats left', async () => {
    renderDialog();
    const add = screen.getByRole('button', { name: 'Add a ticket' });
    const remove = screen.getByRole('button', { name: 'Remove a ticket' });

    expect(remove).toBeDisabled();
    await userEvent.click(add);
    await userEvent.click(add);

    expect(screen.getByLabelText('Number of tickets')).toHaveTextContent('3');
    expect(add).toBeDisabled();
  });

  it('confirms with the chosen number of tickets', async () => {
    const { onConfirm } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the API error message when booking fails', async () => {
    renderDialog(vi.fn().mockRejectedValue(new ApiError(409, 'NOT_ENOUGH_SEATS', 'Only 1 seat left')));

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat left');
  });
});
