import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Calculator, Globe2, Info, MapPin, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { InstructionLanguage, StudyForm } from '@/types';
import { DtmTestScheme } from '@/components/admission/DtmTestScheme';
import { AbroadChecker } from '@/components/checker/AbroadChecker';
import { Roadmap } from '@/components/roadmap/Roadmap';
import { Flag } from '@/components/ui/Flag';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { SourceNote } from '@/components/ui/SourceNote';
import { ErrorState } from '@/components/ui/StateMessage';
import { useCheckerData } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import { useSubject } from '@/hooks/useSubject';
import { cn } from '@/lib/cn';
import { DTM_MAX, chanceOf, type Chance } from '@/lib/dtm';
import { formatNumber, normalize } from '@/lib/format';
import type { CheckerRow } from '@/services/checkerService';
import { useSeo } from '@/hooks/useSeo';
import { useAdmissionChecks, useSaveCheck } from '@/hooks/userQueries';

/** Wait this long after the last change before saving a check. */
const SAVE_DELAY = 1500;

const GROUPS: Exclude<Chance, 'unlikely'>[] = ['likely', 'borderline', 'reach'];
const PAGE = 20;

const GROUP_STYLE: Record<Chance, string> = {
  likely: 'bg-success-soft text-success',
  borderline: 'bg-accent-soft text-accent-ink',
  reach: 'bg-danger/10 text-danger',
  unlikely: 'bg-surface-2 text-muted',
};

function ResultCard({ row, score }: { row: CheckerRow; score: number }) {
  const { t } = useTranslation();
  const { locale, name, l } = useLocale();
  const [latestYear, latest] = row.history[0];
  const previous = row.history[1];
  const diff = Math.round((score - latest) * 10) / 10;
  const trend = previous ? latest - previous[1] : 0;
  return (
    <li className="border-line bg-surface flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:p-5">
      <div className="min-w-0">
        <h3 className="text-ink text-[15px] leading-snug font-bold">{row.name}</h3>
        <p className="mt-1 text-sm">
          <Link
            to={`/university/${row.university.id}?tab=programs`}
            className="text-primary font-semibold underline-offset-2 hover:underline"
          >
            {name(row.university)}
          </Link>
        </p>
        <p className="text-muted mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
          {row.university.city && (
            <>
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden />
                {l(row.university.city)}
              </span>
              <span aria-hidden>·</span>
            </>
          )}
          <span>{t(`forms.${row.form}`)}</span>
          <span aria-hidden>·</span>
          <span>{t(`instructionLanguages.${row.language}`)}</span>
          {row.fee ? (
            <>
              <span aria-hidden>·</span>
              <span className="tabular-nums">
                {t('howto.dtm.feeValue', { amount: formatNumber(row.fee, locale) })}
              </span>
            </>
          ) : null}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-1.5">
        <p className="sm:text-right">
          <span className="text-muted block text-xs">
            {t('checker.passing', { year: latestYear })}
          </span>
          <span className="font-display text-ink text-2xl font-extrabold tabular-nums">
            {formatNumber(latest, locale)}
          </span>
          {previous && trend !== 0 && (
            <span
              className={cn(
                'ml-1.5 inline-flex items-center text-xs font-semibold tabular-nums',
                trend > 0 ? 'text-danger' : 'text-success',
              )}
              title={t('checker.trend', {
                year: previous[0],
                score: formatNumber(previous[1], locale),
              })}
            >
              {trend > 0 ? (
                <ArrowUpRight className="size-3.5" aria-hidden />
              ) : (
                <ArrowDownRight className="size-3.5" aria-hidden />
              )}
              {formatNumber(Math.abs(Math.round(trend * 10) / 10), locale)}
            </span>
          )}
        </p>
        <span
          className={cn(
            'rounded-md px-2 py-1 text-xs font-bold tabular-nums',
            GROUP_STYLE[chanceOf(score, latest)],
          )}
        >
          {diff >= 0 ? '+' : '−'}
          {formatNumber(Math.abs(diff), locale)} {t('checker.points')}
        </span>
      </div>
    </li>
  );
}

