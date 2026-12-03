import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  CircleHelp,
  Globe2,
  History,
  RotateCcw,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { CheckOfficial } from '@/components/ui/DataSource';
import { Flag } from '@/components/ui/Flag';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/StateMessage';
import { UniversityLogo } from '@/components/ui/UniversityLogo';
import { useFilterOptions, useReference } from '@/hooks/queries';
import { useLocale } from '@/hooks/useLocale';
import {
  type AbroadCandidate,
  type AbroadInput,
  type AdmissionTest,
  type EnglishTest,
  type Evaluation,
  type Gap,
  type Verdict,
  evaluate,
} from '@/lib/abroad';
import { cn } from '@/lib/cn';
import { formatDate, formatNumber, formatUsd } from '@/lib/format';
import {
  deleteAbroadCheck,
  getAbroadCandidates,
  getAbroadChecks,
  saveAbroadCheck,
} from '@/services/abroadService';
import type { DegreeLevel, FieldId } from '@/types';

const PAGE = 20;
const VERDICTS: Verdict[] = ['match', 'reach', 'no'];
const VERDICT_STYLE: Record<Verdict, string> = {
  match: 'bg-success-soft text-success',
  reach: 'bg-accent-soft text-accent-ink',
  no: 'bg-danger/10 text-danger',
};

const RANGES = {
  gpa: [2, 5, 0.1],
  ielts: [0, 9, 0.5],
  toefl: [0, 120, 1],
  duolingo: [10, 160, 5],
  sat: [400, 1600, 10],
  act: [1, 36, 1],
  budget: [0, 200000, 500],
} as const;

/** Reads the checker's input from the address bar (so a check can be shared or reopened). */
function inputFromParams(p: URLSearchParams): AbroadInput | null {
  if (p.get('tab') !== 'abroad' || !p.get('go')) return null;
  const n = (key: string) => {
    const v = p.get(key);
    return v === null || v === '' || !Number.isFinite(Number(v)) ? undefined : Number(v);
  };
  return {
    degree: p.get('deg') === 'master' ? 'master' : 'bachelor',
    gpa: n('gpa'),
    englishTest: (p.get('eng') as EnglishTest | null) ?? undefined,
    englishScore: n('es'),
    test: (p.get('test') as AdmissionTest | null) ?? undefined,
    testScore: n('ts'),
    field: (p.get('field') as FieldId | null) ?? undefined,
    budget: n('budget'),
    country: p.get('country') ?? undefined,
  };
}

function inputToParams(input: AbroadInput): URLSearchParams {
  const p = new URLSearchParams({ tab: 'abroad', go: '1', deg: input.degree });
  const set = (k: string, v: string | number | undefined) => {
    if (v !== undefined && v !== '') p.set(k, String(v));
  };
  set('gpa', input.gpa);
  set('eng', input.englishScore !== undefined ? input.englishTest : undefined);
  set('es', input.englishScore);
  set('test', input.testScore !== undefined ? input.test : undefined);
  set('ts', input.testScore);
  set('field', input.field);
  set('budget', input.budget);
  set('country', input.country);
  return p;
}

function GapLine({ gap }: { gap: Gap }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const money = (v: number) => formatUsd(v, locale);
  const value = (v: number) => (gap.item === 'budget' ? money(v) : formatNumber(v, locale));
  const text = t(`abroad.gap.${gap.item}`, {
    test: gap.test,
    need: value(gap.need),
    have: gap.have !== undefined ? value(gap.have) : '',
  });
  return (
    <li className="flex gap-2">
      {gap.level === 'no' ? (
        <XCircle className="text-danger mt-0.5 size-4 shrink-0" aria-hidden />
      ) : (
        <CircleAlert className="text-accent-ink mt-0.5 size-4 shrink-0" aria-hidden />
      )}
      <span>
        {text}
        {gap.usual && <span className="text-muted"> ({t('abroad.usual')})</span>}
        {!gap.verified && <span className="text-muted"> · {t('source.unverified')}</span>}
      </span>
    </li>
  );
}

