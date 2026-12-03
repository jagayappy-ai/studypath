import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  CountryCode,
  DegreeLevel,
  FieldId,
  InstructionLanguage,
  Ownership,
  SortKey,
  UniversityFilters,
} from '@/types';

/** URL parameter names; filters live in the URL so results can be shared and bookmarked. */
const P = {
  name: 'name',
  countries: 'country',
  cities: 'city',
  degree: 'degree',
  fields: 'field',
  tuitionMin: 'tmin',
  tuitionMax: 'tmax',
  scholarship: 'scholarship',
  intakeMonth: 'intake',
  language: 'lang',
  rankMin: 'rmin',
  rankMax: 'rmax',
  ownership: 'own',
  sort: 'sort',
  page: 'page',
} as const;

const list = <T extends string>(v: string | null): T[] | undefined =>
  v ? (v.split(',').filter(Boolean) as T[]) : undefined;
const num = (v: string | null): number | undefined => {
  if (v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

export type FilterPatch = Partial<
  Omit<UniversityFilters, 'section' | 'pageSize' | 'matchFields' | 'matchQuery'>
>;

export function parseFilters(params: URLSearchParams): UniversityFilters {
  return {
    query: params.get(P.name) ?? undefined,
    countries: list<CountryCode>(params.get(P.countries)),
    cities: list<string>(params.get(P.cities)),
    degree: (params.get(P.degree) as DegreeLevel | null) ?? undefined,
    fields: list<FieldId>(params.get(P.fields)),
    tuitionMin: num(params.get(P.tuitionMin)),
    tuitionMax: num(params.get(P.tuitionMax)),
    scholarship: params.get(P.scholarship) === '1' || undefined,
    intakeMonth: num(params.get(P.intakeMonth)),
    language: (params.get(P.language) as InstructionLanguage | null) ?? undefined,
    rankMin: num(params.get(P.rankMin)),
    rankMax: num(params.get(P.rankMax)),
    ownership: (params.get(P.ownership) as Ownership | null) ?? undefined,
    sort: (params.get(P.sort) as SortKey | null) ?? undefined,
    page: num(params.get(P.page)),
  };
}

function write(params: URLSearchParams, patch: FilterPatch) {
  for (const [key, value] of Object.entries(patch) as [keyof FilterPatch, unknown][]) {
    const name = key === 'query' ? P.name : P[key as Exclude<keyof FilterPatch, 'query'>];
    if (!name) continue;
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      value === false ||
      (Array.isArray(value) && !value.length)
    ) {
      params.delete(name);
    } else if (Array.isArray(value)) params.set(name, value.join(','));
    else if (value === true) params.set(name, '1');
    else params.set(name, String(value));
  }
}

/** Reads list filters from the URL and offers a patch-style updater. */
export function useFilterParams() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(params), [params]);

  const update = useCallback(
    (patch: FilterPatch) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          write(next, patch);
          if (!('page' in patch)) {
            next.delete(P.page);
            next.delete('lpage');
          }
          return next;
        },
        { replace: !('page' in patch) },
      );
    },
    [setParams],
  );

  /** Clears every filter but keeps the given parameters (e.g. the search query). */
  const reset = useCallback(
    (keep: string[] = []) => {
      setParams((prev) => {
        const next = new URLSearchParams();
        keep.forEach((k) => {
          const v = prev.get(k);
          if (v !== null) next.set(k, v);
        });
        return next;
      });
    },
    [setParams],
  );

  const activeCount = [
    filters.query,
    filters.countries?.length,
    filters.cities?.length,
    filters.degree,
    filters.fields?.length,
    filters.tuitionMin !== undefined || filters.tuitionMax !== undefined,
    filters.scholarship,
    filters.intakeMonth,
    filters.language,
    filters.rankMin !== undefined || filters.rankMax !== undefined,
    filters.ownership,
  ].filter(Boolean).length;

  return { filters, update, reset, params, setParams, activeCount };
}
