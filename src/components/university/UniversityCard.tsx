import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { University } from '@/types';
import { buttonClass } from '@/components/ui/buttonStyles';
import { Flag } from '@/components/ui/Flag';
import { Photo } from '@/components/ui/Photo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useLocale } from '@/hooks/useLocale';
import { formatNumber, formatUsd } from '@/lib/format';
import { sizedPhoto } from '@/data/photos';
import { CompareButton, SaveButton } from './CollectionButtons';
import { RankBadge } from './RankBadge';

export function TuitionValue({ university }: { university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  if (university.local && university.local.contractFeeUzs) {
    return (
      <>
        {t('common.contractUzs', { amount: formatNumber(university.local.contractFeeUzs, locale) })}
      </>
    );
  }
  if (university.tuitionUsd.max === 0) return <>{t('common.free')}</>;
  return (
    <>
      {t('common.from')} {formatUsd(university.tuitionUsd.min, locale)}
    </>
  );
}

export function UniversityCard({ university }: { university: University }) {
  const { t } = useTranslation();
  const { l } = useLocale();
  const href = `/university/${university.id}`;

  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition-shadow duration-200 hover:shadow-[var(--shadow-lift)]">
      <div className="relative">
        <Photo
          src={sizedPhoto(university.photo, 640)}
          alt={`${university.name} campus`}
          fallbackLabel={university.shortName}
          className="aspect-[16/10] transition-transform duration-500"
        />
        <RankBadge university={university} className="absolute top-3 left-3" />
        <SaveButton
          id={university.id}
          name={university.name}
          look="icon"
          className="absolute top-3 right-3"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-muted flex items-center gap-2 text-sm">
          <Flag code={university.country} />
          <span className="truncate">
            {l(university.city)}, {t(`countries.${university.country}`)}
          </span>
        </p>
        <h3 className="mt-2 text-lg leading-snug font-bold">
          <Link to={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {university.name}
          </Link>
        </h3>
        <dl className="border-line mt-4 grid grid-cols-2 gap-3 border-t pt-4 text-sm">
          <div>
            <dt className="text-muted text-xs">{t('common.tuition')}</dt>
            <dd className="text-ink mt-0.5 font-semibold">
              <TuitionValue university={university} />
            </dd>
          </div>
          <div>
            <dt className="text-muted text-xs">{t('common.acceptance')}</dt>
            <dd className="text-ink mt-0.5 font-semibold tabular-nums">
              {university.acceptanceRate}%
            </dd>
          </div>
        </dl>
        <div className="relative z-10 mt-5 flex items-center justify-between gap-2 pt-1">
          <CompareButton id={university.id} name={university.name} size="sm" className="-ml-2" />
          <Link
            to={href}
            className={buttonClass('primary', 'sm')}
            aria-label={`${t('common.details')}: ${university.name}`}
          >
            {t('common.details')}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function UniversityCardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden>
      <Skeleton className="aspect-[16/10] rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-6 w-4/5" />
        <div className="grid grid-cols-2 gap-3 pt-3">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </div>
        <div className="flex justify-between pt-2">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>
      </div>
    </div>
  );
}

/** Compact horizontal card used in the home page strip. */
export function UniversityMiniCard({ university }: { university: University }) {
  const { t } = useTranslation();
  const { l } = useLocale();
  return (
    <Link
      to={`/university/${university.id}`}
      className="card group flex w-64 shrink-0 snap-start flex-col overflow-hidden transition-shadow hover:shadow-[var(--shadow-lift)] sm:w-72"
    >
      <div className="relative">
        <Photo
          src={sizedPhoto(university.photo, 480)}
          alt={`${university.name} campus`}
          fallbackLabel={university.shortName}
          className="aspect-[4/3]"
        />
        <RankBadge university={university} className="absolute bottom-3 left-3" />
      </div>
      <div className="p-4">
        <p className="text-muted flex items-center gap-2 text-xs">
          <Flag code={university.country} />
          {t(`countries.${university.country}`)} · {l(university.city)}
        </p>
        <p className="font-display text-ink group-hover:text-primary mt-1.5 line-clamp-2 font-bold">
          {university.name}
        </p>
      </div>
    </Link>
  );
}
