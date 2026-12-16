import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Handshake, LogOut, Plus, Search, Trash2, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ReportButton } from '@/components/tools/ReportButton';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useSeo } from '@/hooks/useSeo';
import { daysSince } from '@/lib/format';
import { REGION_NAMES } from '@/lib/regions';
import { supabase } from '@/lib/supabase';

const must = <T,>(r: { data: T; error: unknown }) => {
  if (r.error) throw r.error;
  return r.data;
};

function JoinForm() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const [f, setF] = useState({
    first_name: '',
    region: REGION_NAMES[0],
    scholarship: '',
    contact: '',
    over16: false,
  });
  return (
    <form
      className="card grid gap-3 p-5 sm:grid-cols-2 sm:p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase.from('buddy_profiles').upsert({
          ...f,
          first_name: f.first_name.trim().split(/\s+/)[0],
          scholarship: f.scholarship.trim() || null,
          active: true,
        });
        if (error) return notify(t('tools.saveFailed'));
        await client.invalidateQueries({ queryKey: ['buddy'] });
      }}
    >
      <h2 className="text-lg font-extrabold sm:col-span-2">{t('tools.buddy.join')}</h2>
      <label className="text-sm font-semibold">
        {t('tools.amb.firstName')}
        <input
          required
          minLength={2}
          maxLength={40}
          value={f.first_name}
          onChange={(e) => setF({ ...f, first_name: e.target.value })}
          className="input mt-1.5"
        />
      </label>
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
      <label className="text-sm font-semibold">
        {t('tools.buddy.scholarship')}
        <input
          maxLength={120}
          placeholder="Chevening, GKS..."
          value={f.scholarship}
          onChange={(e) => setF({ ...f, scholarship: e.target.value })}
          className="input mt-1.5"
        />
      </label>
      <label className="text-sm font-semibold">
        {t('tools.amb.contact')}
        <input
          required
          minLength={3}
          maxLength={120}
          value={f.contact}
          onChange={(e) => setF({ ...f, contact: e.target.value })}
          className="input mt-1.5"
        />
        <span className="text-muted mt-1 block text-xs font-normal">
          {t('tools.buddy.contactPrivate')}
        </span>
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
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
        <Users className="size-4" aria-hidden />
        {t('tools.buddy.joinButton')}
      </Button>
    </form>
  );
}

