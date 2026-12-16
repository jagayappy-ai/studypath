import { coverPhoto } from '@/lib/photo';
import i18n from 'i18next';
import { supabase } from '@/lib/supabase';
import type { Database, Json } from '@/types/database';
import type {
  BranchAdmission,
  CountryRules,
  DataMeta,
  Deadline,
  DegreeLevel,
  Document,
  FieldId,
  FieldInfo,
  InstructionLanguage,
  Locale,
  LocalizedText,
  PrepStep,
  Profession,
  Program,
  Requirement,
  Scholarship,
  ScholarshipCoverage,
  SourceInfo,
  University,
} from '@/types';

type Tables = Database['public']['Tables'];
export type UniversityRow = Tables['universities']['Row'];
type RequirementRow = Tables['admission_requirements']['Row'];
type ScholarshipRow = Tables['scholarships']['Row'];
type ProgramRow = Tables['programs']['Row'];

/** Requirement columns sent with every card (no documents or deadlines). */
export type RequirementLite = Pick<
  RequirementRow,
  | 'gpa'
  | 'ielts'
  | 'toefl'
  | 'duolingo'
  | 'sat_min'
  | 'sat_25'
  | 'sat_75'
  | 'act_min'
  | 'act_25'
  | 'act_75'
  | 'dtm_grant'
  | 'dtm_contract'
  | 'internal_exam'
  | 'notes'
  | 'details'
  | 'application_fee_usd'
  | 'source_name'
  | 'source_url'
  | 'fetched_at'
  | 'verified'
> &
  Partial<Pick<RequirementRow, 'documents' | 'deadlines'>>;

export interface CityJson {
  key: string;
  uz: string | null;
  ru: string | null;
  en: string;
}

/** A university row with its city and requirement rows (see university_card in SQL). */
export type CardRow = Omit<UniversityRow, 'search_text'> & {
  city: CityJson | null;
  reqs: RequirementLite[];
};

/** Name of hand-collected rows in the database. */
export const MANUAL_SOURCE = 'StudyPath (hand-collected)';
/** Rows written in the admin panel win over every other source. */
export const ADMIN_SOURCE = 'StudyPath admin';

const rank = (r: { source_name: string; verified: boolean }) =>
  r.source_name === ADMIN_SOURCE ? 2 : r.verified ? 1 : 0;

/** Throws the Supabase error, or returns the data. */
export function must<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

const undef = <T>(v: T | null | undefined): T | undefined => (v === null ? undefined : v);
const num = (v: number | string | null | undefined): number | undefined =>
  v === null || v === undefined ? undefined : Number(v);

/** Every row of a query, page by page (the API returns at most 1000 rows at once). */
export async function selectAll<T>(
  build: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const page = must(await build(from, from + 999));
    out.push(...page);
    if (page.length < 1000) return out;
  }
}

/* ---------- Reference data (small, loaded once) ---------- */

export interface Reference {
  fields: FieldInfo[];
  professions: Profession[];
  prep: { track: string; condition: string | null; step: PrepStep }[];
  countryRules: Map<string, CountryRules>;
  /** Flag image uploaded in the admin panel, by country code. */
  countryFlags: Map<string, string>;
  meta: DataMeta;
}

const SOURCE_KEYS: Record<string, keyof DataMeta['sources']> = {
  dtm: 'dtm',
  wikidata: 'wikidata',
  hipolabs: 'hipolabs',
  cbu: 'rates',
  commons: 'media',
  scorecard: 'scorecard',
};

const text = (v: Json | null | undefined): Partial<LocalizedText> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Partial<LocalizedText>) : {};

const fullText = (v: Json | null | undefined): LocalizedText => {
  const t = text(v);
  const any = t.en ?? t.uz ?? t.ru ?? '';
  return { uz: t.uz ?? any, ru: t.ru ?? any, en: t.en ?? any };
};

