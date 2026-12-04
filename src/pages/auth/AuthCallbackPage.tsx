import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthResult, Checking } from '@/components/auth/AuthResult';
import { ResendButton } from '@/components/auth/ResendButton';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useSeo } from '@/hooks/useSeo';
import { openEmailLink, readEmailLink, resendConfirmation, setRecovering } from '@/lib/authEmails';

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/**
 * Opened from the links in StudyPath emails. Confirms the address, signs the
 * user in and opens the site. Expired or used links can be sent again.
 */
export default function AuthCallbackPage() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  useSeo({ page: 'authCallback', path: '/auth/callback' });
  const [link] = useState(() => readEmailLink(location));
  const [step, setStep] = useState<'checking' | 'signedIn' | 'invalid'>('checking');
  const [email, setEmail] = useState('');
  const emailId = useId();
  const announced = useRef(false);

  useEffect(() => {
    let alive = true;
    openEmailLink(link)
      .then(() => {
        if (!alive) return;
        if (link.type === 'recovery') {
          setRecovering(true);
          navigate('/reset-password', { replace: true });
        } else setStep('signedIn');
      })
      .catch(() => alive && setStep('invalid'));
    return () => {
      alive = false;
    };
  }, [link, navigate]);

  // Go on once the app knows about the new session, so the route guard
  // does not send the user to the welcome page first.
  useEffect(() => {
    if (step !== 'signedIn' || status !== 'authenticated' || announced.current) return;
    announced.current = true;
    notify(link.type === 'email_change' ? t('auth.link.emailChanged') : t('auth.link.confirmed'));
    navigate('/', { replace: true });
  }, [step, status, link.type, navigate, notify, t]);

  if (step !== 'invalid') return <Checking label={t('auth.link.checking')} />;

  return (
    <AuthResult tone="error" title={t('auth.link.invalidTitle')} text={t('auth.link.invalidText')}>
      {status === 'authenticated' ? (
        <Link to="/" className={buttonClass('primary', 'lg', 'w-full rounded-xl')}>
          {t('auth.reset.toSite')}
        </Link>
      ) : (
        <>
          <div>
            <label htmlFor={emailId} className="text-ink mb-1.5 block text-sm font-semibold">
              {t('auth.link.resendLabel')}
            </label>
            <input
              id={emailId}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
            />
          </div>
          {looksLikeEmail(email) && (
            <ResendButton
              cooldownKey={`signup:${email.trim().toLowerCase()}`}
              onResend={() => resendConfirmation(email)}
            />
          )}
          <p className="text-center text-sm">
            <Link
              to="/login"
              className="text-primary inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline"
            >
              {t('auth.checkEmail.toLogin')}
            </Link>
          </p>
        </>
      )}
    </AuthResult>
  );
}
