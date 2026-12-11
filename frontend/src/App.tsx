import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthPage } from './features/auth/AuthPage';
import { GuestOnly, RequireAdmin, RequireAuth } from './features/auth/guards';
import { EventsPage } from './features/events/EventsPage';
import { MyBookingsPage } from './features/bookings/MyBookingsPage';
import { AdminPage } from './features/admin/AdminPage';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><AuthPage mode="register" /></GuestOnly>} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<EventsPage />} />
        <Route path="bookings" element={<MyBookingsPage />} />
        <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
