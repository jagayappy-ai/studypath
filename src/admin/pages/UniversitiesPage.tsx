import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Pencil, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { UniversityLogo } from '@/components/ui/UniversityLogo';
import { formatNumber } from '@/lib/format';
import { listCountries, listUniversities, PAGE_SIZE, type UniversityListFilter } from '../api';
import { CountryFlag } from '../CountryFlag';
import { Card, ErrorBox, PageTitle, TableWrap, td, th } from '../ui';

export default function UniversitiesPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const filter: UniversityListFilter = {
    q: params.get('q') ?? '',
    section: (params.get('section') as UniversityListFilter['section']) ?? '',
    country: params.get('country') ?? '',
    page: Math.max(1, Number(params.get('page')) || 1),
  };
  const [text, setText] = useState(filter.q);
  const update = (next: Partial<UniversityListFilter>) => {
    const merged = { ...filter, page: 1, ...next };
    const p = new URLSearchParams();
    if (merged.q) p.set('q', merged.q);
    if (merged.section) p.set('section', merged.section);
    if (merged.country) p.set('country', merged.country);
    if (merged.page > 1) p.set('page', String(merged.page));
    setParams(p, { replace: true });
  };

  const countries = useQuery({ queryKey: ['admin', 'countries'], queryFn: listCountries });
  const list = useQuery({
    queryKey: ['admin', 'universities', filter],
    queryFn: () => listUniversities(filter),
    placeholderData: keepPreviousData,
  });
  const flags = new Map((countries.data ?? []).map((c) => [c.code, c.flag_url]));
  const pageCount = Math.ceil((list.data?.total ?? 0) / PAGE_SIZE);

  return (
    <>
      <PageTitle
        title={t('admin.universities.title')}
        text={
          list.data
            ? t('admin.universities.count', {
                count: list.data.total,
                n: formatNumber(list.data.total, i18n.language),
              })
            : t('admin.universities.text')
        }
        action={
          <ButtonLink to="/admin/universities/new">
            <Plus className="size-4" aria-hidden />
            {t('admin.universities.add')}
          </ButtonLink>
        }
      />
      <Card>
        <form
          className="mb-4 grid gap-3 md:grid-cols-[1fr_12rem_14rem]"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: text.trim() });
          }}
        >
          <div className="relative">
            <Search
              className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => text.trim() !== filter.q && update({ q: text.trim() })}
              placeholder={t('admin.universities.search')}
              aria-label={t('admin.universities.search')}
              className="input pl-9"
              data-testid="admin-uni-search"
            />
          </div>
          <Select
            aria-label={t('admin.universities.section')}
            value={filter.section}
            onChange={(e) => update({ section: e.target.value as UniversityListFilter['section'] })}
          >
            <option value="">{t('admin.common.all')}</option>
            <option value="foreign">{t('sections.foreign.short')}</option>
            <option value="local">{t('admin.dashboard.local')}</option>
          </Select>
          <Select
            aria-label={t('filters.country')}
            value={filter.country}
            onChange={(e) => update({ country: e.target.value })}
          >
            <option value="">{t('admin.universities.allCountries')}</option>
            {(countries.data ?? []).map((c) => (
              <option key={c.code} value={c.code}>
                {c.name_en}
              </option>
            ))}
          </Select>
        </form>
        <ErrorBox error={list.error} />
        {!list.data ? (
          <Skeleton className="h-96 w-full" />
        ) : list.data.rows.length === 0 ? (
          <p className="text-muted py-10 text-center text-sm">{t('admin.common.nothing')}</p>
        ) : (
          <TableWrap>
            <table className="w-full text-sm" data-testid="admin-uni-table">
              <thead>
                <tr>
                  <th className={th}>{t('admin.common.name')}</th>
                  <th className={th}>{t('filters.country')}</th>
                  <th className={th}>{t('admin.common.source')}</th>
                  <th className={th}>
                    <span className="sr-only">{t('admin.common.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.data.rows.map((u) => (
                  <tr key={u.id}>
                    <td className={td}>
                      <Link
                        to={`/admin/universities/${u.id}`}
                        className="flex min-w-0 items-center gap-3"
                      >
                        <UniversityLogo
                          src={u.logo_url ?? undefined}
                          name={u.name}
                          shortName={u.short_name ?? undefined}
                          className="size-9 shrink-0"
                        />
                        <span className="min-w-0">
                          <span className="hover:text-primary block max-w-[22rem] truncate font-semibold">
                            {u.name}
                          </span>
                          <span className="text-muted block text-xs">{u.id}</span>
                        </span>
                      </Link>
                    </td>
                    <td className={td}>
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <CountryFlag code={u.country_code} url={flags.get(u.country_code)} />
                        {u.country_code}
                        <span className="text-muted text-xs">
                          {u.section === 'local'
                            ? t('admin.dashboard.local')
                            : t('sections.foreign.short')}
                        </span>
                      </span>
                    </td>
                    <td className={td}>
                      <span className="flex flex-wrap gap-1">
                        {u.verified || u.facts_verified ? (
                          <Badge tone="success">{t('source.official')}</Badge>
                        ) : (
                          <Badge>{t('source.unverified')}</Badge>
                        )}
                        {u.edited_by_admin && (
                          <Badge tone="accent">{t('admin.universities.edited')}</Badge>
                        )}
                      </span>
                    </td>
                    <td className={`${td} text-right`}>
                      <Link
                        to={`/admin/universities/${u.id}`}
                        aria-label={`${t('admin.common.edit')}: ${u.name}`}
                        className="text-muted hover:text-primary inline-grid size-11 place-items-center rounded-lg"
                      >
                        <Pencil className="size-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        <Pagination
          className="mt-5"
          page={filter.page}
          pageCount={pageCount}
          onChange={(page) => update({ page })}
        />
      </Card>
    </>
  );
}