function ResultCard({ c, e }: { c: AbroadCandidate; e: Evaluation }) {
  const { t } = useTranslation();
  const { l, locale, country } = useLocale();
  const official = c.admissionsUrl ?? c.website;
  const name = l(c.names) || c.name;
  return (
    <li className="border-line bg-surface rounded-xl border p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <UniversityLogo src={c.logo} name={c.name} shortName={c.shortName} className="size-11" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] leading-snug font-bold">
            <Link
              to={`/university/${c.id}?tab=admission`}
              className="text-ink hover:text-primary underline-offset-2 hover:underline"
            >
              {name}
            </Link>
          </h3>
          <p className="text-muted mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <Flag code={c.country} />
              {country(c.country)}
            </span>
            {c.tuition && (
              <>
                <span aria-hidden>·</span>
                <span className="tabular-nums">
                  {t('abroad.tuition', { amount: formatUsd(c.tuition.min, locale) })}
                  {!c.tuition.verified && ` (${t('common.approx')})`}
                </span>
              </>
            )}
          </p>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-md px-2 py-1 text-xs font-bold',
            VERDICT_STYLE[e.verdict],
          )}
        >
          {t(`abroad.verdict.${e.verdict}`)}
        </span>
      </div>

      {(e.gaps.length > 0 || e.unknown.length > 0 || e.met.length > 0) && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {e.gaps.map((g) => (
            <GapLine key={g.item} gap={g} />
          ))}
          {e.met.map((m) => (
            <li key={m.item} className="text-muted flex gap-2">
              <CheckCircle2 className="text-success mt-0.5 size-4 shrink-0" aria-hidden />
              {t(`abroad.met.${m.item}`, {
                test: m.test,
                need:
                  m.item === 'budget' ? formatUsd(m.need, locale) : formatNumber(m.need, locale),
              })}
            </li>
          ))}
          {e.unknown.map((u) => (
            <li key={u.item} className="flex flex-wrap gap-x-2">
              <CircleHelp className="text-muted mt-0.5 size-4 shrink-0" aria-hidden />
              <span className="text-muted">{t(`abroad.unknown.${u.item}`)}</span>
              <CheckOfficial href={official} className="text-sm" />
            </li>
          ))}
        </ul>
      )}
      <Link
        to={`/university/${c.id}?tab=admission`}
        className="text-primary mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
      >
        {t('abroad.whatYouNeed')}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </li>
  );
}

