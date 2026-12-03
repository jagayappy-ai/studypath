import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { FloatingField, PasswordField } from '@/components/auth/FloatingField';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useAuth } from '@/context/auth';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { loginSchema, type LoginValues } from '@/lib/authSchemas';
import { DENIED_KEY } from '../AdminGate';

export default function LoginPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  const [denied] = useState(() => sessionStorage.getItem(DENIED_KEY) === '1');
  useEffect(() => {
    sessionStorage.removeItem(DENIED_KEY);
    document.title = `${t('admin.login.title')} - StudyPath Admin`;
  }, [t]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await signIn({ ...values, remember: true });
    } catch (error) {
      setServerError(authErrorKey(error));
    }
  });

  return (
    <div className="bg-bg flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)] sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <main id="main" className="grid flex-1 place-items-center px-4 py-10">
        <div className="card w-full max-w-md p-6 sm:p-8">
          <span className="bg-accent-soft text-accent-ink mb-4 inline-block rounded-md px-2 py-0.5 text-xs font-bold">
            {t('admin.badge')}
          </span>
          <AuthHeading title={t('admin.login.title')} subtitle={t('admin.login.subtitle')} />
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            {denied && !serverError && (
              <FormAlert tone="error">
                <strong className="block">{t('admin.denied.title')}</strong>
                {t('admin.denied.text')}
              </FormAlert>
            )}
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
            <PasswordField
              label={t('auth.fields.password')}
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />
            <SubmitButton loading={isSubmitting} loadingText={t('auth.login.loading')}>
              {t('auth.login.submit')}
            </SubmitButton>
          </form>
        </div>
      </main>
    </div>
  );
}
