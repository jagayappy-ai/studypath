import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/auth';
import * as data from '@/services/userData';

const keys = {
  searches: (userId?: string) => ['savedSearches', userId] as const,
  checks: (userId?: string) => ['admissionChecks', userId] as const,
};

function useUserId() {
  const { status, user } = useAuth();
  return status === 'authenticated' ? user?.id : undefined;
}

export function useSavedSearches() {
  const userId = useUserId();
  return useQuery({
    queryKey: keys.searches(userId),
    queryFn: data.listSavedSearches,
    enabled: !!userId,
    staleTime: 0,
  });
}

export function useAdmissionChecks() {
  const userId = useUserId();
  return useQuery({
    queryKey: keys.checks(userId),
    queryFn: data.listChecks,
    enabled: !!userId,
    staleTime: 0,
  });
}

export function useSaveSearch() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ query, filters }: { query: string; filters: Record<string, string> }) =>
      data.saveSearch(query, filters),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.searches(userId) }),
  });
}

export function useDeleteSavedSearch() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: data.deleteSavedSearch,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.searches(userId) }),
  });
}

export function useSaveCheck() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ subjects, score }: { subjects: [string, string]; score: number }) =>
      data.saveCheck(subjects, score),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.checks(userId) }),
  });
}

export function useDeleteCheck() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: data.deleteCheck,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.checks(userId) }),
  });
}

/** Link that opens a saved search again. */
export function savedSearchHref(query: string, filters: unknown): string {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (filters && typeof filters === 'object' && !Array.isArray(filters)) {
    for (const [k, v] of Object.entries(filters as Record<string, unknown>)) {
      if (typeof v === 'string' && v && k !== 'q') params.set(k, v);
    }
  }
  const qs = params.toString();
  return qs ? `/search?${qs}` : '/search';
}

/** Link that opens a saved check again. */
export function checkHref(subjects: unknown, score: number): string {
  const [s1 = '', s2 = ''] = Array.isArray(subjects) ? (subjects as string[]) : [];
  const params = new URLSearchParams({ s1, s2, score: String(score) });
  return `/checker?${params.toString()}`;
}
