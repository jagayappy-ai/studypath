import { useEffect, useState } from 'react';
import { Loader2, RotateCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buttonClass } from '@/components/ui/buttonStyles';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { cooldownLeft, startCooldown } from '@/lib/authEmails';
import { FormAlert } from './FormParts';

/**
 * "Resend email" with a 60-second wait between emails. The wait survives a
 * reload of the tab because it is keyed by the email address.
 */
export function ResendButton({
  cooldownKey,
  onResend,
  className,
}: {
  cooldownKey: string;
  onResend: () => Promise<void>;
  className?: string;
}) {
  const { t } = useTranslation();
  // Re-read the stored send time every second; the count is derived from it.
  const [, setTick] = useState(0);
  const left = cooldownLeft(cooldownKey);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<AuthErrorKey | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const resend = async () => {
    setBusy(true);
    setError(null);
    setSent(false);
    try {
      await onResend();
      startCooldown(cooldownKey);
      setSent(true);
    } catch (err) {
      const key = authErrorKey(err);
      setError(key);
      if (key === 'rateLimited') {
        startCooldown(cooldownKey);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => void resend()}
        disabled={busy || left > 0}
        aria-live="polite"
        data-testid="resend-email"
        className={buttonClass('outline', 'lg', 'w-full rounded-xl tabular-nums')}
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <RotateCw className="size-4" aria-hidden />
        )}
        {left > 0 ? t('auth.email.resendIn', { seconds: left }) : t('auth.email.resend')}
      </button>
      {sent && !error && (
        <div className="mt-3">
          <FormAlert tone="success">{t('auth.email.resent')}</FormAlert>
        </div>
      )}
      {error && (
        <div className="mt-3">
          <FormAlert tone="error">{t(`auth.errors.${error}`)}</FormAlert>
        </div>
      )}
    </div>
  );
}
