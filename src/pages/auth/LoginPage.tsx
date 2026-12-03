import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthCheckbox } from '@/components/auth/AuthCheckbox';
import { FloatingField, PasswordField } from '@/components/auth/FloatingField';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { useAuth } from '@/context/auth';
import { useSeo } from '@/hooks/useSeo';
import { supabaseConfigured } from '@/lib/supabase';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { loginSchema, type LoginValues } from '@/lib/authSchemas';

type Notice = 'deleted';

export default function LoginPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const location = useLocation();
  useSeo({ page: 'login', path: '/login' });
  const notice = (location.state as { notice?: Notice } | null)?.notice;
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await signIn(values);
      // The route guard sends the user on once the session is set.
    } catch (error) {
      const key = authErrorKey(error);
      setServerError(key);
      if (key === 'invalidCredentials') setFocus('password');
    }
  });

  return (
    <>
      <AuthHeading title={t('auth.login.title')} subtitle={t('auth.login.subtitle')} />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {!supabaseConfigured && (
          <FormAlert tone="error">{t('auth.errors.notConfigured')}</FormAlert>
        )}
        {serverError && <FormAlert tone="error">{t(`auth.errors.${serverError}`)}</FormAlert>}
        {!serverError && notice && (
          <FormAlert tone="success">{t(`auth.notice.${notice}`)}</FormAlert>
        )}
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
        <PasswordField
          label={t('auth.fields.password')}
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <AuthCheckbox label={t('auth.login.remember')} {...register('remember')} />
        <SubmitButton loading={isSubmitting} loadingText={t('auth.login.loading')}>
          {t('auth.login.submit')}
        </SubmitButton>
      </form>
      <p className="text-muted mt-7 text-center text-sm">
        {t('auth.login.noAccount')}{' '}
        <Link
          to="/register"
          state={location.state}
          className="text-primary font-semibold underline-offset-2 hover:underline"
        >
          {t('auth.login.create')}
        </Link>
      </p>
    </>
  );
}