async function loadReference(): Promise<Reference> {
  const [fields, professions, links, prep, rules, sources, rates, countries] = await Promise.all([
    supabase.from('fields').select('*').order('sort'),
    supabase.from('professions').select('id, names'),
    supabase
      .from('profession_fields')
      .select('profession_id, field_id, position')
      .order('position'),
    supabase.from('preparation_steps').select('*').order('position'),
    supabase.from('admission_requirements').select('country_code, details').eq('scope', 'country'),
    supabase.from('data_sources').select('id, url, fetched_at'),
    supabase.from('exchange_rates').select('rate_uzs, rate_date').eq('code', 'USD').maybeSingle(),
    supabase.from('countries').select('code, name_uz, name_ru, name_en, flag_url'),
  ]);

  const fieldsOf = new Map<string, FieldId[]>();
  for (const l of must(links)) {
    const list = fieldsOf.get(l.profession_id) ?? [];
    list.push(l.field_id as FieldId);
    fieldsOf.set(l.profession_id, list);
  }

  const meta: DataMeta = { updated: {}, sources: {} as DataMeta['sources'] };
  for (const s of must(sources)) {
    const key = SOURCE_KEYS[s.id];
    if (!key) continue;
    meta.sources[key] = s.url ?? '';
    if (s.fetched_at) meta.updated[key] = s.fetched_at.slice(0, 10);
  }
  const rate = must(rates);
  if (rate) {
    meta.usdUzs = Number(rate.rate_uzs);
    meta.updated.rates = rate.rate_date;
  }

  const ref: Reference = {
    fields: must(fields).map((f) => ({
      id: f.id as FieldId,
      name: { uz: f.name_uz, ru: f.name_ru, en: f.name_en },
      about: text(f.about),
      schoolSubjects: f.school_subjects,
      abroadExams: f.abroad_exams,
      directoryKeyword: undef(f.directory_keyword),
      source: f.source_name
        ? { name: f.source_name, url: undef(f.source_url), verified: f.verified }
        : undefined,
    })),
    professions: must(professions).map((p) => {
      const names = p.names as Record<Locale, string[]>;
      return {
        id: p.id,
        names: { uz: names.uz ?? [], ru: names.ru ?? [], en: names.en ?? [] },
        fields: fieldsOf.get(p.id) ?? [],
      };
    }),
    prep: must(prep).map((s) => ({
      track: s.track,
      condition: s.condition,
      step: {
        monthsBefore: s.months_before,
        title: fullText(s.title),
        description: fullText(s.description),
      },
    })),
    countryRules: new Map(
      must(rules)
        .filter((r) => r.country_code && r.details)
        .map((r) => [r.country_code!, r.details as unknown as CountryRules]),
    ),
    countryFlags: new Map(
      must(countries).flatMap((c) => (c.flag_url ? [[c.code, c.flag_url] as const] : [])),
    ),
    meta,
  };

  // Country names from the database, so a country added by an admin is named.
  for (const c of must(countries))
    for (const lng of ['uz', 'ru', 'en'] as const) {
      const name = c[`name_${lng}`];
      if (name && !i18n.exists(`countries.${c.code}`, { lng }))
        i18n.addResource(lng, 'translation', `countries.${c.code}`, name);
    }

  // Field names come from the database, so a field added in the admin panel
  // is named everywhere the app shows t('fields.<id>').
  for (const f of ref.fields)
    for (const lng of ['uz', 'ru', 'en'] as const)
      i18n.addResource(lng, 'translation', `fields.${f.id}`, f.name[lng]);
  return ref;
}

let referencePromise: Promise<Reference> | null = null;

/** Fields, professions, preparation steps, country rules and sources (cached). */
export function getReference(): Promise<Reference> {
  referencePromise ??= loadReference()
    .then((ref) => {
      loadedReference = ref;
      return ref;
    })
    .catch((error: unknown) => {
      referencePromise = null;
      throw error;
    });
  return referencePromise;
}

/** Forgets the cached reference data (after an admin change). */
export function resetReference(): void {
  referencePromise = null;
}

/* ---------- Rows to app objects ---------- */

