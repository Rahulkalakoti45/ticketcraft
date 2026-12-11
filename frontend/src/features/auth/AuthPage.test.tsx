import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthPage } from './AuthPage';
import { jsonResponse, renderAt } from '../../test/renderWithProviders';

describe('AuthPage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('logs in, stores the session and goes home', async () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(
      jsonResponse(200, { token: 't0k3n', user: { id: '1', name: 'Asha', email: 'a@x.dev', role: 'USER' } }),
    );
    renderAt('/login', <AuthPage mode="login" />);

    await userEvent.type(screen.getByLabelText('Email'), 'a@x.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(localStorage.getItem('ticketcraft.token')).toBe('t0k3n');
  });

  it('shows the API message when login fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(
      jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'Email or password is incorrect' } }),
    );
    renderAt('/login', <AuthPage mode="login" />);

    await userEvent.type(screen.getByLabelText('Email'), 'a@x.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
  });

  it('shows field errors next to the right inputs on register', async () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(
      jsonResponse(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request is invalid',
          details: [{ field: 'password', message: 'Password must be at least 8 characters' }],
        },
      }),
    );
    renderAt('/register', <AuthPage mode="register" />);

    await userEvent.type(screen.getByLabelText('Full name'), 'Asha');
    await userEvent.type(screen.getByLabelText('Email'), 'a@x.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true');
  });
});
