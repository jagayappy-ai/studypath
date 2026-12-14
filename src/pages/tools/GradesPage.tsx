import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, Loader2, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useSaveAchievement } from '@/hooks/useAchievements';
import { useSeo } from '@/hooks/useSeo';
import { average, parseGrades, toGermanGrade, toUsGpa } from '@/lib/grades';

/** 5-point school grades to US GPA and German grade (approximate). */
export default function GradesPage() {
  const { t } = useTranslation();
  const { status } = useAuth();
  const { notify } = useToast();
  const save = useSaveAchievement();
  const [text, setText] = useState('');
  useSeo({ page: 'about', path: '/tools/grades', title: t('tools.grades.title') });

  const avg = average(parseGrades(text));
  const us = avg !== null ? toUsGpa(avg) : null;
  const de = avg !== null ? toGermanGrade(avg) : null;

  const store = async () => {
    if (avg === null || us === null || de === null) return;
    try {
      await save.mutateAsync({
        kind: 'gpa',
        score: Math.round(avg * 100) / 100,
        subject: null,
        level: null,
        place: null,
        title: null,
        taken_on: null,
      });
      await save.mutateAsync({
        kind: 'other',
        score: null,
        subject: null,
        level: null,
        place: null,
        title: t('tools.grades.savedTitle', { us, de }),
        taken_on: null,
      });
      notify(t('tools.grades.saved'));
    } catch {
      notify(t('tools.saveFailed'));
    }
  };

  return (
    <>
      <PageHeader title={t('tools.grades.title')} subtitle={t('tools.grades.subtitle')} />
      <div className="container-page max-w-3xl py-10">
        <div className="card p-5 sm:p-7">
          <label className="text-sm font-semibold" htmlFor="grades">
            {t('tools.grades.input')}
          </label>
          <input
            id="grades"
            inputMode="decimal"
            placeholder="5 4 5 5 4"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input mt-1.5"
          />
          <p className="text-muted mt-1.5 text-xs">{t('tools.grades.hint')}</p>
          {avg !== null && (
            <dl data-testid="grade-results" className="mt-6 grid gap-3 sm:grid-cols-3">
              {(
                [
                  [t('tools.grades.average'), avg.toFixed(2)],
                  [t('tools.grades.us'), us?.toFixed(2) ?? ''],
                  [t('tools.grades.de'), de?.toFixed(1) ?? ''],
                ] as [string, string][]
              ).map(([label, value]) => (
                <div key={label} className="bg-surface-2 rounded-xl p-4">
                  <dt className="text-muted text-xs">{label}</dt>
                  <dd className="mt-1 text-2xl font-extrabold tabular-nums">≈ {value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="bg-accent-soft text-accent-ink mt-6 flex gap-2.5 rounded-xl p-4 text-sm">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t('tools.grades.approx')}
          </p>
          {avg !== null &&
            (status === 'authenticated' ? (
              <Button className="mt-5" onClick={store} disabled={save.isPending}>
                {save.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Save className="size-4" aria-hidden />
                )}
                {t('tools.grades.save')}
              </Button>
            ) : (
              <p className="text-muted mt-5 text-sm">
                <Link to="/login" className="text-primary font-semibold hover:underline">
                  {t('nav.login')}
                </Link>{' '}
                {t('tools.grades.loginHint')}
              </p>
            ))}
        </div>
      </div>
    </>
  );
}
