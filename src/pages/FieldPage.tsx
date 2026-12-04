import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Roadmap } from '@/components/roadmap/Roadmap';
import {
  BookOpen,
  Briefcase,
  ClipboardCheck,
  GraduationCap,
  Globe2,
  School,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FilterSidebar } from '@/components/filters/FilterSidebar';
import { FiltersLayout } from '@/components/filters/FiltersLayout';
import { SortSelect } from '@/components/filters/SortSelect';
import { Button } from '@/components/ui/Button';
import { Flag } from '@/components/ui/Flag';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { SourceNote } from '@/components/ui/SourceNote';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { UniversityGrid } from '@/components/university/UniversityGrid';
import { Panel, ScoreTile } from '@/components/university/detail/shared';
import { useField, useFieldOverview, useUniversities } from '@/hooks/queries';
import { useFilterParams } from '@/hooks/useFilterParams';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import type { FieldId, Section } from '@/types';

function ChipList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((x) => (
        <li
          key={x}
          className="bg-primary-soft text-primary rounded-full px-3 py-1 text-sm font-semibold"
        >
          {x}
        </li>
      ))}
    </ul>
  );
}

function Universities({
  field,
  local,
  foreign,
}: {
  field: FieldId;
  local: number;
  foreign: number;
}) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const section: Section = params.get('in') === 'foreign' ? 'foreign' : 'local';
  const { filters, update, reset, activeCount } = useFilterParams();
  const [resetKey, setResetKey] = useState(0);
  const query = useUniversities({ ...filters, section, fields: [field] });
  const data = query.data;

  const clear = () => {
    reset(['in']);
    setResetKey((k) => k + 1);
  };
  const choose = (next: Section) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams();
        if (next === 'foreign') p.set('in', 'foreign');
        const sort = prev.get('sort');
        if (sort) p.set('sort', sort);
        return p;
      },
      { replace: true },
    );

  return (
    <section className="mt-10" aria-labelledby="field-universities">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="field-universities" className="text-2xl font-extrabold">
          {t('fieldPage.universities')}
        </h2>
        <div
          role="group"
          aria-label={t('fieldPage.universities')}
          className="border-line bg-bg inline-flex rounded-lg border p-0.5"
        >
          {(
            [
              ['local', t('fieldPage.inUzbekistan', { count: local })],
              ['foreign', t('fieldPage.abroad', { count: foreign })],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={section === value}
              onClick={() => choose(value)}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-md px-3.5 text-sm font-semibold transition-colors',
                section === value ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink',
              )}
            >
              {value === 'local' ? <Flag code="UZ" /> : <Globe2 className="size-4" aria-hidden />}
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-6">
        <FiltersLayout
          activeCount={activeCount}
          onReset={clear}
          total={data?.total}
          sidebar={
            <FilterSidebar
              key={`${section}-${resetKey}`}
              section={section}
              filters={filters}
              update={update}
              hide={section === 'local' ? ['field', 'country'] : ['field']}
            />
          }
          toolbar={<SortSelect value={filters.sort} onChange={(sort) => update({ sort })} />}
        >
          <UniversityGrid
            items={data?.items}
            isLoading={query.isLoading}
            isFetching={query.isFetching && !query.isLoading}
            isError={query.isError}
            onRetry={() => void query.refetch()}
            skeletonCount={6}
            empty={
              <EmptyState
                title={t('empty.title')}
                text={t('empty.text')}
                action={
                  <Button variant="outline" onClick={clear}>
                    {t('empty.action')}
                  </Button>
                }
              />
            }
          />
          {data && (
            <Pagination
              className="mt-10"
              page={data.page}
              pageCount={data.pageCount}
              onChange={(page) => update({ page })}
            />
          )}
        </FiltersLayout>
      </div>
    </section>
  );
}

