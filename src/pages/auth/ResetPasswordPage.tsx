import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PasswordField } from '@/components/auth/FloatingField';
import { AuthHeading, FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import { resetSchema, type ResetValues } from '@/lib/authSchemas';
import { resetPassword } from '@/services/authService';

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [serverError, setServerError] = useState<AuthErrorKey | null>(
    token ? null : 'invalidToken',
  );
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

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await resetPassword(token, values.password);
      navigate('/login', { replace: true, state: { notice: 'reset' } });
    } catch (error) {
      setServerError(authErrorKey(error));
    }
  });

  return (
    <>
      <AuthHeading title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')} />
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {serverError && (
          <FormAlert tone="error">
            {t(`auth.errors.${serverError}`)}
            {serverError === 'invalidToken' && (
              <>
                {' '}
                <Link to="/forgot-password" className="font-semibold underline">
                  {t('auth.reset.again')}
                </Link>
              </>
            )}
          </FormAlert>
        )}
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
