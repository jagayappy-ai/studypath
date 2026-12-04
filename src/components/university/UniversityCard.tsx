import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Users, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DegreeLevel, ProgramMatch, University } from '@/types';
import { buttonClass } from '@/components/ui/buttonStyles';
import { Flag } from '@/components/ui/Flag';
import { Photo } from '@/components/ui/Photo';
import { Skeleton } from '@/components/ui/Skeleton';
import { UniversityLogo } from '@/components/ui/UniversityLogo';
import { useLocale } from '@/hooks/useLocale';
import { useSubject } from '@/hooks/useSubject';
import { useWhere } from '@/hooks/useWhere';
import { foreignPlan } from '@/lib/admission';
import { formatNumber, formatUsd } from '@/lib/format';
import { CompareButton, SaveButton } from './CollectionButtons';
import { RankBadge } from './RankBadge';
import { UniversityAdminActions } from './AdminActions';

export function TuitionValue({ university }: { university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  if (university.feeUzs) {
    return (
      <>
        {t('common.from')} {t('common.uzs', { amount: formatNumber(university.feeUzs[0], locale) })}
      </>
    );
  }
  if (!university.tuitionUsd)
    return <span className="text-muted font-normal">{t('common.noData')}</span>;
  if (university.tuitionUsd.max === 0) return <>{t('common.free')}</>;
  return (
    <>
      {t('common.from')} {formatUsd(university.tuitionUsd.min, locale)}
    </>
  );
}

/** The two most useful numbers for a card, depending on what is known. */
function KeyFacts({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const facts: { label: string; value: ReactNode; icon?: LucideIcon }[] = [];
  if (u.scoreRange) {
    facts.push({
      label: t('card.contractScore', { year: u.scoreYear }),
      value: `${formatNumber(u.scoreRange[0], locale)}–${formatNumber(u.scoreRange[1], locale)}`,
    });
  }
  if (u.directionCount) facts.push({ label: t('card.directions'), value: u.directionCount });
  if (u.tuitionUsd || u.feeUzs)
    facts.push({ label: t('common.tuition'), value: <TuitionValue university={u} /> });
  if (u.acceptanceRate !== undefined)
    facts.push({ label: t('common.acceptance'), value: `${u.acceptanceRate}%` });
  if (u.kind === 'branch') facts.push({ label: t('card.admission'), value: t('card.ownExam') });
  if (u.founded) facts.push({ label: t('common.founded'), value: u.founded });
  if (u.students)
    facts.push({
      label: t('common.students'),
      value: formatNumber(u.students, locale),
      icon: Users,
    });
  if (facts.length === 0) return null;
  return (
    <dl className="border-line mt-4 grid grid-cols-2 gap-3 border-t pt-4 text-sm">
      {facts.slice(0, 2).map((f) => (
        <div key={f.label} className="min-w-0">
          <dt className="text-muted flex items-center gap-1 truncate text-xs">
            {f.icon && <f.icon className="size-3.5 shrink-0" aria-hidden />}
            {f.label}
          </dt>
          <dd className="text-ink mt-0.5 font-semibold tabular-nums">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function MatchedPrograms({
  matches,
  university,
}: {
  matches: ProgramMatch[];
  university: University;
}) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const subject = useSubject();
  const shown = matches.slice(0, 3);
  const foreignLine = (degree: DegreeLevel) => {
    const plan = foreignPlan(university, degree);
    const parts = [`IELTS ${formatNumber(plan.english.ielts, locale)}+`];
    if (plan.sat) parts.push(`SAT ${plan.sat}+`);
    else if (plan.exams.includes('sat')) parts.push('SAT');
    if (degree === 'master' && plan.exams.includes('gre')) parts.push('GRE');
    return parts.join(' · ');
  };
  return (
    <div className="border-line mt-4 border-t pt-3">
      <p className="text-muted text-xs font-semibold">{t('card.matching')}</p>
      <ul className="mt-1.5 space-y-2 text-sm">
        {shown.map((m) => (
          <li key={`${m.name}-${m.degree}`}>
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-ink min-w-0">
                {m.name}
                {m.degree === 'master' && (
                  <span className="text-muted"> · {t('degrees.master')}</span>
                )}
              </span>
              {m.score != null && (
                <span
                  className="text-primary shrink-0 text-xs font-bold tabular-nums"
                  title={t('card.contractScore', { year: m.scoreYear })}
                >
                  {formatNumber(m.score, locale)}
                </span>
              )}
            </span>
            <span className="text-muted mt-0.5 block text-xs">
              {m.subjects
                ? m.score != null
                  ? t('card.howToDtm', {
                      subjects: m.subjects.map(subject).join(' + '),
                      score: formatNumber(m.score, locale),
                    })
                  : m.subjects.map(subject).join(' + ')
                : university.section === 'foreign'
                  ? t('card.howToForeign', { summary: foreignLine(m.degree) })
                  : null}
            </span>
          </li>
        ))}
      </ul>
      {matches.length > shown.length && (
        <p className="text-muted mt-1.5 text-xs">
          {t('card.morePrograms', { count: matches.length - shown.length })}
        </p>
      )}
    </div>
  );
}

export function UniversityCard({
  university,
  matches,
}: {
  university: University;
  matches?: ProgramMatch[];
}) {
  const { t } = useTranslation();
  const { name } = useLocale();
  const where = useWhere();
  const href = `/university/${university.id}`;
  const title = name(university);

  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition-shadow duration-200 hover:shadow-[var(--shadow-lift)]">
      <div className="relative">
        <Photo
          src={university.photo}
          alt={t('card.photoAlt', { name: title })}
          fallbackLabel={university.shortName ?? undefined}
          sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
          className="aspect-[16/9]"
        />
        <RankBadge university={university} className="absolute top-3 left-3" />
        <SaveButton
          id={university.id}
          name={title}
          look="icon"
          className="absolute top-3 right-3"
        />
        <UniversityLogo
          src={university.logo}
          name={university.name}
          shortName={university.shortName}
          className="absolute -bottom-6 left-5 size-14"
        />
      </div>
      <div className="flex flex-1 flex-col p-5 pt-8">
        <p className="text-muted flex items-center gap-2 text-sm">
          <Flag code={university.country} />
          <span className="truncate">{where(university)}</span>
        </p>
        <h3 className="mt-2 text-lg leading-snug font-bold break-words">
          <Link to={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {title}
          </Link>
        </h3>
        {matches?.length ? (
          <MatchedPrograms matches={matches} university={university} />
        ) : (
          <KeyFacts university={university} />
        )}
        <div className="relative z-10 mt-auto flex items-center justify-between gap-2 pt-5">
          <CompareButton id={university.id} name={title} size="sm" className="-ml-2" />
          <Link
            to={href}
            className={buttonClass('primary', 'sm')}
            aria-label={`${t('common.details')}: ${title}`}
          >
            {t('common.details')}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <UniversityAdminActions id={university.id} name={title} compact className="mt-3" />
      </div>
    </article>
  );
}

export function UniversityCardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden>
      <Skeleton className="aspect-[16/9] rounded-none" />
      <div className="space-y-3 p-5 pt-8">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-6 w-4/5" />
        <div className="grid grid-cols-2 gap-3 pt-3">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
        <div className="flex justify-between pt-2">
          <Skeleton className="h-11 w-24" />
          <Skeleton className="h-11 w-24" />
        </div>
      </div>
    </div>
  );
}

/** Compact card used in the home page strip. */
export function UniversityMiniCard({ university }: { university: University }) {
  const { name } = useLocale();
  const { t } = useTranslation();
  const where = useWhere();
  const title = name(university);
  return (
    <Link
      to={`/university/${university.id}`}
      className="card group flex w-64 shrink-0 snap-start flex-col overflow-hidden transition-shadow hover:shadow-[var(--shadow-lift)] sm:w-72"
    >
      <div className="relative">
        <Photo
          src={university.photo}
          alt={t('card.photoAlt', { name: title })}
          fallbackLabel={university.shortName}
          className="aspect-[4/3]"
        />
        <RankBadge university={university} className="absolute bottom-3 left-3" />
      </div>
      <div className="flex items-start gap-3 p-4">
        <UniversityLogo
          src={university.logo}
          name={university.name}
          shortName={university.shortName}
          className="size-10"
        />
        <div className="min-w-0">
          <p className="text-muted flex items-center gap-2 text-xs">
            <Flag code={university.country} />
            <span className="truncate">{where(university)}</span>
          </p>
          <p className="font-display text-ink group-hover:text-primary mt-1 line-clamp-2 font-bold">
            {title}
          </p>
        </div>
      </div>
    </Link>
  );
}
