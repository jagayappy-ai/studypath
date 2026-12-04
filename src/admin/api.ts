import { MIN_COVER_WIDTH, PHOTO_WIDTHS } from '@/lib/photo';
import { supabase } from '@/lib/supabase';
import { normalize } from '@/lib/format';
import type { Database } from '@/types/database';

type Tables = Database['public']['Tables'];
export type UniversityRow = Tables['universities']['Row'];
export type UniversityInsert = Tables['universities']['Insert'];
export type CountryRow = Tables['countries']['Row'];
export type CityRow = Tables['cities']['Row'];
export type ProgramRow = Tables['programs']['Row'];
export type ScoreRow = Tables['passing_scores']['Row'];
export type RequirementRow = Tables['admission_requirements']['Row'];
export type FieldRow = Tables['fields']['Row'];
export type ProfessionRow = Tables['professions']['Row'];
export type SyncRun = Tables['sync_runs']['Row'];

import { ADMIN_SOURCE } from '@/services/db';

export { ADMIN_SOURCE };

/** Sources replaced by every data sync: rows from them are read-only here. */
export const SYNCED_SOURCES = [
  'DTM (Bilim va malakalarni baholash agentligi)',
  'College Scorecard (U.S. Department of Education)',
  'StudyPath (general guidance)',
];

export function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

/** A url-safe id from a name: "Inha University" -> "inha-university". */
export const slugify = (text: string) =>
  normalize(text)
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .slice(0, 60);

/* ---------- Access ---------- */

/** True when the signed-in user is in the admins table. */
export async function isAdmin(userId: string): Promise<boolean> {
  const rows = check(await supabase.from('admins').select('user_id').eq('user_id', userId));
  return rows.length > 0;
}

/* ---------- Dashboard ---------- */

export interface AdminStats {
  users: number;
  universities: number;
  foreign: number;
  local: number;
  programs: number;
  countries: number;
  unverified: number;
}

export const getStats = async () =>
  check(await supabase.rpc('admin_stats')) as unknown as AdminStats;

export const getSyncRuns = async (limit = 20) =>
  check(
    await supabase.from('sync_runs').select('*').order('id', { ascending: false }).limit(limit),
  );

export const requestSync = async () => check(await supabase.rpc('request_sync'));

export const getUsers = async () => check(await supabase.rpc('admin_list_users'));

/* ---------- Blocked (disposable) email domains ---------- */

export type BlockedDomain = Tables['blocked_email_domains']['Row'];

export const listBlockedDomains = async () =>
  check(await supabase.from('blocked_email_domains').select('*').order('domain'));

/** Turns "user@Mail.com", "@mail.com" or "https://mail.com/" into "mail.com". */
export const cleanDomain = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/^.*@/, '')
    .replace(/\/.*$/, '');

export const isDomain = (domain: string) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain);

export const addBlockedDomain = async (domain: string, note: string | null) =>
  check(await supabase.from('blocked_email_domains').insert({ domain, note }).select().single());

export const deleteBlockedDomain = async (domain: string) =>
  check(await supabase.from('blocked_email_domains').delete().eq('domain', domain).select());

/* ---------- Universities ---------- */

export interface UniversityListFilter {
  q: string;
  section: '' | 'foreign' | 'local';
  country: string;
  page: number;
}

export const PAGE_SIZE = 25;

export async function listUniversities(f: UniversityListFilter) {
  let q = supabase
    .from('universities')
    .select(
      'id, name, name_uz, short_name, section, country_code, logo_url, facts_verified, verified, edited_by_admin, updated_at',
      { count: 'exact' },
    )
    .order('notability', { ascending: false })
    .order('name')
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  const words = normalize(f.q);
  if (words) q = q.ilike('search_text', `%${words}%`);
  if (f.section) q = q.eq('section', f.section);
  if (f.country) q = q.eq('country_code', f.country);
  const { data, error, count } = await q;
  if (error) throw new Error(error.message);
  return { rows: data, total: count ?? 0 };
}

export const getUniversity = async (id: string) =>
  check(
    await supabase.from('universities').select('*').eq('id', id).maybeSingle(),
  ) as UniversityRow | null;

export async function saveUniversity(row: UniversityInsert, isNew: boolean) {
  const values = { ...row, edited_by_admin: true };
  if (isNew) check(await supabase.from('universities').insert(values));
  else check(await supabase.from('universities').update(values).eq('id', row.id));
}

/** Deletes a university and remembers it, so the data sync does not bring it back. */
export async function deleteUniversity(id: string) {
  check(await supabase.from('deleted_universities').upsert({ id }));
  check(await supabase.from('universities').delete().eq('id', id));
}

/* ---------- Countries and cities ---------- */

export const listCountries = async () =>
  check(await supabase.from('countries').select('*').order('name_en'));

export const saveCountry = async (row: Tables['countries']['Insert']) =>
  check(await supabase.from('countries').upsert(row));

export const deleteCountry = async (code: string) =>
  check(await supabase.from('countries').delete().eq('code', code));

export const listCities = async (country: string) =>
  check(await supabase.from('cities').select('*').eq('country_code', country).order('name_en'));

