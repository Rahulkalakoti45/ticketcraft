import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminPage } from './AdminPage';
import { jsonResponse, renderAt } from '../../test/renderWithProviders';
import { anEvent, fakeApi, signInAs } from '../../test/fakeApi';

const stats = {
  totals: { events: 1, upcomingEvents: 1, ticketsSold: 7, revenue: 3500, seatsAvailable: 13 },
  events: [{ id: 'e1', code: 'ROCK', name: 'Rock Night', startsAt: '2099-02-01T19:00:00Z', seatsAvailable: 13, ticketsSold: 7, revenue: 3500 }],
};

describe('AdminPage', () => {
  beforeEach(() => {
    localStorage.clear();
    signInAs('ADMIN');
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows sales totals and per-event figures', async () => {
    fakeApi({ 'GET /api/events': [anEvent({ seatsAvailable: 13 })], 'GET /api/admin/stats': stats });
    renderAt('/admin', <AdminPage />);

    const summary = await screen.findByRole('region', { name: 'Sales summary' });
    expect(await within(summary).findByText('₹3,500')).toBeInTheDocument();
    expect(within(summary).getByText('7')).toBeInTheDocument();
    const row = (await screen.findByText('Rock Night')).closest('tr')!;
    expect(within(row).getByText('₹3,500')).toBeInTheDocument();
  });

  it('creates an event from the form', async () => {
    const api = fakeApi({
      'GET /api/events': [],
      'GET /api/admin/stats': stats,
      'POST /api/events': (_u: URL, init?: RequestInit) => jsonResponse(201, { ...anEvent(), ...JSON.parse(String(init?.body)) }),
    });
    renderAt('/admin', <AdminPage />);

    await userEvent.click(await screen.findByRole('button', { name: /new event/i }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Code'), 'JAZZ-1');
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Jazz Evening');
    await userEvent.type(within(dialog).getByLabelText('Venue'), 'Blue Hall');
    await userEvent.selectOptions(within(dialog).getByLabelText('Category'), 'THEATRE');
    await userEvent.type(within(dialog).getByLabelText('Date and time'), '2099-05-01T19:00');
    await userEvent.type(within(dialog).getByLabelText('Ticket price (₹)'), '250');
    await userEvent.type(within(dialog).getByLabelText('Seats'), '40');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('Created Jazz Evening')).toBeInTheDocument();
    const [, init] = api.mock.calls.find(([, i]) => i?.method === 'POST')!;
    expect(JSON.parse(String(init!.body))).toMatchObject({
      code: 'JAZZ-1', category: 'THEATRE', ticketPrice: 250, seatsAvailable: 40,
    });
  });

  it('shows field errors from the API on the form', async () => {
    fakeApi({
      'GET /api/events': [],
      'GET /api/admin/stats': stats,
      'POST /api/events': () =>
        jsonResponse(409, { error: { code: 'EVENT_CODE_TAKEN', message: 'An event with code ROCK already exists' } }),
    });
    renderAt('/admin', <AdminPage />);

    await userEvent.click(await screen.findByRole('button', { name: /new event/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with code ROCK already exists');
  });

  it('adds seats to an event', async () => {
    fakeApi({
      'GET /api/events': [anEvent()],
      'GET /api/admin/stats': stats,
      'POST /api/events/e1/add-seats': () => jsonResponse(200, anEvent({ seatsAvailable: 70 })),
    });
    renderAt('/admin', <AdminPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByText('70 seats now available')).toBeInTheDocument();
  });

  it('explains why an event with bookings cannot be deleted', async () => {
    fakeApi({
      'GET /api/events': [anEvent()],
      'GET /api/admin/stats': stats,
      'DELETE /api/events/e1': () =>
        jsonResponse(409, { error: { code: 'EVENT_HAS_BOOKINGS', message: 'This event has confirmed bookings and cannot be deleted' } }),
    });
    renderAt('/admin', <AdminPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('cannot be deleted');
  });
});
