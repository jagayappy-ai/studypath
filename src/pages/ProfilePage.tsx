import { useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronRight,
  GitCompareArrows,
  KeyRound,
  LogOut,
  UserRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FloatingField, PasswordField } from '@/components/auth/FloatingField';
import { FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/auth';
import { useCollections } from '@/context/collections';
import { useLocale } from '@/hooks/useLocale';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from '@/lib/authSchemas';
import { formatDate } from '@/lib/format';
import { userInitials } from '@/lib/userInitials';
import { changePassword, isMockAuth } from '@/services/authService';

type Result =
  { tone: 'success'; key: 'saved' | 'passwordChanged' } | { tone: 'error'; key: AuthErrorKey };

function ResultAlert({ result }: { result: Result | null }) {
  const { t } = useTranslation();
  if (!result) return null;
  return (
    <FormAlert tone={result.tone}>
      {result.tone === 'success' ? t(`profile.${result.key}`) : t(`auth.errors.${result.key}`)}
    </FormAlert>
  );
}

function Section({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: typeof UserRound;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-7">
      <div className="mb-6 flex items-start gap-3">
        <span className="bg-primary-soft text-primary grid size-10 shrink-0 place-items-center rounded-xl">
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-lg font-extrabold">{title}</h2>
          <p className="text-muted mt-0.5 text-sm">{text}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function DetailsForm() {
  const { t } = useTranslation();
  const { user, updateProfile } = useAuth();
  const [result, setResult] = useState<Result | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '' },
    mode: 'onTouched',
  });
  const onSubmit = handleSubmit(async ({ name }) => {
    setResult(null);
    try {
      const next = await updateProfile(name);
      reset({ name: next.name });
      setResult({ tone: 'success', key: 'saved' });
    } catch (error) {
      setResult({ tone: 'error', key: authErrorKey(error) });
    }
  });
  return (
    <Section icon={UserRound} title={t('profile.detailsTitle')} text={t('profile.detailsText')}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <ResultAlert result={result} />
        <FloatingField
          label={t('auth.fields.name')}
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <FloatingField
          label={t('auth.fields.email')}
          type="email"
          value={user?.email ?? ''}
          readOnly
          aria-readonly
          className="opacity-80"
        />
        <div className="flex justify-end">
          <SubmitButton
            loading={isSubmitting}
            loadingText={t('profile.saving')}
            className="sm:w-auto sm:min-w-40"
          >
            {t('profile.save')}
          </SubmitButton>
        </div>
      </form>
    </Section>
  );
}

function PasswordForm() {
  const { t } = useTranslation();
  const [result, setResult] = useState<Result | null>(null);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: '', password: '', confirm: '' },
    mode: 'onTouched',
  });
  const password = useWatch({ control, name: 'password' });
  const onSubmit = handleSubmit(async (values) => {
    setResult(null);
    try {
      await changePassword(values.current, values.password);
      reset();
      setResult({ tone: 'success', key: 'passwordChanged' });
    } catch (error) {
      setResult({ tone: 'error', key: authErrorKey(error) });
    }
  });
  return (
    <Section icon={KeyRound} title={t('profile.passwordTitle')} text={t('profile.passwordText')}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <ResultAlert result={result} />
        <PasswordField
          label={t('auth.fields.currentPassword')}
          autoComplete="current-password"
          error={errors.current?.message}
          {...register('current')}
        />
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
        <div className="flex justify-end">
          <SubmitButton
            loading={isSubmitting}
            loadingText={t('profile.saving')}
            className="sm:w-auto sm:min-w-40"
          >
            {t('profile.changePassword')}
          </SubmitButton>
        </div>
      </form>
    </Section>
  );
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { user, logout } = useAuth();
  const { favorites, compare } = useCollections();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  if (!user) return null;

  const onLogout = async () => {
    setLeaving(true);
    await logout().catch(() => {});
    navigate('/login', { replace: true, state: { notice: 'loggedOut' } });
  };

  const links = [
    { to: '/favorites', icon: Bookmark, label: t('nav.favorites'), count: favorites.length },
    { to: '/compare', icon: GitCompareArrows, label: t('nav.compare'), count: compare.length },
  ];

  return (
    <div className="container-page grid gap-6 py-10 sm:py-12 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-start">
      <aside className="card overflow-hidden lg:sticky lg:top-24">
        <div className="bg-primary h-20" aria-hidden />
        <div className="-mt-10 px-5 pb-6 sm:px-6">
          <span className="border-surface bg-accent font-display grid size-20 place-items-center rounded-2xl border-4 text-2xl font-extrabold text-[#2b1a00]">
            {userInitials(user.name)}
          </span>
          <h1 className="mt-4 text-2xl font-extrabold break-words">{user.name}</h1>
          <p className="text-muted mt-1 text-sm break-all">{user.email}</p>
          {user.createdAt && (
            <p className="text-muted mt-3 text-xs">
              {t('profile.memberSince', { date: formatDate(user.createdAt, locale) })}
            </p>
          )}
          <ul className="border-line mt-5 divide-y divide-[var(--line)] border-y">
            {links.map(({ to, icon: Icon, label, count }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="text-ink hover:text-primary flex min-h-12 items-center gap-3 text-sm font-medium"
                >
                  <Icon className="text-muted size-4" aria-hidden />
                  <span className="flex-1">{label}</span>
                  <span className="text-muted tabular-nums">{count}</span>
                  <ChevronRight className="text-muted size-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-muted mt-3 text-xs leading-relaxed">{t('profile.syncNote')}</p>
          <Button
            variant="outline"
            className="mt-5 w-full"
            onClick={() => void onLogout()}
            disabled={leaving}
          >
            <LogOut className="size-4" aria-hidden />
            {t('nav.logout')}
          </Button>
          {isMockAuth && <p className="text-muted mt-4 text-xs">{t('auth.demo.profile')}</p>}
        </div>
      </aside>
      <div className="min-w-0 space-y-6">
        <DetailsForm />
        <PasswordForm />
      </div>
    </div>
  );
}
