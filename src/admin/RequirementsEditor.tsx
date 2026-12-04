import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Loader2, Pencil, Plus, Save, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import type { Deadline, DeadlineType, Document, DocumentType, LocalizedText } from '@/types';
import {
  ADMIN_SOURCE,
  deleteRequirement,
  listRequirements,
  saveRequirement,
  SYNCED_SOURCES,
  type RequirementRow,
} from './api';
import { Card, CheckField, ChipPicker, DeleteButton, ErrorBox, TextArea, TextField } from './ui';
import { fromNum, toNum } from './helpers';

const DOCS: DocumentType[] = [
  'transcript',
  'diploma',
  'passport',
  'photo',
  'motivation-letter',
  'recommendation-letters',
  'cv',
  'language-certificate',
  'test-scores',
  'portfolio',
  'medical-certificate',
  'financial-proof',
  'research-proposal',
  'dtm-certificate',
  'military-id',
];
const DEADLINES: DeadlineType[] = [
  'application-open',
  'early',
  'regular',
  'scholarship',
  'decision',
  'enrollment',
  'dtm-registration',
  'dtm-exam',
  'classes-start',
];
const SCORES = [
  ['ielts', 'IELTS', 0.5],
  ['toefl', 'TOEFL iBT', 1],
  ['duolingo', 'Duolingo', 5],
  ['sat_min', 'SAT', 10],
  ['sat_25', 'SAT 25%', 10],
  ['sat_75', 'SAT 75%', 10],
  ['act_min', 'ACT', 1],
  ['gpa', 'GPA (5)', 0.1],
  ['dtm_grant', 'DTM grant', 0.1],
  ['dtm_contract', 'DTM contract', 0.1],
  ['application_fee_usd', 'Application fee (USD)', 1],
] as const;

type Draft = Partial<RequirementRow> & {
  docs: DocumentType[];
  dates: Deadline[];
  note: LocalizedText;
};

const toDraft = (r: Partial<RequirementRow> | null): Draft => {
  const notes = (r?.notes ?? {}) as Partial<LocalizedText>;
  return {
    ...(r ?? {}),
    docs: ((r?.documents ?? []) as unknown as Document[]).map((d) => d.type),
    dates: (r?.deadlines ?? []) as unknown as Deadline[],
    note: { uz: notes.uz ?? '', ru: notes.ru ?? '', en: notes.en ?? '' },
  };
};

