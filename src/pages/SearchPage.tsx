import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Globe2,
  Info,
  Search as SearchIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Flag } from '@/components/ui/Flag';
import { hasFlag } from '@/lib/flags';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/StateMessage';
import { FilterSidebar } from '@/components/filters/FilterSidebar';
import { FiltersLayout } from '@/components/filters/FiltersLayout';
import { SortSelect } from '@/components/filters/SortSelect';
import { NameSearch } from '@/components/search/NameSearch';
import { SearchAutocomplete } from '@/components/search/SearchAutocomplete';
import { UniversityGrid } from '@/components/university/UniversityGrid';
import {
  useDirectory,
  useProgramMatches,
  useSearchResolution,
  useUniversities,
} from '@/hooks/queries';
import { useFilterParams } from '@/hooks/useFilterParams';
import { useLocale } from '@/hooks/useLocale';
import { directoryKeywordFor, POPULAR_QUERIES } from '@/services';
import type { FieldId, ProgramMatch, Section, UniversityFilters } from '@/types';
import { cn } from '@/lib/cn';
import { useSeo } from '@/hooks/useSeo';
import { useSaveSearch } from '@/hooks/userQueries';
import { useToast } from '@/context/toast';

/** URL parameters that are not part of a saved search. */
const NOT_SAVED = ['q', 'page', 'lpage'];

const GROUP_SIZE = 6;

function ResultGroup({
  section,
  filters,
  page,
  onPage,
  onReset,
  matches,
}: {
  section: Section;
  filters: UniversityFilters;
  page: number;
  onPage: (p: number) => void;
  onReset: () => void;
  matches?: Record<string, ProgramMatch[]>;
}) {
  const { t } = useTranslation();
  const q = useUniversities({ ...filters, section, page, pageSize: GROUP_SIZE });
  const title = section === 'foreign' ? t('search.foreignGroup') : t('search.localGroup');
  return (
    <section aria-labelledby={`group-${section}`} className="mb-12">
      <div className="border-line mb-4 flex items-baseline justify-between gap-4 border-b pb-3">
        <h2 id={`group-${section}`} className="flex items-center gap-2.5 text-xl font-extrabold">
          {section === 'local' ? (
            <Flag code="UZ" />
          ) : (
            <Globe2 className="text-primary size-5" aria-hidden />
          )}
          {title}
        </h2>
        {q.data && (
          <span className="text-muted text-sm">{t('common.results', { count: q.data.total })}</span>
        )}
      </div>
      <UniversityGrid
        items={q.data?.items}
        isLoading={q.isLoading}
        isFetching={q.isFetching && !q.isLoading}
        isError={q.isError}
        onRetry={() => void q.refetch()}
        skeletonCount={3}
        matches={matches}
        empty={
          <EmptyState
            title={t('empty.title')}
            text={t('empty.text')}
            action={
              <Button variant="outline" onClick={onReset}>
                {t('empty.action')}
              </Button>
            }
          />
        }
      />
      {q.data && (
        <Pagination
          className="mt-6"
          page={q.data.page}
          pageCount={q.data.pageCount}
          onChange={onPage}
        />
      )}
    </section>
  );
}

