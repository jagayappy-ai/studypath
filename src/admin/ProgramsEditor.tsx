import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Loader2, Plus, Save, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { cn } from '@/lib/cn';
import { normalize } from '@/lib/format';
import {
  ADMIN_SOURCE,
  deleteProgram,
  deleteScore,
  listPrograms,
  saveProgram,
  saveScore,
  slugify,
  SYNCED_SOURCES,
  type ProgramRow,
  type ScoreRow,
} from './api';
import { Card, CheckField, ChipPicker, DeleteButton, ErrorBox, SelectField, TextField } from './ui';
import { fromNum, toNum } from './helpers';

type Program = ProgramRow & { scores: ScoreRow[] };
const LANGS = ['en', 'uz', 'ru', 'de', 'fr', 'ja', 'ko', 'zh', 'tr'] as const;

const blank = (universityId: string): Program => ({
  id: '',
  university_id: universityId,
  name: '',
  name_en: null,
  name_ru: null,
  degree: 'bachelor',
  form: 'full-time',
  language: 'en',
  duration_years: null,
  tuition_usd: null,
  contract_fee_uzs: null,
  grant_quota: null,
  contract_quota: null,
  subjects: [],
  fields: [],
  dtm_id: null,
  search_text: null,
  source_name: ADMIN_SOURCE,
  source_url: null,
  verified: false,
  fetched_at: null,
  updated_at: '',
  scores: [],
});

