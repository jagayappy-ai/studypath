import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Landmark,
  Route,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/components/ui/Button';
import { Flag } from '@/components/ui/Flag';
import { Photo } from '@/components/ui/Photo';
import { Skeleton } from '@/components/ui/Skeleton';
import { HeroSearch } from '@/components/search/HeroSearch';
import { UniversityMiniCard } from '@/components/university/UniversityCard';
import { useFeaturedUniversities, useSiteStats } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { POPULAR_QUERIES } from '@/services';
import type { CountryCode } from '@/types';
import { useSeo } from '@/hooks/useSeo';

/** Headline with the key phrase underlined by a hand-drawn amber stroke. */
function Headline() {
  const { t } = useTranslation();
  const title = t('home.title');
  const full = t('home.titleAccent');
  const idx = title.indexOf(full);
  // The underline goes under the words only; the final period stays next to
  // the last word (never alone on a new line).
  const accent = full.replace(/[.!?…]+$/, '');
  const before = idx >= 0 ? title.slice(0, idx) : title;
  const after = idx >= 0 ? title.slice(idx + accent.length) : '';
  return (
    <h1 className="text-[2.35rem] leading-[1.08] font-extrabold sm:text-5xl lg:text-[3.6rem]">
      {before}
      {idx >= 0 && (
        <span className="whitespace-nowrap">
          <span className="text-primary relative inline-block whitespace-normal">
            {accent}
            <svg
              viewBox="0 0 300 14"
              preserveAspectRatio="none"
              className="absolute -bottom-1.5 left-0 h-3 w-full"
              aria-hidden
            >
              <path
                d="M3 9c60-6 140-8 294-3"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          {after}
        </span>
      )}
    </h1>
  );
}

const FLOAT_SPOTS: { code: CountryCode; className: string; delay: number }[] = [
  { code: 'US', className: 'top-6 -left-6 xl:-left-12', delay: 0 },
  { code: 'GB', className: 'top-[42%] -right-4 xl:-right-8', delay: 0.6 },
  { code: 'KR', className: 'bottom-24 -left-8 xl:-left-14', delay: 1.2 },
  { code: 'UZ', className: '-bottom-5 right-10', delay: 1.8 },
];

