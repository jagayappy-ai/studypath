import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { redirectTarget } from '@/lib/redirect';
import { LoadingScreen } from './LoadingScreen';

/** Nothing renders until the session is known, so no page flashes. */
export function AuthGate() {
  const { status } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  return <Outlet />;
}

/**
 * Pages that need an account. Guests opening the root see the welcome page;
 * any other page sends them to /login and back here afterwards.
 */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'authenticated') return <Outlet />;
  if (location.pathname === '/') return <Navigate to="/welcome" replace />;
  return <Navigate to="/login" replace state={{ from: location }} />;
}

/** Welcome, login and register: signed-in users go on to the site. */
export function GuestOnly() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'authenticated') return <Navigate to={redirectTarget(location.state)} replace />;
  return <Outlet />;
}
