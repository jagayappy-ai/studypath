import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Lightbulb, Loader2, Lock, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useStoryDraft, useStoryQuestions } from '@/hooks/toolQueries';
import { useLocale } from '@/hooks/useLocale';
import { useSeo } from '@/hooks/useSeo';
import { suggestThemes, type ThemeMatch } from '@/lib/storyThemes';
import { supabase } from '@/lib/supabase';

const STEPS = [1, 2, 3, 4, 5] as const;

function Form({ initial }: { initial: Record<string, string> }) {
  const { t } = useTranslation();
  const { l } = useLocale();
  const { user } = useAuth();
  const { notify } = useToast();
  const client = useQueryClient();
  const questions = useStoryQuestions();
  const [answers, setAnswers] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [themes, setThemes] = useState<ThemeMatch[] | null>(null);

  const save = async () => {
    setBusy(true);
    const { error } = await supabase
      .from('story_drafts')
      .upsert({ user_id: user!.id, answers }, { onConflict: 'user_id' });
    setBusy(false);
    if (error) return notify(t('tools.saveFailed'));
    notify(t('tools.story.saved'));
    await client.invalidateQueries({ queryKey: ['story-draft'] });
  };

  if (questions.isLoading) return <Skeleton className="h-96" />;
  const list = questions.data ?? [];

  return (
    <>
      <ol className="space-y-4">
        {list.map((q, i) => (
          <li key={q.id} className="card p-5">
            <label className="block font-semibold">
              <span className="text-primary mr-1.5">{i + 1}.</span>
              {l(q.question)}
              <textarea
                rows={3}
                maxLength={2000}
                value={answers[q.id] ?? ''}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                className="input mt-2 h-auto py-2 font-normal"
              />
            </label>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="outline" onClick={save} disabled={busy}>
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {t('tools.story.save')}
        </Button>
        <Button variant="accent" onClick={() => setThemes(suggestThemes(list, answers))}>
          <Lightbulb className="size-4" aria-hidden />
          {t('tools.story.suggest')}
        </Button>
      </div>
      {themes && (
        <section data-testid="story-themes" className="mt-8 space-y-4">
          {themes.length === 0 ? (
            <p className="card text-muted p-5">{t('tools.story.tooShort')}</p>
          ) : (
            themes.map((m) => (
              <article key={m.theme} className="card p-5 sm:p-6">
                <h2 className="text-lg font-extrabold">
                  {t(`tools.story.themes.${m.theme}.title`)}
                </h2>
                <p className="text-muted mt-1 text-sm">{t(`tools.story.themes.${m.theme}.why`)}</p>
                <h3 className="mt-4 text-sm font-bold">{t('tools.story.outline')}</h3>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                  {STEPS.map((s) => (
                    <li key={s}>{t(`tools.story.steps.${s}`)}</li>
                  ))}
                </ol>
                <h3 className="mt-4 text-sm font-bold">{t('tools.story.material')}</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {m.quotes.map((q) => (
                    <li key={q} className="bg-surface-2 rounded-lg p-2.5 italic">
                      “{q}”
                    </li>
                  ))}
                </ul>
              </article>
            ))
          )}
          <p className="text-muted text-xs">{t('tools.story.noWriting')}</p>
        </section>
      )}
    </>
  );
}

/** Guided questions that point to essay themes and an outline. Answers stay private. */
export default function StoryFinderPage() {
  const { t } = useTranslation();
  useSeo({ page: 'about', path: '/tools/story', title: t('tools.story.title') });
  const draft = useStoryDraft();
  return (
    <>
      <PageHeader title={t('tools.story.title')} subtitle={t('tools.story.subtitle')} />
      <div className="container-page max-w-3xl py-10">
        <p className="text-muted mb-5 flex items-center gap-2 text-sm">
          <Lock className="size-4" aria-hidden />
          {t('tools.story.private')}
        </p>
        {draft.isLoading ? <Skeleton className="h-96" /> : <Form initial={draft.data ?? {}} />}
      </div>
    </>
  );
}
