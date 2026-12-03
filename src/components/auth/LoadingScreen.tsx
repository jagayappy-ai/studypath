import { useTranslation } from 'react-i18next';

/** Shown for a moment while the saved session is read (or while signing out). */
export function LoadingScreen({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className="bg-bg grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-5">
        <svg viewBox="0 0 32 32" className="size-12" aria-hidden>
          <rect width="32" height="32" rx="8" className="fill-primary" />
          <path
            d="M9.5 23.5H16.5A4 4 0 0 0 16.5 15.5H15.5A4 4 0 0 1 15.5 7.5H19"
            fill="none"
            className="stroke-on-primary"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="23.5" cy="7.5" r="2.6" fill="var(--accent)" />
        </svg>
        <span className="bg-surface-2 relative h-1 w-28 overflow-hidden rounded-full">
          <span className="bg-primary absolute inset-y-0 left-0 w-1/3 animate-[loading_1.1s_ease-in-out_infinite] rounded-full" />
        </span>
        {label ? (
          <span className="text-muted text-sm font-medium">{label}</span>
        ) : (
          <span className="sr-only">{t('common.loading')}</span>
        )}
      </div>
    </div>
  );
}