function Directory({ term }: { term: string }) {
  const { t } = useTranslation();
  const q = useDirectory(term);
  return (
    <section aria-labelledby="directory-title" className="mt-4">
      <div className="border-line mb-4 flex flex-wrap items-center gap-3 border-b pb-3">
        <h2 id="directory-title" className="text-xl font-extrabold">
          {t('search.directory.title')}
        </h2>
        {q.data && (
          <Badge tone={q.data.source === 'live' ? 'success' : 'accent'}>
            {q.data.source === 'live' ? t('search.directory.live') : t('search.directory.offline')}
          </Badge>
        )}
      </div>
      <p className="text-muted mb-4 text-sm">{t('search.directory.subtitle')}</p>
      {q.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : q.data?.items.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {q.data.items.map((d) => (
            <li
              key={`${d.name}-${d.country}`}
              className="card flex min-w-0 items-center gap-3 px-4 py-3"
            >
              {hasFlag(d.countryCode) ? (
                <Flag code={d.countryCode} />
              ) : (
                <Globe2 className="text-muted size-4" aria-hidden />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-ink truncate font-semibold">{d.name}</p>
                <p className="text-muted text-xs">{d.country}</p>
              </div>
              {d.universityId ? (
                <Link
                  to={`/university/${d.universityId}`}
                  className="text-primary shrink-0 text-sm font-semibold hover:underline"
                >
                  {t('search.directory.inStudyPath')}
                </Link>
              ) : (
                d.website && (
                  <a
                    href={d.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary inline-flex shrink-0 items-center gap-1 text-sm font-semibold hover:underline"
                  >
                    {t('common.website')}
                    <ArrowUpRight className="size-3.5" aria-hidden />
                    <span className="sr-only">({t('common.opensInNewTab')})</span>
                  </a>
                )
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted text-sm">{t('search.directory.empty')}</p>
      )}
    </section>
  );
}

export default function SearchPage() {
  useSeo({ page: 'search', path: '/search' });
  const { t } = useTranslation();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const { filters, update, reset, params, setParams, activeCount } = useFilterParams();
  const q = params.get('q') ?? '';
  const [draft, setDraft] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    // Keep the input in sync when the URL changes (back/forward, popular chips).
    setPrevQ(q);
    setDraft(q);
  }
  const [resetKey, setResetKey] = useState(0);
  const resolution = useSearchResolution(q);
  const { notify } = useToast();
  const saveSearch = useSaveSearch();
  const [savedUrl, setSavedUrl] = useState('');
  const currentUrl = params.toString();
  const onSave = () => {
    const filters: Record<string, string> = {};
    params.forEach((value, key) => {
      if (!NOT_SAVED.includes(key) && value) filters[key] = value;
    });
    saveSearch.mutate(
      { query: q, filters },
      {
        onSuccess: () => {
          setSavedUrl(currentUrl);
          notify(t('search.searchSaved'));
        },
        onError: () => notify(t('search.saveFailed')),
      },
    );
  };
  const isSaved = savedUrl === currentUrl;

  const resolvedFields = resolution.data?.fields ?? [];
  const selected: FieldId[] = filters.fields?.length
    ? filters.fields.filter((f) => resolvedFields.includes(f))
    : resolvedFields;
  const noFieldMatch = !!resolution.data && resolvedFields.length === 0;

  const groupFilters: UniversityFilters = {
    ...filters,
    fields: noFieldMatch ? undefined : selected,
    query: noFieldMatch ? q : filters.query,
    matchFields: noFieldMatch ? undefined : selected,
    matchQuery: q,
  };

  const submit = (value: string) => {
    const v = value.trim();
    navigate(v ? `/search?q=${encodeURIComponent(v)}` : '/search');
  };

  const clear = () => {
    reset(['q']);
    setResetKey((k) => k + 1);
  };

  const toggleField = (f: FieldId) => {
    const next = selected.includes(f) ? selected.filter((x) => x !== f) : [...selected, f];
    if (next.length === 0) return;
    update({ fields: next.length === resolvedFields.length ? undefined : next });
  };

  const setLocalPage = (p: number) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (p > 1) next.set('lpage', String(p));
      else next.delete('lpage');
      return next;
    });

  const programs = useProgramMatches(noFieldMatch ? [] : selected, q);
  const directoryTerm = noFieldMatch ? q : directoryKeywordFor(selected[0]);

  return (
    <>
      <header className="border-line bg-surface border-b">
        <div className="container-page py-10 sm:py-12">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{t('search.pageTitle')}</h1>
          <p className="text-muted mt-3 max-w-2xl sm:text-lg">{t('search.pageSubtitle')}</p>
          <form
            role="search"
            className="mt-6 flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              submit(draft);
            }}
          >
            <SearchAutocomplete
              className="flex-1"
              label={t('search.fieldLabel')}
              hideLabel
              value={draft}
              onChange={setDraft}
              onSubmit={submit}
              autoFocus={!q}
            />
            <Button type="submit" size="lg" className="h-12">
              <SearchIcon className="size-4" aria-hidden />
              {t('search.submit')}
            </Button>
          </form>
          <NameSearch className="mt-5 max-w-3xl" label={t('nameSearch.orByName')} />
          {q && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={onSave}
              disabled={saveSearch.isPending || isSaved}
              aria-busy={saveSearch.isPending}
            >
              {isSaved ? (
                <BookmarkCheck className="text-primary size-4" aria-hidden />
              ) : (
                <Bookmark className="size-4" aria-hidden />
              )}
              {isSaved ? t('common.saved') : t('search.saveSearch')}
            </Button>
          )}
          <p className="text-muted mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span>{t('search.popular')}:</span>
            {POPULAR_QUERIES[locale].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setDraft(p);
                  submit(p);
                }}
                className={cn(
                  'rounded-full border px-3 py-1 transition-colors',
                  p === q
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line bg-bg text-ink hover:border-primary hover:text-primary',
                )}
              >
                {p}
              </button>
            ))}
          </p>
        </div>
      </header>

      <div className="container-page py-8">
        {!q ? (
          <EmptyState
            icon={SearchIcon}
            title={t('search.nothingTyped')}
            text={t('search.nothingTypedText')}
          />
        ) : (
          <>
            {resolution.isLoading ? (
              <Skeleton className="mb-8 h-28" />
            ) : noFieldMatch ? (
              <p className="bg-accent-soft text-accent-ink mb-8 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t('search.noFieldMatch', { query: q })}
              </p>
            ) : (
              <section aria-labelledby="leads-to" className="card mb-8 p-5 sm:p-6">
                <h2 id="leads-to" className="text-lg font-bold">
                  {t('search.leadsTo', { query: q })}
                </h2>
                {resolution.data!.professions.length > 0 && (
                  <p className="text-muted mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <Briefcase className="size-4" aria-hidden />
                    {t('search.matchedProfessions')}:
                    {resolution.data!.professions.map((p) => (
                      <span key={p.id} className="text-ink font-semibold first-letter:uppercase">
                        {p.names[locale][0]}
                      </span>
                    ))}
                  </p>
                )}
                <div
                  className="mt-4 flex flex-wrap gap-2"
                  role="group"
                  aria-label={t('filters.field')}
                >
                  {resolvedFields.map((f) => {
                    const on = selected.includes(f);
                    return (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleField(f)}
                        className={cn(
                          'rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors',
                          on
                            ? 'border-primary bg-primary text-on-primary'
                            : 'border-line bg-surface text-muted hover:text-ink line-through decoration-1',
                        )}
                      >
                        {t(`fields.${f}`)}
                      </button>
                    );
                  })}
                </div>
                <p className="text-muted mt-3 text-xs">{t('search.leadsToHint')}</p>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm">
                  <span className="text-muted">{t('fieldPage.aboutFields')}:</span>
                  {resolvedFields.map((f) => (
                    <Link
                      key={f}
                      to={`/field/${f}`}
                      className="text-primary inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline"
                    >
                      {t(`fields.${f}`)}
                    </Link>
                  ))}
                </p>
              </section>
            )}

            {resolution.data && (
              <FiltersLayout
                activeCount={activeCount}
                onReset={clear}
                sidebar={
                  <FilterSidebar
                    key={resetKey}
                    filters={filters}
                    update={update}
                    hide={noFieldMatch ? ['name'] : ['field']}
                  />
                }
                toolbar={<SortSelect value={filters.sort} onChange={(sort) => update({ sort })} />}
              >
                <ResultGroup
                  section="foreign"
                  filters={groupFilters}
                  page={filters.page ?? 1}
                  onPage={(page) => update({ page })}
                  onReset={clear}
                  matches={programs.data}
                />
                <ResultGroup
                  section="local"
                  filters={groupFilters}
                  page={Number(params.get('lpage') ?? 1)}
                  onPage={setLocalPage}
                  onReset={clear}
                  matches={programs.data}
                />
                {directoryTerm && <Directory term={directoryTerm} />}
              </FiltersLayout>
            )}
          </>
        )}
      </div>
    </>
  );
}
