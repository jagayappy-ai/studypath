import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoadingScreen } from '@/components/auth/LoadingScreen';
import { Button } from '@/components/ui/Button';
import { useAuth } from './auth';
import { LogoutContext } from './logout';

/** The loader stays at least this long, so it does not flicker. */
const MIN_LOADER_MS = 700;

/**
 * Sign-out with a confirmation dialog. After "Chiqish" a full-screen loader
 * covers the page while the session ends and the visitor is taken to
 * /welcome (or redirectTo), so no signed-in page shows in between.
 */
export function LogoutProvider({
  children,
  redirectTo = '/welcome',
}: {
  children: ReactNode;
  redirectTo?: string;
}) {
  const { t } = useTranslation();
  const { signOut, status } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [covering, setCovering] = useState(false);
  const stay = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const leaving = useRef(false);

  // Runs after the route guards have reacted to the ended session, so this
  // address wins over their redirect to /login.
  useEffect(() => {
    if (leaving.current && status === 'guest') {
      leaving.current = false;
      navigate(redirectTo, { replace: true });
    }
  }, [status, navigate, redirectTo]);

  const requestLogout = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    if (busy) return;
    setOpen(false);
    opener.current?.focus?.();
  }, [busy]);

  useEffect(() => {
    if (!open) return;
    stay.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      // Keep focus inside the dialog.
      if (e.key === 'Tab') {
        const items = [
          ...document.querySelectorAll<HTMLElement>('#logout-dialog button:not([disabled])'),
        ];
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  const confirm = async () => {
    setBusy(true);
    const started = Date.now();
    setCovering(true);
    leaving.current = true;
    await signOut().catch(() => {});
    const left = MIN_LOADER_MS - (Date.now() - started);
    if (left > 0) await new Promise((r) => setTimeout(r, left));
    setOpen(false);
    setBusy(false);
    setCovering(false);
  };

  const value = useMemo(() => ({ requestLogout }), [requestLogout]);

  return (
    <LogoutContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {open && !covering && (
          <motion.div
            className="fixed inset-0 z-[90] grid place-items-center bg-black/45 p-4 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <motion.div
              id="logout-dialog"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="logout-title"
              aria-describedby="logout-text"
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="border-line bg-surface w-full max-w-sm rounded-2xl border p-6 shadow-[var(--shadow-lift)]"
            >
              <span className="bg-danger/10 text-danger grid size-12 place-items-center rounded-full">
                <LogOut className="size-5" aria-hidden />
              </span>
              <h2 id="logout-title" className="mt-4 text-xl font-extrabold">
                {t('logout.title')}
              </h2>
              <p id="logout-text" className="text-muted mt-2 text-sm leading-relaxed">
                {t('logout.text')}
              </p>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button ref={stay} variant="outline" onClick={close} disabled={busy}>
                  {t('logout.stay')}
                </Button>
                <Button
                  variant="danger"
                  onClick={() => void confirm()}
                  disabled={busy}
                  aria-busy={busy}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <LogOut className="size-4" aria-hidden />
                  )}
                  {busy ? t('logout.leaving') : t('logout.confirm')}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {covering && (
        <div className="fixed inset-0 z-[100]" data-testid="logout-loader">
          <LoadingScreen label={t('logout.leaving')} />
        </div>
      )}
    </LogoutContext.Provider>
  );
}
