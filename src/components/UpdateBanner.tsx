import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Checks for a new version this often while the app stays open. */
const CHECK_EVERY_MS = 30 * 60 * 1000;

/**
 * Registers the service worker. When a new version takes over (after a
 * deploy), a small "new version" bar offers to reload the page.
 */
export function UpdateBanner() {
  const { t } = useTranslation();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
    const sw = navigator.serviceWorker;
    // A page that already had a worker is being taken over by a new version.
    let hadController = !!sw.controller;
    const onChange = () => {
      if (hadController) setReady(true);
      hadController = true;
    };
    sw.addEventListener('controllerchange', onChange);

    let timer: number | undefined;
    const check = (r: ServiceWorkerRegistration) => void r.update().catch(() => {});
    const onVisible = () => {
      if (document.visibilityState === 'visible')
        void sw.getRegistration().then((r) => r && check(r));
    };
    sw.register('/sw.js', { scope: '/' })
      .then((r) => {
        timer = window.setInterval(() => check(r), CHECK_EVERY_MS);
        document.addEventListener('visibilitychange', onVisible);
      })
      .catch(() => {});
    return () => {
      sw.removeEventListener('controllerchange', onChange);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, []);

  if (!ready) return null;
  return (
    <div
      role="status"
      data-testid="update-banner"
      className="border-line bg-surface fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[80] mx-auto flex max-w-md items-center gap-3 rounded-2xl border p-3 pl-4 shadow-[var(--shadow-lift)]"
    >
      <Sparkles className="text-accent size-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 text-sm">
        <span className="text-ink block font-semibold">{t('update.title')}</span>
        <span className="text-muted">{t('update.text')}</span>
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="bg-primary text-on-primary inline-flex h-11 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold"
      >
        <RefreshCw className="size-4" aria-hidden />
        {t('update.reload')}
      </button>
    </div>
  );
}
