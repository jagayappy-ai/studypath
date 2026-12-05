import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { openAdminPanel } from '@/admin/panelMode';
import { useAuth } from '@/context/auth';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { redirectTarget } from '@/lib/redirect';
import { LoadingScreen } from './LoadingScreen';

/** Nothing renders until the session is known, so no page flashes. */
export function AuthGate() {
  const { status } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  return <Outlet />;
}

/**
 * Pages that need an account. Guests are sent to /login and come back here
 * after signing in.
 */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'authenticated') return <Outlet />;
  return <Navigate to="/login" replace state={{ from: location }} />;
}

/**
 * Welcome, login and register: signed-in users go on to the page they
 * wanted, or the home page. The admin goes straight to the admin panel
 * (which has no address of its own; the address bar shows "/").
 */
export function GuestOnly() {
  const { status } = useAuth();
  const location = useLocation();
  const admin = useIsAdmin();
  const target = redirectTarget(location.state);
  const toPanel = status === 'authenticated' && !!admin.data && target === '/';
  useEffect(() => {
    if (toPanel) openAdminPanel();
  }, [toPanel]);
  if (status === 'authenticated') {
    if (admin.isLoading || toPanel) return <LoadingScreen />;
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
