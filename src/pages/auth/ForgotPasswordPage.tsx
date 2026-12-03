import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FloatingField } from '@/components/auth/FloatingField';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { forgotSchema, type ForgotValues } from '@/lib/authSchemas';
import { forgotPassword, mockResetLink } from '@/services/authService';

function BackToLogin() {
  const { t } = useTranslation();
  return (
    <Link
      to="/login"
      className="text-primary mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-2 hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {t('auth.forgot.back')}
    </Link>
  );
}

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [serverError, setServerError] = useState<AuthErrorKey | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
    mode: 'onTouched',
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setServerError(null);
    try {
      await forgotPassword(email);
      setSentTo(email);
    } catch (error) {
      setServerError(authErrorKey(error));
    }
  });

  if (sentTo) {
    const demoLink = mockResetLink();
    return (
      <div role="status">
        <span className="bg-success-soft text-success mb-5 grid size-12 place-items-center rounded-2xl">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <AuthHeading
          title={t('auth.forgot.sentTitle')}
          subtitle={t('auth.forgot.sentText', { email: sentTo })}
        />
        {demoLink && (
          <p className="border-line bg-surface-2/60 text-muted rounded-xl border border-dashed px-3.5 py-3 text-[13px]">
            {t('auth.demo.resetText')}{' '}
            <Link to={demoLink} className="text-primary font-semibold underline">
              {t('auth.demo.resetLink')}
            </Link>
          </p>
        )}
        <BackToLogin />
      </div>
    );
  }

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
      <BackToLogin />
    </>
  );
}
