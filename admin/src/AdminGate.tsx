import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShieldX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoadingScreen } from '@/components/auth/LoadingScreen';
import { useAuth } from '@/context/auth';
import { isAdmin } from './api';

/** Set before a non-admin is signed out, so the login page can say why. */
export const DENIED_KEY = 'studypath.admin.denied';

/**
 * Only admins get past this point. Anyone else sees "Ruxsat yo'q" and is
 * signed out. The database enforces the same rule with RLS on every write.
 */
export function AdminGate() {
  const { t } = useTranslation();
  const { status, user, signOut } = useAuth();
  const check = useQuery({
    queryKey: ['isAdmin', user?.id],
    queryFn: () => isAdmin(user!.id),
    enabled: status === 'authenticated' && !!user,
    staleTime: 5 * 60 * 1000,
  });
  const denied = check.data === false;

  useEffect(() => {
    if (!denied) return;
    sessionStorage.setItem(DENIED_KEY, '1');
    const timer = window.setTimeout(() => void signOut().catch(() => {}), 1200);
    return () => window.clearTimeout(timer);
  }, [denied, signOut]);

  if (status === 'loading') return <LoadingScreen />;
  if (status === 'guest') return <Navigate to="/login" replace />;
  if (check.isLoading) return <LoadingScreen />;
  if (check.isError)
    return (
      <div className="bg-bg grid min-h-dvh place-items-center p-6 text-center">
        <p className="text-danger">{(check.error as Error).message}</p>
      </div>
    );
  if (denied)
    return (
      <div className="bg-bg grid min-h-dvh place-items-center p-6" role="alert">
        <div className="card max-w-sm p-8 text-center">
          <span className="bg-danger/10 text-danger mx-auto grid size-14 place-items-center rounded-full">
            <ShieldX className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold">{t('admin.denied.title')}</h1>
          <p className="text-muted mt-2 text-sm">{t('admin.denied.text')}</p>
        </div>
      </div>
    );
  return <Outlet />;
}

/** The login page is only for visitors who are not signed in. */
export function GuestOnly() {
  const { status } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}