function Pair({
  pair,
}: {
  pair: NonNullable<ReturnType<typeof useBuddy>['data']>['pair'] & object;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [task, setTask] = useState('');
  const tasks = useQuery({
    queryKey: ['buddy-tasks', pair.pair_id],
    queryFn: async () =>
      must(
        await supabase
          .from('buddy_tasks')
          .select('id, text, done, updated_at')
          .eq('pair_id', pair.pair_id)
          .order('updated_at'),
      ),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['buddy-tasks', pair.pair_id] });
  const last = (tasks.data ?? []).reduce<string | null>(
    (a, x) => (!a || x.updated_at > a ? x.updated_at : a),
    null,
  );
  const remind = !last || daysSince(last) >= 7;

  return (
    <div className="space-y-6">
      {remind && (
        <p
          data-testid="buddy-reminder"
          className="bg-accent-soft text-accent-ink flex gap-2 rounded-xl p-4 text-sm font-semibold"
        >
          <BellRing className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t('tools.buddy.reminder')}
        </p>
      )}
      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <Handshake className="text-primary size-5" aria-hidden />
          {t('tools.buddy.yourBuddy', { name: pair.first_name })}
        </h2>
        <p className="text-muted mt-1 text-sm">
          {pair.region}
          {pair.scholarship ? ` · ${pair.scholarship}` : ''}
        </p>
        <div data-testid="buddy-contact" className="mt-3 text-sm">
          {pair.contact ? (
            <p className="font-semibold">{t('tools.buddy.contact', { contact: pair.contact })}</p>
          ) : pair.i_agreed ? (
            <p className="text-muted">{t('tools.buddy.waiting')}</p>
          ) : (
            <Button
              size="sm"
              onClick={async () => {
                await supabase.rpc('buddy_agree', { p_pair: pair.pair_id });
                await client.invalidateQueries({ queryKey: ['buddy'] });
              }}
            >
              {t('tools.buddy.agree')}
            </Button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              await supabase.rpc('buddy_leave', { p_pair: pair.pair_id });
              await client.invalidateQueries({ queryKey: ['buddy'] });
            }}
          >
            <LogOut className="size-4" aria-hidden />
            {t('tools.buddy.leave')}
          </Button>
          <ReportButton kind="buddy" id={pair.pair_id} />
        </div>
      </section>
      <section className="card p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">{t('tools.buddy.checklist')}</h2>
        <ul className="mt-3 space-y-1">
          {(tasks.data ?? []).map((x) => (
            <li key={x.id} className="flex items-center gap-2">
              <label className="flex min-h-11 flex-1 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="accent-primary size-4"
                  checked={x.done}
                  onChange={async (e) => {
                    await supabase
                      .from('buddy_tasks')
                      .update({ done: e.target.checked })
                      .eq('id', x.id);
                    await refresh();
                  }}
                />
                <span className={x.done ? 'text-muted line-through' : undefined}>{x.text}</span>
              </label>
              <button
                type="button"
                aria-label={t('admin.common.delete')}
                onClick={async () => {
                  await supabase.from('buddy_tasks').delete().eq('id', x.id);
                  await refresh();
                }}
                className="text-muted hover:text-danger grid size-11 place-items-center rounded-lg"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            await supabase.from('buddy_tasks').insert({ pair_id: pair.pair_id, text: task.trim() });
            setTask('');
            await refresh();
          }}
        >
          <input
            required
            minLength={2}
            maxLength={200}
            aria-label={t('tools.buddy.newTask')}
            placeholder={t('tools.buddy.newTask')}
            value={task}
            onChange={(e) => setTask(e.target.value)}
            className="input min-w-0 flex-1"
          />
          <Button type="submit">
            <Plus className="size-4" aria-hidden />
            {t('admin.common.add')}
          </Button>
        </form>
      </section>
    </div>
  );
}

function useBuddy() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['buddy', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const profile = must(await supabase.from('buddy_profiles').select('active').maybeSingle());
      const pairs = must(await supabase.rpc('my_buddy'));
      return { profile, pair: pairs?.[0] ?? null };
    },
  });
}

/** Opt-in study buddies: paired by region or scholarship, with a shared checklist. */
export default function BuddyPage() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  useSeo({ page: 'about', path: '/tools/buddy', title: t('tools.buddy.title') });
  const buddy = useBuddy();
  const [searching, setSearching] = useState(false);

  return (
    <>
      <PageHeader title={t('tools.buddy.title')} subtitle={t('tools.buddy.subtitle')} />
      <div className="container-page max-w-3xl py-10">
        {buddy.isLoading ? (
          <Skeleton className="h-64" />
        ) : !buddy.data?.profile?.active ? (
          <JoinForm />
        ) : buddy.data.pair ? (
          <Pair pair={buddy.data.pair} />
        ) : (
          <section className="card p-5 sm:p-6">
            <p className="text-sm">{t('tools.buddy.noPair')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                disabled={searching}
                onClick={async () => {
                  setSearching(true);
                  const { data, error } = await supabase.rpc('find_buddy');
                  setSearching(false);
                  if (error) return notify(t('tools.saveFailed'));
                  if (!data) notify(t('tools.buddy.nobody'));
                  await client.invalidateQueries({ queryKey: ['buddy'] });
                }}
              >
                <Search className="size-4" aria-hidden />
                {t('tools.buddy.find')}
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  await supabase
                    .from('buddy_profiles')
                    .update({ active: false })
                    .neq('first_name', '');
                  await client.invalidateQueries({ queryKey: ['buddy'] });
                }}
              >
                {t('tools.buddy.optOut')}
              </Button>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
