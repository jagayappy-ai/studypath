import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DegreeLevel, University } from '@/types';
import { SourceNote } from '@/components/ui/SourceNote';
import { cn } from '@/lib/cn';
import { foreignPlan } from '@/lib/admission';
import { formatDate } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { EnglishTiles, ExamList, HowToSection } from './HowToParts';

/** "Qanday kiriladi" for a university abroad, for bachelor's or master's study. */
export function ForeignHowTo({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const degrees = (['bachelor', 'master'] as DegreeLevel[]).filter(
    (d) => !u.degreeLevels.length || u.degreeLevels.includes(d),
  );
  const [degree, setDegree] = useState<DegreeLevel>(degrees[0] ?? 'bachelor');
  const plan = foreignPlan(u, degree);
  const deadlines = u.deadlines.filter((d) => d.type !== 'classes-start').slice(0, 4);

  return (
    <section className="card p-5 sm:p-7" aria-labelledby="howto-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="howto-title" className="text-xl font-extrabold">
            {t('howto.title')}
          </h2>
          <p className="text-muted mt-1.5 text-sm">
            {plan.specific ? t('howto.foreign.leadSpecific') : t('howto.foreign.leadCountry')}
          </p>
        </div>
        {degrees.length > 1 && (
          <div
            role="group"
            aria-label={t('filters.degree')}
            className="border-line bg-bg inline-flex rounded-lg border p-0.5"
          >
            {degrees.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={degree === d}
                onClick={() => setDegree(d)}
                className={cn(
                  'h-11 rounded-md px-3.5 text-sm font-semibold transition-colors',
                  degree === d ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink',
                )}
              >
                {t(`degrees.${d}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <HowToSection title={t('howto.foreign.english')}>
            <EnglishTiles english={plan.english} extra={plan.language} />
          </HowToSection>
          <HowToSection title={t('howto.foreign.exams')}>
            <ExamList exams={plan.exams} scores={{ sat: plan.sat, act: plan.act }} />
          </HowToSection>
        </div>
        <div className="space-y-6">
          <HowToSection title={t('howto.foreign.documents')}>
            <ul className="text-muted grid gap-1.5 text-sm sm:grid-cols-2">
              {u.documents.map((d) => (
                <li key={d.type} className="flex gap-2">
                  <span className="bg-accent mt-2 size-1.5 shrink-0 rounded-full" aria-hidden />
                  {t(`docs.${d.type}.name`)}
                </li>
              ))}
            </ul>
          </HowToSection>
          <HowToSection title={t('howto.foreign.deadlines')}>
            {deadlines.length ? (
              <ul className="space-y-1.5 text-sm">
                {deadlines.map((d) => (
                  <li key={d.type} className="flex justify-between gap-3">
                    <span className="text-muted">{t(`deadlineTypes.${d.type}`)}</span>
                    <span className="text-ink font-semibold tabular-nums">
                      {formatDate(d.date, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted text-sm">
                {t('howto.foreign.window', {
                  from: t(`months.${plan.window[0]}` as 'months.1'),
                  to: t(`months.${plan.window[1]}` as 'months.1'),
                })}
              </p>
            )}
          </HowToSection>
          {(plan.portal || u.website) && (
            <div className="flex flex-wrap gap-x-5">
              {plan.portal && (
                <a
                  href={plan.portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
                >
                  {t('howto.foreign.portal', { name: plan.portal.name })}
                  <ExternalLink className="size-3.5" aria-hidden />
                  <span className="sr-only">({t('common.opensInNewTab')})</span>
                </a>
              )}
              {u.website && (
                <a
                  href={u.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted hover:text-ink inline-flex min-h-11 items-center gap-1.5 text-sm font-medium"
                >
                  {t('howto.officialSite')}
                  <ExternalLink className="size-3.5" aria-hidden />
                  <span className="sr-only">({t('common.opensInNewTab')})</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
      <SourceNote approximate website={u.website} className="mt-6" />
    </section>
  );
}
