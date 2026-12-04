import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Flag } from '@/components/ui/Flag';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState } from '@/components/ui/StateMessage';
import { FilterSidebar } from '@/components/filters/FilterSidebar';
import { FiltersLayout } from '@/components/filters/FiltersLayout';
import { SortSelect } from '@/components/filters/SortSelect';
import { NameSearch } from '@/components/search/NameSearch';
import { UniversityGrid } from '@/components/university/UniversityGrid';
import { useUniversities } from '@/hooks/queries';
import { useFilterParams } from '@/hooks/useFilterParams';
import type { Section } from '@/types';
import { useSeo } from '@/hooks/useSeo';
import { AddUniversityButton } from '@/components/university/AdminActions';

export default function UniversitiesPage({ section }: { section: Section }) {
  useSeo({ page: section === 'foreign' ? 'foreign' : 'local' });
  const { t } = useTranslation();
  const { filters, update, reset, activeCount } = useFilterParams();
  const [resetKey, setResetKey] = useState(0);
  const query = useUniversities({ ...filters, section });
  const data = query.data;

  const clear = () => {
    reset();
    setResetKey((k) => k + 1);
  };

  const from = data ? (data.page - 1) * data.pageSize + 1 : 0;
  const to = data ? Math.min(data.page * data.pageSize, data.total) : 0;

  return (
    <>
      <PageHeader
        eyebrow={
          section === 'local' ? (
            <span className="inline-flex items-center gap-2">
              <Flag code="UZ" />
              {t('sections.local.short')}
            </span>
          ) : (
            t('sections.foreign.short')
          )
        }
        title={t(`sections.${section}.title`)}
        subtitle={t(`sections.${section}.subtitle`)}
        aside={
          <div className="flex w-full flex-col gap-3 md:w-96">
            <AddUniversityButton className="self-start md:self-end" />
            <NameSearch className="w-full" />
          </div>
        }
      />
      <div className="container-page py-8">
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
              hide={section === 'local' ? ['country'] : []}
            />
          }
          toolbar={
            <>
              <p className="text-muted text-sm" aria-live="polite">
                {data && data.total > 0 ? t('list.showing', { from, to, total: data.total }) : null}
              </p>
              <SortSelect value={filters.sort} onChange={(sort) => update({ sort })} />
            </>
          }
        >
          <UniversityGrid
            items={data?.items}
            isLoading={query.isLoading}
            isFetching={query.isFetching && !query.isLoading}
            isError={query.isError}
            onRetry={() => void query.refetch()}
            skeletonCount={9}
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
              onChange={(page) => {
                update({ page });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </FiltersLayout>
      </div>
    </>
  );
}
