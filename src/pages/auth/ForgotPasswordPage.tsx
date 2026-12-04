import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { PenLine } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AuthResult } from '@/components/auth/AuthResult';
import { CodeInput } from '@/components/auth/CodeInput';
import { EmailSent } from '@/components/auth/EmailSent';
import { FloatingField, PasswordField } from '@/components/auth/FloatingField';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { ResendButton } from '@/components/auth/ResendButton';
import { buttonClass } from '@/components/ui/buttonStyles';
import { useSeo } from '@/hooks/useSeo';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import {
  CODE_LENGTH,
  codeErrorKey,
  sendPasswordReset,
  startCooldown,
  verifyCode,
} from '@/lib/authEmails';
import { forgotSchema, resetSchema, type ForgotValues, type ResetValues } from '@/lib/authSchemas';
import { supabase } from '@/lib/supabase';

const linkClass =
  'text-primary inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-2 hover:underline';

/**
 * Password reset with a 6-digit code. The answer is the same whether the
 * address has an account or not, so nobody can find out which emails exist.
 */
export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  useSeo({ page: 'forgotPassword', path: '/forgot-password' });
  const location = useLocation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [done, setDone] = useState(false);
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

  if (done)
    return (
      <AuthResult tone="success" title={t('auth.reset.doneTitle')} text={t('auth.reset.doneText')}>
        <Link to="/" className={buttonClass('primary', 'lg', 'w-full rounded-xl')}>
          {t('auth.reset.toSite')}
        </Link>
      </AuthResult>
    );

  if (sentTo)
    return (
      <ResetWithCode
        email={sentTo}
        onDone={() => setDone(true)}
        onChangeEmail={() => {
          setSentTo(null);
          window.setTimeout(() => setFocus('email'));
        }}
      />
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

/** Code from the email plus the new password, checked in one step. */
function ResetWithCode({
  email,
  onDone,
  onChangeEmail,
}: {
  email: string;
  onDone: () => void;
  onChangeEmail: () => void;
}) {
  const { t } = useTranslation();
  const labelId = useId();
  const cooldownKey = `reset:${email.toLowerCase()}`;
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<AuthErrorKey | 'codeRequired' | null>(null);
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  // A code works once: after it is accepted, a retry only saves the password.
  const [verified, setVerified] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirm: '' },
    mode: 'onTouched',
  });
  const password = useWatch({ control, name: 'password' });

  const onSubmit = handleSubmit(async ({ password }) => {
    setServerError(null);
    if (!verified) {
      if (code.length < CODE_LENGTH) {
        setCodeError('codeRequired');
        return;
      }
      try {
        await verifyCode(email, code, 'recovery');
        setVerified(true);
      } catch (error) {
        setCodeError(codeErrorKey(error, cooldownKey));
        setCode('');
        return;
      }
    }
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      onDone();
    } catch (error) {
      setServerError(authErrorKey(error));
    }
  });

  return (
    <EmailSent title={t('auth.forgot.sentTitle')} text={t('auth.forgot.sentText')} email={email}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {!verified && (
          <div>
            <p id={labelId} className="text-ink mb-2 text-sm font-semibold">
              {t('auth.code.label')}
            </p>
            <CodeInput
              value={code}
              onChange={(v) => {
                setCode(v);
                if (v) setCodeError(null);
              }}
              onComplete={() => setFocus('password')}
              labelId={labelId}
              invalid={!!codeError}
              disabled={isSubmitting}
            />
          </div>
        )}
        {codeError && (
          <FormAlert tone="error">
            {codeError === 'codeRequired' ? t('auth.code.required') : t(`auth.errors.${codeError}`)}
          </FormAlert>
        )}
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
      {!verified && (
        <ResendButton cooldownKey={cooldownKey} onResend={() => sendPasswordReset(email)} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        {!verified && (
          <button type="button" onClick={onChangeEmail} className={linkClass}>
            <PenLine className="size-4" aria-hidden />
            {t('auth.checkEmail.change')}
          </button>
        )}
        <Link to="/login" className={linkClass}>
          {t('auth.checkEmail.toLogin')}
        </Link>
      </div>
    </EmailSent>
  );
}