function FloatingCountry({
  code,
  count,
  className,
  delay,
}: {
  code: CountryCode;
  count: number;
  className: string;
  delay: number;
}) {
  const { country } = useLocale();
  const { t } = useTranslation();
  return (
    <motion.div
      className={`absolute z-10 ${className}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: [0, -6, 0] }}
      transition={{
        opacity: { duration: 0.4, delay: 0.3 + delay / 3 },
        y: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay },
      }}
    >
      <Link
        to={code === 'UZ' ? '/uzbekistan' : `/universities?country=${code}`}
        className="border-line bg-surface flex items-center gap-3 rounded-xl border px-3.5 py-2.5 shadow-[var(--shadow-lift)] transition-transform hover:-translate-y-0.5"
      >
        <Flag code={code} className="h-5 w-[30px]" />
        <span className="leading-tight">
          <span className="text-ink block text-sm font-bold">{country(code)}</span>
          <span className="text-muted block text-xs">
            {count} {t('home.floatingLabel')}
          </span>
        </span>
      </Link>
    </motion.div>
  );
}

function HeroVisual() {
  const { data: stats } = useSiteStats();
  const { data: featured } = useFeaturedUniversities();
  const { name } = useLocale();
  const shots = (featured ?? []).filter((u) => u.photo).slice(0, 3);
  const shot = (i: number) => shots[i];
  const count = (code: CountryCode) => stats?.byCountry.find((c) => c.code === code)?.count ?? 0;
  return (
    <div className="relative mx-auto hidden w-full max-w-[460px] lg:block">
      <div className="grid grid-cols-[1.25fr_1fr] gap-4">
        <Photo
          src={shot(0)?.photo}
          alt={shot(0) ? name(shot(0)) : ''}
          fallbackLabel={shot(0)?.shortName}
          eager
          sizes="260px"
          className="row-span-2 aspect-[3/4.3] rounded-2xl"
        />
        <Photo
          src={shot(1)?.photo}
          alt={shot(1) ? name(shot(1)) : ''}
          fallbackLabel={shot(1)?.shortName}
          eager
          sizes="200px"
          className="mt-10 aspect-square rounded-2xl"
        />
        <div className="relative">
          <Photo
            src={shot(2)?.photo}
            alt={shot(2) ? name(shot(2)) : ''}
            fallbackLabel={shot(2)?.shortName}
            eager
            sizes="200px"
            className="aspect-[4/3.4] rounded-2xl"
          />
        </div>
      </div>
      <div
        className="bg-accent-soft absolute -top-5 -right-5 -z-10 size-40 rounded-2xl"
        aria-hidden
      />
      {stats &&
        FLOAT_SPOTS.map((s) => <FloatingCountry key={s.code} {...s} count={count(s.code)} />)}
    </div>
  );
}

function Stats() {
  const { t } = useTranslation();
  const { data } = useSiteStats();
  const items = [
    { value: data?.universities, label: t('home.stats.universities') },
    { value: data?.countries, label: t('home.stats.countries') },
    { value: data?.directions, label: t('home.stats.directions') },
    { value: data?.professions, label: t('home.stats.professions') },
  ];
  return (
    <section aria-label="StudyPath" className="container-page mt-16">
      <dl className="border-line grid grid-cols-2 gap-y-8 border-y py-8 md:grid-cols-4">
        {items.map((s, i) => (
          <div
            key={i}
            className="md:border-line px-4 md:border-l md:first:border-l-0 md:first:pl-0"
          >
            <dt className="sr-only">{s.label}</dt>
            <dd>
              {s.value === undefined ? (
                <Skeleton className="h-10 w-16" />
              ) : (
                <span className="font-display text-primary text-4xl font-extrabold tabular-nums">
                  {s.value}
                </span>
              )}
              <span className="text-muted mt-1 block max-w-[16ch] text-sm">{s.label}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Strip() {
  const { t } = useTranslation();
  const { data, isLoading } = useFeaturedUniversities();
  const scroller = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) =>
    scroller.current?.scrollBy({ left: dir * 300, behavior: 'smooth' });
  return (
    <section className="mt-20" aria-labelledby="strip-title">
      <div className="container-page flex items-end justify-between gap-6">
        <div>
          <h2 id="strip-title" className="text-2xl font-extrabold sm:text-3xl">
            {t('home.strip.title')}
          </h2>
          <p className="text-muted mt-2 max-w-xl">{t('home.strip.subtitle')}</p>
        </div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label={t('pagination.prev')}
            className="border-line bg-surface hover:border-muted/60 grid size-11 place-items-center rounded-full border"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label={t('pagination.next')}
            className="border-line bg-surface hover:border-muted/60 grid size-11 place-items-center rounded-full border"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      <ul
        ref={scroller}
        className="container-page mt-6 flex snap-x snap-mandatory [scrollbar-width:thin] gap-4 overflow-x-auto pb-4"
      >
        {isLoading
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i}>
                <Skeleton className="h-72 w-64 sm:w-72" />
              </li>
            ))
          : data?.map((u) => (
              <li key={u.id} className="flex">
                <UniversityMiniCard university={u} />
              </li>
            ))}
      </ul>
    </section>
  );
}

function HowItWorks() {
  const { t } = useTranslation();
  const steps = [
    { icon: Compass, key: 'step1' },
    { icon: ClipboardCheck, key: 'step2' },
    { icon: Route, key: 'step3' },
  ] as const;
  return (
    <section className="container-page mt-20" aria-labelledby="how-title">
      <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 id="how-title" className="text-2xl font-extrabold sm:text-3xl">
            {t('home.how.title')}
          </h2>
          <p className="text-muted mt-3">{t('home.how.subtitle')}</p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map(({ icon: Icon, key }, i) => (
            <li key={key} className="card relative p-6">
              <span className="font-display text-accent-ink text-sm font-extrabold tabular-nums">
                0{i + 1}
              </span>
              <Icon className="text-primary mt-4 size-7" strokeWidth={1.75} aria-hidden />
              <h3 className="mt-4 text-lg font-bold">{t(`home.how.${key}.title`)}</h3>
              <p className="text-muted mt-2 text-sm">{t(`home.how.${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function LocalBand() {
  const { t } = useTranslation();
  const { data } = useSiteStats();
  return (
    <section className="container-page mt-20">
      <div className="relative overflow-hidden rounded-2xl bg-[#1f2a6b] px-6 py-10 text-white sm:px-10 sm:py-12 dark:bg-[#222a52]">
        <svg
          className="absolute -right-10 -bottom-16 h-64 w-64 text-white/[0.06]"
          viewBox="0 0 100 100"
          aria-hidden
        >
          <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="50" cy="50" r="20" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
        <div className="relative grid gap-6 md:grid-cols-[auto_1fr_auto] md:items-center">
          <span className="grid size-14 place-items-center rounded-xl bg-white/10">
            <Landmark className="size-7 text-[#f2a93b]" aria-hidden />
          </span>
          <div>
            <h2 className="flex items-center gap-3 text-2xl font-extrabold text-white">
              <Flag code="UZ" className="h-5 w-[30px]" />
              {t('home.local.title')}
            </h2>
            <p className="mt-2 max-w-2xl text-white/75">
              {t('home.local.text', { count: data?.local ?? 16 })}
            </p>
          </div>
          <Link
            to="/uzbekistan"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#f2a93b] px-5 font-semibold text-[#2b1a00] transition hover:brightness-95"
          >
            {t('home.local.cta')}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  useSeo({ page: 'home', path: '/' });
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { data: stats } = useSiteStats();

  return (
    <>
      <section className="relative overflow-hidden pt-10 sm:pt-16">
        <div className="container-page grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <p className="eyebrow mb-5">{t('home.eyebrow')}</p>
            <Headline />
            <p className="text-muted mt-6 max-w-xl text-lg">
              {t('home.subtitle', { count: stats?.universities ?? 48 })}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to="/universities" size="lg">
                {t('home.ctaForeign')}
                <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              <ButtonLink to="/uzbekistan" size="lg" variant="outline">
                <Flag code="UZ" />
                {t('home.ctaLocal')}
              </ButtonLink>
            </div>
          </motion.div>
          <HeroVisual />
        </div>

        <div className="container-page mt-12 lg:mt-16">
          <HeroSearch />
          <p className="text-muted mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span>{t('search.popular')}:</span>
            {POPULAR_QUERIES[locale].map((q) => (
              <Link
                key={q}
                to={`/search?q=${encodeURIComponent(q)}`}
                className="border-line bg-surface text-ink hover:border-primary hover:text-primary rounded-full border px-3 py-1 transition-colors"
              >
                {q}
              </Link>
            ))}
          </p>
        </div>
      </section>

      <Stats />
      <Strip />
      <HowItWorks />
      <LocalBand />
    </>
  );
}
