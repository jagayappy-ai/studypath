import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Circle, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/auth';
import { supabase } from '@/lib/supabase';
import { levelOf, WEEKLY_TASKS, weekStart, type WeeklyTask } from '@/lib/weekly';

const LINKS: Record<WeeklyTask, string> = {
  save: '/universities',
  practice: '/tools/interview',
  achievements: '/profile#achievements',
};

/** Three small tasks a week, checked from what the user did, and a level. */
export function WeeklyTasks() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const week = weekStart();
  const since = `${week}T00:00:00`;
  const { data } = useQuery({
    queryKey: ['weekly', user?.id, week],
    enabled: !!user,
    queryFn: async () => {
      const count = async (
        table: 'favorites' | 'interview_attempts' | 'achievements',
        column: string,
      ) => {
        const { count: n } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true })
          .gte(column, new Date(since).toISOString());
        return (n ?? 0) > 0;
      };
      const [save, practice, achievements] = await Promise.all([
        count('favorites', 'created_at'),
        count('interview_attempts', 'created_at'),
        count('achievements', 'updated_at'),
      ]);
      const done = WEEKLY_TASKS.filter((k) => ({ save, practice, achievements })[k]);
      const { data: weeks } = await supabase.from('weekly_progress').select('week_start, tasks');
      return { done, weeks: weeks ?? [] };
    },
  });

  // Remember this week's progress, so the level keeps counting.
  const done = data?.done;
  useEffect(() => {
    if (!user || !done) return;
    void supabase
      .from('weekly_progress')
      .upsert({ user_id: user.id, week_start: week, tasks: done });
  }, [user, week, done]);

  if (!data) return null;
  const full =
    data.weeks.filter((w) => w.week_start !== week && w.tasks.length >= 3).length +
    (data.done.length >= 3 ? 1 : 0);
  const level = levelOf(full);

  return (
    <section data-testid="weekly-tasks" className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">{t('tools.weekly.title')}</h2>
        <span className="bg-accent-soft text-accent-ink inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold">
          <Trophy className="size-4" aria-hidden />
          {t('tools.weekly.level', { level })}
        </span>
      </div>
      <p className="text-muted mt-1 text-sm">
        {t('tools.weekly.progress', { done: data.done.length, total: WEEKLY_TASKS.length })}
      </p>
      <ul className="mt-3 space-y-1">
        {WEEKLY_TASKS.map((k) => {
          const ok = data.done.includes(k);
          const Icon = ok ? CheckCircle2 : Circle;
          return (
            <li key={k}>
              <Link
                to={LINKS[k]}
                className="hover:bg-surface-2 flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm"
              >
                <Icon className={ok ? 'text-success size-5' : 'text-muted size-5'} aria-hidden />
                <span className={ok ? 'text-muted line-through' : 'font-semibold'}>
                  {t(`tools.weekly.tasks.${k}`)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