/** Admission requirements of one university, with documents and deadlines. */
export function RequirementsEditor({
  universityId,
  section,
}: {
  universityId: string;
  section: string;
}) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const client = useQueryClient();
  const key = ['admin', 'requirements', universityId];
  const rows = useQuery({ queryKey: key, queryFn: () => listRequirements(universityId) });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const subjects = Object.keys(t('subjects', { returnObjects: true }) as Record<string, string>);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [k]: v } : d));
  const refresh = () => client.invalidateQueries({ queryKey: key });

  const save = async () => {
    if (!draft) return;
    if (!draft.source_url?.trim())
      return setError(
        new Error(t('admin.common.required', { field: t('admin.common.sourceUrl') })),
      );
    setBusy(true);
    setError(null);
    try {
      const note = Object.fromEntries(Object.entries(draft.note).filter(([, v]) => v.trim()));
      await saveRequirement({
        id: draft.id,
        scope: 'university',
        university_id: universityId,
        ielts: draft.ielts ?? null,
        toefl: draft.toefl ?? null,
        duolingo: draft.duolingo ?? null,
        sat_min: draft.sat_min ?? null,
        sat_25: draft.sat_25 ?? null,
        sat_75: draft.sat_75 ?? null,
        act_min: draft.act_min ?? null,
        gpa: draft.gpa ?? null,
        dtm_grant: draft.dtm_grant ?? null,
        dtm_contract: draft.dtm_contract ?? null,
        application_fee_usd: draft.application_fee_usd ?? null,
        internal_exam: draft.internal_exam ?? null,
        dtm_subjects: draft.dtm_subjects ?? [],
        documents: draft.docs.map((type) => ({ type, required: true })),
        deadlines: draft.dates
          .filter((d) => d.date)
          .sort((a, b) => a.date.localeCompare(b.date)) as never,
        notes: Object.keys(note).length ? note : null,
        source_name: draft.source_name?.trim() || ADMIN_SOURCE,
        source_url: draft.source_url.trim(),
        verified: true,
        fetched_at: new Date().toISOString(),
      });
      setDraft(null);
      notify(t('admin.common.saved'));
      await refresh();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title={t('admin.requirements.title')}
      text={t('admin.requirements.text')}
      action={
        !draft && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDraft(toDraft({ source_name: ADMIN_SOURCE }))}
          >
            <Plus className="size-4" aria-hidden />
            {t('admin.common.add')}
          </Button>
        )
      }
    >
      <ErrorBox error={rows.error ?? error} />
      {!rows.data ? (
        <Skeleton className="h-20 w-full" />
      ) : (
        <ul className="space-y-3" data-testid="requirements-list">
          {rows.data.length === 0 && (
            <li className="text-muted text-sm">{t('admin.requirements.none')}</li>
          )}
          {rows.data.map((r) => {
            const synced = SYNCED_SOURCES.includes(r.source_name);
            const values = SCORES.filter(([k]) => r[k] !== null).map(
              ([k, label]) => `${label} ${r[k]}`,
            );
            return (
              <li
                key={r.id}
                className="border-line flex flex-wrap items-start justify-between gap-3 rounded-xl border p-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold">{r.source_name}</span>
                    {r.verified ? (
                      <Badge tone="success">{t('source.official')}</Badge>
                    ) : (
                      <Badge>{t('source.unverified')}</Badge>
                    )}
                    {synced && <Badge tone="primary">{t('admin.common.synced')}</Badge>}
                  </div>
                  <p className="text-muted mt-1 text-xs">
                    {values.join(' · ') || t('admin.requirements.noScores')}
                    {' · '}
                    {t('admin.requirements.counts', {
                      docs: (r.documents as unknown[]).length,
                      dates: (r.deadlines as unknown[]).length,
                    })}
                  </p>
                </div>
                <div className="flex items-center">
                  {synced ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setDraft(
                          toDraft({
                            ...r,
                            id: undefined,
                            source_name: ADMIN_SOURCE,
                            verified: false,
                          }),
                        )
                      }
                    >
                      <Copy className="size-4" aria-hidden />
                      {t('admin.requirements.copy')}
                    </Button>
                  ) : (
                    <>
                      <button
                        type="button"
                        aria-label={t('admin.common.edit')}
                        onClick={() => setDraft(toDraft(r))}
                        className="text-muted hover:text-primary grid size-11 place-items-center rounded-lg"
                      >
                        <Pencil className="size-4" aria-hidden />
                      </button>
                      <DeleteButton
                        compact
                        onConfirm={async () => {
                          await deleteRequirement(r.id);
                          await refresh();
                        }}
                      />
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {draft && (
        <div
          className="border-primary/30 mt-5 space-y-5 rounded-xl border p-4"
          data-testid="requirement-form"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold">
              {draft.id ? t('admin.common.edit') : t('admin.requirements.new')}
            </h3>
            <button
              type="button"
              aria-label={t('admin.common.cancel')}
              onClick={() => setDraft(null)}
              className="text-muted hover:text-ink grid size-11 place-items-center rounded-lg"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {SCORES.filter(([k]) => section === 'local' || !k.startsWith('dtm')).map(
              ([k, label, step]) => (
                <TextField
                  key={k}
                  label={label}
                  type="number"
                  inputMode="decimal"
                  step={step}
                  min={0}
                  value={fromNum(draft[k] as number | null)}
                  onChange={(e) => set(k, toNum(e.target.value) as never)}
                />
              ),
            )}
          </div>
          {section === 'local' && (
            <>
              <CheckField
                label={t('admin.requirements.internalExam')}
                checked={!!draft.internal_exam}
                onChange={(v) => set('internal_exam', v)}
              />
              <ChipPicker
                label={t('admin.requirements.subjects')}
                options={subjects.map((s) => ({
                  value: s,
                  label: t(`subjects.${s}` as 'subjects.Matematika'),
                }))}
                value={draft.dtm_subjects ?? []}
                onChange={(v) => set('dtm_subjects', v)}
              />
            </>
          )}
          <ChipPicker
            label={t('admin.requirements.documents')}
            options={DOCS.map((d) => ({ value: d, label: t(`docs.${d}.name`) }))}
            value={draft.docs}
            onChange={(v) => set('docs', v as DocumentType[])}
          />
          <fieldset>
            <legend className="mb-1.5 block text-sm font-semibold">
              {t('admin.requirements.deadlines')}
            </legend>
            <ul className="space-y-2">
              {draft.dates.map((d, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2">
                  <Select
                    aria-label={t('admin.requirements.deadlineType')}
                    className="min-w-0 flex-1 sm:max-w-64"
                    value={d.type}
                    onChange={(e) =>
                      set(
                        'dates',
                        draft.dates.map((x, j) =>
                          j === i ? { ...x, type: e.target.value as DeadlineType } : x,
                        ),
                      )
                    }
                  >
                    {DEADLINES.map((type) => (
                      <option key={type} value={type}>
                        {t(`deadlineTypes.${type}`)}
                      </option>
                    ))}
                  </Select>
                  <input
                    type="date"
                    aria-label={t('admin.requirements.date')}
                    className="input w-auto"
                    value={d.date}
                    onChange={(e) =>
                      set(
                        'dates',
                        draft.dates.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={t('admin.common.remove')}
                    onClick={() =>
                      set(
                        'dates',
                        draft.dates.filter((_, j) => j !== i),
                      )
                    }
                    className="text-muted hover:text-danger grid size-11 place-items-center rounded-lg"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => set('dates', [...draft.dates, { type: 'regular', date: '' }])}
            >
              <Plus className="size-4" aria-hidden />
              {t('admin.requirements.addDeadline')}
            </Button>
          </fieldset>
          <div className="grid gap-3 lg:grid-cols-3">
            {(['uz', 'ru', 'en'] as const).map((l) => (
              <TextArea
                key={l}
                label={`${t('admin.requirements.notes')} (${l.toUpperCase()})`}
                value={draft.note[l]}
                onChange={(e) => set('note', { ...draft.note, [l]: e.target.value })}
              />
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label={t('admin.common.sourceName')}
              value={draft.source_name ?? ''}
              onChange={(e) => set('source_name', e.target.value)}
            />
            <TextField
              label={t('admin.common.sourceUrl')}
              type="url"
              placeholder="https://"
              value={draft.source_url ?? ''}
              onChange={(e) => set('source_url', e.target.value)}
            />
          </div>
          <CheckField
            label={t('admin.common.verified')}
            checked={!!draft.verified}
            onChange={(v) => set('verified', v)}
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={save} disabled={busy} data-testid="requirement-save">
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Save className="size-4" aria-hidden />
              )}
              {t('admin.common.save')}
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              {t('admin.common.cancel')}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
