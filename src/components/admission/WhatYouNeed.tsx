import type { ReactNode } from 'react';
import { BadgeCheck, CircleAlert, ListChecks } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DegreeLevel, University } from '@/types';
import { CheckOfficial } from '@/components/ui/DataSource';
import { useLocale } from '@/hooks/useLocale';
import { foreignPlan } from '@/lib/admission';
import { addMonths, formatDate, formatUsd } from '@/lib/format';
import { cn } from '@/lib/cn';

/** "Official" or "unverified" next to a step. */
function Tag({ verified }: { verified: boolean }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
        verified ? 'bg-success-soft text-success' : 'bg-accent-soft text-accent-ink',
      )}
    >
      {verified ? (
        <BadgeCheck className="size-3" aria-hidden />
      ) : (
        <CircleAlert className="size-3" aria-hidden />
      )}
      {verified ? t('source.official') : t('source.unverified')}
    </span>
  );
}

function Step({
  n,
  title,
  verified,
  children,
}: {
  n: number;
  title: string;
  verified?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="border-line grid grid-cols-[2rem_1fr] gap-3 border-b py-4 last:border-b-0">
      <span className="font-display text-primary text-xl font-extrabold tabular-nums">{n}</span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-ink text-sm font-bold">{title}</h3>
          {verified !== undefined && <Tag verified={verified} />}
        </div>
        <div className="text-muted mt-1.5 text-sm">{children}</div>
      </div>
    </li>
  );
}

/** Next date with this month and day that is still ahead. */
function nextMonthEnd(month: number, today: Date): Date {
  let d = new Date(today.getFullYear(), month, 0);
  if (d < today) d = new Date(today.getFullYear() + 1, month, 0);
  return d;
}

/** Step-by-step "what you need" for one university abroad, from today. */
export function WhatYouNeed({
  university: u,
  degree = 'bachelor',
}: {
  university: University;
  degree?: DegreeLevel;
}) {
  const { t } = useTranslation();
  const { l, locale } = useLocale();
  const plan = foreignPlan(u, degree);
  const r = u.requirements ?? {};
  const official = u.admissionsUrl ?? u.website;
  const today = new Date();

  // Deadline the timeline counts back from: the university's own, else the
  // end of the country's usual application window.
  const own = ['regular', 'early', 'scholarship']
    .map((type) => u.deadlines.find((d) => d.type === type)?.date)
    .find((d) => d && new Date(`${d}T00:00:00`) >= today);
  const target = own ? new Date(`${own}T00:00:00`) : nextMonthEnd(plan.window[1], today);
  const steps = [...u.prepPlan].sort((a, b) => b.monthsBefore - a.monthsBefore);
  const manualVerified = u.requirementSource?.verified ?? false;

  let n = 0;
  return (
    <section className="card p-5 sm:p-7" aria-labelledby="need-title">
      <div className="flex items-start gap-3">
        <ListChecks className="text-primary mt-1 size-5 shrink-0" aria-hidden />
        <div>
          <h2 id="need-title" className="text-xl font-extrabold">
            {t('need.title')}
          </h2>
          <p className="text-muted mt-1.5 text-sm">{t('need.lead')}</p>
        </div>
      </div>

      <ol className="mt-4">
        <Step n={++n} title={t('need.english')} verified={plan.english.ielts ? false : undefined}>
          {plan.english.ielts ? (
            <>
              IELTS {plan.english.ielts}+
              {plan.english.toefl ? ` · TOEFL iBT ${plan.english.toefl}+` : ''}
              {plan.english.duolingo ? ` · Duolingo ${plan.english.duolingo}+` : ''}
              {!plan.specific && <span className="block text-xs">{t('need.countryUsual')}</span>}
            </>
          ) : (
            <CheckOfficial href={official} />
          )}
        </Step>

        <Step
          n={++n}
          title={t('need.exams')}
          verified={r.satRange || r.actRange ? true : plan.exams.length ? false : undefined}
        >
          {r.satRange && <p>{t('need.satRange', { from: r.satRange[0], to: r.satRange[1] })}</p>}
          {r.actRange && <p>{t('need.actRange', { from: r.actRange[0], to: r.actRange[1] })}</p>}
          {plan.exams.length > 0 ? (
            <p>{plan.exams.map((code) => t(`howto.exam.${code}.name`)).join(' · ')}</p>
          ) : (
            !r.satRange && <p>{t('howto.noExtraExams')}</p>
          )}
        </Step>

        <Step
          n={++n}
          title={t('need.documents')}
          verified={u.documents.length ? manualVerified : undefined}
        >
          {u.documents.length ? (
            <ul className="grid gap-1 sm:grid-cols-2">
              {u.documents.map((d) => (
                <li key={d.type} className="flex gap-2">
                  <span className="bg-accent mt-2 size-1.5 shrink-0 rounded-full" aria-hidden />
                  {t(`docs.${d.type}.name`)}
                </li>
              ))}
            </ul>
          ) : (
            <CheckOfficial href={official} />
          )}
        </Step>

        <Step n={++n} title={t('need.deadline')} verified={own ? manualVerified : false}>
          {own ? (
            formatDate(own, locale)
          ) : (
            <>
              {t('howto.foreign.window', {
                from: t(`months.${plan.window[0]}` as 'months.1'),
                to: t(`months.${plan.window[1]}` as 'months.1'),
              })}{' '}
              <CheckOfficial href={official} />
            </>
          )}
        </Step>

        <Step
          n={++n}
          title={t('need.fee')}
          verified={r.applicationFeeUsd !== undefined ? manualVerified : undefined}
        >
          {r.applicationFeeUsd !== undefined ? (
            r.applicationFeeUsd === 0 ? (
              t('common.free')
            ) : (
              formatUsd(r.applicationFeeUsd, locale)
            )
          ) : (
            <CheckOfficial href={official} />
          )}
        </Step>

        <Step n={++n} title={t('need.scholarships')}>
          {u.scholarships.length ? (
            <ul className="space-y-1.5">
              {u.scholarships.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2">
                  {s.url ? (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ink font-semibold underline-offset-2 hover:underline"
                    >
                      {l(s.name)}
                      <span className="sr-only"> ({t('common.opensInNewTab')})</span>
                    </a>
                  ) : (
                    <span className="text-ink font-semibold">{l(s.name)}</span>
                  )}
                  <Tag verified={!!s.verified} />
                </li>
              ))}
            </ul>
          ) : (
            <>
              {t('need.noScholarships')} <CheckOfficial href={official} />
            </>
          )}
        </Step>

        <Step n={n + 1} title={t('need.timeline')}>
          <p className="text-xs">
            {own
              ? t('need.countFrom', { date: formatDate(target, locale) })
              : t('need.countFromWindow', { date: formatDate(target, locale) })}
          </p>
          <ol className="mt-2 space-y-2">
            {steps.map((s, i) => {
              const by = addMonths(target, -s.monthsBefore);
              const now = by <= today;
              return (
                <li key={i} className="flex gap-3">
                  <span
                    className={cn(
                      'w-24 shrink-0 text-xs font-semibold tabular-nums',
                      now ? 'text-accent-ink' : 'text-primary',
                    )}
                  >
                    {now ? t('need.now') : formatDate(by, locale)}
                  </span>
                  <span className="text-ink min-w-0">{l(s.title)}</span>
                </li>
              );
            })}
          </ol>
        </Step>
      </ol>
    </section>
  );
}
