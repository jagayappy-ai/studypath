import { useState } from 'react';
import { Award, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import {
  ACHIEVEMENT_KINDS,
  CERT_LEVELS,
  OLYMPIAD_LEVELS,
  SCORE_RULES,
  type AchievementKind,
  describeAchievement,
} from '@/lib/achievements';
import {
  useAchievements,
  useDeleteAchievement,
  useSaveAchievement,
  type AchievementDraft,
} from '@/hooks/useAchievements';

const label = 'text-ink mb-1.5 block text-sm font-semibold';

const blank = (kind: AchievementKind): AchievementDraft => ({
  kind,
  score: null,
  subject: null,
  level: null,
  place: null,
  title: null,
  taken_on: null,
});

function AchievementForm({ initial, onDone }: { initial: AchievementDraft; onDone: () => void }) {
  const { t } = useTranslation();
  const save = useSaveAchievement();
  const [draft, setDraft] = useState<AchievementDraft>(initial);
  const [error, setError] = useState('');
  const set = <K extends keyof AchievementDraft>(k: K, v: AchievementDraft[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));
  const rule = SCORE_RULES[draft.kind];
  const num = (v: string) => (v === '' ? null : Number(v));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const { kind, score, subject, level, title } = draft;
    if (rule && (score == null || score < rule.min || score > rule.max))
      return setError(t('achievements.scoreRange', { min: rule.min, max: rule.max }));
    if (kind === 'national_cert' && (!subject?.trim() || !level))
      return setError(t('achievements.fillAll'));
    if (kind === 'olympiad' && (!subject?.trim() || !level))
      return setError(t('achievements.fillAll'));
    if (kind === 'other' && !title?.trim()) return setError(t('achievements.fillAll'));
    try {
      await save.mutateAsync({
        ...draft,
        subject: subject?.trim() || null,
        title: title?.trim() || null,
        score: rule ? score : null,
      });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      data-testid="achievement-form"
      className="border-line bg-surface-2/40 grid gap-4 rounded-xl border p-4 sm:grid-cols-2"
    >
      <label className="block sm:col-span-2">
        <span className={label}>{t('achievements.kind')}</span>
        <Select
          value={draft.kind}
          disabled={!!draft.id}
          onChange={(e) => setDraft({ ...blank(e.target.value as AchievementKind) })}
        >
          {ACHIEVEMENT_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`achievements.kinds.${k}`)}
            </option>
          ))}
        </Select>
      </label>
      {rule && (
        <label className="block">
          <span className={label}>{t('achievements.score')}</span>
          <input
            type="number"
            inputMode="decimal"
            min={rule.min}
            max={rule.max}
            step={rule.step}
            value={draft.score ?? ''}
            onChange={(e) => set('score', num(e.target.value))}
            placeholder={`${rule.min}–${rule.max}`}
            className="input tabular-nums"
            required
          />
        </label>
      )}
      {(draft.kind === 'national_cert' || draft.kind === 'olympiad') && (
        <label className="block">
          <span className={label}>{t('achievements.subject')}</span>
          <input
            value={draft.subject ?? ''}
            maxLength={120}
            onChange={(e) => set('subject', e.target.value)}
            className="input"
            required
          />
        </label>
      )}
      {draft.kind === 'national_cert' && (
        <label className="block">
          <span className={label}>{t('achievements.level')}</span>
          <Select value={draft.level ?? ''} onChange={(e) => set('level', e.target.value || null)}>
            <option value="">—</option>
            {CERT_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>
        </label>
      )}
      {draft.kind === 'olympiad' && (
        <>
          <label className="block">
            <span className={label}>{t('achievements.olympiadLevel')}</span>
            <Select
              value={draft.level ?? ''}
              onChange={(e) => set('level', e.target.value || null)}
            >
              <option value="">—</option>
              {OLYMPIAD_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {t(`achievements.olympiadLevels.${l}`)}
                </option>
              ))}
            </Select>
          </label>
          <label className="block">
            <span className={label}>{t('achievements.place')}</span>
            <Select value={draft.place ?? ''} onChange={(e) => set('place', num(e.target.value))}>
              <option value="">—</option>
              {[1, 2, 3].map((p) => (
                <option key={p} value={p}>
                  {t('achievements.placeN', { place: p })}
                </option>
              ))}
            </Select>
          </label>
        </>
      )}
      {draft.kind === 'other' && (
        <label className="block sm:col-span-2">
          <span className={label}>{t('achievements.title')}</span>
          <input
            value={draft.title ?? ''}
            maxLength={160}
            onChange={(e) => set('title', e.target.value)}
            className="input"
            required
          />
        </label>
      )}
      <label className="block">
        <span className={label}>{t('achievements.date')}</span>
        <input
          type="date"
          value={draft.taken_on ?? ''}
          onChange={(e) => set('taken_on', e.target.value || null)}
          className="input"
        />
      </label>
      {error && (
        <p role="alert" className="text-danger text-sm font-semibold sm:col-span-2">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t('achievements.save')}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t('achievements.cancel')}
        </Button>
      </div>
    </form>
  );
}

/** "My achievements": test scores, certificates, olympiads. */
export function Achievements() {
  const { t } = useTranslation();
  const { data = [], isLoading } = useAchievements();
  const remove = useDeleteAchievement();
  const [editing, setEditing] = useState<AchievementDraft | null>(null);
  const [asking, setAsking] = useState<string | null>(null);

  return (
    <div className="space-y-3" data-testid="achievements">
      {isLoading && <Loader2 className="text-muted size-5 animate-spin" aria-hidden />}
      {!isLoading && data.length === 0 && !editing && (
        <p className="text-muted text-sm">{t('achievements.empty')}</p>
      )}
      <ul className="space-y-2">
        {data.map((a) =>
          editing?.id === a.id ? (
            <li key={a.id}>
              <AchievementForm initial={a} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li
              key={a.id}
              className="border-line flex flex-wrap items-center gap-3 rounded-xl border p-3"
            >
              <span className="bg-accent-soft text-accent-ink grid size-9 shrink-0 place-items-center rounded-lg">
                <Award className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 font-semibold break-words">
                {describeAchievement(a, t)}
              </span>
              {asking === a.id ? (
                <span className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(a.id, { onSettled: () => setAsking(null) })}
                  >
                    {t('achievements.yesDelete')}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setAsking(null)}>
                    {t('achievements.cancel')}
                  </Button>
                </span>
              ) : (
                <span className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setEditing(a)}
                    aria-label={`${t('achievements.edit')}: ${describeAchievement(a, t)}`}
                    className="text-muted hover:text-primary grid size-11 place-items-center rounded-lg"
                  >
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAsking(a.id)}
                    aria-label={`${t('achievements.delete')}: ${describeAchievement(a, t)}`}
                    className="text-muted hover:text-danger grid size-11 place-items-center rounded-lg"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </span>
              )}
            </li>
          ),
        )}
      </ul>
      {editing && !editing.id ? (
        <AchievementForm initial={editing} onDone={() => setEditing(null)} />
      ) : (
        <Button
          variant="outline"
          onClick={() => setEditing(blank('ielts'))}
          data-testid="achievement-add"
        >
          <Plus className="size-4" aria-hidden />
          {t('achievements.add')}
        </Button>
      )}
    </div>
  );
}
