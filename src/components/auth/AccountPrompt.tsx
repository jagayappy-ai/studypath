import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Building2, LogIn, UserPlus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useAuth } from '@/context/auth';
import { ACCOUNT_EVENT } from '@/lib/accountPrompt';


const UNIVERSITY_LINK = /^\/university\/[^/?#]+/;

function PromptDialog({ target, onClose }: { target: string; onClose: () => void }) {
  const { t } = useTranslation();
  const first = useRef<HTMLAnchorElement>(null);
  const [pathname, search = ''] = target.split(/(?=\?)/);
  const from = { pathname, search };

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-end p-0 sm:place-items-center sm:p-6">
      <button
        type="button"
        aria-label={t('accountPrompt.close')}
        tabIndex={-1}
        className="absolute inset-0 bg-[#0c1128]/55 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-prompt-title"
        data-testid="account-prompt"
        className="bg-surface border-line relative w-full max-w-md rounded-t-2xl border p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('accountPrompt.close')}
          className="text-muted hover:text-ink absolute top-2 right-2 grid size-11 place-items-center rounded-lg"
        >
          <X className="size-5" aria-hidden />
        </button>
        <span className="bg-primary-soft text-primary grid size-12 place-items-center rounded-2xl">
          <Building2 className="size-6" aria-hidden />
        </span>
        <h2
          id="account-prompt-title"
          className="mt-4 pr-8 text-xl leading-snug font-extrabold sm:text-2xl"
        >
          {t('accountPrompt.title')}
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            ref={first}
            to="/register"
            state={{ from }}
            className={buttonClass('primary', 'lg', 'w-full rounded-xl')}
          >
            <UserPlus className="size-4" aria-hidden />
            {t('accountPrompt.register')}
          </Link>
          <Link
            to="/login"
            state={{ from }}
            className={buttonClass('outline', 'lg', 'w-full rounded-xl')}
          >
            <LogIn className="size-4" aria-hidden />
            {t('accountPrompt.login')}
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * For guests: a click on any university link (or a save button) opens
 * "register to see the full information" instead of the page.
 */
export function AccountPrompt() {
  const { status } = useAuth();
  const location = useLocation();
  const [target, setTarget] = useState<string | null>(null);
  const guest = status === 'guest';

  // Any navigation closes the dialog.
  const [path, setPath] = useState(location.pathname);
  if (path !== location.pathname) {
    setPath(location.pathname);
    setTarget(null);
  }

  useEffect(() => {
    if (!guest) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (!a) return;
      const url = new URL((a as HTMLAnchorElement).href, window.location.href);
      if (url.origin !== window.location.origin || !UNIVERSITY_LINK.test(url.pathname)) return;
      e.preventDefault();
      setTarget(url.pathname + url.search);
    };
    const onAsk = (e: Event) =>
      setTarget((e as CustomEvent<string | undefined>).detail ?? location.pathname);
    document.addEventListener('click', onClick, true);
    window.addEventListener(ACCOUNT_EVENT, onAsk);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener(ACCOUNT_EVENT, onAsk);
    };
  }, [guest, location.pathname]);

  const close = useCallback(() => setTarget(null), []);
  if (!guest || !target) return null;
  return <PromptDialog target={target} onClose={close} />;
}

/** A university's page: guests who open its address see the same dialog. */
export function UniversityGate() {
  const { status } = useAuth();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const close = useCallback(
    () => (window.history.length > 1 ? navigate(-1) : navigate('/universities')),
    [navigate],
  );
  if (status === 'authenticated') return <Outlet />;
  return (
    <div className="container-page py-10" aria-hidden={false}>
      <div className="space-y-4" aria-hidden>
        <div className="bg-surface-2 h-48 rounded-2xl sm:h-72" />
        <div className="bg-surface-2 h-8 w-2/3 rounded-lg" />
        <div className="bg-surface-2 h-4 w-1/2 rounded" />
      </div>
      <PromptDialog target={`/university/${id}${location.search}`} onClose={close} />
    </div>
  );
}
