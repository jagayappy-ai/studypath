import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { PenLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmailSent } from '@/components/auth/EmailSent';
import { FloatingField } from '@/components/auth/FloatingField';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { ResendButton } from '@/components/auth/ResendButton';
import { useSeo } from '@/hooks/useSeo';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { sendPasswordReset, startCooldown } from '@/lib/authEmails';
import { forgotSchema, type ForgotValues } from '@/lib/authSchemas';

const linkClass =
  'text-primary inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-2 hover:underline';

/**
 * Asks for a password reset email. The answer is the same whether the
 * address has an account or not, so nobody can find out which emails exist.
 */
export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  useSeo({ page: 'forgotPassword', path: '/forgot-password' });
  const location = useLocation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: (location.state as { email?: string } | null)?.email ?? '' },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setServerError(null);
    try {
      await sendPasswordReset(email);
    } catch (error) {
      const key = authErrorKey(error);
      // Only problems on our side are shown; anything about the address
      // itself would tell whether it has an account.
      if (key === 'network' || key === 'rateLimited' || key === 'notConfigured') {
        setServerError(key);
        return;
      }
    }
    startCooldown(`reset:${email.trim().toLowerCase()}`);
    setSentTo(email.trim());
  });

  if (sentTo)
    return (
      <EmailSent title={t('auth.forgot.sentTitle')} text={t('auth.forgot.sentText')} email={sentTo}>
        <ResendButton
          cooldownKey={`reset:${sentTo.toLowerCase()}`}
          onResend={() => sendPasswordReset(sentTo)}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              window.setTimeout(() => setFocus('email'));
            }}
            className={linkClass}
          >
            <PenLine className="size-4" aria-hidden />
            {t('auth.checkEmail.change')}
          </button>
          <Link to="/login" className={linkClass}>
            {t('auth.checkEmail.toLogin')}
          </Link>
        </div>
      </EmailSent>
    );

  return (
    <>
      <AuthHeading title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')} />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {serverError && <FormAlert tone="error">{t(`auth.errors.${serverError}`)}</FormAlert>}
        <FloatingField
          label={t('auth.fields.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.email?.message}
          {...register('email')}
        />
        <SubmitButton loading={isSubmitting} loadingText={t('auth.forgot.loading')}>
          {t('auth.forgot.submit')}
        </SubmitButton>
      </form>
      <p className="text-muted mt-7 text-center text-sm">
        {t('auth.forgot.remembered')}{' '}
        <Link to="/login" className="text-primary font-semibold underline-offset-2 hover:underline">
          {t('auth.register.login')}
        </Link>
      </p>
    </>
  );
}
