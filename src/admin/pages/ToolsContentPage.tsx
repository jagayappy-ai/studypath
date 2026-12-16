import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from '@/hooks/useLocale';
import type { LocalizedText } from '@/types';
import { Plus, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import {
  PROGRAMS,
  useInterviewQuestions,
  useStoryQuestions,
  type Program,
} from '@/hooks/toolQueries';
import { THEMES, type StoryQuestion, type Theme } from '@/lib/storyThemes';
import { supabase } from '@/lib/supabase';
import { Card, CheckField, DeleteButton, PageTitle, SelectField, TextField } from '../ui';

function useRefresh() {
  const client = useQueryClient();
  const { notify } = useToast();
  const { t } = useTranslation();
  return async (key: string, error: unknown) => {
    if (error) return notify(t('tools.saveFailed'));
    notify(t('admin.common.saved'));
    await client.invalidateQueries({ queryKey: [key] });
  };
}

function InterviewRow({
  id,
  question,
  position,
}: {
  id: string;
  question: string;
  position: number;
}) {
  const { t } = useTranslation();
  const refresh = useRefresh();
  const [text, setText] = useState(question);
  return (
    <li className="flex items-center gap-2">
      <span className="text-muted w-6 shrink-0 text-right text-sm">{position}</span>
      <input
        aria-label={t('admin.content.question')}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="input min-w-0 flex-1"
      />
      <Button
        size="sm"
        variant="outline"
        disabled={text === question}
        aria-label={t('admin.common.save')}
        onClick={async () => {
          const { error } = await supabase
            .from('interview_questions')
            .update({ question: text })
            .eq('id', id);
          await refresh('interview-questions', error);
        }}
      >
        <Save className="size-4" aria-hidden />
      </Button>
      <DeleteButton
        compact
        onConfirm={async () => {
          const { error } = await supabase.from('interview_questions').delete().eq('id', id);
          await refresh('interview-questions', error);
        }}
      />
    </li>
  );
}

function StoryRow({ q }: { q: StoryQuestion }) {
  const { t } = useTranslation();
  const refresh = useRefresh();
  const [draft, setDraft] = useState(q);
  return (
    <li className="border-line grid gap-2 rounded-xl border p-3 sm:grid-cols-[8rem_1fr_1fr_1fr_auto] sm:items-end">
      <SelectField
        label={t('admin.content.theme')}
        value={draft.theme}
        onChange={(e) => setDraft({ ...draft, theme: e.target.value as Theme })}
      >
        {THEMES.map((th) => (
          <option key={th} value={th}>
            {t(`tools.story.themes.${th}.title`)}
          </option>
        ))}
      </SelectField>
      {(['uz', 'ru', 'en'] as const).map((l) => (
        <TextField
          key={l}
          label={l.toUpperCase()}
          value={draft.question[l]}
          onChange={(e) =>
            setDraft({ ...draft, question: { ...draft.question, [l]: e.target.value } })
          }
        />
      ))}
      <div className="flex gap-1">
        <Button
          size="sm"
          variant="outline"
          aria-label={t('admin.common.save')}
          onClick={async () => {
            const { error } = await supabase
              .from('story_questions')
              .update({ theme: draft.theme, question: draft.question })
              .eq('id', q.id);
            await refresh('story-questions', error);
          }}
        >
          <Save className="size-4" aria-hidden />
        </Button>
        <DeleteButton
          compact
          onConfirm={async () => {
            const { error } = await supabase.from('story_questions').delete().eq('id', q.id);
            await refresh('story-questions', error);
          }}
        />
      </div>
    </li>
  );
}

/** Admin: interview question banks and story finder questions. */
export default function ToolsContentPage() {
  const { t } = useTranslation();
  const refresh = useRefresh();
  const interview = useInterviewQuestions();
  const story = useStoryQuestions();
  const [program, setProgram] = useState<Program>('fulbright');
  const [newQ, setNewQ] = useState('');
  const list = (interview.data ?? []).filter((q) => q.program === program);

  return (
    <>
      <PageTitle title={t('admin.nav.content')} text={t('admin.content.text')} />
      <div className="space-y-6">
        <Card title={t('admin.content.interview')}>
          <SelectField
            label={t('admin.content.program')}
            value={program}
            onChange={(e) => setProgram(e.target.value as Program)}
            className="max-w-xs"
          >
            {PROGRAMS.map((p) => (
              <option key={p} value={p}>
                {p.toUpperCase()}
              </option>
            ))}
          </SelectField>
          {interview.isLoading ? (
            <Skeleton className="mt-4 h-40" />
          ) : (
            <ul className="mt-4 space-y-2">
              {list.map((q) => (
                <InterviewRow key={q.id + q.question} {...q} />
              ))}
            </ul>
          )}
          <form
            className="mt-4 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const position = (list.at(-1)?.position ?? 0) + 1;
              const { error } = await supabase
                .from('interview_questions')
                .insert({ program, question: newQ.trim(), position });
              if (!error) setNewQ('');
              await refresh('interview-questions', error);
            }}
          >
            <input
              required
              minLength={5}
              aria-label={t('admin.content.newQuestion')}
              placeholder={t('admin.content.newQuestion')}
              value={newQ}
              onChange={(e) => setNewQ(e.target.value)}
              className="input min-w-0 flex-1"
            />
            <Button type="submit">
              <Plus className="size-4" aria-hidden />
              {t('admin.common.add')}
            </Button>
          </form>
        </Card>
        <Card
          title={t('admin.content.story')}
          action={
            <Button
              onClick={async () => {
                const position = (story.data?.at(-1)?.position ?? 0) + 1;
                const { error } = await supabase.from('story_questions').insert({
                  theme: 'challenge',
                  position,
                  question: { uz: '...', ru: '...', en: '...' },
                });
                await refresh('story-questions', error);
              }}
            >
              <Plus className="size-4" aria-hidden />
              {t('admin.common.add')}
            </Button>
          }
        >
          {story.isLoading ? (
            <Skeleton className="h-40" />
          ) : (
            <ul className="space-y-3">
              {(story.data ?? []).map((q) => (
                <StoryRow key={q.id + JSON.stringify(q.question) + q.theme} q={q} />
              ))}
            </ul>
          )}
        </Card>
        <WomenScholarships />
      </div>
    </>
  );
}

function WomenScholarships() {
  const { t } = useTranslation();
  const { l } = useLocale();
  const refresh = useRefresh();
  const { data = [] } = useQuery({
    queryKey: ['scholarships-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scholarships')
        .select('id, name, for_women')
        .order('id');
      if (error) throw error;
      return data as unknown as { id: string; name: LocalizedText; for_women: boolean }[];
    },
  });
  return (
    <Card title={t('tools.scholarships.women')} text={t('admin.content.womenText')}>
      <ul className="grid gap-1 sm:grid-cols-2">
        {data.map((s) => (
          <li key={s.id}>
            <CheckField
              label={l(s.name)}
              checked={s.for_women}
              onChange={async (v) => {
                const { error } = await supabase
                  .from('scholarships')
                  .update({ for_women: v })
                  .eq('id', s.id);
                await refresh('scholarships-all', error);
              }}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}
