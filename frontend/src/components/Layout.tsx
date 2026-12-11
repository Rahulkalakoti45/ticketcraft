import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap transition sm:px-3 ${
    isActive ? 'bg-white/15 text-white' : 'text-slate-300 hover:text-white'
  }`;

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3" aria-label="Main">
          <NavLink to="/" className="text-lg font-extrabold text-white">
            🎟️ <span className="hidden sm:inline">TicketCraft</span>
          </NavLink>
          <div className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>
              <span className="sm:hidden">Bookings</span>
              <span className="hidden sm:inline">My bookings</span>
            </NavLink>
            {user?.role === 'ADMIN' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
            <span className="mx-1 hidden h-6 w-px bg-white/20 sm:block" aria-hidden />
            <span className="hidden text-sm text-slate-300 md:inline">Hi, {user?.name.split(' ')[0]}</span>
            <button onClick={logout} className="rounded-full px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap text-slate-300 hover:text-white sm:px-3">
              Log out
            </button>
          </div>
        </nav>
      </header>
      <Outlet />
      <footer className="mx-auto max-w-6xl px-4 py-10 text-center text-xs text-slate-400">
        TicketCraft · built with TDD, React and Tailwind
      </footer>
    </div>
  );
}
