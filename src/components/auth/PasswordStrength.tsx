import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { passwordStrength } from '@/lib/authSchemas';

const LEVELS = ['weak', 'fair', 'good', 'strong'] as const;
const COLORS = ['bg-danger', 'bg-accent', 'bg-success/70', 'bg-success'];
const TEXT = ['text-danger', 'text-accent-ink', 'text-success', 'text-success'];

/** Four-step bar under the password field on sign-up. */
export function PasswordStrength({ value }: { value: string }) {
  const { t } = useTranslation();
  const score = passwordStrength(value);
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {LEVELS.map((level, i) => (
          <span
            key={level}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors duration-200',
              i < score ? COLORS[score - 1] : 'bg-surface-2',
            )}
          />
        ))}
      </div>
      <p className="text-muted mt-1.5 flex justify-between gap-2 text-xs">
        <span>{t('auth.strength.hint')}</span>
        {score > 0 && (
          <span className={cn('font-semibold', TEXT[score - 1])}>
            {t(`auth.strength.${LEVELS[score - 1]}`)}
          </span>
        )}
      </p>
    </div>
  );
}
