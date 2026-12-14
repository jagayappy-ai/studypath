import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/auth';
import { supabase } from '@/lib/supabase';
import type { ParentInfo, PublishedStory } from '@/lib/letters';
import type { StoryQuestion } from '@/lib/storyThemes';

export type Topic = 'deadlines' | 'requirements';
export type Program = 'fulbright' | 'chevening' | 'gks' | 'daad';
export const PROGRAMS: Program[] = ['fulbright', 'chevening', 'gks', 'daad'];

function must<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

export function useParentInfo(id: string) {
  return useQuery({
    queryKey: ['parent-info', id],
    queryFn: async () =>
      must(
        await supabase
          .from('parent_info')
          .select('covered, housing, safety, source_url')
          .eq('university_id', id)
          .maybeSingle(),
      ) as ParentInfo | null,
  });
}

export function usePublishedStories(universityId?: string, country?: string) {
  return useQuery({
    queryKey: ['stories', universityId ?? null, country ?? null],
    queryFn: async () =>
      must(
        await supabase.rpc('published_stories', {
          p_university: universityId ?? undefined,
          p_country: country ?? undefined,
        }),
      ) as PublishedStory[],
  });
}

export function useFactSummary(universityId: string) {
  return useQuery({
    queryKey: ['fact-summary', universityId],
    queryFn: async () =>
      must(await supabase.rpc('fact_check_summary', { p_university: universityId })),
  });
}

export function useAddFactCheck(universityId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (row: {
      topic: Topic;
      verdict: 'confirm' | 'changed';
      new_value?: string;
      source_url?: string;
    }) => {
      const { error } = await supabase
        .from('fact_checks')
        .insert({ university_id: universityId, ...row });
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['fact-summary', universityId] }),
  });
}

export function useInterviewQuestions() {
  return useQuery({
    queryKey: ['interview-questions'],
    queryFn: async () =>
      must(
        await supabase
          .from('interview_questions')
          .select('id, program, question, position')
          .order('position'),
      ) as { id: string; program: Program; question: string; position: number }[],
  });
}

export function useInterviewAttempts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['interview-attempts', user?.id],
    enabled: !!user,
    queryFn: async () =>
      must(
        await supabase
          .from('interview_attempts')
          .select('id, program, question, answer, seconds, checks, created_at')
          .order('created_at', { ascending: false })
          .limit(50),
      ),
  });
}

export function useStoryQuestions() {
  return useQuery({
    queryKey: ['story-questions'],
    queryFn: async () =>
      must(
        await supabase
          .from('story_questions')
          .select('id, theme, position, question')
          .order('position'),
      ) as unknown as StoryQuestion[],
  });
}

export function useStoryDraft() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['story-draft', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const row = must(await supabase.from('story_drafts').select('answers').maybeSingle());
      return (row?.answers ?? {}) as Record<string, string>;
    },
  });
}

export function useAmbassadors() {
  return useQuery({
    queryKey: ['ambassadors'],
    queryFn: async () => must(await supabase.rpc('ambassador_list')),
  });
}

export function useAmbassadorNews() {
  return useQuery({
    queryKey: ['ambassador-news'],
    queryFn: async () => must(await supabase.rpc('ambassador_news')),
  });
}

export function useMyAmbassador() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my-ambassador', user?.id],
    enabled: !!user,
    queryFn: async () =>
      must(
        await supabase
          .from('ambassadors')
          .select('id, first_name, region, district, status, approved_at')
          .maybeSingle(),
      ),
  });
}
