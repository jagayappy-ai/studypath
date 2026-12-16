import { useState, type CSSProperties } from 'react';
import { ReportButton } from '@/components/tools/ReportButton';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, GraduationCap, Send, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Flag } from '@/components/ui/Flag';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { cn } from '@/lib/cn';
import { REGIONS, REGION_NAMES } from '@/lib/regions';
import { supabase } from '@/lib/supabase';

const must = <T,>(r: { data: T; error: unknown }) => {
  if (r.error) throw r.error;
  return r.data;
};

function RequestForm({ mentorId }: { mentorId: string }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const [message, setMessage] = useState('');
  const [over16, setOver16] = useState(false);
  return (
    <form
      className="mt-3 grid gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase
          .from('mentor_requests')
          .insert({ mentor_id: mentorId, message: message.trim(), over16 });
        if (error) return notify(t('tools.saveFailed'));
        notify(t('tools.mentors.sent'));
        await client.invalidateQueries({ queryKey: ['my-mentor-requests'] });
      }}
    >
      <label className="text-sm font-semibold">
        {t('tools.mentors.message')}
        <textarea
          required
          minLength={10}
          maxLength={500}
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="input mt-1.5 h-auto py-2"
        />
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          required
          checked={over16}
          onChange={(e) => setOver16(e.target.checked)}
          className="accent-primary size-4"
        />
        {t('tools.people.over16')}
      </label>
      <Button type="submit" size="sm" className="justify-self-start">
        <Send className="size-4" aria-hidden />
        {t('tools.mentors.send')}
      </Button>
    </form>
  );
}

function ApplyForm() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const [f, setF] = useState({
    first_name: '',
    region: REGION_NAMES[0],
    country_code: '',
    university_name: '',
    telegram: '',
    about: '',
    over16: false,
  });
  const text = (
    key: 'first_name' | 'country_code' | 'university_name' | 'telegram',
    label: string,
    extra = {},
  ) => (
    <label className="text-sm font-semibold">
      {label}
      <input
        required
        value={f[key]}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
        className="input mt-1.5"
        {...extra}
      />
    </label>
  );
  return (
    <form
      className="card grid gap-3 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase.from('mentors').insert({
          ...f,
          first_name: f.first_name.trim().split(/\s+/)[0],
          country_code: f.country_code.trim().toUpperCase(),
          about: f.about.trim() || null,
        });
        if (error) return notify(t('tools.saveFailed'));
        notify(t('tools.amb.applied'));
        await client.invalidateQueries({ queryKey: ['my-mentor'] });
      }}
    >
      <h2 className="text-lg font-extrabold">{t('tools.mentors.apply')}</h2>
      {text('first_name', t('tools.amb.firstName'), { minLength: 2, maxLength: 40 })}
      <label className="text-sm font-semibold">
        {t('tools.amb.region')}
        <select
          value={f.region}
          onChange={(e) => setF({ ...f, region: e.target.value })}
          className="input mt-1.5"
        >
          {REGION_NAMES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      {text('country_code', t('tools.stories.country'), {
        pattern: '[A-Za-z]{2}',
        maxLength: 2,
        placeholder: 'US, GB, KR',
      })}
      {text('university_name', t('tools.stories.university'), { minLength: 2, maxLength: 200 })}
      {text('telegram', t('tools.mentors.telegram'), {
        pattern: '@?[A-Za-z0-9_]{5,32}',
        placeholder: '@username',
      })}
      <p className="text-muted -mt-1 text-xs">{t('tools.mentors.telegramPrivate')}</p>
      <label className="text-sm font-semibold">
        {t('tools.mentors.about')}
        <textarea
          maxLength={600}
          rows={2}
          value={f.about}
          onChange={(e) => setF({ ...f, about: e.target.value })}
          className="input mt-1.5 h-auto py-2"
        />
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          required
          checked={f.over16}
          onChange={(e) => setF({ ...f, over16: e.target.checked })}
          className="accent-primary size-4"
        />
        {t('tools.people.over16')}
      </label>
      <Button type="submit" className="justify-self-start">
        {t('tools.amb.send')}
      </Button>
    </form>
  );
}

