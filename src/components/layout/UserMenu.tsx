import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  GitCompareArrows,
  LogIn,
  LogOut,
  UserPlus,
  UserRound,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useAuth } from '@/context/auth';
import { useLogout } from '@/context/logout';
import { cn } from '@/lib/cn';
import { userInitials } from '@/lib/userInitials';

const itemClass =
  'hover:bg-surface-2 focus-visible:bg-surface-2 flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium outline-none';

/** "Kirish" button for guests, avatar with a small menu for signed-in users. */
export function UserMenu() {
  const { t } = useTranslation();
  const { status, user, displayName } = useAuth();
  const { requestLogout } = useLogout();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const location = useLocation();

  const [path, setPath] = useState(location.pathname);
  if (path !== location.pathname) {
    setPath(location.pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        root.current?.querySelector<HTMLButtonElement>('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (status === 'loading') return <span className="size-11" aria-hidden />;

  if (status === 'guest' || !user)
    return (
      <div className="flex items-center gap-2">
        <Link
          to="/login"
          state={{ from: location }}
          className={buttonClass('outline', 'md', 'px-3.5 sm:px-4')}
        >
          <LogIn className="hidden size-4 sm:block" aria-hidden />
          {t('nav.login')}
        </Link>
        <span className="hidden sm:inline-flex">
          <Link
            to="/register"
            state={{ from: location }}
            className={buttonClass('primary', 'md', 'px-4')}
          >
            <UserPlus className="size-4" aria-hidden />
            {t('nav.register')}
          </Link>
        </span>
      </div>
    );

  const onLogout = () => {
    setOpen(false);
    requestLogout();
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next =
      e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t('nav.account', { name: displayName })}
        className={cn(
          'grid size-11 place-items-center rounded-full transition-shadow',
          open && 'ring-primary/25 ring-4',
        )}
      >
        <span className="bg-accent font-display grid size-9 place-items-center rounded-full text-sm font-extrabold text-[#2b1a00]">
          {userInitials(displayName)}
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={t('nav.accountMenu')}
            onKeyDown={onMenuKey}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="border-line bg-surface absolute top-[calc(100%+0.5rem)] right-0 z-50 w-64 origin-top-right rounded-2xl border p-2 shadow-[var(--shadow-lift)]"
          >
            <div className="border-line mb-1 border-b px-3 pt-2 pb-3">
              <p className="text-ink truncate text-sm font-semibold">{displayName}</p>
              <p className="text-muted truncate text-xs">{user.email}</p>
            </div>
            <Link role="menuitem" to="/profile" className={cn(itemClass, 'text-ink')}>
              <UserRound className="text-muted size-4" aria-hidden />
              {t('nav.profile')}
            </Link>
            <Link role="menuitem" to="/favorites" className={cn(itemClass, 'text-ink')}>
              <Bookmark className="text-muted size-4" aria-hidden />
              {t('nav.favorites')}
            </Link>
            <Link role="menuitem" to="/compare" className={cn(itemClass, 'text-ink')}>
              <GitCompareArrows className="text-muted size-4" aria-hidden />
              {t('nav.compare')}
            </Link>
            <Link role="menuitem" to="/tools" className={cn(itemClass, 'text-ink')}>
              <Wrench className="text-muted size-4" aria-hidden />
              {t('nav.tools')}
            </Link>
            <div className="border-line my-1 border-t" />
            <button
              role="menuitem"
              type="button"
              onClick={onLogout}
              className={cn(itemClass, 'text-danger')}
            >
              <LogOut className="size-4" aria-hidden />
              {t('nav.logout')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
