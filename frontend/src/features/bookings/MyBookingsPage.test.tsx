import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MyBookingsPage } from './MyBookingsPage';
import { jsonResponse, renderAt } from '../../test/renderWithProviders';
import { aBooking, anEvent, fakeApi, signInAs } from '../../test/fakeApi';

const upcoming = aBooking();
const past = aBooking({ id: 'b2past00', canCancel: false, event: anEvent({ id: 'e2', name: 'Old Show' }) });
const cancelled = aBooking({
  id: 'b3gone00',
  status: 'CANCELLED',
  canCancel: false,
  cancelledAt: '2099-01-02T10:00:00Z',
  event: anEvent({ id: 'e3', name: 'Skipped Gig' }),
});

describe('MyBookingsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    signInAs('USER');
  });
  afterEach(() => vi.restoreAllMocks());

  it('sorts bookings into Upcoming, Past and Cancelled tabs with counts', async () => {
    fakeApi({ 'GET /api/bookings/me': [upcoming, past, cancelled] });
    renderAt('/bookings', <MyBookingsPage />);

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /upcoming 1/i })).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(screen.getByRole('tab', { name: /past 1/i }));
    expect(screen.getByRole('heading', { name: 'Old Show' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: /cancelled 1/i }));
    expect(screen.getByRole('heading', { name: 'Skipped Gig' })).toBeInTheDocument();
  });

  it('cancels after confirmation', async () => {
    let cancelledOnServer = false;
    fakeApi({
      'GET /api/bookings/me': () =>
        jsonResponse(200, cancelledOnServer ? [{ ...upcoming, status: 'CANCELLED', canCancel: false }] : [upcoming]),
      'POST /api/bookings/b1abcdef/cancel': () => {
        cancelledOnServer = true;
        return jsonResponse(200, { ...upcoming, status: 'CANCELLED', canCancel: false });
      },
    });
    renderAt('/bookings', <MyBookingsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /cancel booking for rock night/i }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByText('Cancelled your booking for Rock Night')).toBeInTheDocument();
    expect(await screen.findByText('No upcoming bookings')).toBeInTheDocument();
  });

  it('shows why a cancel failed', async () => {
    fakeApi({
      'GET /api/bookings/me': [upcoming],
      'POST /api/bookings/b1abcdef/cancel': () =>
        jsonResponse(409, { error: { code: 'EVENT_STARTED', message: 'This event has already started' } }),
    });
    renderAt('/bookings', <MyBookingsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /cancel booking for rock night/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has already started');
  });
});
