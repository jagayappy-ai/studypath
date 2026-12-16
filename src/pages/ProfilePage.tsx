import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Building2,
  Bookmark,
  Calculator,
  ChevronRight,
  GitCompareArrows,
  KeyRound,
  LogOut,
  Search,
  Trash2,
  TriangleAlert,
  UserRound,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FloatingField, PasswordField } from '@/components/auth/FloatingField';
import { FormAlert, SubmitButton } from '@/components/auth/FormParts';
import { PasswordStrength } from '@/components/auth/PasswordStrength';
import { Button } from '@/components/ui/Button';
import { Achievements } from '@/components/profile/Achievements';
import { MyMatches } from '@/components/profile/MyMatches';
import { WeeklyTasks } from '@/components/profile/WeeklyTasks';
import { useAuth } from '@/context/auth';
import { useLogout } from '@/context/logout';
import { useCollections } from '@/context/collections';
import { useUniversitiesByIds } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { useSubject } from '@/hooks/useSubject';
import {
  checkHref,
  savedSearchHref,
  useAdmissionChecks,
  useDeleteCheck,
  useDeleteSavedSearch,
  useSavedSearches,
} from '@/hooks/userQueries';
import { authErrorKey, type AuthErrorKey } from '@/lib/authErrors';
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from '@/lib/authSchemas';
import { formatDate, formatNumber } from '@/lib/format';
import { userInitials } from '@/lib/userInitials';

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
  const { user, displayName, updateName } = useAuth();
  const [result, setResult] = useState<Result | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: displayName },
    mode: 'onTouched',
  });
  const onSubmit = handleSubmit(async ({ name }) => {
    setResult(null);
    try {
      await updateName(name);
      reset({ name: name.trim() });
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
  const { updatePassword } = useAuth();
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
      await updatePassword(values.current, values.password);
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

/** A list block inside a section: rows, or a short note when it is empty. */
function ListBlock({
  title,
  icon: Icon,
  empty,
  loading,
  error,
  children,
  count,
}: {
  title: string;
  icon: typeof UserRound;
  empty: string;
  loading?: boolean;
  error?: boolean;
  count: number;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      <h3 className="text-ink flex items-center gap-2 text-sm font-bold">
        <Icon className="text-muted size-4" aria-hidden />
        {title}
        <span className="text-muted font-normal tabular-nums">({count})</span>
      </h3>
      {loading ? (
        <p className="text-muted mt-2 text-sm">{t('common.loading')}</p>
      ) : error ? (
        <p className="text-danger mt-2 text-sm">{t('collections.loadError')}</p>
      ) : count === 0 ? (
        <p className="text-muted mt-2 text-sm">{empty}</p>
      ) : (
        <ul className="border-line mt-2 divide-y divide-[var(--line)] rounded-xl border">
          {children}
        </ul>
      )}
    </div>
  );
}

function Row({
  to,
  title,
  meta,
  onRemove,
  removeLabel,
}: {
  to: string;
  title: string;
  meta?: string;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <li className="flex items-center gap-2 pl-3.5">
      <Link to={to} className="group flex min-h-12 min-w-0 flex-1 flex-col justify-center py-2">
        <span className="text-ink group-hover:text-primary truncate text-sm font-semibold">
          {title}
        </span>
        {meta && <span className="text-muted truncate text-xs">{meta}</span>}
      </Link>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        title={removeLabel}
        className="text-muted hover:text-danger grid size-11 shrink-0 place-items-center rounded-lg"
      >
        <X className="size-4" aria-hidden />
      </button>
    </li>
  );
}

function SavedLists() {
  const { t } = useTranslation();
  const { name, locale } = useLocale();
  const subject = useSubject();
  const { favorites, compare, toggleFavorite, removeCompare } = useCollections();
  const ids = [...new Set([...favorites, ...compare])];
  const unis = useUniversitiesByIds(ids);
  const byId = new Map((unis.data ?? []).map((u) => [u.id, u]));
  const searches = useSavedSearches();
  const checks = useAdmissionChecks();
  const deleteSearch = useDeleteSavedSearch();
  const deleteCheck = useDeleteCheck();
  const title = (id: string) => {
    const u = byId.get(id);
    return u ? name(u) : id;
  };
  const date = (iso: string) => formatDate(iso, locale);

  return (
    <Section icon={Bookmark} title={t('profile.listsTitle')} text={t('profile.listsText')}>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ListBlock
          title={t('nav.favorites')}
          icon={Bookmark}
          empty={t('profile.emptyFavorites')}
          count={favorites.length}
          loading={ids.length > 0 && unis.isLoading}
        >
          {favorites.map((id) => (
            <Row
              key={id}
              to={`/university/${id}`}
              title={title(id)}
              onRemove={() => toggleFavorite(id)}
              removeLabel={t('profile.remove', { name: title(id) })}
            />
          ))}
        </ListBlock>
        <ListBlock
          title={t('nav.compare')}
          icon={GitCompareArrows}
          empty={t('profile.emptyCompare')}
          count={compare.length}
          loading={ids.length > 0 && unis.isLoading}
        >
          {compare.map((id) => (
            <Row
              key={id}
              to={`/university/${id}`}
              title={title(id)}
              onRemove={() => removeCompare(id)}
              removeLabel={t('profile.remove', { name: title(id) })}
            />
          ))}
        </ListBlock>
        <ListBlock
          title={t('profile.searchesTitle')}
          icon={Search}
          empty={t('profile.emptySearches')}
          count={searches.data?.length ?? 0}
          loading={searches.isLoading}
          error={searches.isError}
        >
          {searches.data?.map((s) => {
            const extra =
              s.filters && typeof s.filters === 'object' ? Object.keys(s.filters).length : 0;
            return (
              <Row
                key={s.id}
                to={savedSearchHref(s.query, s.filters)}
                title={s.query || t('profile.allUniversities')}
                meta={[date(s.created_at), extra ? t('profile.filters', { count: extra }) : '']
                  .filter(Boolean)
                  .join(' · ')}
                onRemove={() => deleteSearch.mutate(s.id)}
                removeLabel={t('profile.remove', { name: s.query })}
              />
            );
          })}
        </ListBlock>
        <ListBlock
          title={t('profile.checksTitle')}
          icon={Calculator}
          empty={t('profile.emptyChecks')}
          count={checks.data?.length ?? 0}
          loading={checks.isLoading}
          error={checks.isError}
        >
          {checks.data?.map((c) => {
            const pair = Array.isArray(c.subjects) ? (c.subjects as string[]) : [];
            const label = pair.map(subject).join(' + ');
            return (
              <Row
                key={c.id}
                to={checkHref(c.subjects, c.score)}
                title={`${label} — ${formatNumber(c.score, locale)}`}
                meta={date(c.created_at)}
                onRemove={() => deleteCheck.mutate(c.id)}
                removeLabel={t('profile.remove', { name: label })}
              />
            );
          })}
        </ListBlock>
      </div>
    </Section>
  );
}

function DeleteAccount() {
  const { t } = useTranslation();
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AuthErrorKey | null>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onClose = () => setError(null);
    el.addEventListener('close', onClose);
    return () => el.removeEventListener('close', onClose);
  }, []);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      dialog.current?.close();
      navigate('/login', { replace: true, state: { notice: 'deleted' } });
    } catch (e) {
      setError(authErrorKey(e));
      setBusy(false);
    }
  };

  return (
    <section className="card border-danger/30 p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="bg-danger/10 text-danger grid size-10 shrink-0 place-items-center rounded-xl">
            <TriangleAlert className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-extrabold">{t('profile.deleteTitle')}</h2>
            <p className="text-muted mt-0.5 text-sm">{t('profile.deleteText')}</p>
          </div>
        </div>
        <Button
          variant="outline"
          className="text-danger hover:border-danger shrink-0"
          onClick={() => dialog.current?.showModal()}
        >
          <Trash2 className="size-4" aria-hidden />
          {t('profile.deleteButton')}
        </Button>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        aria-describedby="delete-text"
        className="bg-surface text-ink m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl p-6 shadow-2xl backdrop:bg-black/50"
      >
        <h2 id="delete-title" className="text-xl font-extrabold">
          {t('profile.deleteConfirmTitle')}
        </h2>
        <p id="delete-text" className="text-muted mt-2 text-sm leading-relaxed">
          {t('profile.deleteConfirmText')}
        </p>
        {error && (
          <div className="mt-4">
            <FormAlert tone="error">{t(`auth.errors.${error}`)}</FormAlert>
          </div>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={() => dialog.current?.close()}
            disabled={busy}
            autoFocus
          >
            {t('profile.cancel')}
          </Button>
          <Button
            className="bg-danger hover:bg-danger text-white hover:brightness-95"
            onClick={() => void confirm()}
            disabled={busy}
            aria-busy={busy}
          >
            <Trash2 className="size-4" aria-hidden />
            {busy ? t('profile.deleting') : t('profile.deleteConfirm')}
          </Button>
        </div>
      </dialog>
    </section>
  );
}

export default function ProfilePage() {
  useSeo({ page: 'profile', path: '/profile' });
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { user, displayName } = useAuth();
  const { requestLogout } = useLogout();
  const { favorites, compare } = useCollections();
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  if (!user) return null;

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
            {userInitials(displayName)}
          </span>
          <h1 className="mt-4 text-2xl font-extrabold break-words">{displayName}</h1>
          <p className="text-muted mt-1 text-sm break-all">{user.email}</p>
          {user.created_at && (
            <p className="text-muted mt-3 text-xs">
              {t('profile.memberSince', { date: formatDate(user.created_at, locale) })}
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
          <Button variant="outline" className="mt-5 w-full" onClick={requestLogout}>
            <LogOut className="size-4" aria-hidden />
            {t('nav.logout')}
          </Button>
        </div>
      </aside>
      <div className="min-w-0 space-y-6">
        <DetailsForm />
        <WeeklyTasks />
        <div id="achievements" className="scroll-mt-24">
          <Section
            icon={Award}
            title={t('achievements.sectionTitle')}
            text={t('achievements.sectionText')}
          >
            <Achievements />
          </Section>
        </div>
        <Section icon={Building2} title={t('myMatches.title')} text={t('myMatches.text')}>
          <MyMatches />
        </Section>
        <PasswordForm />
        <SavedLists />
        <DeleteAccount />
      </div>
    </div>
  );
}