/** Everything about one field of study: what you learn, careers, subjects, scores, universities. */
export default function FieldPage() {
  const { slug = '' } = useParams();
  const { t } = useTranslation();
  const { l, locale } = useLocale();
  const field = useField(slug);
  const overview = useFieldOverview(slug);
  const info = field.data;
  useSeo({
    page: 'field',
    title: info ? l(info.name) : undefined,
    description: info ? l(info.about) || undefined : undefined,
  });

  if (field.isError) return <ErrorState onRetry={() => void field.refetch()} />;
  if (field.isLoading)
    return (
      <div className="container-page space-y-4 py-10" role="status" aria-busy="true">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40" />
      </div>
    );
  if (!info)
    return (
      <div className="container-page py-16">
        <EmptyState
          title={t('fieldPage.notFound')}
          text={t('fieldPage.notFoundText')}
          action={
            <Link to="/search" className="text-primary font-semibold">
              {t('nav.search')}
            </Link>
          }
        />
      </div>
    );

  const o = overview.data;
  const careers = (o?.professions ?? []).map((names) => names[locale]?.[0] ?? names.en[0]);
  const about = l(info.about);

  return (
    <>
      <PageHeader
        eyebrow={t('fieldPage.eyebrow')}
        title={l(info.name)}
        subtitle={about || undefined}
      />
      <div className="container-page py-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title={t('fieldPage.study')}>
            <p className="text-ink flex gap-3 leading-relaxed">
              <BookOpen className="text-primary mt-1 size-5 shrink-0" aria-hidden />
              {about || t('fieldPage.noAbout')}
            </p>
          </Panel>
          <Panel title={t('fieldPage.careers')}>
            {overview.isLoading ? (
              <Skeleton className="h-16" />
            ) : careers.length ? (
              <div className="flex gap-3">
                <Briefcase className="text-primary mt-1 size-5 shrink-0" aria-hidden />
                <ChipList items={careers} />
              </div>
            ) : (
              <p className="text-muted text-sm">{t('common.noData')}</p>
            )}
          </Panel>
          <Panel title={t('fieldPage.schoolSubjects')}>
            <div className="flex gap-3">
              <School className="text-primary mt-1 size-5 shrink-0" aria-hidden />
              {info.schoolSubjects.length ? (
                <ChipList
                  items={info.schoolSubjects.map((s) =>
                    t(`fieldPage.subjects.${s}` as 'fieldPage.subjects.math'),
                  )}
                />
              ) : (
                <p className="text-muted text-sm">{t('common.noData')}</p>
              )}
            </div>
          </Panel>
          <Panel title={t('fieldPage.abroadExams')}>
            <div className="flex gap-3">
              <GraduationCap className="text-primary mt-1 size-5 shrink-0" aria-hidden />
              {info.abroadExams.length ? (
                <ul className="space-y-2 text-sm">
                  {info.abroadExams.map((e) => (
                    <li key={e}>
                      <span className="text-ink font-semibold">
                        {t(`fieldPage.exams.${e}.name` as 'fieldPage.exams.ielts.name')}
                      </span>
                      <span className="text-muted block">
                        {t(`fieldPage.exams.${e}.text` as 'fieldPage.exams.ielts.text')}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-sm">{t('common.noData')}</p>
              )}
            </div>
          </Panel>
          <Panel title={t('fieldPage.dtmSubjects')} subtitle={t('fieldPage.dtmSubjectsLead')}>
            {overview.isLoading ? (
              <Skeleton className="h-24" />
            ) : o?.dtmSubjects.length ? (
              <ul className="space-y-2">
                {o.dtmSubjects.map((p) => (
                  <li
                    key={p.subjects.join('|')}
                    className="border-line flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm"
                  >
                    <span className="text-ink font-semibold">
                      1. {p.subjects[0]} · 2. {p.subjects[1]}
                    </span>
                    <span className="text-muted shrink-0 text-xs">
                      {t('fieldPage.directionsCount', { count: p.programs })}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted text-sm">{t('fieldPage.noDtm')}</p>
            )}
          </Panel>
          <Panel
            title={t('fieldPage.scores')}
            subtitle={
              o?.contract && o.scoreYear
                ? t('fieldPage.scoresLead', { year: o.scoreYear, count: o.contract.count })
                : undefined
            }
          >
            {overview.isLoading ? (
              <Skeleton className="h-24" />
            ) : o?.contract ? (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <ScoreTile
                    label={t('fieldPage.min')}
                    value={formatNumber(o.contract.min, locale)}
                  />
                  <ScoreTile
                    label={t('fieldPage.median')}
                    value={formatNumber(Math.round(o.contract.median * 10) / 10, locale)}
                    highlight
                  />
                  <ScoreTile
                    label={t('fieldPage.max')}
                    value={formatNumber(o.contract.max, locale)}
                  />
                </div>
                {!o.grant && <p className="text-muted mt-3 text-xs">{t('fieldPage.grantNote')}</p>}
                <Link
                  to="/checker"
                  className="text-primary mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
                >
                  <TrendingUp className="size-4" aria-hidden />
                  {t('howto.checkChance')}
                </Link>
                <SourceNote source="dtm" className="mt-2" />
              </>
            ) : (
              <p className="text-muted flex gap-2 text-sm">
                <ClipboardCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t('fieldPage.noScores')}
              </p>
            )}
          </Panel>
        </div>
        <Roadmap fields={[info.id]} className="mt-8" />
        <Universities field={info.id} local={o?.local ?? 0} foreign={o?.foreign ?? 0} />
      </div>
    </>
  );
}
