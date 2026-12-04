import { useState } from 'react';
import { PenLine } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { AuthCheckbox } from '@/components/auth/AuthCheckbox';
import { FieldError, FloatingField, PasswordField } from '@/components/auth/FloatingField';
import { EmailSent } from '@/components/auth/EmailSent';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { ResendButton } from '@/components/auth/ResendButton';
import { useAuth } from '@/context/auth';
import { useSeo } from '@/hooks/useSeo';
import { supabaseConfigured } from '@/lib/supabase';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { resendConfirmation } from '@/lib/authEmails';
import { registerSchema, type RegisterValues } from '@/lib/authSchemas';

export default function RegisterPage() {
  const { t } = useTranslation();
  const { signUp } = useAuth();
  const location = useLocation();
  useSeo({ page: 'register', path: '/register' });
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  // Address the confirmation email went to; the form is hidden meanwhile.
  const [sentTo, setSentTo] = useState<string | null>(null);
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

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setServerError(null);
    try {
      const { confirmEmail } = await signUp({ fullName: name, email, password });
      // Without email confirmation the route guard opens the site at once.
      if (confirmEmail) setSentTo(email.trim());
    } catch (error) {
      const key = authErrorKey(error);
      setServerError(key);
      if (key === 'emailTaken' || key === 'disposableEmail' || key === 'emailInvalid')
        setFocus('email');
    }
  });

  if (sentTo)
    return (
      <EmailSent title={t('auth.checkEmail.title')} text={t('auth.checkEmail.text')} email={sentTo}>
        <ResendButton
          cooldownKey={`signup:${sentTo.toLowerCase()}`}
          onResend={() => resendConfirmation(sentTo)}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              window.setTimeout(() => setFocus('email'));
            }}
            className="text-primary inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-2 hover:underline"
          >
            <PenLine className="size-4" aria-hidden />
            {t('auth.checkEmail.change')}
          </button>
          <Link
            to="/login"
            className="text-primary inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline"
          >
            {t('auth.checkEmail.toLogin')}
          </Link>
        </div>
      </EmailSent>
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
          {...register('email')}
        />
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
