import { useMemo, useState } from 'react';
import { Info, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DegreeLevel, Direction, StudyForm, University } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { SourceNote } from '@/components/ui/SourceNote';
import { ErrorState } from '@/components/ui/StateMessage';
import { useDirections } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { useSubject } from '@/hooks/useSubject';
import { formatNumber, normalize } from '@/lib/format';
import { Panel } from './shared';

const PAGE = 15;

function ScoreCell({ value }: { value: number | null | undefined }) {
  const { locale } = useLocale();
  if (value == null) return <span className="text-muted">—</span>;
  return <span className="font-semibold tabular-nums">{formatNumber(value, locale)}</span>;
}

function DirectionRow({ d, years }: { d: Direction; years: number[] }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const subject = useSubject();
  const byYear = new Map(d.scores.map((s) => [s[0], s]));
  return (
    <tr className="border-line hover:bg-bg border-b align-top last:border-b-0">
      <th scope="row" className="text-ink px-5 py-3 text-left font-semibold sm:px-7">
        <span className="block min-w-[12rem]">{d.name}</span>
        <span className="text-muted mt-1 flex flex-wrap gap-1.5 text-xs font-normal">
          {d.degree === 'master' && <Badge tone="primary">{t('degrees.master')}</Badge>}
          <span>{t(`forms.${d.form}`)}</span>
          <span aria-hidden>·</span>
          <span>{t(`instructionLanguages.${d.language}`)}</span>
        </span>
        {d.fields.length > 0 && (
          <span className="mt-1 block text-xs font-normal">
            {d.fields.map((f) => t(`fields.${f}`)).join(', ')}
          </span>
        )}
      </th>
      <td className="text-muted px-3 py-3 text-xs">
        {d.subjects.length ? d.subjects.map(subject).join(', ') : '—'}
      </td>
      <td className="px-3 py-3 text-xs tabular-nums">
        <span className="block whitespace-nowrap">
          {t('university.directions.grantShort')}: {d.grantQuota ?? '—'}
        </span>
        <span className="text-muted block whitespace-nowrap">
          {t('university.directions.contractShort')}: {d.contractQuota ?? '—'}
        </span>
      </td>
      <td className="px-3 py-3 text-xs whitespace-nowrap tabular-nums">
        {d.contractFee ? t('common.uzs', { amount: formatNumber(d.contractFee, locale) }) : '—'}
      </td>
      {years.map((y) => (
        <td key={y} className="px-3 py-3 text-right last:pr-5 sm:last:pr-7">
          <ScoreCell value={byYear.get(y)?.[2]} />
        </td>
      ))}
    </tr>
  );
}

/** Every DTM direction of a university with passing scores by year. */
export function DirectionsTab({ university: u }: { university: University }) {
  const { t } = useTranslation();
  const q = useDirections(u.id);
  const [text, setText] = useState('');
  const [degree, setDegree] = useState<DegreeLevel | ''>('');
  const [form, setForm] = useState<StudyForm | ''>('');
  const [limit, setLimit] = useState(PAGE);

  const all = useMemo(() => q.data ?? [], [q.data]);
  const years = useMemo(
    () =>
      [...new Set(all.flatMap((d) => d.scores.map((s) => s[0])))].sort((a, b) => b - a).slice(0, 3),
    [all],
  );
  const forms = useMemo(() => [...new Set(all.map((d) => d.form))], [all]);
  const list = useMemo(() => {
    const n = normalize(text);
    return all.filter(
      (d) =>
        (!n || normalize(d.name).includes(n)) &&
        (!degree || d.degree === degree) &&
        (!form || d.form === form),
    );
  }, [all, text, degree, form]);

  if (q.isLoading) return <Skeleton className="h-96" />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;

  return (
    <Panel
      title={t('university.directions.title')}
      subtitle={t('university.directions.subtitle', { count: all.length })}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative block">
          <span className="sr-only">{t('university.directions.search')}</span>
          <Search
            className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <input
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setLimit(PAGE);
            }}
            placeholder={t('university.directions.search')}
            className="input pl-9"
          />
        </label>
        <Select
          aria-label={t('filters.degree')}
          value={degree}
          onChange={(e) => {
            setDegree(e.target.value as DegreeLevel | '');
            setLimit(PAGE);
          }}
        >
          <option value="">{t('university.directions.allDegrees')}</option>
          <option value="bachelor">{t('degrees.bachelor')}</option>
          <option value="master">{t('degrees.master')}</option>
        </Select>
        <Select
          aria-label={t('university.directions.form')}
          value={form}
          onChange={(e) => {
            setForm(e.target.value as StudyForm | '');
            setLimit(PAGE);
          }}
        >
          <option value="">{t('university.directions.allForms')}</option>
          {forms.map((f) => (
            <option key={f} value={f}>
              {t(`forms.${f}`)}
            </option>
          ))}
        </Select>
      </div>

      {list.length === 0 ? (
        <p className="text-muted mt-6 text-sm">{t('university.directions.empty')}</p>
      ) : (
        <div className="-mx-5 mt-5 overflow-x-auto overscroll-x-contain sm:-mx-7">
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">{t('university.directions.title')}</caption>
            <thead>
              <tr className="border-line text-muted border-b text-left text-xs">
                <th scope="col" className="px-5 py-2.5 font-semibold sm:px-7">
                  {t('university.directions.name')}
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  {t('university.directions.subjects')}
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  {t('university.directions.quota')}
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  {t('university.directions.fee')}
                </th>
                {years.map((y) => (
                  <th
                    key={y}
                    scope="col"
                    className="px-3 py-2.5 text-right font-semibold last:pr-5 sm:last:pr-7"
                  >
                    {t('university.directions.scoreYear', { year: y })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.slice(0, limit).map((d) => (
                <DirectionRow key={d.id} d={d} years={years} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE * 2)}
          className="text-primary border-line hover:bg-bg mt-4 min-h-11 w-full rounded-lg border text-sm font-semibold"
        >
          {t('university.directions.showMore', { count: list.length - limit })}
        </button>
      )}
      <p className="bg-bg text-muted mt-5 flex items-start gap-2 rounded-lg p-3 text-xs leading-relaxed">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {t('university.directions.grantNote')}
      </p>
      <SourceNote source="dtm" href={u.sourceUrl} className="mt-3" />
    </Panel>
  );
}
