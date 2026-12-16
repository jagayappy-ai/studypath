import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, CalendarDays, CheckCircle2, HeartHandshake, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/ui/PageHeader';
import { useUniversity } from '@/hooks/queries';
import { useAchievements } from '@/hooks/useAchievements';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { formatDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { LocalizedText } from '@/types';

const NEXT = ['feelings', 'feedback', 'review', 'other', 'gap'] as const;

/** What to do after a rejection: next steps, other scholarships, reapply dates, a plan. */
export default function NextStepsPage() {
  const { t } = useTranslation();
  const { locale, l, name } = useLocale();
  const [params] = useSearchParams();
  const uni = useUniversity(params.get('university') ?? '');
  const u = uni.data;
  const { data: achievements = [] } = useAchievements();
  useSeo({ page: 'about', path: '/tools/next', title: t('tools.next.title') });

  const scholarships = useQuery({
    queryKey: ['scholarships-like', u?.country ?? null],
    queryFn: async () => {
      let q = supabase
        .from('scholarships')
        .select('id, name, coverage, url, country_code')
        .eq('verified', true)
        .limit(8);
      if (u?.country) q = q.eq('country_code', u.country);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as {
        id: string;
        name: LocalizedText;
        coverage: string;
        url: string | null;
      }[];
    },
  });

  const best = (kind: string) => {
    const s = achievements
      .filter((a) => a.kind === kind && a.score != null)
      .map((a) => Number(a.score));
    return s.length ? Math.max(...s) : undefined;
  };
  const plan: string[] = [];
  const req = u?.requirements;
  const ielts = best('ielts');
  const sat = best('sat');
  if (req?.ielts && (ielts === undefined || ielts < req.ielts))
    plan.push(t('tools.next.plan.ielts', { have: ielts ?? '—', need: req.ielts }));
  if (req?.sat && (sat === undefined || sat < req.sat))
    plan.push(t('tools.next.plan.sat', { have: sat ?? '—', need: req.sat }));
  if (!achievements.some((a) => a.kind === 'olympiad')) plan.push(t('tools.next.plan.olympiad'));
  if (!achievements.some((a) => a.kind === 'other')) plan.push(t('tools.next.plan.activity'));
  plan.push(t('tools.next.plan.essay'));

  const today = new Date().toISOString().slice(0, 10);
  const reapply = (u?.deadlines ?? []).map((d) => {
    if (d.date >= today) return d;
    const next = new Date(`${d.date}T00:00:00`);
    next.setFullYear(next.getFullYear() + 1);
    return { ...d, date: next.toISOString().slice(0, 10), estimated: true };
  });

  return (
    <>
      <PageHeader
        title={t('tools.next.title')}
        subtitle={u ? t('tools.next.subtitleFor', { name: name(u) }) : t('tools.next.subtitle')}
      />
      <div className="container-page grid max-w-5xl gap-6 py-10 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <HeartHandshake className="text-primary size-5" aria-hidden />
            {t('tools.next.whatNow')}
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
            {NEXT.map((k) => (
              <li key={k}>{t(`tools.next.steps.${k}`)}</li>
            ))}
          </ol>
        </section>
        <section data-testid="improvement-plan" className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <TrendingUp className="text-primary size-5" aria-hidden />
            {t('tools.next.planTitle')}
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {plan.map((p) => (
              <li key={p} className="flex gap-2">
                <CheckCircle2 className="text-success mt-0.5 size-4 shrink-0" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
          <Link
            to="/profile"
            className="text-primary mt-3 inline-flex min-h-11 items-center text-sm font-semibold hover:underline"
          >
            {t('tools.next.updateAchievements')}
          </Link>
        </section>
        {reapply.length > 0 && (
          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <CalendarDays className="text-primary size-5" aria-hidden />
              {t('tools.next.reapply')}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {reapply.map((d) => (
                <li key={d.type + d.date} className="flex justify-between gap-3">
                  <span>{t(`deadlineTypes.${d.type}`)}</span>
                  <span className="font-semibold">
                    {formatDate(d.date, locale)}
                    {'estimated' in d && (
                      <span className="text-muted font-normal"> ({t('tools.next.estimated')})</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {(scholarships.data?.length ?? 0) > 0 && (
          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <Award className="text-accent size-5" aria-hidden />
              {t('tools.next.scholarships')}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {scholarships.data!.map((s) => (
                <li key={s.id} className="flex flex-wrap justify-between gap-2">
                  {s.url ? (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary font-semibold hover:underline"
                    >
                      {l(s.name)}
                    </a>
                  ) : (
                    <span className="font-semibold">{l(s.name)}</span>
                  )}
                  <span className="text-muted">{t(`coverage.${s.coverage as 'full'}`)}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/scholarships"
              className="text-primary mt-3 inline-flex min-h-11 items-center text-sm font-semibold hover:underline"
            >
              {t('tools.scholarships.all')}
            </Link>
          </section>
        )}
      </div>
    </>
  );
}