/** "Kira olamanmi?" for universities abroad. */
export function AbroadChecker() {
  const { t } = useTranslation();
  const { l, locale, country } = useLocale();
  const [params, setParams] = useSearchParams();
  const applied = useMemo(() => inputFromParams(params), [params]);
  const reference = useReference();
  const countries = useFilterOptions('foreign');
  const queryClient = useQueryClient();

  // Form state starts from the last applied check.
  const [degree, setDegree] = useState<DegreeLevel>(applied?.degree ?? 'bachelor');
  const [gpa, setGpa] = useState(applied?.gpa?.toString() ?? '');
  const [englishTest, setEnglishTest] = useState<EnglishTest>(applied?.englishTest ?? 'ielts');
  const [englishScore, setEnglishScore] = useState(applied?.englishScore?.toString() ?? '');
  const [test, setTest] = useState<AdmissionTest>(applied?.test ?? 'sat');
  const [testScore, setTestScore] = useState(applied?.testScore?.toString() ?? '');
  const [field, setField] = useState<string>(applied?.field ?? '');
  const [budget, setBudget] = useState(applied?.budget?.toString() ?? '');
  const [countryCode, setCountryCode] = useState(applied?.country ?? '');
  const [verdict, setVerdict] = useState<Verdict>('match');
  const [limit, setLimit] = useState(PAGE);

  const invalid = (value: string, [min, max]: readonly [number, number, number]) =>
    value !== '' && !(Number(value) >= min && Number(value) <= max);
  const errors = {
    gpa: invalid(gpa, RANGES.gpa),
    english: invalid(englishScore, RANGES[englishTest]),
    test: invalid(testScore, RANGES[test]),
    budget: invalid(budget, RANGES.budget),
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (hasErrors) return;
    const num = (v: string) => (v === '' ? undefined : Number(v));
    const input: AbroadInput = {
      degree,
      gpa: num(gpa),
      englishTest,
      englishScore: num(englishScore),
      test: degree === 'bachelor' ? test : undefined,
      testScore: degree === 'bachelor' ? num(testScore) : undefined,
      field: (field || undefined) as FieldId | undefined,
      budget: num(budget),
      country: countryCode || undefined,
    };
    setParams(inputToParams(input), { replace: false });
    setVerdict('match');
    setLimit(PAGE);
  };

  const candidates = useQuery({
    queryKey: ['abroadCandidates', applied?.field, applied?.country, applied?.degree],
    queryFn: () =>
      getAbroadCandidates({
        field: applied!.field,
        country: applied!.country,
        degree: applied!.degree,
      }),
    enabled: !!applied,
    staleTime: 10 * 60 * 1000,
  });

  const results = useMemo(() => {
    const out: Record<Verdict, { c: AbroadCandidate; e: Evaluation }[]> = {
      match: [],
      reach: [],
      no: [],
    };
    if (!applied || !candidates.data) return out;
    for (const c of candidates.data) {
      const e = evaluate(applied, c);
      out[e.verdict].push({ c, e });
    }
    // Fewest gaps first, then the better-known universities.
    for (const list of Object.values(out))
      list.sort((a, b) => a.e.gaps.length - b.e.gaps.length || b.c.notability - a.c.notability);
    return out;
  }, [applied, candidates.data]);

  // Each finished check is saved once to the user's history.
  const checks = useQuery({ queryKey: ['abroadChecks'], queryFn: getAbroadChecks });
  const save = useMutation({
    mutationFn: (v: {
      input: AbroadInput;
      summary: { match: number; reach: number; no: number };
    }) => saveAbroadCheck(v.input, v.summary),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['abroadChecks'] }),
  });
  const remove = useMutation({
    mutationFn: deleteAbroadCheck,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['abroadChecks'] }),
  });
  const savedKey = useRef('');
  const { mutate: saveCheck } = save;
  useEffect(() => {
    if (!applied || !candidates.data || !checks.isSuccess) return;
    const key = JSON.stringify(applied);
    const latest = checks.data[0] ? JSON.stringify(checks.data[0].input) : '';
    if (key === savedKey.current || key === latest) return;
    savedKey.current = key;
    saveCheck({
      input: applied,
      summary: {
        match: results.match.length,
        reach: results.reach.length,
        no: results.no.length,
      },
    });
  }, [applied, candidates.data, checks.isSuccess, checks.data, results, saveCheck]);

  const restore = (input: AbroadInput) => {
    setDegree(input.degree);
    setGpa(input.gpa?.toString() ?? '');
    setEnglishTest(input.englishTest ?? 'ielts');
    setEnglishScore(input.englishScore?.toString() ?? '');
    setTest(input.test ?? 'sat');
    setTestScore(input.testScore?.toString() ?? '');
    setField(input.field ?? '');
    setBudget(input.budget?.toString() ?? '');
    setCountryCode(input.country ?? '');
    setParams(inputToParams(input));
    setVerdict('match');
    setLimit(PAGE);
  };

  const list = results[verdict];
  const fields = reference.data?.fields ?? [];
  const label = 'text-ink mb-1.5 block text-sm font-semibold';
  const errorText = (on: boolean, range: readonly [number, number, number]) =>
    on ? (
      <span className="text-danger mt-1.5 block text-xs">
        {t('abroad.rangeError', { min: range[0], max: range[1] })}
      </span>
    ) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
      <aside className="space-y-6 lg:sticky lg:top-24">
        <form onSubmit={submit} className="card space-y-4 p-5 sm:p-6" noValidate>
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Globe2 className="text-primary size-5" aria-hidden />
            {t('abroad.formTitle')}
          </h2>
          <label className="block">
            <span className={label}>{t('filters.degree')}</span>
            <Select value={degree} onChange={(e) => setDegree(e.target.value as DegreeLevel)}>
              <option value="bachelor">{t('degrees.bachelor')}</option>
              <option value="master">{t('degrees.master')}</option>
            </Select>
          </label>
          <label className="block">
            <span className={label}>{t('abroad.gpa')}</span>
            <input
              type="number"
              inputMode="decimal"
              min={RANGES.gpa[0]}
              max={RANGES.gpa[1]}
              step={RANGES.gpa[2]}
              value={gpa}
              onChange={(e) => setGpa(e.target.value)}
              placeholder="4.5"
              aria-invalid={errors.gpa || undefined}
              className="input tabular-nums"
            />
            {errorText(errors.gpa, RANGES.gpa)}
          </label>
          <div>
            <span className={label} id="abroad-english">
              {t('abroad.english')}
            </span>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
              <Select
                aria-labelledby="abroad-english"
                value={englishTest}
                onChange={(e) => setEnglishTest(e.target.value as EnglishTest)}
              >
                <option value="ielts">IELTS</option>
                <option value="toefl">TOEFL iBT</option>
                <option value="duolingo">Duolingo</option>
              </Select>
              <input
                type="number"
                inputMode="decimal"
                aria-label={t('abroad.score')}
                min={RANGES[englishTest][0]}
                max={RANGES[englishTest][1]}
                step={RANGES[englishTest][2]}
                value={englishScore}
                onChange={(e) => setEnglishScore(e.target.value)}
                placeholder={t('abroad.noCertificate')}
                aria-invalid={errors.english || undefined}
                className="input tabular-nums"
              />
            </div>
            {errorText(errors.english, RANGES[englishTest])}
          </div>
          {degree === 'bachelor' && (
            <div>
              <span className={label} id="abroad-test">
                {t('abroad.test')}
              </span>
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
                <Select
                  aria-labelledby="abroad-test"
                  value={test}
                  onChange={(e) => setTest(e.target.value as AdmissionTest)}
                >
                  <option value="sat">SAT</option>
                  <option value="act">ACT</option>
                </Select>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={t('abroad.score')}
                  min={RANGES[test][0]}
                  max={RANGES[test][1]}
                  step={RANGES[test][2]}
                  value={testScore}
                  onChange={(e) => setTestScore(e.target.value)}
                  placeholder={t('abroad.notTaken')}
                  aria-invalid={errors.test || undefined}
                  className="input tabular-nums"
                />
              </div>
              {errorText(errors.test, RANGES[test])}
            </div>
          )}
          <label className="block">
            <span className={label}>{t('filters.field')}</span>
            <Select value={field} onChange={(e) => setField(e.target.value)}>
              <option value="">{t('common.any')}</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {l(f.name)}
                </option>
              ))}
            </Select>
          </label>
          <label className="block">
            <span className={label}>{t('abroad.budget')}</span>
            <input
              type="number"
              inputMode="numeric"
              min={RANGES.budget[0]}
              max={RANGES.budget[1]}
              step={RANGES.budget[2]}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder={t('abroad.noLimit')}
              aria-invalid={errors.budget || undefined}
              className="input tabular-nums"
            />
            {errorText(errors.budget, RANGES.budget)}
          </label>
          <label className="block">
            <span className={label}>{t('filters.country')}</span>
            <Select value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
              <option value="">{t('common.any')}</option>
              {(countries.data?.countries ?? [])
                .map((c) => ({ ...c, label: country(c.code) }))
                .sort((a, b) => a.label.localeCompare(b.label, locale))
                .map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
            </Select>
          </label>
          <Button type="submit" size="lg" className="w-full" disabled={hasErrors}>
            {t('abroad.submit')}
          </Button>
          <p className="text-muted flex items-start gap-2 text-xs leading-relaxed">
            <Save className="mt-px size-3.5 shrink-0" aria-hidden />
            {t('abroad.savedNote')}
          </p>
        </form>

        {checks.data && checks.data.length > 0 && (
          <section className="card p-5 sm:p-6" aria-labelledby="abroad-history">
            <h2 id="abroad-history" className="flex items-center gap-2 text-base font-extrabold">
              <History className="text-primary size-4" aria-hidden />
              {t('abroad.history')}
            </h2>
            <ul className="mt-3 space-y-2">
              {checks.data.slice(0, 5).map((c) => (
                <li
                  key={c.id}
                  className="border-line flex items-center gap-2 rounded-lg border p-2.5 text-sm"
                >
                  <span className="min-w-0 flex-1">
                    <span className="text-ink block truncate font-semibold">
                      {[
                        c.input.field ? l(fields.find((f) => f.id === c.input.field)?.name) : null,
                        c.input.country ? country(c.input.country) : null,
                        c.input.englishScore !== undefined
                          ? `${(c.input.englishTest ?? 'ielts').toUpperCase()} ${c.input.englishScore}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || t('abroad.anyField')}
                    </span>
                    <span className="text-muted text-xs">
                      {formatDate(c.createdAt.slice(0, 10), locale)} ·{' '}
                      {t('abroad.summary', c.summary)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => restore(c.input)}
                    aria-label={t('abroad.restore')}
                    className="text-muted hover:text-primary grid size-11 shrink-0 place-items-center rounded-lg"
                  >
                    <RotateCcw className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove.mutate(c.id)}
                    aria-label={t('common.remove')}
                    className="text-muted hover:text-danger grid size-11 shrink-0 place-items-center rounded-lg"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      <section aria-live="polite" className="min-w-0">
        {!applied ? (
          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-extrabold">{t('abroad.howTitle')}</h2>
            <ol className="text-muted mt-4 space-y-3 text-[15px]">
              {[t('abroad.how1'), t('abroad.how2'), t('abroad.how3')].map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="bg-primary-soft text-primary grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <p className="bg-bg text-muted mt-6 rounded-xl p-4 text-sm">{t('abroad.note')}</p>
          </div>
        ) : candidates.isLoading ? (
          <div className="space-y-3" role="status" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-36" />
            ))}
          </div>
        ) : candidates.isError ? (
          <ErrorState onRetry={() => void candidates.refetch()} />
        ) : (
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t('abroad.groupsLabel')}>
              {VERDICTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={verdict === v}
                  onClick={() => {
                    setVerdict(v);
                    setLimit(PAGE);
                  }}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold transition-colors',
                    verdict === v
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-line bg-surface text-ink hover:border-muted/60',
                  )}
                >
                  {t(`abroad.group.${v}`)}
                  <span
                    className={cn(
                      'rounded-md px-1.5 text-xs tabular-nums',
                      verdict === v ? 'bg-white/20' : VERDICT_STYLE[v],
                    )}
                  >
                    {results[v].length}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-muted mt-3 text-sm">{t(`abroad.groupText.${verdict}`)}</p>
            {list.length === 0 ? (
              <p className="card text-muted mt-5 p-6 text-sm">{t('abroad.empty')}</p>
            ) : (
              <ul className="mt-5 space-y-3">
                {list.slice(0, limit).map(({ c, e }) => (
                  <ResultCard key={c.id} c={c} e={e} />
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
            <p className="bg-surface text-muted border-line mt-6 rounded-xl border p-4 text-sm">
              {t('abroad.note')}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
