import { useState } from 'react';
import { AlertTriangle, Copy, Loader2, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/context/toast';
import { useSaveAchievement } from '@/hooks/useAchievements';
import { useSeo } from '@/hooks/useSeo';
import { admissionsNote, commonAppLine, translateTitle, type Level } from '@/lib/achievementEn';
import { OLYMPIAD_LEVELS } from '@/lib/achievements';
import { copyText } from '@/lib/print';

/** Uzbek achievement to a Common App style English line. */
export default function AchievementTranslatorPage() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const save = useSaveAchievement();
  useSeo({ page: 'about', path: '/tools/achievement', title: t('tools.ach.title') });
  const [uz, setUz] = useState('');
  const [level, setLevel] = useState<Level>('region');
  const [place, setPlace] = useState('');
  const [participants, setParticipants] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [edited, setEdited] = useState<string | null>(null);

  const { name, unknown } = translateTitle(uz);
  const input = {
    name,
    level,
    place: Number(place) || undefined,
    participants: Number(participants) || undefined,
    year: Number(year) || undefined,
  };
  const line = edited ?? commonAppLine(input);
  const note = admissionsNote(input);
  const reset = () => setEdited(null);

  const store = async () => {
    try {
      await save.mutateAsync({
        kind: 'olympiad',
        score: null,
        subject: uz.trim().slice(0, 120) || null,
        level,
        place: input.place && input.place <= 10 ? input.place : null,
        title: line.slice(0, 160),
        taken_on: input.year ? `${input.year}-01-01` : null,
      });
      notify(t('tools.ach.saved'));
    } catch {
      notify(t('tools.saveFailed'));
    }
  };

  return (
    <>
      <PageHeader title={t('tools.ach.title')} subtitle={t('tools.ach.subtitle')} />
      <div className="container-page grid max-w-5xl gap-6 py-10 lg:grid-cols-2">
        <form
          className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6"
          onSubmit={(e) => e.preventDefault()}
        >
          <label className="text-sm font-semibold sm:col-span-2">
            {t('tools.ach.uz')}
            <input
              value={uz}
              placeholder={t('tools.ach.uzExample')}
              onChange={(e) => {
                setUz(e.target.value);
                reset();
              }}
              className="input mt-1.5"
            />
          </label>
          <label className="text-sm font-semibold">
            {t('tools.ach.level')}
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value as Level);
                reset();
              }}
              className="input mt-1.5"
            >
              {OLYMPIAD_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {t(`achievements.olympiadLevels.${l}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">
            {t('tools.ach.place')}
            <input
              type="number"
              min={1}
              max={1000}
              value={place}
              onChange={(e) => {
                setPlace(e.target.value);
                reset();
              }}
              className="input mt-1.5"
            />
          </label>
          <label className="text-sm font-semibold">
            {t('tools.ach.participants')}
            <input
              type="number"
              min={1}
              value={participants}
              onChange={(e) => {
                setParticipants(e.target.value);
                reset();
              }}
              className="input mt-1.5"
            />
            <span className="text-muted mt-1 block text-xs font-normal">
              {t('tools.ach.participantsHint')}
            </span>
          </label>
          <label className="text-sm font-semibold">
            {t('tools.ach.year')}
            <input
              type="number"
              min={2000}
              max={2100}
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                reset();
              }}
              className="input mt-1.5"
            />
          </label>
        </form>
        <section className="card space-y-4 p-5 sm:p-6">
          <label className="block text-sm font-semibold">
            {t('tools.ach.line')}
            <textarea
              lang="en"
              data-testid="ach-line"
              rows={3}
              maxLength={150}
              value={line}
              onChange={(e) => setEdited(e.target.value)}
              className="input mt-1.5 h-auto py-2"
            />
            <span className="text-muted mt-1 block text-xs font-normal">
              {line.length}/150 · {t('tools.ach.editHint')}
            </span>
          </label>
          {unknown.length > 0 && (
            <p className="bg-accent-soft text-accent-ink flex gap-2 rounded-xl p-3 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t('tools.ach.unknown', { words: unknown.join(', ') })}
            </p>
          )}
          <div>
            <h2 className="text-sm font-semibold">{t('tools.ach.note')}</h2>
            <p
              lang="en"
              data-testid="ach-note"
              className="bg-surface-2 mt-1.5 rounded-xl p-3 text-sm"
            >
              {note}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={async () =>
                notify(
                  t((await copyText(`${line}\n${note}`)) ? 'tools.copied' : 'tools.copyFailed'),
                )
              }
            >
              <Copy className="size-4" aria-hidden />
              {t('tools.copyText')}
            </Button>
            <Button onClick={store} disabled={save.isPending || !uz.trim()}>
              {save.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Save className="size-4" aria-hidden />
              )}
              {t('tools.grades.save')}
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
