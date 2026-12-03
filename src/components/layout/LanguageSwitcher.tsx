import { useTranslation } from 'react-i18next';
import { LOCALES } from '@/i18n';
import { cn } from '@/lib/cn';

/** Segmented UZ / RU / EN control. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t('language.label')}
      className={cn('border-line bg-surface inline-flex rounded-lg border p-0.5', className)}
    >
      {LOCALES.map((lng) => {
        const active = i18n.language === lng;
        return (
          <button
            key={lng}
            type="button"
            lang={lng}
            aria-pressed={active}
            onClick={() => void i18n.changeLanguage(lng)}
            className={cn(
              'h-11 min-w-11 rounded-md px-2.5 text-xs font-bold tracking-wide uppercase transition-colors',
              active ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink',
            )}
          >
            {lng}
          </button>
        );
      })}
    </div>
  );
}