function sourceOf(
  r: Pick<RequirementLite, 'source_name' | 'source_url' | 'fetched_at' | 'verified'>,
): SourceInfo {
  return {
    name: r.source_name,
    url: undef(r.source_url),
    date: r.fetched_at?.slice(0, 10),
    verified: r.verified,
  };
}

/** Merges requirement rows: admin values first, then official sources. */
export function mergeRequirements(
  reqs: RequirementLite[],
  section: string,
): Requirement | undefined {
  if (!reqs.length) return undefined;
  const ordered = [...reqs].sort((a, b) => rank(b) - rank(a));
  const pick = <K extends keyof RequirementLite>(key: K) => {
    for (const r of ordered) if (r[key] !== null && r[key] !== undefined) return r[key];
    return undefined;
  };
  const sat25 = num(pick('sat_25'));
  const sat75 = num(pick('sat_75'));
  const act25 = num(pick('act_25'));
  const act75 = num(pick('act_75'));
  const r: Requirement = {
    gpa: num(pick('gpa')),
    ielts: num(pick('ielts')),
    toefl: num(pick('toefl')),
    duolingo: num(pick('duolingo')),
    sat: num(pick('sat_min')),
    act: num(pick('act_min')),
    dtmGrant: num(pick('dtm_grant')),
    dtmContract: num(pick('dtm_contract')),
    internalExam: undef(pick('internal_exam') as boolean | null),
    notes: undef(pick('notes') as LocalizedText | null),
    satRange: sat25 !== undefined && sat75 !== undefined ? [sat25, sat75] : undefined,
    actRange: act25 !== undefined && act75 !== undefined ? [act25, act75] : undefined,
    applicationFeeUsd: num(pick('application_fee_usd')),
  };
  if (section === 'local' && r.internalExam === undefined && r.dtmContract === undefined)
    return r.ielts ? r : undefined;
  return r;
}

const cityOf = (c: CityJson | null): LocalizedText | undefined =>
  c ? { uz: c.uz ?? c.en, ru: c.ru ?? c.en, en: c.en } : undefined;

export interface UniversityExtras {
  scholarships?: Scholarship[];
  programs?: Program[];
}

