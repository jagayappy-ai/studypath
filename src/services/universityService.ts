import { supabase } from '@/lib/supabase';
import type {
  CountryCode,
  DataMeta,
  Direction,
  FieldId,
  FilterOptions,
  NameSuggestion,
  Paginated,
  PhotoCredit,
  ScoreRow,
  Section,
  StudyForm,
  University,
  UniversityFilters,
} from '@/types';
import {
  type CardRow,
  type RequirementLite,
  type UniversityRow,
  getReference,
  must,
  selectAll,
  toProgram,
  toScholarship,
  toUniversity,
} from './db';

export const DEFAULT_PAGE_SIZE = 12;

/** Filtered, sorted and paginated list of universities (filtered in the database). */
export async function getUniversities(
  filters: UniversityFilters = {},
): Promise<Paginated<University>> {
  const [ref, page] = await Promise.all([
    getReference(),
    supabase.rpc('browse_universities', {
      f: { ...filters, pageSize: filters.pageSize ?? DEFAULT_PAGE_SIZE } as never,
    }),
  ]);
  const data = must(page) as unknown as Paginated<CardRow>;
  return { ...data, items: data.items.map((row) => toUniversity(row, ref)) };
}

const REQUIREMENT_COLUMNS =
  'gpa, ielts, toefl, duolingo, sat_min, sat_25, sat_75, act_min, act_25, act_75, dtm_grant, dtm_contract, internal_exam, notes, details, application_fee_usd, source_name, source_url, fetched_at, verified, documents, deadlines, scope';

const DETAIL_SELECT = `*,
  city:cities(key, uz:name_uz, ru:name_ru, en:name_en),
  reqs:admission_requirements(${REQUIREMENT_COLUMNS}),
  links:university_scholarships(scholarship:scholarships(*)),
  programs(id, name, fields, degree, duration_years, language, tuition_usd, verified, source_url, dtm_id)`;

/** Full universities with requirements, scholarships and named programmes. */
async function loadDetails(ids: string[]): Promise<University[]> {
  if (!ids.length) return [];
  const [ref, result] = await Promise.all([
    getReference(),
    supabase
      .from('universities')
      .select(DETAIL_SELECT)
      .in('id', ids)
      .is('programs.dtm_id', null)
      .eq('reqs.scope', 'university'),
  ]);
  const rows = must(result) as unknown as (CardRow & {
    reqs: RequirementLite[];
    links: { scholarship: Parameters<typeof toScholarship>[0] | null }[];
    programs: Parameters<typeof toProgram>[0][];
  })[];
  const byId = new Map(
    rows.map((row) => [
      row.id,
      toUniversity(row, ref, {
        scholarships: row.links.flatMap((l) =>
          l.scholarship ? [toScholarship(l.scholarship)] : [],
        ),
        programs: row.programs
          .map(toProgram)
          .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '')),
      }),
    ]),
  );
  return ids.map((id) => byId.get(id)).filter((u): u is University => !!u);
}

export async function getUniversityById(id: string): Promise<University | null> {
  const [u] = await loadDetails([id]);
  return u ?? null;
}

export async function getUniversitiesByIds(ids: string[]): Promise<University[]> {
  return loadDetails(ids);
}

/** Directions (programmes) with passing scores, for universities in Uzbekistan. */
export async function getDirections(id: string): Promise<Direction[]> {
  const rows = must(
    await supabase
      .from('programs')
      .select(
        'dtm_id, name, degree, form, language, subjects, fields, contract_fee_uzs, grant_quota, contract_quota, scores:passing_scores(year, grant_score, contract_score)',
      )
      .eq('university_id', id)
      .not('dtm_id', 'is', null)
      .order('name'),
  );
  return rows.map((p) => ({
    id: p.dtm_id!,
    name: p.name,
    degree: p.degree as Direction['degree'],
    form: (p.form ?? 'full-time') as StudyForm,
    language: (p.language ?? 'uz') as Direction['language'],
    subjects: p.subjects,
    fields: p.fields as FieldId[],
    contractFee: p.contract_fee_uzs ?? undefined,
    grantQuota: p.grant_quota ?? undefined,
    contractQuota: p.contract_quota ?? undefined,
    scores: p.scores
      .map((s): ScoreRow => [
        s.year,
        s.grant_score === null ? null : Number(s.grant_score),
        s.contract_score === null ? null : Number(s.contract_score),
      ])
      .sort((a, b) => b[0] - a[0]),
  }));
}