/** Passing scores by year for one programme. */
function Scores({ program, onChange }: { program: Program; onChange: () => Promise<unknown> }) {
  const { t } = useTranslation();
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [grant, setGrant] = useState('');
  const [contract, setContract] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const scores = [...program.scores].sort((a, b) => b.year - a.year);
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold">{t('admin.programs.scores')}</h4>
      {scores.length > 0 && (
        <ul className="mb-3 divide-y divide-[var(--line)] text-sm">
          {scores.map((s) => (
            <li key={s.year} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-1.5">
              <span className="w-12 font-semibold tabular-nums">{s.year}</span>
              <span>
                {t('admin.programs.grant')}: <b className="tabular-nums">{s.grant_score ?? '-'}</b>
              </span>
              <span>
                {t('admin.programs.contract')}:{' '}
                <b className="tabular-nums">{s.contract_score ?? '-'}</b>
              </span>
              <span className="text-muted text-xs">{s.source_name}</span>
              <span className="ml-auto">
                <DeleteButton
                  compact
                  onConfirm={async () => {
                    await deleteScore(program.id, s.year);
                    await onChange();
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          className="w-24"
          label={t('admin.programs.year')}
          type="number"
          min={2000}
          max={2100}
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
        <TextField
          className="w-28"
          label={t('admin.programs.grant')}
          type="number"
          step={0.1}
          min={0}
          value={grant}
          onChange={(e) => setGrant(e.target.value)}
        />
        <TextField
          className="w-28"
          label={t('admin.programs.contract')}
          type="number"
          step={0.1}
          min={0}
          value={contract}
          onChange={(e) => setContract(e.target.value)}
        />
        <Button
          variant="outline"
          disabled={busy || !year || (!grant && !contract)}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              await saveScore({
                program_id: program.id,
                year: Number(year),
                grant_score: toNum(grant),
                contract_score: toNum(contract),
                source_name: ADMIN_SOURCE,
                verified: false,
                fetched_at: new Date().toISOString(),
              });
              setGrant('');
              setContract('');
              await onChange();
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Plus className="size-4" aria-hidden />
          {t('admin.common.add')}
        </Button>
      </div>
      <ErrorBox error={error} />
    </div>
  );
}

function ProgramForm({
  initial,
  fields,
  onDone,
}: {
  initial: Program;
  fields: { value: string; label: string }[];
  onDone: (saved: boolean) => void;
}) {
  const { t } = useTranslation();
  const [p, setP] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const set = <K extends keyof Program>(k: K, v: Program[K]) => setP((x) => ({ ...x, [k]: v }));
  const num = (k: keyof Program, label: string, step = 1) => (
    <TextField
      label={label}
      type="number"
      inputMode="decimal"
      min={0}
      step={step}
      value={fromNum(p[k] as number | null)}
      onChange={(e) => set(k, toNum(e.target.value) as never)}
    />
  );
  return (
    <div className="space-y-4" data-testid="program-form">
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField
          label={t('admin.programs.name')}
          value={p.name}
          required
          onChange={(e) => set('name', e.target.value)}
        />
        <TextField
          label={`${t('admin.programs.name')} (English)`}
          value={p.name_en ?? ''}
          onChange={(e) => set('name_en', e.target.value || null)}
        />
        <TextField
          label={`${t('admin.programs.name')} (Русский)`}
          value={p.name_ru ?? ''}
          onChange={(e) => set('name_ru', e.target.value || null)}
        />
        <SelectField
          label={t('filters.degree')}
          value={p.degree}
          onChange={(e) => set('degree', e.target.value)}
        >
          {(['bachelor', 'master', 'phd'] as const).map((d) => (
            <option key={d} value={d}>
              {t(`degrees.${d}`)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('filters.language')}
          value={p.language ?? ''}
          onChange={(e) => set('language', e.target.value || null)}
        >
          <option value="">-</option>
          {LANGS.map((l) => (
            <option key={l} value={l}>
              {t(`instructionLanguages.${l}`)}
            </option>
          ))}
        </SelectField>
        {num('duration_years', t('admin.programs.duration'), 0.5)}
        {num('tuition_usd', t('admin.programs.tuitionUsd'))}
        {num('contract_fee_uzs', t('admin.programs.contractFee'))}
        {num('grant_quota', t('admin.programs.grantQuota'))}
      </div>
      <ChipPicker
        label={t('filters.field')}
        options={fields}
        value={p.fields}
        onChange={(v) => set('fields', v)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label={t('admin.common.sourceUrl')}
          type="url"
          placeholder="https://"
          value={p.source_url ?? ''}
          onChange={(e) => set('source_url', e.target.value || null)}
        />
        <div className="flex items-end">
          <CheckField
            label={t('admin.common.verified')}
            checked={p.verified}
            onChange={(v) => set('verified', v)}
          />
        </div>
      </div>
      <ErrorBox error={error} />
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={busy || !p.name.trim() || !p.fields.length}
          data-testid="program-save"
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              const { scores, updated_at, search_text, ...row } = p;
              await saveProgram({
                ...row,
                id:
                  p.id ||
                  `${p.university_id}-${slugify(p.name)}-${Date.now().toString(36).slice(-4)}`,
                name: p.name.trim(),
                source_name: ADMIN_SOURCE,
                fetched_at: new Date().toISOString(),
              });
              onDone(true);
            } catch (err) {
              setError(err);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {t('admin.common.save')}
        </Button>
        <Button variant="ghost" onClick={() => onDone(false)}>
          {t('admin.common.cancel')}
        </Button>
      </div>
      {!p.fields.length && <p className="text-muted text-xs">{t('admin.programs.needField')}</p>}
    </div>
  );
}

/** Programmes of one university and their passing scores. */
export function ProgramsEditor({
  universityId,
  section,
  fields,
}: {
  universityId: string;
  section: string;
  fields: { value: string; label: string }[];
}) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const key = ['admin', 'programs', universityId];
  const list = useQuery({
    queryKey: key,
    queryFn: () => listPrograms(universityId) as Promise<Program[]>,
  });
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const refresh = () => client.invalidateQueries({ queryKey: key });
  const rows = useMemo(() => {
    const words = normalize(q);
    return (list.data ?? []).filter((p) => !words || normalize(p.name).includes(words));
  }, [list.data, q]);

  return (
    <Card
      title={t('admin.programs.title')}
      text={t(section === 'local' ? 'admin.programs.textLocal' : 'admin.programs.text')}
      action={
        !adding && (
          <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden />
            {t('admin.common.add')}
          </Button>
        )
      }
    >
      {adding && (
        <div className="border-primary/30 mb-5 rounded-xl border p-4">
          <ProgramForm
            initial={blank(universityId)}
            fields={fields}
            onDone={(saved) => {
              setAdding(false);
              if (saved) {
                notify(t('admin.common.saved'));
                void refresh();
              }
            }}
          />
        </div>
      )}
      <ErrorBox error={list.error} />
      {!list.data ? (
        <Skeleton className="h-24 w-full" />
      ) : list.data.length === 0 ? (
        <p className="text-muted text-sm">{t('admin.programs.none')}</p>
      ) : (
        <>
          {list.data.length > 8 && (
            <div className="relative mb-3 max-w-sm">
              <Search
                className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden
              />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('admin.common.search')}
                aria-label={t('admin.common.search')}
                className="input pl-9"
              />
            </div>
          )}
          <ul className="divide-y divide-[var(--line)]" data-testid="programs-list">
            {rows.map((p) => {
              const synced = !!p.source_name && SYNCED_SOURCES.includes(p.source_name);
              const isOpen = open === p.id;
              const last = [...p.scores].sort((a, b) => b.year - a.year)[0];
              return (
                <li key={p.id} className="py-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : p.id)}
                    className="flex min-h-11 w-full items-center gap-3 py-1.5 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{p.name}</span>
                      <span className="text-muted mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                        {t(`degrees.${p.degree as 'bachelor'}`)}
                        {last &&
                          ` · ${last.year}: ${last.grant_score ?? '-'} / ${last.contract_score ?? '-'}`}
                        {synced ? (
                          <Badge tone="primary">{t('admin.common.synced')}</Badge>
                        ) : p.verified ? (
                          <Badge tone="success">{t('source.official')}</Badge>
                        ) : (
                          <Badge>{t('source.unverified')}</Badge>
                        )}
                      </span>
                    </span>
                    <ChevronDown
                      className={cn(
                        'text-muted size-4 shrink-0 transition-transform',
                        isOpen && 'rotate-180',
                      )}
                      aria-hidden
                    />
                  </button>
                  {isOpen && (
                    <div className="bg-surface-2/40 mb-2 space-y-5 rounded-xl p-4">
                      {synced ? (
                        <p className="text-muted text-sm">
                          {t('admin.programs.syncedText', { source: p.source_name })}
                        </p>
                      ) : (
                        <ProgramForm
                          initial={p}
                          fields={fields}
                          onDone={(saved) => {
                            if (saved) {
                              notify(t('admin.common.saved'));
                              void refresh();
                            } else setOpen(null);
                          }}
                        />
                      )}
                      <Scores program={p} onChange={refresh} />
                      {!synced && (
                        <DeleteButton
                          label={t('admin.programs.delete')}
                          onConfirm={async () => {
                            await deleteProgram(p.id);
                            notify(t('admin.common.deleted'));
                            await refresh();
                          }}
                        />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
