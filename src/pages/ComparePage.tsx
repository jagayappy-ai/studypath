import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GitCompareArrows, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Flag } from '@/components/ui/Flag';
import { UniversityLogo } from '@/components/ui/UniversityLogo';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StateMessage';
import { TuitionValue } from '@/components/university/UniversityCard';
import { useWhere } from '@/hooks/useWhere';
import { MAX_COMPARE, useCollections } from '@/context/collections';
import { useUniversitiesByIds, useUniversityIndex } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { formatDate, formatNumber } from '@/lib/format';
import type { University } from '@/types';
import { useSeo } from '@/hooks/useSeo';

type Row = {
  label: string;
  render: (u: University) => ReactNode;
  best?: (list: University[]) => string | undefined;
};

const dash = (v?: number | string) => (v === undefined || v === '' ? '—' : v);

/** Marks the lowest value in a numeric row. */
const lowest = (get: (u: University) => number | undefined) => (list: University[]) => {
  const vals = list
    .map((u) => ({ id: u.id, v: get(u) }))
    .filter((x): x is { id: string; v: number } => x.v !== undefined);
  if (vals.length < 2) return undefined;
  return vals.sort((a, b) => a.v - b.v)[0].id;
};

export default function ComparePage() {
  useSeo({ page: 'compare', path: '/compare' });
  const { t } = useTranslation();
  const { l, locale, name, country } = useLocale();
  const where = useWhere();
  const { compare, removeCompare, toggleCompare, clearCompare } = useCollections();
  const { data, isLoading, isError, refetch } = useUniversitiesByIds(compare);
  const { data: index } = useUniversityIndex();
  const list = (data ?? []).filter((u) => compare.includes(u.id));

  const rows: Row[] = [
    { label: t('compare.rows.section'), render: (u) => t(`sections.${u.section}.short`) },
    {
      label: t('compare.rows.location'),
      render: (u) => where(u),
    },
    {
      label: t('compare.rows.rank'),
      render: (u) => (u.rank !== undefined ? `#${u.rank} QS` : '—'),
    },
    {
      label: t('compare.rows.tuition'),
      render: (u) => <TuitionValue university={u} />,
      best: lowest((u) => u.tuitionUsd?.min),
    },
    {
      label: t('compare.rows.acceptance'),
      render: (u) => (u.acceptanceRate !== undefined ? `${u.acceptanceRate}%` : '—'),
    },
    { label: t('compare.rows.gpa'), render: (u) => dash(u.requirements?.gpa) },
    { label: t('compare.rows.ielts'), render: (u) => dash(u.requirements?.ielts) },
    { label: t('compare.rows.toefl'), render: (u) => dash(u.requirements?.toefl) },
    { label: t('compare.rows.sat'), render: (u) => dash(u.requirements?.sat) },
    {
      label: t('compare.rows.dtm'),
      render: (u) =>
        u.scoreRange
          ? `${formatNumber(u.scoreRange[0], locale)}–${formatNumber(u.scoreRange[1], locale)} (${u.scoreYear})`
          : '—',
    },
    {
      label: t('compare.rows.scholarships'),
      render: (u) =>
        u.scholarships.length ? u.scholarships.map((s) => l(s.name)).join(', ') : '—',
    },
    {
      label: t('compare.rows.languages'),
      render: (u) =>
        u.languages.length
          ? u.languages.map((x) => t(`instructionLanguages.${x}`)).join(', ')
          : '—',
    },
    {
      label: t('compare.rows.intakes'),
      render: (u) =>
        u.intakeMonths.length
          ? u.intakeMonths.map((m) => t(`months.${m}` as 'months.1')).join(', ')
          : '—',
    },
    {
      label: t('compare.rows.deadline'),
      render: (u) => {
        const d =
          u.deadlines.find((x) => x.type === 'regular') ??
          u.deadlines.find((x) => x.type === 'dtm-exam');
        return d ? formatDate(d.date, locale) : '—';
      },
    },
    {
      label: t('compare.rows.students'),
      render: (u) => (u.students ? formatNumber(u.students, locale) : '—'),
    },
  ];

  const available = index?.filter((u) => !compare.includes(u.id)) ?? [];

  const picker = compare.length < MAX_COMPARE && (
    <div className="border-line flex h-full min-h-40 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-4 text-center">
      <Plus className="text-muted size-5" aria-hidden />
      <label className="w-full text-sm font-semibold">
        <span className="mb-2 block">{t('compare.add')}</span>
        <Select value="" onChange={(e) => e.target.value && toggleCompare(e.target.value)}>
          <option value="">{t('compare.addPlaceholder')}</option>
          <optgroup label={t('sections.foreign.title')}>
            {available
              .filter((u) => u.section === 'foreign')
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {name(u)}
                </option>
              ))}
          </optgroup>
          <optgroup label={t('sections.local.title')}>
            {available
              .filter((u) => u.section === 'local')
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {name(u)}
                </option>
              ))}
          </optgroup>
        </Select>
      </label>
    </div>
  );

  return (
    <>
      <PageHeader
        title={t('compare.title')}
        subtitle={t('compare.subtitle')}
        aside={
          compare.length > 0 && (
            <Button variant="outline" onClick={clearCompare}>
              <Trash2 className="size-4" aria-hidden />
              {t('compare.clear')}
            </Button>
          )
        }
      />
      <div className="container-page py-8">
        {compare.length === 0 ? (
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
            <EmptyState
              icon={GitCompareArrows}
              title={t('compare.emptyTitle')}
              text={t('compare.emptyText')}
              action={<ButtonLink to="/universities">{t('compare.browse')}</ButtonLink>}
            />
            <div className="card p-5">{picker}</div>
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading && !data ? (
          <Skeleton className="h-[480px]" />
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px] table-fixed text-sm">
              <caption className="sr-only">{t('compare.title')}</caption>
              <colgroup>
                <col className="w-44" />
                {Array.from({ length: MAX_COMPARE }, (_, i) => (
                  <col key={i} />
                ))}
              </colgroup>
              <thead>
                <tr className="align-top">
                  <td className="p-4" />
                  {list.map((u) => (
                    <th
                      key={u.id}
                      scope="col"
                      className="border-line border-l p-4 text-left font-normal"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <UniversityLogo
                          src={u.logo}
                          name={u.name}
                          shortName={u.shortName}
                          className="size-11"
                        />
                        <button
                          type="button"
                          onClick={() => removeCompare(u.id)}
                          aria-label={`${t('common.remove')}: ${name(u)}`}
                          className="text-muted hover:bg-surface-2 hover:text-ink grid size-11 place-items-center rounded-lg"
                        >
                          <X className="size-4" aria-hidden />
                        </button>
                      </div>
                      <Link
                        to={`/university/${u.id}`}
                        className="font-display text-ink hover:text-primary mt-3 block text-base leading-snug font-bold"
                      >
                        {name(u)}
                      </Link>
                      <p className="text-muted mt-1 flex items-center gap-1.5 text-xs">
                        <Flag code={u.country} />
                        {country(u.country)}
                      </p>
                    </th>
                  ))}
                  {list.length < MAX_COMPARE && (
                    <td className="border-line border-l p-4" colSpan={MAX_COMPARE - list.length}>
                      {picker}
                    </td>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const best = row.best?.(list);
                  return (
                    <tr key={row.label} className="border-line border-t">
                      <th
                        scope="row"
                        className="bg-bg/60 text-muted p-4 text-left text-xs font-semibold"
                      >
                        {row.label}
                      </th>
                      {list.map((u) => (
                        <td
                          key={u.id}
                          className={`border-line text-ink border-l p-4 font-medium ${best === u.id ? 'bg-success-soft' : ''}`}
                        >
                          {row.render(u)}
                        </td>
                      ))}
                      {list.length < MAX_COMPARE && (
                        <td className="border-line border-l" colSpan={MAX_COMPARE - list.length} />
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