export async function addCity(country: string, names: { uz: string; ru: string; en: string }) {
  return check<CityRow>(
    await supabase
      .from('cities')
      .insert({
        country_code: country,
        key: slugify(names.en) || slugify(names.uz),
        name_uz: names.uz || null,
        name_ru: names.ru || null,
        name_en: names.en || names.uz,
      })
      .select()
      .single(),
  );
}

/* ---------- Programmes, passing scores, requirements ---------- */

export const listPrograms = async (universityId: string) =>
  check(
    await supabase
      .from('programs')
      .select('*, scores:passing_scores(*)')
      .eq('university_id', universityId)
      .order('name')
      .limit(500),
  );

export const saveProgram = async (row: Tables['programs']['Insert']) =>
  check(await supabase.from('programs').upsert(row));

export const deleteProgram = async (id: string) =>
  check(await supabase.from('programs').delete().eq('id', id));

export const saveScore = async (row: Tables['passing_scores']['Insert']) =>
  check(await supabase.from('passing_scores').upsert(row));

export const deleteScore = async (programId: string, year: number) =>
  check(
    await supabase.from('passing_scores').delete().eq('program_id', programId).eq('year', year),
  );

export const listRequirements = async (universityId: string) =>
  check(
    await supabase
      .from('admission_requirements')
      .select('*')
      .eq('university_id', universityId)
      .eq('scope', 'university')
      .order('id'),
  );

export async function saveRequirement(
  row: Omit<Tables['admission_requirements']['Insert'], 'id'> & { id?: number },
) {
  const { id, ...rest } = row;
  if (id) check(await supabase.from('admission_requirements').update(rest).eq('id', id));
  else check(await supabase.from('admission_requirements').insert(rest));
}

export const deleteRequirement = async (id: number) =>
  check(await supabase.from('admission_requirements').delete().eq('id', id));

/* ---------- Fields and professions ---------- */

export const listFields = async () =>
  check(await supabase.from('fields').select('*').order('sort').order('id'));

export const saveField = async (row: Tables['fields']['Insert']) =>
  check(await supabase.from('fields').upsert(row));

export const deleteField = async (id: string) =>
  check(await supabase.from('fields').delete().eq('id', id));

export const listProfessions = async () =>
  check(
    await supabase
      .from('professions')
      .select('*, links:profession_fields(field_id, position)')
      .order('id'),
  );

export async function saveProfession(
  row: { id: string; names: { uz: string[]; ru: string[]; en: string[] } },
  fields: string[],
) {
  check(
    await supabase.from('professions').upsert({
      id: row.id,
      names: row.names,
      search_text: normalize(Object.values(row.names).flat().join(' ')),
      source_name: ADMIN_SOURCE,
    }),
  );
  check(await supabase.from('profession_fields').delete().eq('profession_id', row.id));
  if (fields.length)
    check(
      await supabase
        .from('profession_fields')
        .insert(
          fields.map((field_id, position) => ({ profession_id: row.id, field_id, position })),
        ),
    );
}

export const deleteProfession = async (id: string) =>
  check(await supabase.from('professions').delete().eq('id', id));

/* ---------- Media ---------- */

/** Uploads an image to the public media bucket and returns its public address. */
export async function uploadImage(folder: 'logos' | 'photos' | 'flags', name: string, file: File) {
  const ext = (file.name.split('.').pop() ?? 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const key = `${folder}/${slugify(name) || 'image'}-${Date.now().toString(36)}.${ext}`;
  const { error } = await supabase.storage
    .from('media')
    .upload(key, file, { contentType: file.type, upsert: true });
  if (error) throw new Error(error.message);
  return supabase.storage.from('media').getPublicUrl(key).data.publicUrl;
}

/** Cover photo: at least 1600px wide, stored as 16:9 WebP in several widths. */
export async function uploadCoverPhoto(name: string, file: File) {
  const bitmap = await createImageBitmap(file);
  if (bitmap.width < MIN_COVER_WIDTH) {
    bitmap.close();
    throw new PhotoTooSmall(bitmap.width);
  }
  const base = `photos/${slugify(name) || 'photo'}-${Date.now().toString(36)}`;
  const widths = [...new Set(PHOTO_WIDTHS.map((w) => Math.min(w, bitmap.width)))];
  // Crop to 16:9 around the centre.
  const ratio = 16 / 9;
  const srcW = Math.min(bitmap.width, bitmap.height * ratio);
  const srcH = srcW / ratio;
  const sx = (bitmap.width - srcW) / 2;
  const sy = (bitmap.height - srcH) / 2;
  let url = '';
  for (const w of widths) {
    const h = Math.round(w / ratio);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, sx, sy, srcW, srcH, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/webp', 0.85));
    if (!blob) throw new Error('webp');
    const key = `${base}-${w}.webp`;
    const { error } = await supabase.storage
      .from('media')
      .upload(key, blob, { contentType: 'image/webp', cacheControl: '31536000', upsert: true });
    if (error) throw new Error(error.message);
    url = supabase.storage.from('media').getPublicUrl(key).data.publicUrl;
  }
  bitmap.close();
  return url;
}

export class PhotoTooSmall extends Error {
  width: number;
  constructor(width: number) {
    super(`photo too small: ${width}px`);
    this.width = width;
  }
}