function MentorSide() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const me = useQuery({
    queryKey: ['my-mentor'],
    queryFn: async () => must(await supabase.from('mentors').select('id, status').maybeSingle()),
  });
  const incoming = useQuery({
    queryKey: ['mentor-incoming', me.data?.id],
    enabled: me.data?.status === 'approved',
    queryFn: async () =>
      must(
        await supabase
          .from('mentor_requests')
          .select('id, message, status, created_at')
          .eq('mentor_id', me.data!.id)
          .order('created_at', { ascending: false }),
      ),
  });
  if (me.isLoading) return null;
  if (!me.data) return <ApplyForm />;
  if (me.data.status !== 'approved')
    return (
      <p className="card p-5 text-sm font-semibold">
        {t(me.data.status === 'pending' ? 'tools.amb.pending' : 'tools.amb.rejected')}
      </p>
    );
  const answer = async (id: string, status: 'accepted' | 'declined') => {
    await supabase.from('mentor_requests').update({ status }).eq('id', id);
    await client.invalidateQueries({ queryKey: ['mentor-incoming'] });
  };
  return (
    <section className="card p-5">
      <h2 className="text-lg font-extrabold">{t('tools.mentors.incoming')}</h2>
      {incoming.data?.length ? (
        <ul className="mt-3 space-y-3">
          {incoming.data.map((r) => (
            <li key={r.id} className="border-line rounded-xl border p-3 text-sm">
              <p className="whitespace-pre-line">{r.message}</p>
              {r.status === 'pending' ? (
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => void answer(r.id, 'accepted')}>
                    <Check className="size-4" aria-hidden />
                    {t('tools.mentors.accept')}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void answer(r.id, 'declined')}>
                    <X className="size-4" aria-hidden />
                    {t('tools.mentors.decline')}
                  </Button>
                </div>
              ) : (
                <p className="text-muted mt-1">
                  {t(`tools.mentors.status.${r.status as 'accepted'}`)}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted mt-2 text-sm">{t('tools.mentors.noIncoming')}</p>
      )}
    </section>
  );
}

/** Mentors (students abroad) on a map of Uzbekistan's regions. */
export default function MentorsPage() {
  const { t } = useTranslation();
  const { country } = useLocale();
  const { status, user } = useAuth();
  useSeo({ page: 'about', path: '/mentors', title: t('tools.mentors.title') });
  const [region, setRegion] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const mentors = useQuery({
    queryKey: ['mentors'],
    queryFn: async () => must(await supabase.rpc('mentor_list')),
  });
  const mine = useQuery({
    queryKey: ['my-mentor-requests', user?.id],
    enabled: !!user,
    queryFn: async () => must(await supabase.rpc('my_mentor_requests')),
  });
  const all = mentors.data ?? [];
  const count = (r: string) => all.filter((m) => m.region === r).length;
  const list = region ? all.filter((m) => m.region === region) : all;
  const requested = new Map((mine.data ?? []).map((r) => [r.mentor_id, r]));

  return (
    <>
      <PageHeader title={t('tools.mentors.title')} subtitle={t('tools.mentors.subtitle')} />
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <div
            role="group"
            aria-label={t('tools.mentors.map')}
            data-testid="mentor-map"
            className="card grid grid-cols-4 gap-1.5 p-3 sm:grid-cols-7 sm:p-4"
          >
            {REGIONS.map((r) => (
              <button
                key={r.name}
                type="button"
                aria-pressed={region === r.name}
                onClick={() => setRegion(region === r.name ? null : r.name)}
                style={{ '--c': r.col, '--r': r.row } as CSSProperties}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center rounded-lg border p-1.5 text-center text-[11px] leading-tight font-semibold sm:[grid-column-start:var(--c)] sm:[grid-row-start:var(--r)]',
                  region === r.name
                    ? 'border-primary bg-primary text-on-primary'
                    : count(r.name)
                      ? 'border-primary/40 bg-primary-soft text-primary'
                      : 'border-line bg-surface-2 text-muted',
                )}
              >
                <span className="line-clamp-2">
                  {r.name.replace(/ (viloyati|Respublikasi)$/, '').replace(/ shahri$/, ' sh.')}
                </span>
                <span className="mt-0.5 text-base">{count(r.name)}</span>
              </button>
            ))}
          </div>
          <ul data-testid="mentor-list" className="space-y-3">
            {list.length === 0 && <li className="text-muted text-sm">{t('tools.mentors.none')}</li>}
            {list.map((m) => {
              const req = requested.get(m.id);
              return (
                <li key={m.id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="flex items-center gap-2 font-bold">
                      <GraduationCap className="text-primary size-5" aria-hidden />
                      {m.first_name}
                    </p>
                    <p className="text-muted flex items-center gap-1.5 text-sm">
                      {country(m.country_code)} <Flag code={m.country_code as 'US'} />
                    </p>
                  </div>
                  <p className="text-sm">{m.university_name}</p>
                  <p className="text-muted text-xs">{m.region}</p>
                  {m.about && <p className="mt-2 text-sm">{m.about}</p>}
                  {req ? (
                    <p className="mt-2 text-sm font-semibold" data-testid="request-status">
                      {req.status === 'accepted'
                        ? t('tools.mentors.contact', { telegram: req.telegram })
                        : t(`tools.mentors.status.${req.status as 'pending'}`)}
                    </p>
                  ) : status === 'authenticated' ? (
                    asking === m.id ? (
                      <RequestForm mentorId={m.id} />
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="mt-2"
                        onClick={() => setAsking(m.id)}
                      >
                        <Send className="size-4" aria-hidden />
                        {t('tools.mentors.ask')}
                      </Button>
                    )
                  ) : null}
                  {status === 'authenticated' && (
                    <div className="mt-1">
                      <ReportButton kind="mentor" id={m.id} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <aside>
          {status === 'authenticated' ? (
            <MentorSide />
          ) : (
            <p className="card p-5 text-sm">
              <Link to="/login" className="text-primary font-semibold hover:underline">
                {t('nav.login')}
              </Link>{' '}
              {t('tools.mentors.loginHint')}
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
