import { screen } from '@testing-library/react';
import { RequireAdmin, RequireAuth } from './guards';
import { renderAt } from '../../test/renderWithProviders';

const signIn = (role: 'USER' | 'ADMIN') => {
  localStorage.setItem('ticketcraft.token', 't');
  localStorage.setItem('ticketcraft.user', JSON.stringify({ id: '1', name: 'A', email: 'a@x.dev', role }));
};

describe('route guards', () => {
  beforeEach(() => localStorage.clear());

  it('sends a visitor without a session to the login page', () => {
    renderAt('/bookings', <RequireAuth><p>Secret</p></RequireAuth>);

    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('lets a signed-in user through', () => {
    signIn('USER');
    renderAt('/bookings', <RequireAuth><p>Secret</p></RequireAuth>);

    expect(screen.getByText('Secret')).toBeInTheDocument();
  });

  it('sends a normal user away from admin pages', () => {
    signIn('USER');
    renderAt('/admin', <RequireAdmin><p>Admin area</p></RequireAdmin>);

    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('lets an admin into admin pages', () => {
    signIn('ADMIN');
    renderAt('/admin', <RequireAdmin><p>Admin area</p></RequireAdmin>);

    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });
});