export default function CheckerPage() {
  useSeo({ page: 'checker', path: '/checker' });
  const { t } = useTranslation();
  const subject = useSubject();
  const [params, setParams] = useSearchParams();
  const abroad = params.get('tab') === 'abroad';
  const q = useCheckerData(!abroad);
  const s1 = params.get('s1') ?? '';
  const s2 = params.get('s2') ?? '';
  const scoreText = params.get('score') ?? '';
  const score = scoreText === '' ? null : Number(scoreText);
  const validScore = score !== null && Number.isFinite(score) && score >= 0 && score <= DTM_MAX;
  const [form, setForm] = useState<StudyForm | ''>('');
  const [language, setLanguage] = useState<InstructionLanguage | ''>('');
  const [text, setText] = useState('');
  const [group, setGroup] = useState<Exclude<Chance, 'unlikely'>>('likely');
  const [limit, setLimit] = useState(PAGE);

  const update = (patch: Record<string, string>) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        return next;
      },
      { replace: true },
    );
    setLimit(PAGE);
  };

  const firstSubjects = useMemo(
    () =>
      [...(q.data?.pairs.entries() ?? [])]
        .map(([s, m]) => [s, [...m.values()].reduce((a, b) => a + b, 0)] as const)
        .sort((a, b) => b[1] - a[1])
        .map(([s]) => s),
    [q.data],
  );
  const secondSubjects = useMemo(
    () => [...(q.data?.pairs.get(s1)?.entries() ?? [])].sort((a, b) => b[1] - a[1]).map(([s]) => s),
    [q.data, s1],
  );

  const candidates = useMemo(() => {
    if (!q.data || !s1 || !s2) return [];
    const n = normalize(text);
    return q.data.rows.filter(
      (r) =>
        r.subjects[0] === s1 &&
        r.subjects[1] === s2 &&
        (!form || r.form === form) &&
        (!language || r.language === language) &&
        (!n || normalize(r.name).includes(n) || normalize(r.university.name).includes(n)),
    );
  }, [q.data, s1, s2, form, language, text]);

  const forms = useMemo(() => [...new Set(candidates.map((r) => r.form))], [candidates]);
  const languages = useMemo(() => [...new Set(candidates.map((r) => r.language))], [candidates]);

  const grouped = useMemo(() => {
    const out: Record<Chance, CheckerRow[]> = {
      likely: [],
      borderline: [],
      reach: [],
      unlikely: [],
    };
    if (!validScore) return out;
    for (const r of candidates) out[chanceOf(score!, r.history[0][1])].push(r);
    for (const list of Object.values(out)) list.sort((a, b) => b.history[0][1] - a.history[0][1]);
    return out;
  }, [candidates, score, validScore]);

  const list = grouped[group];
  const ready = Boolean(s1 && s2 && validScore);

  // Save each finished check to the profile once the user stops typing.
  const checks = useAdmissionChecks();
  const { mutate: saveCheck } = useSaveCheck();
  const lastSaved = useRef('');
  const latest = checks.data?.[0];
  useEffect(() => {
    if (!ready || !checks.isSuccess) return;
    const value = Math.round(score! * 10) / 10;
    const key = `${s1}|${s2}|${value}`;
    const latestKey = latest ? `${(latest.subjects as string[]).join('|')}|${latest.score}` : '';
    if (key === lastSaved.current || key === latestKey) return;
    const timer = window.setTimeout(() => {
      lastSaved.current = key;
      saveCheck({ subjects: [s1, s2], score: value });
    }, SAVE_DELAY);
    return () => window.clearTimeout(timer);
  }, [ready, s1, s2, score, checks.isSuccess, latest, saveCheck]);

  return (
    <>
      <PageHeader
        eyebrow={t('checker.eyebrow')}
        title={t('checker.title')}
        subtitle={abroad ? t('abroad.lead') : t('checker.lead')}
      />
      <div className="container-page pt-8">
        <div
          role="group"
          aria-label={t('checker.title')}
          className="border-line bg-bg inline-flex rounded-lg border p-0.5"
        >
          {(
            [
              [false, t('abroad.tabLocal')],
              [true, t('abroad.tabAbroad')],
            ] as const
          ).map(([value, text]) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={abroad === value}
              onClick={() => setParams(value ? { tab: 'abroad' } : {}, { replace: true })}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-md px-3.5 text-sm font-semibold transition-colors',
                abroad === value ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink',
              )}
            >
              {value ? <Globe2 className="size-4" aria-hidden /> : <Flag code="UZ" />}
              {text}
            </button>
          ))}
        </div>
      </div>
      {abroad ? (
        <div className="container-page py-8">
          <AbroadChecker />
        </div>
      ) : (
        <div className="container-page grid gap-6 py-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
          <aside className="card space-y-4 p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <Calculator className="text-primary size-5" aria-hidden />
              {t('checker.formTitle')}
            </h2>
            {q.isLoading ? (
              <Skeleton className="h-56" />
            ) : q.isError ? (
              <ErrorState onRetry={() => void q.refetch()} />
            ) : (
              <>
                <label className="block">
                  <span className="text-ink mb-1.5 block text-sm font-semibold">
                    {t('checker.subject1')}
                  </span>
                  <Select
                    value={s1}
                    onChange={(e) => {
                      const next = e.target.value;
                      const seconds = q.data?.pairs.get(next);
                      update({ s1: next, s2: seconds?.has(s2) ? s2 : '' });
                    }}
                  >
                    <option value="">{t('checker.choose')}</option>
                    {firstSubjects.map((s) => (
                      <option key={s} value={s}>
                        {subject(s)}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="text-ink mb-1.5 block text-sm font-semibold">
                    {t('checker.subject2')}
                  </span>
                  <Select
                    value={s2}
                    disabled={!s1}
                    onChange={(e) => update({ s2: e.target.value })}
                  >
                    <option value="">{t('checker.choose')}</option>
                    {secondSubjects.map((s) => (
                      <option key={s} value={s}>
                        {subject(s)}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="block">
                  <span className="text-ink mb-1.5 block text-sm font-semibold">
                    {t('checker.score', { max: DTM_MAX })}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={DTM_MAX}
                    step={0.1}
                    value={scoreText}
                    onChange={(e) => update({ score: e.target.value })}
                    placeholder={t('checker.scorePlaceholder')}
                    aria-invalid={scoreText !== '' && !validScore ? true : undefined}
                    className="input font-semibold tabular-nums"
                  />
                  {scoreText !== '' && !validScore && (
                    <span className="text-danger mt-1.5 block text-xs">
                      {t('checker.scoreError', { max: DTM_MAX })}
                    </span>
                  )}
                  <input
                    type="range"
                    min={0}
                    max={DTM_MAX}
                    step={0.5}
                    value={validScore ? score! : 0}
                    onChange={(e) => update({ score: e.target.value })}
                    aria-label={t('checker.score', { max: DTM_MAX })}
                    className="accent-primary mt-3 h-11 w-full cursor-pointer"
                  />
                </label>
                <p className="text-muted flex items-start gap-2 text-xs leading-relaxed">
                  <Save className="mt-px size-3.5 shrink-0" aria-hidden />
                  {t('checker.savedNote')}
                </p>
                {s1 && s2 && (
                  <details className="border-line rounded-xl border">
                    <summary className="text-primary flex min-h-11 cursor-pointer items-center px-3.5 text-sm font-semibold">
                      {t('checker.showScheme')}
                    </summary>
                    <div className="p-3 pt-0">
                      <DtmTestScheme subjects={[s1, s2]} />
                    </div>
                  </details>
                )}
              </>
            )}
          </aside>

          <section aria-live="polite" className="min-w-0">
            {!ready ? (
              <div className="card p-6 sm:p-8">
                <h2 className="text-xl font-extrabold">{t('checker.howTitle')}</h2>
                <ol className="text-muted mt-4 space-y-3 text-[15px]">
                  {[t('checker.how1'), t('checker.how2'), t('checker.how3')].map((step, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="bg-primary-soft text-primary grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
                <p className="bg-bg text-muted mt-6 flex gap-2.5 rounded-xl p-4 text-sm">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {t('checker.note')}
                </p>
              </div>
            ) : (
              <>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label={t('checker.groupsLabel')}
                >
                  {GROUPS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={group === g}
                      onClick={() => {
                        setGroup(g);
                        setLimit(PAGE);
                      }}
                      className={cn(
                        'inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold transition-colors',
                        group === g
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-line bg-surface text-ink hover:border-muted/60',
                      )}
                    >
                      {t(`checker.group.${g}`)}
                      <span
                        className={cn(
                          'rounded-md px-1.5 text-xs tabular-nums',
                          group === g ? 'bg-white/20' : GROUP_STYLE[g],
                        )}
                      >
                        {grouped[g].length}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-muted mt-3 text-sm">{t(`checker.groupText.${group}`)}</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
                  <input
                    type="search"
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      setLimit(PAGE);
                    }}
                    placeholder={t('checker.searchPlaceholder')}
                    aria-label={t('checker.searchPlaceholder')}
                    className="input"
                  />
                  <Select
                    aria-label={t('university.directions.form')}
                    value={form}
                    onChange={(e) => setForm(e.target.value as StudyForm | '')}
                  >
                    <option value="">{t('university.directions.allForms')}</option>
                    {forms.map((f) => (
                      <option key={f} value={f}>
                        {t(`forms.${f}`)}
                      </option>
                    ))}
                  </Select>
                  <Select
                    aria-label={t('filters.language')}
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as InstructionLanguage | '')}
                  >
                    <option value="">{t('checker.allLanguages')}</option>
                    {languages.map((l) => (
                      <option key={l} value={l}>
                        {t(`instructionLanguages.${l}`)}
                      </option>
                    ))}
                  </Select>
                </div>

                {list.length === 0 ? (
                  <p className="card text-muted mt-5 p-6 text-sm">{t('checker.empty')}</p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {list.slice(0, limit).map((r) => (
                      <ResultCard key={r.key} row={r} score={score!} />
                    ))}
                  </ul>
                )}
                {list.length > limit && (
                  <button
                    type="button"
                    onClick={() => setLimit((n) => n + PAGE * 2)}
                    className="text-primary border-line hover:bg-surface mt-4 min-h-11 w-full rounded-lg border text-sm font-semibold"
                  >
                    {t('university.directions.showMore', { count: list.length - limit })}
                  </button>
                )}
                <p className="bg-surface text-muted border-line mt-6 flex gap-2.5 rounded-xl border p-4 text-sm">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {t('checker.note')}
                </p>
                <SourceNote source="dtm" href="https://my.uzbmb.uz" className="mt-3" />
              </>
            )}
          </section>
        </div>
      )}
      <div className="container-page pb-12">
        <Roadmap
          key={abroad ? 'abroad' : 'uzbekistan'}
          defaultTrack={abroad ? 'abroad' : 'uzbekistan'}
        />
      </div>
    </>
  );
}
