import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, GitCompareArrows, Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/auth';
import { useCollections } from '@/context/collections';
import { cn } from '@/lib/cn';
import { HeaderSearch } from './HeaderSearch';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

const NAV = [
  { to: '/universities', key: 'nav.foreign' },
  { to: '/uzbekistan', key: 'nav.local' },
  { to: '/search', key: 'nav.search' },
  { to: '/checker', key: 'nav.checker' },
  { to: '/about', key: 'nav.about' },
] as const;

function Counter({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="bg-accent grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold text-[#2b1a00] tabular-nums">
      {n}
    </span>
  );
}

export function Header() {
  const { t } = useTranslation();
  const { favorites, compare } = useCollections();
  const signedIn = useAuth().status === 'authenticated';
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const [path, setPath] = useState(location.pathname);
  if (path !== location.pathname) {
    setPath(location.pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative rounded-md px-2.5 py-2 text-[15px] font-medium whitespace-nowrap transition-colors',
      isActive
        ? 'text-ink after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-accent'
        : 'text-muted hover:text-ink',
    );

  const iconLink = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors',
      isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-surface-2 hover:text-ink',
    );

  return (
    <header className="border-line bg-bg/90 supports-[backdrop-filter]:bg-bg/80 sticky top-0 z-40 border-b pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <a
        href="#main"
        className="focus:bg-primary focus:text-on-primary sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2"
      >
        {t('nav.skipToContent')}
      </a>
      <div className="container-page flex h-16 items-center gap-4">
        <Logo />
        {
          <nav aria-label={t('nav.primary')} className="ml-2 hidden xl:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} className={linkClass}>
                    {t(item.key)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        }
        <div className="ml-auto flex items-center gap-2">
          <div className={signedIn ? undefined : 'hidden sm:block'}>
            <HeaderSearch />
          </div>
          {signedIn && (
            <div className="hidden items-center gap-1 md:flex">
              <NavLink to="/compare" className={iconLink}>
                <GitCompareArrows className="size-4" aria-hidden />
                <span className="hidden 2xl:inline">{t('nav.compare')}</span>
                <span className="sr-only 2xl:hidden">{t('nav.compare')}</span>
                <Counter n={compare.length} />
              </NavLink>
              <NavLink to="/favorites" className={iconLink}>
                <Bookmark className="size-4" aria-hidden />
                <span className="hidden 2xl:inline">{t('nav.favorites')}</span>
                <span className="sr-only 2xl:hidden">{t('nav.favorites')}</span>
                <Counter n={favorites.length} />
              </NavLink>
            </div>
          )}
          <div className="hidden shrink-0 sm:block">
            <LanguageSwitcher />
          </div>
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <UserMenu />
          <button
            type="button"
            className="border-line bg-surface grid size-11 place-items-center rounded-lg border xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            aria-label={t('nav.primary')}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="border-line bg-bg absolute inset-x-0 top-full h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain border-t pb-[env(safe-area-inset-bottom)] xl:hidden"
          >
            <ul className="container-page flex flex-col gap-1 py-6">
              {(signedIn
                ? [
                    { to: '/', key: 'nav.home' } as const,
                    ...NAV,
                    { to: '/compare', key: 'nav.compare' } as const,
                    { to: '/favorites', key: 'nav.favorites' } as const,
                    { to: '/profile', key: 'nav.profile' } as const,
                  ]
                : [
                    { to: '/', key: 'nav.home' } as const,
                    ...NAV,
                    { to: '/login', key: 'nav.login' } as const,
                    { to: '/register', key: 'nav.register' } as const,
                  ]
              ).map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      cn(
                        'font-display flex min-h-12 items-center justify-between rounded-lg px-3 py-3 text-xl font-bold',
                        isActive ? 'bg-primary-soft text-primary' : 'text-ink',
                      )
                    }
                  >
                    {t(item.key)}
                    {item.to === '/compare' && <Counter n={compare.length} />}
                    {item.to === '/favorites' && <Counter n={favorites.length} />}
                  </NavLink>
                </li>
              ))}
              <li className="mt-6 flex items-center gap-3 px-3 sm:hidden">
                <LanguageSwitcher />
                <ThemeToggle />
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
