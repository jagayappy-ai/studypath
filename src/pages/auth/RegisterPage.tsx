import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { Loader2, MailWarning } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';
import { AuthCheckbox } from '@/components/auth/AuthCheckbox';
import { FieldError, FloatingField, PasswordField } from '@/components/auth/FloatingField';
import { ConfirmCode } from '@/components/auth/ConfirmCode';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { useAuth } from '@/context/auth';
import { useSeo } from '@/hooks/useSeo';
import { supabaseConfigured } from '@/lib/supabase';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { emailStatus, resendConfirmation, startCooldown } from '@/lib/authEmails';
import { registerSchema, type RegisterValues } from '@/lib/authSchemas';

export default function RegisterPage() {
  const { t } = useTranslation();
  const { signUp } = useAuth();
  const location = useLocation();
  useSeo({ page: 'register', path: '/register' });
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  // Address the confirmation email went to; the form is hidden meanwhile.
  const [sentTo, setSentTo] = useState<string | null>(null);
  // The email already has an account (checked when the field is left).
  const [existing, setExisting] = useState<{
    email: string;
    confirmed: boolean;
  } | null>(null);
  const [sending, setSending] = useState(false);
  // The email to check, set when the field is left.
  const [checkFor, setCheckFor] = useState('');
  const {
    register,
    handleSubmit,
    control,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirm: '', terms: false },
    mode: 'onTouched',
  });
  const password = useWatch({ control, name: 'password' });
  const emailValue = useWatch({ control, name: 'email' });
  const shownExisting =
    existing && existing.email.toLowerCase() === emailValue.trim().toLowerCase() ? existing : null;

  // Leaving the email field: a short pause, then ask whether it is taken.
  useEffect(() => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(checkFor)) return;
    let alive = true;
    const timer = window.setTimeout(async () => {
      const status = await emailStatus(checkFor);
      if (alive && (status === 'confirmed' || status === 'unconfirmed'))
        setExisting({ email: checkFor, confirmed: status === 'confirmed' });
    }, 300);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [checkFor]);

  // Not confirmed yet: send a new code and open the code screen.
  const sendNewCode = async (email: string) => {
    setSending(true);
    setServerError(null);
    try {
      await resendConfirmation(email);
      startCooldown(`signup:${email.toLowerCase()}`);
      setSentTo(email);
    } catch (error) {
      const key = authErrorKey(error);
      // A code sent less than a minute ago still works.
      if (key === 'rateLimited') setSentTo(email);
      else setServerError(key);
    } finally {
      setSending(false);
    }
  };

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setServerError(null);
    try {
      const { confirmEmail } = await signUp({ fullName: name, email, password });
      // Without email confirmation the route guard opens the site at once.
      if (confirmEmail) setSentTo(email.trim());
    } catch (error) {
      const key = authErrorKey(error);
      if (key === 'emailTaken' || key === 'emailUnconfirmed') {
        setExisting({ email: email.trim(), confirmed: key === 'emailTaken' });
        setFocus('email');
        return;
      }
      setServerError(key);
      if (key === 'disposableEmail' || key === 'emailInvalid' || key === 'emailNoDomain')
        setFocus('email');
    }
  });

  if (sentTo)
    return (
      <ConfirmCode
        email={sentTo}
        text={t('auth.checkEmail.text')}
        onChangeEmail={() => {
          setSentTo(null);
          window.setTimeout(() => setFocus('email'));
        }}
      />
    );

  return (
    <>
      <AuthHeading title={t('auth.register.title')} subtitle={t('auth.register.subtitle')} />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {!supabaseConfigured && (
          <FormAlert tone="error">{t('auth.errors.notConfigured')}</FormAlert>
        )}
        {serverError && (
          <FormAlert tone="error">
            {t(`auth.errors.${serverError}`)}
            {serverError === 'emailTaken' && (
              <>
                {' '}
                <Link to="/login" state={location.state} className="font-semibold underline">
                  {t('auth.register.loginInstead')}
                </Link>
              </>
            )}
          </FormAlert>
        )}
        <FloatingField
          label={t('auth.fields.name')}
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <FloatingField
          label={t('auth.fields.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.email?.message}
          {...register('email', { onBlur: (e) => setCheckFor(e.target.value.trim()) })}
        />
        {shownExisting && (
          <div
            role="alert"
            data-testid="email-exists"
            className="border-accent/40 bg-accent-soft text-ink -mt-2 rounded-xl border px-3.5 py-3 text-sm"
          >
            <p className="flex items-start gap-2 font-semibold">
              <MailWarning className="text-accent-ink mt-0.5 size-4 shrink-0" aria-hidden />
              {shownExisting.confirmed
                ? t('auth.register.exists')
                : t('auth.register.existsUnconfirmed')}
            </p>
            <div className="mt-1 flex flex-wrap gap-x-5 pl-6">
              {shownExisting.confirmed ? (
                <>
                  <Link
                    to="/login"
                    state={{ ...(location.state as object | null), email: shownExisting.email }}
                    className="text-primary inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline"
                  >
                    {t('auth.register.login')}
                  </Link>
                  <Link
                    to="/forgot-password"
                    state={{ email: shownExisting.email }}
                    className="text-primary inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline"
                  >
                    {t('auth.login.forgot')}
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void sendNewCode(shownExisting.email)}
                  className="text-primary inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-2 hover:underline disabled:opacity-60"
                >
                  {sending && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {t('auth.register.sendCode')}
                </button>
              )}
            </div>
          </div>
        )}
        <div>
          <PasswordField
            label={t('auth.fields.password')}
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
        <div>
          <AuthCheckbox
            aria-invalid={errors.terms ? true : undefined}
            aria-describedby={errors.terms ? 'terms-error' : undefined}
            label={
              <Trans
                i18nKey="auth.register.terms"
                components={{
                  terms: (
                    <Link
                      to="/terms"
                      target="_blank"
                      className="text-primary font-semibold underline-offset-2 hover:underline"
                    />
                  ),
                  privacy: (
                    <Link
                      to="/privacy"
                      target="_blank"
                      className="text-primary font-semibold underline-offset-2 hover:underline"
                    />
                  ),
                }}
              />
            }
            {...register('terms')}
          />
          <FieldError id="terms-error" code={errors.terms?.message} />
        </div>
        <SubmitButton loading={isSubmitting} loadingText={t('auth.register.loading')}>
          {t('auth.register.submit')}
        </SubmitButton>
      </form>
      <p className="text-muted mt-7 text-center text-sm">
        {t('auth.register.haveAccount')}{' '}
        <Link
          to="/login"
          state={location.state}
          className="text-primary font-semibold underline-offset-2 hover:underline"
        >
          {t('auth.register.login')}
        </Link>
      </p>
    </>
  );
}