export interface Faculty {
  name: string;
  fields: FieldId[];
  qid: string;
}

/** Faculties, schools and departments of a foreign university, as listed on Wikidata. */
export async function fetchFaculties(id: string): Promise<Faculty[]> {
  const rows = must(
    await supabase
      .from('faculties')
      .select('name, fields, qid')
      .eq('university_id', id)
      .order('name'),
  );
  return rows.map((f) => ({ name: f.name, fields: f.fields as FieldId[], qid: f.qid ?? '' }));
}

export type UniversityIndexEntry = Pick<
  University,
  'id' | 'name' | 'names' | 'section' | 'shortName' | 'country' | 'website'
>;

const indexEntry = (
  u: Pick<
    UniversityRow,
    | 'id'
    | 'name'
    | 'name_uz'
    | 'name_ru'
    | 'name_en'
    | 'section'
    | 'short_name'
    | 'country_code'
    | 'website'
  >,
): UniversityIndexEntry => ({
  id: u.id,
  name: u.name,
  names: {
    ...(u.name_uz ? { uz: u.name_uz } : {}),
    ...(u.name_ru ? { ru: u.name_ru } : {}),
    ...(u.name_en ? { en: u.name_en } : {}),
  },
  section: u.section as Section,
  shortName: u.short_name ?? undefined,
  country: u.country_code,
  website: u.website ?? undefined,
});

/** Lightweight list for pickers such as the compare page. */
export async function getUniversityIndex(): Promise<UniversityIndexEntry[]> {
  const rows = await selectAll((from, to) =>
    supabase
      .from('universities')
      .select('id, name, name_uz, name_ru, name_en, section, short_name, country_code, website')
      .order('name')
      .range(from, to),
  );
  return rows.map(indexEntry);
}

/** Instant suggestions by university name, in any language ("Inha", "MIT", "Toshkent davlat"). */
export async function searchUniversityNames(query: string, limit = 8): Promise<NameSuggestion[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const rows = must(await supabase.rpc('search_university_names', { q, max_rows: limit }));
  return rows.map((u) => ({
    id: u.id,
    name: u.name,
    names: {
      ...(u.name_uz ? { uz: u.name_uz } : {}),
      ...(u.name_ru ? { ru: u.name_ru } : {}),
      ...(u.name_en ? { en: u.name_en } : {}),
    },
    shortName: u.short_name ?? undefined,
    section: u.section as Section,
    country: u.country_code,
    logo: u.logo_url ?? undefined,
  }));
}

/** Values that can be picked in the filter sidebar for a section (or for everything). */
export async function getFilterOptions(section?: Section): Promise<FilterOptions> {
  const [ref, result] = await Promise.all([
    getReference(),
    supabase.rpc('university_filter_options', section ? { p_section: section } : {}),
  ]);
  const options = must(result) as unknown as FilterOptions;
  // Same order as the field list in the database.
  const order = new Map(ref.fields.map((f, i) => [f.id, i]));
  options.fields = [...options.fields].sort(
    (a, b) => (order.get(a) ?? 999) - (order.get(b) ?? 999),
  );
  return options;
}

export interface SiteStats {
  universities: number;
  foreign: number;
  local: number;
  countries: number;
  directions: number;
  scholarships: number;
  professions: number;
  logos: number;
  byCountry: { code: CountryCode; count: number }[];
  meta: DataMeta;
}

export async function getSiteStats(): Promise<SiteStats> {
  const [ref, result] = await Promise.all([getReference(), supabase.rpc('site_stats')]);
  return { ...(must(result) as unknown as Omit<SiteStats, 'meta'>), meta: ref.meta };
}

export async function getPhotoCredit(id: string): Promise<PhotoCredit | null> {
  const { data, error } = await supabase
    .from('universities')
    .select('photo_credit')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.photo_credit as PhotoCredit | null) ?? null;
}

export async function getDataMeta(): Promise<DataMeta> {
  return (await getReference()).meta;
}

const FEATURED = [
  'mit',
  'oxford',
  'nus',
  'tum',
  'kaist',
  'polimi',
  'metu',
  'bme',
  'delft',
  'tokyo',
];

export async function getFeaturedUniversities(): Promise<University[]> {
  const list = await getUniversitiesByIds(FEATURED);
  // Real campus photos first.
  return [...list.filter((u) => u.photo), ...list.filter((u) => !u.photo)].slice(0, 8);
}
