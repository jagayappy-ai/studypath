/**
 * Everything a signed-in user saves, stored in Supabase. Row Level Security
 * limits every query to the caller's own rows, so no user id filter is
 * needed for reading; inserts get user_id from auth.uid() by default.
 */
import { supabase } from '@/lib/supabase';
import type { Database, Json } from '@/types/database';

export type SavedSearch = Database['public']['Tables']['saved_searches']['Row'];
export type AdmissionCheck = Database['public']['Tables']['admission_checks']['Row'];

export const MAX_COMPARE = 3;

function check(result: { error: unknown }): void {
  if (result.error) throw result.error;
}

function rows<T>(result: { data: T[] | null; error: unknown }): T[] {
  check(result);
  return result.data ?? [];
}

/* ---------- Saved universities ---------- */

export async function listFavorites(): Promise<string[]> {
  const list = rows(
    await supabase
      .from('favorites')
      .select('university_id')
      .order('created_at', { ascending: true }),
  );
  return list.map((r) => r.university_id);
}

export async function addFavorites(ids: string[]): Promise<void> {
  if (!ids.length) return;
  check(
    await supabase.from('favorites').upsert(
      ids.map((university_id) => ({ university_id })),
      { onConflict: 'user_id,university_id', ignoreDuplicates: true },
    ),
  );
}

export async function removeFavorite(id: string): Promise<void> {
  check(await supabase.from('favorites').delete().eq('university_id', id));
}

/* ---------- Comparison list ---------- */

export async function listCompare(): Promise<string[]> {
  const list = rows(
    await supabase
      .from('compare_items')
      .select('university_id, position')
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
  );
  return list.map((r) => r.university_id);
}

/** Adds ids that are not in the list yet, while there is room (max 3). */
export async function addCompare(ids: string[]): Promise<void> {
  const current = await listCompare();
  const free = [0, 1, 2].filter((_, i) => i >= current.length);
  const fresh = ids.filter((id) => !current.includes(id)).slice(0, MAX_COMPARE - current.length);
  if (!fresh.length) return;
  check(
    await supabase
      .from('compare_items')
      .insert(fresh.map((university_id, i) => ({ university_id, position: free[i] }))),
  );
}

export async function removeCompare(id: string): Promise<void> {
  check(await supabase.from('compare_items').delete().eq('university_id', id));
}

export async function clearCompare(): Promise<void> {
  // RLS keeps this to the caller's rows; the filter only satisfies the API's
  // rule that deletes need one.
  check(await supabase.from('compare_items').delete().gte('position', 0));
}

/* ---------- Saved searches ---------- */

export async function listSavedSearches(): Promise<SavedSearch[]> {
  return rows(
    await supabase
      .from('saved_searches')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
  );
}

export async function saveSearch(query: string, filters: Record<string, string>): Promise<void> {
  check(
    await supabase
      .from('saved_searches')
      .insert({ query: query.slice(0, 200), filters: filters as { [key: string]: Json } }),
  );
}

export async function deleteSavedSearch(id: number): Promise<void> {
  check(await supabase.from('saved_searches').delete().eq('id', id));
}

/* ---------- "Can I get in?" checks ---------- */

export async function listChecks(): Promise<AdmissionCheck[]> {
  return rows(
    await supabase
      .from('admission_checks')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
  );
}

export async function saveCheck(subjects: [string, string], score: number): Promise<void> {
  check(
    await supabase
      .from('admission_checks')
      .insert({ subjects, score: Math.round(score * 10) / 10 }),
  );
}

export async function deleteCheck(id: number): Promise<void> {
  check(await supabase.from('admission_checks').delete().eq('id', id));
}
