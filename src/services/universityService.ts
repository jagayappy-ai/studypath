import { foreignUniversities } from '@/data/foreignUniversities';
import { localUniversities } from '@/data/localUniversities';
import type {
  CountryCode,
  FilterOptions,
  Paginated,
  Section,
  SortKey,
  University,
  UniversityFilters,
} from '@/types';
import { normalize } from '@/lib/format';
import { apiFetch, delay, hasBackend, toQuery } from './apiClient';

const ALL: University[] = [...foreignUniversities, ...localUniversities];
export const DEFAULT_PAGE_SIZE = 9;

function matches(u: University, f: UniversityFilters): boolean {
  if (f.section && u.section !== f.section) return false;
  if (f.query) {
    const q = normalize(f.query);
    const hay = normalize(`${u.name} ${u.shortName} ${u.city.uz} ${u.city.ru} ${u.city.en}`);
    if (!hay.includes(q)) return false;
  }
  if (f.countries?.length && !f.countries.includes(u.country)) return false;
  if (f.cities?.length && !f.cities.includes(u.city.en)) return false;
  if (f.degree && !u.degreeLevels.includes(f.degree)) return false;
  if (f.fields?.length && !f.fields.some((field) => u.fields.includes(field))) return false;
  if (f.tuitionMin !== undefined && u.tuitionUsd.max < f.tuitionMin) return false;
  if (f.tuitionMax !== undefined && u.tuitionUsd.min > f.tuitionMax) return false;
  if (f.scholarship && !u.hasScholarship) return false;
  if (f.intakeMonth && !u.intakeMonths.includes(f.intakeMonth)) return false;
  if (f.language && !u.languages.includes(f.language)) return false;
  if (f.rankMin !== undefined && u.rank < f.rankMin) return false;
  if (f.rankMax !== undefined && u.rank > f.rankMax) return false;
  return true;
}

const SORTERS: Record<SortKey, (a: University, b: University) => number> = {
  rank: (a, b) => a.rank - b.rank,
  'tuition-asc': (a, b) => a.tuitionUsd.min - b.tuitionUsd.min || a.rank - b.rank,
  'tuition-desc': (a, b) => b.tuitionUsd.max - a.tuitionUsd.max || a.rank - b.rank,
  'acceptance-desc': (a, b) => b.acceptanceRate - a.acceptanceRate || a.rank - b.rank,
  'acceptance-asc': (a, b) => a.acceptanceRate - b.acceptanceRate || a.rank - b.rank,
};

/** Filtered, sorted and paginated list of universities. */
export async function getUniversities(
  filters: UniversityFilters = {},
): Promise<Paginated<University>> {
  if (hasBackend) return apiFetch(`/universities${toQuery({ ...filters })}`);
  await delay(280);
  const pageSize = filters.pageSize ?? DEFAULT_PAGE_SIZE;
  const sorted = ALL.filter((u) => matches(u, filters)).sort(SORTERS[filters.sort ?? 'rank']);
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
  await delay(220);
  return ALL.find((u) => u.id === id) ?? null;
}

export async function getUniversitiesByIds(ids: string[]): Promise<University[]> {
  if (hasBackend) return apiFetch(`/universities${toQuery({ ids })}`);
  await delay(150);
  return ids.map((id) => ALL.find((u) => u.id === id)).filter((u): u is University => !!u);
}

/** Lightweight list (id + name) for pickers such as the compare page. */
export async function getUniversityIndex(): Promise<Pick<University, 'id' | 'name' | 'section'>[]> {
  if (hasBackend) return apiFetch('/universities/index');
  await delay(80);
  return ALL.map(({ id, name, section }) => ({ id, name, section })).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

/** Values that can be picked in the filter sidebar for a section (or for everything). */
export async function getFilterOptions(section?: Section): Promise<FilterOptions> {
  if (hasBackend) return apiFetch(`/universities/filters${toQuery({ section })}`);
  await delay(120);
  const pool = section ? ALL.filter((u) => u.section === section) : ALL;
  const countries = new Map<CountryCode, number>();
  const cities = new Map<string, FilterOptions['cities'][number]>();
  const fields = new Set<University['fields'][number]>();
  const languages = new Set<University['languages'][number]>();
  for (const u of pool) {
    countries.set(u.country, (countries.get(u.country) ?? 0) + 1);
    const city = cities.get(u.city.en);
    if (city) city.count += 1;
    else cities.set(u.city.en, { id: u.city.en, name: u.city, count: 1 });
    u.fields.forEach((f) => fields.add(f));
    u.languages.forEach((l) => languages.add(l));
  }
  return {
    countries: [...countries.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count),
    cities: [...cities.values()].sort((a, b) => b.count - a.count),
    fields: [...fields],
    languages: [...languages],
    tuition: {
      min: Math.min(...pool.map((u) => u.tuitionUsd.min)),
      max: Math.max(...pool.map((u) => u.tuitionUsd.max)),
    },
    rank: { min: Math.min(...pool.map((u) => u.rank)), max: Math.max(...pool.map((u) => u.rank)) },
  };
}

export interface SiteStats {
  universities: number;
  foreign: number;
  local: number;
  countries: number;
  scholarships: number;
  byCountry: { code: CountryCode; count: number }[];
}

export async function getSiteStats(): Promise<SiteStats> {
  if (hasBackend) return apiFetch('/stats');
  await delay(100);
  const byCountry = new Map<CountryCode, number>();
  ALL.forEach((u) => byCountry.set(u.country, (byCountry.get(u.country) ?? 0) + 1));
  return {
    universities: ALL.length,
    foreign: foreignUniversities.length,
    local: localUniversities.length,
    countries: byCountry.size,
    scholarships: new Set(ALL.flatMap((u) => u.scholarships.map((s) => s.id))).size,
    byCountry: [...byCountry.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count),
  };
}

export async function getFeaturedUniversities(): Promise<University[]> {
  const ids = ['mit', 'oxford', 'nus', 'tum', 'kaist', 'polimi', 'metu', 'bme'];
  return getUniversitiesByIds(ids);
}