/** Builds the app's University from a card row (and, on detail pages, more data). */
export function toUniversity(
  row: CardRow,
  ref: Reference,
  extras: UniversityExtras = {},
): University {
  const reqs = row.reqs ?? [];
  const manual = reqs.find((r) => r.source_name === MANUAL_SOURCE);
  const official = reqs.find((r) => r.verified);
  const withLists = [...reqs]
    .sort((a, b) => rank(b) - rank(a))
    .find((r) => (r.documents as unknown[] | undefined)?.length);
  const requirements = mergeRequirements(reqs, row.section);
  const foreign = row.section === 'foreign';
  const branch = row.kind === 'branch';
  const degreeLevels = (row.degree_levels as DegreeLevel[]) ?? [];
  const fields = row.fields as FieldId[];
  const countryRules = foreign
    ? (ref.countryRules.get(row.country_code) ?? ref.countryRules.get('ZZ'))
    : undefined;

  // Preparation plan: general steps of the track, with the optional ones
  // the university needs.
  const track = foreign ? 'foreign' : branch ? 'local-exam' : 'local-dtm';
  const english =
    !!(requirements?.ielts || requirements?.toefl) ||
    (foreign && !!countryRules?.bachelor.english.ielts);
  const conditions = new Set<string>();
  if (english) conditions.add('ielts');
  if (requirements?.sat || requirements?.act || requirements?.satRange) conditions.add('sat');
  if (fields.includes('design')) conditions.add('portfolio');
  const prepPlan = ref.prep
    .filter((s) => s.track === track && (!s.condition || conditions.has(s.condition)))
    .map((s) => s.step);

  const names: Partial<LocalizedText> = {};
  if (row.name_uz) names.uz = row.name_uz;
  if (row.name_ru) names.ru = row.name_ru;
  if (row.name_en) names.en = row.name_en;

  const scholarships = extras.scholarships ?? [];
  return {
    id: row.id,
    section: row.section as University['section'],
    qid: undef(row.qid),
    dtmId: undef(row.dtm_id),
    kind: undef(row.kind) as University['kind'],
    name: row.name,
    names,
    shortName: undef(row.short_name),
    country: row.country_code,
    city: cityOf(row.city),
    region: undef(row.region),
    ownership: undef(row.ownership) as University['ownership'],
    partner:
      row.partner_country && row.partner_name
        ? { country: row.partner_country, name: row.partner_name }
        : undefined,
    rank: undef(row.rank),
    founded: undef(row.founded),
    website: undef(row.website),
    websiteSource: undef(row.website_source) as University['websiteSource'],
    admissionsUrl: undef(row.admissions_url),
    phone: undef(row.phone),
    email: undef(row.email),
    address: undef(row.address),
    sourceUrl: undef(row.source_url),
    logo: undef(row.logo_url),
    photo: coverPhoto(row.photo_url),
    photoCredit: (row.photo_credit as University['photoCredit']) ?? undefined,
    students: undef(row.students),
    acceptanceRate: num(row.acceptance_rate),
    tuitionUsd:
      row.tuition_min_usd !== null
        ? { min: row.tuition_min_usd, max: row.tuition_max_usd ?? row.tuition_min_usd }
        : undefined,
    feeUzs:
      row.fee_min_uzs !== null ? [row.fee_min_uzs, row.fee_max_uzs ?? row.fee_min_uzs] : undefined,
    languages: row.languages as InstructionLanguage[],
    intakeMonths: row.intake_months,
    degreeLevels,
    fields,
    hasScholarship: row.has_scholarship || scholarships.length > 0,
    description: (row.description as LocalizedText | null) ?? undefined,
    wikiDescription: (row.wiki_description as Partial<LocalizedText> | null) ?? undefined,
    requirements,
    documents: (withLists?.documents ?? []) as unknown as Document[],
    deadlines: (withLists?.deadlines ?? []) as unknown as Deadline[],
    scholarships,
    programs: extras.programs ?? [],
    prepPlan,
    curated: !!manual,
    factsSource: row.facts_source_name
      ? {
          name: row.facts_source_name,
          url: undef(row.facts_source_url),
          verified: row.facts_verified,
        }
      : undefined,
    requirementSource: manual ? sourceOf(manual) : official ? sourceOf(official) : undefined,
    countryRules,
    branchAdmission: branch
      ? ((manual?.details as unknown as BranchAdmission | null) ?? undefined)
      : undefined,
    tests: row.tests as University['tests'],
    directionCount: undef(row.direction_count),
    scoreYear: undef(row.score_year),
    scoreRange:
      row.score_min !== null && row.score_max !== null
        ? [Number(row.score_min), Number(row.score_max)]
        : undefined,
    notability: row.notability,
    fieldsSource: undef(row.fields_source) as University['fieldsSource'],
  };
}

export function toScholarship(s: ScholarshipRow): Scholarship {
  return {
    id: s.id,
    name: fullText(s.name),
    coverage: s.coverage as ScholarshipCoverage,
    amount: s.amount ? fullText(s.amount) : undefined,
    description: fullText(s.description),
    url: undef(s.url),
    verified: s.verified,
    forWomen: s.for_women || undefined,
  };
}

export function toProgram(
  p: Pick<
    ProgramRow,
    | 'id'
    | 'name'
    | 'fields'
    | 'degree'
    | 'duration_years'
    | 'language'
    | 'tuition_usd'
    | 'verified'
    | 'source_url'
  >,
): Program {
  const fields = p.fields as FieldId[];
  return {
    id: p.id,
    name: p.name,
    field: fields[0],
    fields,
    degree: p.degree as DegreeLevel,
    durationYears: num(p.duration_years),
    language: undef(p.language) as InstructionLanguage | undefined,
    tuitionUsd: num(p.tuition_usd),
    verified: p.verified,
    sourceUrl: undef(p.source_url),
  };
}

let loadedReference: Reference | null = null;

/** The reference data if it has already been loaded (for synchronous helpers). */
export function currentReference(): Reference | null {
  return loadedReference;
}
