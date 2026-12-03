import { FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DEMO_ACCOUNT, isMockAuth } from '@/services/authService';

/** Shown only while no backend is connected. */
export function DemoNote({ onUse }: { onUse?: (email: string, password: string) => void }) {
  const { t } = useTranslation();
  if (!isMockAuth) return null;
  return (
    <div className="border-line bg-surface-2/60 text-muted mb-6 rounded-xl border border-dashed px-3.5 py-3 text-[13px] leading-relaxed">
      <p className="text-ink flex items-center gap-2 font-semibold">
        <FlaskConical className="text-accent-ink size-4" aria-hidden />
        {t('auth.demo.title')}
      </p>
      <p className="mt-1">{t('auth.demo.text')}</p>
      {onUse && (
        <button
          type="button"
          onClick={() => onUse(DEMO_ACCOUNT.email, DEMO_ACCOUNT.password)}
          className="text-primary mt-1 inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline"
        >
          {t('auth.demo.fill', { email: DEMO_ACCOUNT.email })}
        </button>
      )}
    </div>
  );
}
