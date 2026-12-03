import { supabase } from '@/lib/supabase';
import type { FieldInfo, FieldOverview } from '@/types';
import { getReference, must } from './db';

/** One field of study, or null when the id is unknown. */
export async function getField(id: string): Promise<FieldInfo | null> {
  const ref = await getReference();
  return ref.fields.find((f) => f.id === id) ?? null;
}

/** DTM test subjects, passing scores, careers and university counts of a field. */
export async function getFieldOverview(id: string): Promise<FieldOverview> {
  const data = must(
    await supabase.rpc('field_overview', { p_field: id }),
  ) as unknown as FieldOverview;
  return {
    ...data,
    contract: data.contract?.count ? data.contract : null,
    grant: data.grant?.count ? data.grant : null,
  };
}
