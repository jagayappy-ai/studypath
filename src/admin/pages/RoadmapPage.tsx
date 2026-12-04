import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { useLocale } from '@/hooks/useLocale';
import { supabase } from '@/lib/supabase';
import {
  STAGES,
  fetchRoadmap,
  roadmapKey,
  type RoadmapStep,
  type Track,
} from '@/services/roadmapService';
import { Card, DeleteButton, ErrorBox, PageTitle, SelectField, TextArea, TextField } from '../ui';

const LANGS = ['uz', 'ru', 'en'] as const;
const LANG_NAMES = { uz: 'Oʻzbekcha', ru: 'Русский', en: 'English' };
const ALL_STAGES = [...STAGES, 'late'] as const;

type Draft = Omit<RoadmapStep, 'id'> & { id?: string };

const emptyStep = (track: Track): Draft => ({
  track,
  stage: 'grade8',
  position: 1,
  title: { uz: '', ru: '', en: '' },
  body: { uz: '', ru: '', en: '' },
  source_url: null,
});

function StepForm({ initial, onDone }: { initial: Draft; onDone: () => void }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const { notify } = useToast();
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (LANGS.some((l) => !draft.title[l].trim() || !draft.body[l].trim()))
      return setError(new Error(t('achievements.fillAll')));
    setBusy(true);
    setError(null);
    const { id, ...row } = draft;
    const values = { ...row, source_url: row.source_url?.trim() || null };
    const res = id
      ? await supabase.from('roadmap_steps').update(values).eq('id', id)
      : await supabase.from('roadmap_steps').insert(values);
    setBusy(false);
    if (res.error) return setError(res.error);
    notify(t('admin.common.saved'));
    await client.invalidateQueries({ queryKey: roadmapKey });
    onDone();
  };

  return (
    <form onSubmit={save} className="border-line bg-surface-2/40 space-y-4 rounded-xl border p-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          label={t('roadmap.track')}
          value={draft.track}
          onChange={(e) => setDraft({ ...draft, track: e.target.value as Track })}
        >
          <option value="uzbekistan">{t('roadmap.tracks.uzbekistan')}</option>
          <option value="abroad">{t('roadmap.tracks.abroad')}</option>
        </SelectField>
        <SelectField
          label={t('admin.roadmap.stage')}
          value={draft.stage}
          onChange={(e) => setDraft({ ...draft, stage: e.target.value as Draft['stage'] })}
        >
          {ALL_STAGES.map((s) => (
            <option key={s} value={s}>
              {s === 'late' ? t('roadmap.late') : t(`roadmap.stages.${s}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t('admin.roadmap.position')}
          type="number"
          min={0}
          value={draft.position}
          onChange={(e) => setDraft({ ...draft, position: Number(e.target.value) || 0 })}
        />
      </div>
      {LANGS.map((l) => (
        <div key={l} className="grid gap-3 sm:grid-cols-[1fr_2fr]">
          <TextField
            label={`${t('admin.roadmap.stepTitle')} (${LANG_NAMES[l]})`}
            value={draft.title[l]}
            onChange={(e) => setDraft({ ...draft, title: { ...draft.title, [l]: e.target.value } })}
          />
          <TextArea
            label={`${t('admin.roadmap.stepBody')} (${LANG_NAMES[l]})`}
            value={draft.body[l]}
            onChange={(e) => setDraft({ ...draft, body: { ...draft.body, [l]: e.target.value } })}
          />
        </div>
      ))}
      <TextField
        label={t('admin.common.sourceUrl')}
        type="url"
        placeholder="https://"
        value={draft.source_url ?? ''}
        onChange={(e) => setDraft({ ...draft, source_url: e.target.value })}
      />
      <ErrorBox error={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {t('admin.common.save')}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t('admin.common.cancel')}
        </Button>
      </div>
    </form>
  );
}

/** Admin: the grade-by-grade preparation roadmap. */
export default function RoadmapPage() {
  const { t } = useTranslation();
  const { l } = useLocale();
  const client = useQueryClient();
  const { notify } = useToast();
  const { data = [], isLoading, error } = useQuery({ queryKey: roadmapKey, queryFn: fetchRoadmap });
  const [editing, setEditing] = useState<Draft | null>(null);

  const remove = async (id: string) => {
    const res = await supabase.from('roadmap_steps').delete().eq('id', id);
    if (res.error) throw res.error;
    notify(t('admin.common.deleted'));
    await client.invalidateQueries({ queryKey: roadmapKey });
  };

  return (
    <>
      <PageTitle
        title={t('admin.nav.roadmap')}
        text={t('admin.roadmap.text')}
        action={
          <Button onClick={() => setEditing(emptyStep('uzbekistan'))}>
            <Plus className="size-4" aria-hidden />
            {t('admin.common.add')}
          </Button>
        }
      />
      <ErrorBox error={error} />
      {editing && !editing.id && (
        <div className="mb-6">
          <StepForm initial={editing} onDone={() => setEditing(null)} />
        </div>
      )}
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="space-y-6">
          {(['uzbekistan', 'abroad'] as const).map((track) => (
            <Card key={track} title={t(`roadmap.tracks.${track}`)}>
              <ul className="space-y-3">
                {ALL_STAGES.flatMap((stage) =>
                  data
                    .filter((s) => s.track === track && s.stage === stage)
                    .map((s) =>
                      editing?.id === s.id ? (
                        <li key={s.id}>
                          <StepForm initial={editing} onDone={() => setEditing(null)} />
                        </li>
                      ) : (
                        <li
                          key={s.id}
                          className="border-line flex flex-wrap items-start gap-3 rounded-xl border p-3"
                        >
                          <span className="text-primary w-20 shrink-0 text-sm font-bold">
                            {stage === 'late' ? t('roadmap.late') : t(`roadmap.stages.${stage}`)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold">{l(s.title)}</span>
                            <span className="text-muted line-clamp-2 text-sm">{l(s.body)}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditing(s)}
                            aria-label={t('admin.common.edit')}
                            className="text-muted hover:text-primary grid size-11 place-items-center rounded-lg"
                          >
                            <Pencil className="size-4" aria-hidden />
                          </button>
                          <DeleteButton compact onConfirm={() => remove(s.id)} />
                        </li>
                      ),
                    ),
                )}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
