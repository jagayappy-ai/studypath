import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, PenLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AuthErrorKey } from '@/lib/authErrors';
import { codeErrorKey, resendConfirmation, verifyCode } from '@/lib/authEmails';
import { CodeInput } from './CodeInput';
import { EmailSent } from './EmailSent';
import { FormAlert } from './FormParts';
import { ResendButton } from './ResendButton';

const linkClass =
  'text-primary inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-2 hover:underline';

/**
 * "Check your email" with the 6-digit sign-up code. A right code confirms
 * the email and signs the user in; the route guard then opens the site.
 */
export function ConfirmCode({
  email,
  text,
  onChangeEmail,
  showLogin = true,
}: {
  email: string;
  text: string;
  onChangeEmail: () => void;
  showLogin?: boolean;
}) {
  const { t } = useTranslation();
  const labelId = useId();
  const cooldownKey = `signup:${email.toLowerCase()}`;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthErrorKey | null>(null);
  const checking = useRef(false);

  const submit = async (value: string) => {
    if (checking.current) return;
    checking.current = true;
    setBusy(true);
    setError(null);
    try {
      await verifyCode(email, value, 'signup');
      // Signed in: the route guard moves on to the site.
    } catch (err) {
      setError(codeErrorKey(err, cooldownKey));
      setCode('');
      setBusy(false);
    } finally {
      checking.current = false;
    }
  };

  return (
    <EmailSent title={t('auth.checkEmail.title')} text={text} email={email}>
      <div>
        <p id={labelId} className="text-ink mb-2 text-sm font-semibold">
          {t('auth.code.label')}
        </p>
        <CodeInput
          value={code}
          onChange={(v) => {
            setCode(v);
            if (v) setError(null);
          }}
          onComplete={(v) => void submit(v)}
          labelId={labelId}
          disabled={busy}
          invalid={!!error}
        />
        {busy && (
          <p role="status" className="text-muted mt-3 flex items-center gap-2 text-sm">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {t('auth.code.checking')}
          </p>
        )}
      </div>
      {error && <FormAlert tone="error">{t(`auth.errors.${error}`)}</FormAlert>}
      <ResendButton cooldownKey={cooldownKey} onResend={() => resendConfirmation(email)} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <button type="button" onClick={onChangeEmail} className={linkClass}>
          <PenLine className="size-4" aria-hidden />
          {t('auth.checkEmail.change')}
        </button>
        {showLogin && (
          <Link to="/login" className={linkClass}>
            {t('auth.checkEmail.toLogin')}
          </Link>
        )}
      </div>
    </EmailSent>
  );
}
