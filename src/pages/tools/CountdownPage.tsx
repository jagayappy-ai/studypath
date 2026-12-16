import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Loader2, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { buildPlan, sameMonth, type StepId } from '@/lib/countdown';
import { cn } from '@/lib/cn';
import { intlLocale } from '@/lib/format';
import { supabase } from '@/lib/supabase';

type Degree = 'bachelor' | 'master' | 'phd';
interface Goal {
  intake: string;
  country_code: string;
  degree: Degree;
  done: string[];
}
const COUNTRIES = [
  'US',
  'GB',
  'DE',
  'KR',
  'JP',
  'CN',
  'TR',
  'IT',
  'HU',
  'CA',
  'AU',
  'MY',
  'FR',
  'NL',
  'PL',
  'CZ',
];

function usePlan() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['countdown', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('countdown_plans')
        .select('intake, country_code, degree, done')
        .maybeSingle();
      if (error) throw error;
      return data as Goal | null;
    },
  });
}

function Planner({ initial }: { initial: Goal | null }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { locale, country } = useLocale();
  const { notify } = useToast();
  const client = useQueryClient();
  const year = new Date().getFullYear();
  const [goal, setGoal] = useState<Goal>(
    initial ?? { intake: `${year + 1}-09-01`, country_code: 'US', degree: 'bachelor', done: [] },
  );
  const [saved, setSaved] = useState(!!initial);
  const [busy, setBusy] = useState(false);
  const intake = new Date(`${goal.intake}T00:00:00`);
  const plan = buildPlan(intake);
  const today = new Date();
  const monthName = (d: Date) =>
    d.toLocaleDateString(intlLocale(locale), { month: 'long', year: 'numeric' });

  const persist = async (next: Goal) => {
    setBusy(true);
    const { error } = await supabase
      .from('countdown_plans')
      .upsert({ ...next, user_id: user!.id }, { onConflict: 'user_id' });
    setBusy(false);
    if (error) {
      notify(t('tools.saveFailed'));
      return false;
    }
    setSaved(true);
    await client.invalidateQueries({ queryKey: ['countdown'] });
    return true;
  };
  const toggle = (id: StepId, on: boolean) => {
    const next = { ...goal, done: on ? [...goal.done, id] : goal.done.filter((x) => x !== id) };
    setGoal(next);
    if (saved) void persist(next);
  };
  const thisMonth = plan.filter((s) => sameMonth(s.month, today));
  const months = [...new Map(plan.map((s) => [s.month.getTime(), s.month])).values()];

  const stepItem = (id: StepId) => (
    <li key={id}>
      <label className="flex min-h-11 items-start gap-3 py-1 text-sm">
        <input
          type="checkbox"
          className="accent-primary mt-0.5 size-4 shrink-0"
          checked={goal.done.includes(id)}
          disabled={busy}
          onChange={(e) => toggle(id, e.target.checked)}
        />
        <span className={cn(goal.done.includes(id) && 'text-muted line-through')}>
          <span className="font-semibold">{t(`tools.plan.steps.${id}.title`)}</span>
          <span className="text-muted block">{t(`tools.plan.steps.${id}.text`)}</span>
        </span>
      </label>
    </li>
  );

  return (
    <div className="space-y-6">
      <form
        className="card grid gap-4 p-5 sm:grid-cols-4 sm:items-end sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          void persist(goal).then((ok) => ok && notify(t('tools.plan.saved')));
        }}
      >
        <label className="text-sm font-semibold">
          {t('tools.plan.intake')}
          <input
            type="month"
            required
            min={`${year}-01`}
            value={goal.intake.slice(0, 7)}
            onChange={(e) => setGoal({ ...goal, intake: `${e.target.value}-01` })}
            className="input mt-1.5"
          />
        </label>
        <label className="text-sm font-semibold">
          {t('tools.plan.country')}
          <select
            value={goal.country_code}
            onChange={(e) => setGoal({ ...goal, country_code: e.target.value })}
            className="input mt-1.5"
          >
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {country(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          {t('tools.plan.degree')}
          <select
            value={goal.degree}
            onChange={(e) => setGoal({ ...goal, degree: e.target.value as Degree })}
            className="input mt-1.5"
          >
            {(['bachelor', 'master', 'phd'] as const).map((d) => (
              <option key={d} value={d}>
                {t(`tools.plan.degrees.${d}`)}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={busy}>
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {t('tools.plan.save')}
        </Button>
      </form>

      <section data-testid="this-month" className="card border-accent/50 p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <CalendarClock className="text-accent size-5" aria-hidden />
          {t('tools.plan.thisMonth')}
        </h2>
        {thisMonth.length ? (
          <ul className="mt-2">{thisMonth.map((s) => stepItem(s.id))}</ul>
        ) : (
          <p className="text-muted mt-2 text-sm">{t('tools.plan.nothing')}</p>
        )}
      </section>

      <ol className="space-y-4">
        {months.map((m) => (
          <li key={m.getTime()} className="card p-5">
            <h3 className="font-bold capitalize">{monthName(m)}</h3>
            <ul className="mt-1">
              {plan.filter((s) => sameMonth(s.month, m)).map((s) => stepItem(s.id))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="text-muted text-xs">{t('tools.plan.note')}</p>
    </div>
  );
}

/** A month-by-month plan counted back from the intake. */
export default function CountdownPage() {
  const { t } = useTranslation();
  useSeo({ page: 'about', path: '/tools/plan', title: t('tools.plan.title') });
  const plan = usePlan();
  return (
    <>
      <PageHeader title={t('tools.plan.title')} subtitle={t('tools.plan.subtitle')} />
      <div className="container-page max-w-4xl py-10">
        {plan.isLoading ? <Skeleton className="h-96" /> : <Planner initial={plan.data ?? null} />}
      </div>
    </>
  );
}
