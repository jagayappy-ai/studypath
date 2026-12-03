import {
  buildForeignDocuments,
  buildForeignPrep,
  buildLocalDocuments,
  buildLocalPrep,
} from '@/data/builders';
import type { DataMeta, Direction, FieldId, PhotoCredit, University } from '@/types';

/** Shape of a record in src/data/generated/universities.json. */
type GeneratedUniversity = Omit<
  University,
  | 'intakeMonths'
  | 'degreeLevels'
  | 'languages'
  | 'hasScholarship'
  | 'documents'
  | 'deadlines'
  | 'scholarships'
  | 'programs'
  | 'prepPlan'
  | 'curated'
> &
  Partial<Pick<University, 'degreeLevels' | 'languages'>>;

/**
 * One entry of the direction search index:
 * [universityId, isMaster, year, lowest contract score, 1st subject, 2nd subject].
 * Subjects are positions in DirectionIndex.subjects (-1 when unknown).
 */
export interface DirectionIndexEntry {
  name: string;
  fields: FieldId[];
  offers: [string, 0 | 1, number | null, number | null, number, number][];
}

export interface DirectionIndex {
  subjects: string[];
  entries: DirectionIndexEntry[];
}

export interface Store {
  all: University[];
  byId: Map<string, University>;
  meta: DataMeta;
}

async function load(): Promise<Store> {
  const [generated, metaModule, curatedModule, overlays] = await Promise.all([
    import('@/data/generated/universities.json'),
    import('@/data/generated/meta.json'),
    import('@/data/foreignUniversities'),
    import('@/data/localOverlays'),
  ]);
  const curated = new Map(curatedModule.foreignUniversities.map((u) => [u.id, u]));
  const list = (generated.default as unknown as { universities: GeneratedUniversity[] })
    .universities;

  const all: University[] = list.map((g) => {
    if (g.section === 'foreign') {
      const c = curated.get(g.id);
      if (c) {
        // Hand-collected admission details + facts from Wikidata.
        return {
          ...c,
          ...g,
          names: { ...g.names },
          city: c.city,
          founded: g.founded ?? c.founded,
          students: g.students ?? c.students,
          website: g.website ?? c.website,
          shortName: c.shortName,
          fields: [...new Set([...c.fields, ...g.fields])],
          languages: c.languages,
          degreeLevels: c.degreeLevels,
          description: c.description,
          curated: true,
        };
      }
      const degreeLevels = g.degreeLevels ?? [];
      return {
        ...g,
        languages: g.languages ?? [],
        intakeMonths: [],
        degreeLevels,
        hasScholarship: false,
        documents: buildForeignDocuments({}, g.fields, degreeLevels),
        deadlines: [],
        scholarships: [],
        programs: [],
        prepPlan: buildForeignPrep({}, g.fields.includes('design')),
        curated: false,
      };
    }
    if (g.kind === 'branch') {
      const o = overlays.BRANCH_OVERLAYS[g.id];
      const requirements = o?.requirements ?? { internalExam: true };
      return {
        ...g,
        tuitionUsd: o?.tuitionUsd,
        languages: g.languages ?? [],
        intakeMonths: [9],
        degreeLevels: g.degreeLevels ?? ['bachelor'],
        hasScholarship: false,
        requirements,
        documents: buildLocalDocuments(requirements),
        deadlines: overlays.INTERNAL_CYCLE,
        scholarships: [],
        programs: [],
        prepPlan: buildLocalPrep(requirements),
        curated: !!o,
      };
    }
    const requirements = { dtmContract: g.scoreRange?.[0] };
    return {
      ...g,
      languages: g.languages ?? ['uz'],
      intakeMonths: [9],
      degreeLevels: g.degreeLevels ?? ['bachelor'],
      hasScholarship: true,
      requirements,
      documents: buildLocalDocuments(requirements),
      deadlines: overlays.DTM_CYCLE,
      scholarships: overlays.DTM_SCHOLARSHIPS,
      programs: [],
      prepPlan: buildLocalPrep(requirements),
      curated: false,
    };
  });

  // Curated universities missing from the generated data still appear.
  const seen = new Set(all.map((u) => u.id));
  for (const c of curated.values()) if (!seen.has(c.id)) all.push(c);

  return {
    all,
    byId: new Map(all.map((u) => [u.id, u])),
    meta: metaModule.default as unknown as DataMeta,
  };
}

let storePromise: Promise<Store> | null = null;

/** Loads the university data once (as a separate chunk) and caches it. */
export function getStore(): Promise<Store> {
  storePromise ??= load().catch((error: unknown) => {
    storePromise = null;
    throw error;
  });
  return storePromise;
}

let indexPromise: Promise<DirectionIndex> | null = null;

/** Every direction name taught in Uzbekistan, with the universities offering it. */
export function getDirectionIndex(): Promise<DirectionIndex> {
  indexPromise ??= import('@/data/generated/direction-index.json')
    .then((m) => m.default as unknown as DirectionIndex)
    .catch((error: unknown) => {
      indexPromise = null;
      throw error;
    });
  return indexPromise;
}

/** Full direction list of one university in Uzbekistan (static file per university). */
export async function fetchDirections(id: string): Promise<Direction[]> {
  const res = await fetch(`/data/directions/${encodeURIComponent(id)}.json`);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`Directions: HTTP ${res.status}`);
  // An unknown id is answered with the app page itself, not JSON.
  if (!res.headers.get('content-type')?.includes('json')) return [];
  return (await res.json()) as Direction[];
}

export interface Faculty {
  name: string;
  fields: FieldId[];
  qid: string;
}

/** Faculties, schools and departments of a foreign university, as listed on Wikidata. */
export async function fetchFaculties(id: string): Promise<Faculty[]> {
  const res = await fetch(`/data/faculties/${encodeURIComponent(id)}.json`);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`Faculties: HTTP ${res.status}`);
  if (!res.headers.get('content-type')?.includes('json')) return [];
  return (await res.json()) as Faculty[];
}

let creditsPromise: Promise<Record<string, PhotoCredit>> | null = null;

/** Author and licence of each campus photo (one small static file). */
export function fetchPhotoCredits(): Promise<Record<string, PhotoCredit>> {
  creditsPromise ??= fetch('/data/credits.json')
    .then((res) => {
      if (!res.ok || !res.headers.get('content-type')?.includes('json')) return {};
      return res.json() as Promise<Record<string, PhotoCredit>>;
    })
    .catch(() => {
      creditsPromise = null;
      return {};
    });
  return creditsPromise;
}
