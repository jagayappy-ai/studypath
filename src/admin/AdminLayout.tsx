import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Building2,
  Flag as FlagIcon,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  RefreshCw,
  Users,
  X,
  Globe,
  Route,
  Inbox,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useAuth } from '@/context/auth';
import { useLogout } from '@/context/logout';
import { cn } from '@/lib/cn';
import { closeAdminPanel, rememberAdminPath } from './panelMode';

const NAV = [
  { to: '/admin', key: 'dashboard', icon: LayoutDashboard },
  { to: '/admin/universities', key: 'universities', icon: Building2 },
  { to: '/admin/countries', key: 'countries', icon: FlagIcon },
  { to: '/admin/fields', key: 'fields', icon: Layers },
  { to: '/admin/roadmap', key: 'roadmap', icon: Route },
  { to: '/admin/reviews', key: 'reviews', icon: Inbox },
  { to: '/admin/content', key: 'content', icon: Wrench },
  { to: '/admin/users', key: 'users', icon: Users },
  { to: '/admin/sync', key: 'sync', icon: RefreshCw },
] as const;

export function AdminLayout() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { requestLogout } = useLogout();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    rememberAdminPath(location.pathname + location.search);
  }, [location.pathname, location.search]);
  const [path, setPath] = useState(location.pathname);
  if (path !== location.pathname) {
    setPath(location.pathname);
    setOpen(false);
  }

  const link = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors',
      isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-surface-2 hover:text-ink',
    );

  const nav = (
    <ul className="space-y-1">
      {NAV.map(({ to, key, icon: Icon }) => (
        <li key={to}>
          <NavLink to={to} end={to === '/admin'} className={link}>
            <Icon className="size-4" aria-hidden />
            {t(`admin.nav.${key}`)}
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="bg-bg min-h-dvh">
      <header className="border-line bg-bg/90 sticky top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <Logo />
          <span className="bg-accent-soft text-accent-ink rounded-md px-2 py-0.5 text-xs font-bold">
            {t('admin.badge')}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={closeAdminPanel}
              className="text-muted hover:text-ink inline-flex h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold"
            >
              <Globe className="size-4" aria-hidden />
              <span className="hidden md:inline">{t('admin.toSite')}</span>
              <span className="sr-only md:hidden">{t('admin.toSite')}</span>
            </button>
            <span className="text-muted hidden max-w-48 truncate text-sm xl:inline">
              {user?.email}
            </span>
            <div className="hidden shrink-0 sm:block">
              <LanguageSwitcher />
            </div>
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
            <button
              type="button"
              onClick={requestLogout}
              className="border-line bg-surface text-danger inline-flex h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold"
            >
              <LogOut className="size-4" aria-hidden />
              <span className="hidden sm:inline">{t('nav.logout')}</span>
              <span className="sr-only sm:hidden">{t('nav.logout')}</span>
            </button>
            <button
              type="button"
              className="border-line bg-surface grid size-11 place-items-center rounded-lg border lg:hidden"
              aria-expanded={open}
              aria-controls="admin-nav"
              aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? (
                <X className="size-4" aria-hidden />
              ) : (
                <Menu className="size-4" aria-hidden />
              )}
            </button>
          </div>
        </div>
        {open && (
          <nav
            id="admin-nav"
            aria-label={t('nav.primary')}
            className="border-line border-t p-3 lg:hidden"
          >
            {nav}
            <div className="mt-3 flex flex-wrap items-center gap-3 px-3 sm:hidden">
              <LanguageSwitcher full />
              <ThemeToggle />
            </div>
          </nav>
        )}
      </header>
      <div className="mx-auto flex max-w-[90rem] gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <nav aria-label={t('nav.primary')} className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24">{nav}</div>
        </nav>
        <main id="main" className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
