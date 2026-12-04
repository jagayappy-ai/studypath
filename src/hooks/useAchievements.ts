import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/auth';
import { supabase } from '@/lib/supabase';
import type { Achievement } from '@/lib/achievements';

export type AchievementDraft = Omit<Achievement, 'id'> & { id?: string };

const COLUMNS = 'id, kind, score, subject, level, place, title, taken_on';

/** The signed-in user's achievements (empty for guests). */
export function useAchievements() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['achievements', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('achievements')
        .select(COLUMNS)
        .order('created_at');
      if (error) throw error;
      return (data ?? []) as Achievement[];
    },
    placeholderData: user ? undefined : [],
  });
}

export function useSaveAchievement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...row }: AchievementDraft) => {
      const { error } = id
        ? await supabase.from('achievements').update(row).eq('id', id)
        : await supabase.from('achievements').insert(row);
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['achievements'] }),
  });
}

export function useDeleteAchievement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('achievements').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['achievements'] }),
  });
}
