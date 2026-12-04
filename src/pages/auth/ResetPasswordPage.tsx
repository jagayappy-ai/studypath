import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthResult, Checking } from '@/components/auth/AuthResult';
import { PasswordField } from '@/components/auth/FloatingField';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useAuth } from '@/context/auth';
import { useSeo } from '@/hooks/useSeo';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { isRecovering, openEmailLink, readEmailLink, setRecovering } from '@/lib/authEmails';
import { resetSchema, type ResetValues } from '@/lib/authSchemas';
import { supabase } from '@/lib/supabase';

type Step = 'checking' | 'form' | 'invalid' | 'done';

/**
 * Opened from the password reset email. The link signs the user in for this
 * one purpose; after a new password is saved they stay signed in.
 */
export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const location = useLocation();
  useSeo({ page: 'resetPassword', path: '/reset-password' });
  const [link] = useState(() => readEmailLink(location));
  const hasLink = !!(link.tokenHash || link.code || link.failed);
  const [step, setStep] = useState<Step>(hasLink ? 'checking' : 'form');
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);

  useEffect(() => {
    if (!hasLink) return;
    let alive = true;
    openEmailLink({ ...link, type: link.type ?? 'recovery' })
      .then(() => {
        setRecovering(true);
        // The token is used up: take it out of the address bar.
        window.history.replaceState(null, '', '/reset-password');
        if (alive) setStep('form');
      })
      .catch(() => alive && setStep('invalid'));
    return () => {
      alive = false;
    };
  }, [hasLink, link]);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirm: '' },
    mode: 'onTouched',
  });
  const password = useWatch({ control, name: 'password' });

  const onSubmit = handleSubmit(async ({ password }) => {
    setServerError(null);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setRecovering(false);
      setStep('done');
    } catch (error) {
      setServerError(authErrorKey(error));
    }
  });

  // Without a link, the form is only for a tab that just opened a valid one.
  const shown: Step =
    step === 'form' && !hasLink && !(isRecovering() && status === 'authenticated')
      ? status === 'loading'
        ? 'checking'
        : 'invalid'
      : step;

  if (shown === 'checking') return <Checking label={t('auth.reset.checking')} />;

  if (shown === 'invalid')
    return (
      <AuthResult
        tone="error"
        title={t('auth.link.invalidTitle')}
        text={t('auth.reset.invalidText')}
      >
        <Link to="/forgot-password" className={buttonClass('primary', 'lg', 'w-full rounded-xl')}>
          {t('auth.reset.requestNew')}
        </Link>
        <p className="text-center text-sm">
          <Link
            to="/login"
            className="text-primary inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline"
          >
            {t('auth.checkEmail.toLogin')}
          </Link>
        </p>
      </AuthResult>
    );

  if (shown === 'done')
    return (
      <AuthResult tone="success" title={t('auth.reset.doneTitle')} text={t('auth.reset.doneText')}>
        <Link to="/" className={buttonClass('primary', 'lg', 'w-full rounded-xl')}>
          {t('auth.reset.toSite')}
        </Link>
      </AuthResult>
    );

  return (
    <>
      <AuthHeading title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')} />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {serverError && <FormAlert tone="error">{t(`auth.errors.${serverError}`)}</FormAlert>}
        <div>
          <PasswordField
            label={t('auth.fields.newPassword')}
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <PasswordStrength value={password} />
        </div>
        <PasswordField
          label={t('auth.fields.confirm')}
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <SubmitButton loading={isSubmitting} loadingText={t('auth.reset.loading')}>
          {t('auth.reset.submit')}
        </SubmitButton>
      </form>
    </>
  );
}
