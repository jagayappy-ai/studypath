import type {
  CountryCode,
  DataMeta,
  Direction,
  FilterOptions,
  Paginated,
  PhotoCredit,
  Section,
  SortKey,
  University,
  UniversityFilters,
} from '@/types';
import { normalize } from '@/lib/format';
import { apiFetch, hasBackend, toQuery } from './apiClient';
import { fetchDirections, fetchPhotoCredits, getStore } from './dataStore';
import { searchRelevance } from './searchService';

export const DEFAULT_PAGE_SIZE = 12;

/** Text searched by the name filter: every known name, short name and city. */
const haystack = new WeakMap<University, string>();
function textOf(u: University): string {
  let s = haystack.get(u);
  if (!s) {
    s = normalize(
      [
        u.name,
        ...Object.values(u.names),
        u.shortName,
        u.city?.uz,
        u.city?.ru,
        u.city?.en,
        u.partner?.name,
      ]
        .filter(Boolean)
        .join(' '),
    );
    haystack.set(u, s);
  }
  return s;
}

function matches(u: University, f: UniversityFilters): boolean {
  if (f.section && u.section !== f.section) return false;
  if (f.query) {
    const words = normalize(f.query).split(' ').filter(Boolean);
    const hay = textOf(u);
    if (!words.every((w) => hay.includes(w))) return false;
  }
  if (f.countries?.length && !f.countries.includes(u.country)) return false;
  if (f.cities?.length && !(u.city && f.cities.includes(u.city.en))) return false;
  // Unknown degree levels are not excluded: every university awards degrees.
  if (f.degree && u.degreeLevels.length && !u.degreeLevels.includes(f.degree)) return false;
  if (f.fields?.length && !f.fields.some((field) => u.fields.includes(field))) return false;
  if (f.tuitionMin !== undefined && !(u.tuitionUsd && u.tuitionUsd.max >= f.tuitionMin))
    return false;
  if (f.tuitionMax !== undefined && !(u.tuitionUsd && u.tuitionUsd.min <= f.tuitionMax))
    return false;
  if (f.scholarship && !u.hasScholarship) return false;
  if (f.intakeMonth && !u.intakeMonths.includes(f.intakeMonth)) return false;
  if (f.language && !u.languages.includes(f.language)) return false;
  if (f.rankMin !== undefined && !(u.rank !== undefined && u.rank >= f.rankMin)) return false;
  if (f.rankMax !== undefined && !(u.rank !== undefined && u.rank <= f.rankMax)) return false;
  if (f.ownership && u.ownership !== f.ownership) return false;
  return true;
}

/** Compares optional numbers, always putting missing values last. */
const by =
  (get: (u: University) => number | undefined, dir: 1 | -1) => (a: University, b: University) => {
    const x = get(a);
    const y = get(b);
    if (x === undefined && y === undefined) return 0;
    if (x === undefined) return 1;
    if (y === undefined) return -1;
    return (x - y) * dir;
  };

const recommended = (a: University, b: University) =>
  by((u) => u.rank, 1)(a, b) ||
  by((u) => u.scoreRange?.[1], -1)(a, b) ||
  b.notability - a.notability ||
  a.name.localeCompare(b.name);

const SORTERS: Record<SortKey, (a: University, b: University) => number> = {
  rank: recommended,
  name: (a, b) => a.name.localeCompare(b.name),
  'tuition-asc': (a, b) => by((u) => u.tuitionUsd?.min, 1)(a, b) || recommended(a, b),
  'tuition-desc': (a, b) => by((u) => u.tuitionUsd?.max, -1)(a, b) || recommended(a, b),
  'acceptance-desc': (a, b) => by((u) => u.acceptanceRate, -1)(a, b) || recommended(a, b),
  'acceptance-asc': (a, b) => by((u) => u.acceptanceRate, 1)(a, b) || recommended(a, b),
  'score-desc': (a, b) => by((u) => u.scoreRange?.[1], -1)(a, b) || recommended(a, b),
  'score-asc': (a, b) => by((u) => u.scoreRange?.[0], 1)(a, b) || recommended(a, b),
};

/** Filtered, sorted and paginated list of universities. */
export async function getUniversities(
  filters: UniversityFilters = {},
): Promise<Paginated<University>> {
  if (hasBackend) return apiFetch(`/universities${toQuery({ ...filters })}`);
  const { all } = await getStore();
  const pageSize = filters.pageSize ?? DEFAULT_PAGE_SIZE;
  let sorter = SORTERS[filters.sort ?? 'rank'];
  if (filters.matchFields?.length && !filters.sort) {
    // Search results: closest programme match first.
    const rel = await searchRelevance(filters.matchFields, filters.matchQuery ?? '');
    sorter = (a, b) => (rel.get(b.id) ?? 0) - (rel.get(a.id) ?? 0) || recommended(a, b);
  }
  const sorted = all.filter((u) => matches(u, filters)).sort(sorter);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(Math.max(1, filters.page ?? 1), pageCount);
  return {
    items: sorted.slice((page - 1) * pageSize, page * pageSize),
    total: sorted.length,
    page,
    pageSize,
    pageCount,
  };
}

