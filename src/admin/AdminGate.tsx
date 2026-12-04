import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoadingScreen } from '@/components/auth/LoadingScreen';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useAuth } from '@/context/auth';
import { useIsAdmin } from '@/hooks/useIsAdmin';

/**
 * /admin is only for accounts in the admins table. Guests go to the normal
 * login page; other users see "Ruxsat yo'q". The database enforces the same
 * rule with RLS on every write.
 */
export function AdminGate() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const location = useLocation();
  const admin = useIsAdmin();

  if (status === 'loading') return <LoadingScreen />;
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location }} />;
  if (admin.isLoading) return <LoadingScreen />;
  if (admin.isError)
    return (
      <div className="bg-bg grid min-h-dvh place-items-center p-6 text-center">
        <p className="text-danger">{(admin.error as Error).message}</p>
      </div>
    );
  if (!admin.data)
    return (
      <div className="bg-bg grid min-h-dvh place-items-center p-6" role="alert">
        <div className="card max-w-sm p-8 text-center">
          <span className="bg-danger/10 text-danger mx-auto grid size-14 place-items-center rounded-full">
            <ShieldX className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold">{t('admin.denied.title')}</h1>
          <p className="text-muted mt-2 text-sm">{t('admin.denied.text')}</p>
          <Link to="/" className={buttonClass('primary', 'md', 'mt-6')}>
            {t('admin.toSite')}
          </Link>
        </div>
      </div>
    );
  return <Outlet />;
}
