import { useId, useMemo, useState } from 'react';
import { BookOpen, ChevronDown, Info, Search } from 'lucide-react';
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
import { DirectionHowTo } from '@/components/admission/DirectionHowTo';
import { cn } from '@/lib/cn';
import { Panel } from './shared';

const PAGE = 15;

function DirectionCard({ d, university }: { d: Direction; university: University }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const subject = useSubject();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const scores = [...d.scores].sort((x, y) => y[0] - x[0]);
  const latest = scores.find((r) => r[2] != null);
  return (
    <li className="border-line bg-surface overflow-hidden rounded-xl border">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:p-5">
        <div className="min-w-0">
          <h3 className="text-ink text-[15px] leading-snug font-bold">{d.name}</h3>
          <p className="text-muted mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
            {d.degree === 'master' && <Badge tone="primary">{t('degrees.master')}</Badge>}
            <span>{t(`forms.${d.form}`)}</span>
            <span aria-hidden>·</span>
            <span>{t(`instructionLanguages.${d.language}`)}</span>
            {d.contractFee ? (
              <>
                <span aria-hidden>·</span>
                <span className="tabular-nums">
                  {t('howto.dtm.feeValue', { amount: formatNumber(d.contractFee, locale) })}
                </span>
              </>
            ) : null}
          </p>
          {d.subjects.length > 0 && (
            <p className="text-ink mt-2.5 flex items-center gap-2 text-sm">
              <BookOpen className="text-muted size-4 shrink-0" aria-hidden />
              <span>
                <span className="sr-only">{t('university.directions.subjects')}: </span>
                {d.subjects.map(subject).join(' + ')}
              </span>
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-end gap-4 sm:flex-col sm:items-end sm:gap-1">
          {latest ? (
            <>
              <p className="sm:text-right">
                <span className="text-muted block text-xs">
                  {t('university.directions.contractFrom', { year: latest[0] })}
                </span>
                <span className="font-display text-primary text-2xl font-extrabold tabular-nums">
                  {formatNumber(latest[2]!, locale)}
                </span>
              </p>
              <p className="text-muted text-xs tabular-nums">
                {scores
                  .filter((r) => r !== latest && r[2] != null)
                  .slice(0, 2)
                  .map((r) => `${r[0]}: ${formatNumber(r[2]!, locale)}`)
                  .join(' · ')}
              </p>
            </>
          ) : (
            <p className="text-muted text-xs">{t('howto.dtm.noScores')}</p>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="border-line text-primary hover:bg-bg flex min-h-11 w-full items-center justify-between gap-2 border-t px-4 text-left text-sm font-semibold sm:px-5"
      >
        {t('howto.title')}
        <ChevronDown
          className={cn('size-4 transition-transform duration-200', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open && (
        <div id={panelId} className="border-line bg-bg border-t p-4 sm:p-5">
          <DirectionHowTo d={d} university={university} />
        </div>
      )}
    </li>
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
        <ul className="mt-5 space-y-3">
          {list.slice(0, limit).map((d) => (
            <DirectionCard key={d.id} d={d} university={u} />
          ))}
        </ul>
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