export async function getUniversityById(id: string): Promise<University | null> {
  if (hasBackend) return apiFetch(`/universities/${encodeURIComponent(id)}`);
  const { byId } = await getStore();
  return byId.get(id) ?? null;
}

export async function getUniversitiesByIds(ids: string[]): Promise<University[]> {
  if (hasBackend) return apiFetch(`/universities${toQuery({ ids })}`);
  const { byId } = await getStore();
  return ids.map((id) => byId.get(id)).filter((u): u is University => !!u);
}

/** Directions (programmes) with passing scores, for universities in Uzbekistan. */
export async function getDirections(id: string): Promise<Direction[]> {
  if (hasBackend) return apiFetch(`/universities/${encodeURIComponent(id)}/directions`);
  return fetchDirections(id);
}

export type UniversityIndexEntry = Pick<
  University,
  'id' | 'name' | 'names' | 'section' | 'shortName' | 'country'
>;

/** Lightweight list for pickers such as the compare page. */
export async function getUniversityIndex(): Promise<UniversityIndexEntry[]> {
  if (hasBackend) return apiFetch('/universities/index');
  const { all } = await getStore();
  return all
    .map(({ id, name, names, section, shortName, country }) => ({
      id,
      name,
      names,
      section,
      shortName,
      country,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Values that can be picked in the filter sidebar for a section (or for everything). */
export async function getFilterOptions(section?: Section): Promise<FilterOptions> {
  if (hasBackend) return apiFetch(`/universities/filters${toQuery({ section })}`);
  const { all } = await getStore();
  const pool = section ? all.filter((u) => u.section === section) : all;
  const countries = new Map<CountryCode, number>();
  const cities = new Map<string, FilterOptions['cities'][number]>();
  const fields = new Set<University['fields'][number]>();
  const languages = new Set<University['languages'][number]>();
  for (const u of pool) {
    countries.set(u.country, (countries.get(u.country) ?? 0) + 1);
    if (u.city) {
      const city = cities.get(u.city.en);
      if (city) city.count += 1;
      else cities.set(u.city.en, { id: u.city.en, name: u.city, count: 1 });
    }
    u.fields.forEach((f) => fields.add(f));
    u.languages.forEach((l) => languages.add(l));
  }
  const tuitions = pool.flatMap((u) => (u.tuitionUsd ? [u.tuitionUsd] : []));
  const ranks = pool.flatMap((u) => (u.rank !== undefined ? [u.rank] : []));
  return {
    countries: [...countries.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count),
    // Cities that appear only once would make the list endless abroad.
    cities: [...cities.values()]
      .filter((c) => section === 'local' || c.count > 1)
      .sort((a, b) => b.count - a.count),
    fields: [...fields],
    languages: [...languages],
    tuition: {
      min: tuitions.length ? Math.min(...tuitions.map((t) => t.min)) : 0,
      max: tuitions.length ? Math.max(...tuitions.map((t) => t.max)) : 0,
    },
    rank: {
      min: ranks.length ? Math.min(...ranks) : 0,
      max: ranks.length ? Math.max(...ranks) : 0,
    },
    hasOwnership: pool.some((u) => u.ownership),
  };
}

export interface SiteStats {
  universities: number;
  foreign: number;
  local: number;
  countries: number;
  directions: number;
  scholarships: number;
  logos: number;
  byCountry: { code: CountryCode; count: number }[];
  meta: DataMeta;
}

export async function getSiteStats(): Promise<SiteStats> {
  if (hasBackend) return apiFetch('/stats');
  const { all, meta } = await getStore();
  const byCountry = new Map<CountryCode, number>();
  all.forEach((u) => byCountry.set(u.country, (byCountry.get(u.country) ?? 0) + 1));
  return {
    universities: all.length,
    foreign: all.filter((u) => u.section === 'foreign').length,
    local: all.filter((u) => u.section === 'local').length,
    countries: byCountry.size,
    directions: all.reduce((n, u) => n + (u.directionCount ?? 0), 0),
    scholarships: new Set(all.flatMap((u) => u.scholarships.map((s) => s.id))).size,
    logos: all.filter((u) => u.logo).length,
    byCountry: [...byCountry.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count),
    meta,
  };
}

export async function getPhotoCredit(id: string): Promise<PhotoCredit | null> {
  if (hasBackend) return apiFetch(`/universities/${encodeURIComponent(id)}/photo-credit`);
  return (await fetchPhotoCredits())[id] ?? null;
}

export async function getDataMeta(): Promise<DataMeta> {
  return (await getStore()).meta;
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
