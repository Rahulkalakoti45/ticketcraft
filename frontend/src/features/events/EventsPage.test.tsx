import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventsPage } from './EventsPage';
import { jsonResponse, renderAt } from '../../test/renderWithProviders';
import { anEvent, aBooking, fakeApi, signInAs } from '../../test/fakeApi';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

describe('EventsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    signInAs('USER');
  });
  afterEach(() => vi.restoreAllMocks());

  it('greets the user and lists upcoming events', async () => {
    fakeApi({ 'GET /api/events': [anEvent(), anEvent({ id: 'e2', code: 'JAZZ', name: 'Jazz Evening' })] });

    renderAt('/', <EventsPage />);

    expect(screen.getByText(/hi asha/i)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('2 events')).toBeInTheDocument();
  });

  it('searches with the typed text', async () => {
    const api = fakeApi({
      'GET /api/events': [anEvent()],
      'GET /api/events/search': (url: URL) =>
        jsonResponse(200, url.searchParams.get('q') === 'jazz' ? [] : [anEvent()]),
    });
    renderAt('/', <EventsPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.type(screen.getByLabelText('Search events'), 'jazz');

    expect(await screen.findByText('No events match')).toBeInTheDocument();
    expect(api.mock.calls.some(([u]) => String(u).includes('q=jazz'))).toBe(true);
  });

  it('books tickets and confirms with a message', async () => {
    fakeApi({
      'GET /api/events': [anEvent()],
      'POST /api/events/e1/book': (_url: URL, init?: RequestInit) =>
        jsonResponse(201, aBooking({ tickets: JSON.parse(String(init?.body)).tickets })),
    });
    renderAt('/', <EventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Book' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText('Booked 2 tickets for Rock Night 🎉')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the dialog open with the reason when booking is refused', async () => {
    fakeApi({
      'GET /api/events': [anEvent()],
      'POST /api/events/e1/book': () => jsonResponse(409, { error: { code: 'NOT_ENOUGH_SEATS', message: 'This event is sold out' } }),
    });
    renderAt('/', <EventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Book' }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('This event is sold out');
  });
});
