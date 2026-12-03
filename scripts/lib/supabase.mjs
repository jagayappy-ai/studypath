// Supabase client for the data scripts. Uses the service role key, which is
// read from .env.local on a computer or from a GitHub Actions secret, and is
// never part of the website or the repository.
import { existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { path } from './io.mjs';

for (const file of ['.env.local', '.env']) {
  if (existsSync(path(file))) process.loadEnvFile(path(file));
}

export const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function adminClient() {
  if (!SUPABASE_URL || !KEY)
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (.env.local or CI secret)');
  return createClient(SUPABASE_URL, KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Public URL of a file in the media bucket, e.g. "logos/Q123.webp". */
export const mediaUrl = (key) =>
  key ? `${SUPABASE_URL}/storage/v1/object/public/media/${key}` : null;

/** Upserts rows in chunks; throws on the first error. */
export async function upsert(db, table, rows, options = {}) {
  const size = options.chunk ?? 500;
  for (let i = 0; i < rows.length; i += size) {
    const { error } = await db
      .from(table)
      .upsert(rows.slice(i, i + size), {
        onConflict: options.onConflict,
        ignoreDuplicates: options.ignoreDuplicates ?? false,
      });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  return rows.length;
}

/** Every value of one column (paged, as the API returns at most 1000 rows). */
export async function selectAll(db, table, columns, filter = (q) => q) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await filter(db.from(table).select(columns)).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...data);
    if (data.length < 1000) return out;
  }
}
