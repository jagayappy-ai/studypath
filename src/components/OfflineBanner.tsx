import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};

/** A quiet bar at the bottom while the device has no internet connection. */
export function OfflineBanner() {
  const { t } = useTranslation();
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div
      role="status"
      className="bg-ink text-bg fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-2 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] text-sm font-medium"
    >
      <WifiOff className="size-4 shrink-0" aria-hidden />
      {t('offline.text')}
    </div>
  );
}
