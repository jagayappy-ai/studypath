import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import type { BranchAdmission } from '@/data/admissionRules';
import { SourceNote } from '@/components/ui/SourceNote';
import { useLocale } from '@/hooks/useLocale';
import { branchPlan } from '@/lib/admission';
import { formatDate, formatNumber, formatUsd } from '@/lib/format';
import { EnglishTiles, ExamList, HowToSection } from './HowToParts';

/** "Qanday kiriladi" for a university in Uzbekistan with its own entrance exam. */
export function BranchHowTo({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const plan: BranchAdmission = branchPlan(u) ?? { exams: ['test-math-english', 'interview'] };
  const deadlines = u.deadlines.filter((d) => d.type !== 'classes-start');
  const fee = u.feeUzs
    ? t('howto.branch.feeUzs', {
        from: formatNumber(u.feeUzs[0], locale),
        to: formatNumber(u.feeUzs[1], locale),
      })
    : u.tuitionUsd
      ? `${formatUsd(u.tuitionUsd.min, locale)} – ${formatUsd(u.tuitionUsd.max, locale)}`
      : null;

  return (
    <section className="card p-5 sm:p-7" aria-labelledby="howto-title">
      <h2 id="howto-title" className="text-xl font-extrabold">
        {t('howto.title')}
      </h2>
      <p className="text-muted mt-1.5 text-sm">{t('howto.branch.lead')}</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <HowToSection title={t('howto.branch.selection')}>
            <ExamList exams={[...plan.exams, ...(plan.accepts ?? [])]} />
          </HowToSection>
        </div>
        <div className="space-y-6">
          {plan.english && (
            <HowToSection title={t('howto.foreign.english')}>
              <EnglishTiles english={plan.english} />
            </HowToSection>
          )}
          {plan.language && (
            <HowToSection title={t('howto.branch.language')}>
              <p className="text-ink text-sm font-semibold">{plan.language}</p>
            </HowToSection>
          )}
          <HowToSection title={t('howto.foreign.deadlines')}>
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
          </HowToSection>
          {fee && (
            <HowToSection title={t('howto.branch.fee')}>
              <p className="text-ink text-sm font-semibold tabular-nums">{fee}</p>
            </HowToSection>
          )}
          {u.website && (
            <a
              href={u.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
            >
              {t('howto.officialSite')}
              <ExternalLink className="size-3.5" aria-hidden />
              <span className="sr-only">({t('common.opensInNewTab')})</span>
            </a>
          )}
        </div>
      </div>
      <SourceNote approximate website={u.website} className="mt-6" />
    </section>
  );
}
