import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  fetchFaculties,
  getCheckerData,
  getDataMeta,
  getDirections,
  getFeaturedUniversities,
  getPhotoCredit,
  getReference,
  getField,
  getFieldOverview,
  getFilterOptions,
  getSiteStats,
  getUniversities,
  getUniversitiesByIds,
  getUniversityById,
  getUniversityIndex,
  resolveSearch,
  searchDirectory,
  searchPrograms,
} from '@/services';
import type { FieldId, Section, UniversityFilters } from '@/types';

export const queryKeys = {
  universities: (f: UniversityFilters) => ['universities', f] as const,
  university: (id: string) => ['university', id] as const,
  byIds: (ids: string[]) => ['universities', 'byIds', ids] as const,
  index: ['universities', 'index'] as const,
  filterOptions: (section?: Section) => ['filterOptions', section ?? 'all'] as const,
  stats: ['stats'] as const,
  featured: ['featured'] as const,
  search: (q: string) => ['search', q] as const,
  directory: (q: string) => ['directory', q] as const,
  directions: (id: string) => ['directions', id] as const,
  programs: (fields: FieldId[], q: string) => ['programs', fields, q] as const,
  meta: ['meta'] as const,
  credit: (id: string) => ['credit', id] as const,
};

/** Fields, professions, country rules and sources: small and loaded once. */
export const useReference = () =>
  useQuery({ queryKey: ['reference'], queryFn: getReference, staleTime: Infinity });

export const useUniversities = (filters: UniversityFilters, enabled = true) =>
  useQuery({
    queryKey: queryKeys.universities(filters),
    queryFn: () => getUniversities(filters),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useUniversity = (id: string) =>
  useQuery({ queryKey: queryKeys.university(id), queryFn: () => getUniversityById(id) });

export const useUniversitiesByIds = (ids: string[]) =>
  useQuery({
    queryKey: queryKeys.byIds(ids),
    queryFn: () => getUniversitiesByIds(ids),
    placeholderData: keepPreviousData,
  });

export const useUniversityIndex = () =>
  useQuery({ queryKey: queryKeys.index, queryFn: getUniversityIndex, staleTime: Infinity });

export const useFilterOptions = (section?: Section) =>
  useQuery({
    queryKey: queryKeys.filterOptions(section),
    queryFn: () => getFilterOptions(section),
  });

export const useSiteStats = () => useQuery({ queryKey: queryKeys.stats, queryFn: getSiteStats });

export const useFeaturedUniversities = () =>
  useQuery({ queryKey: queryKeys.featured, queryFn: getFeaturedUniversities });

export const useSearchResolution = (q: string) =>
  useQuery({
    queryKey: queryKeys.search(q),
    queryFn: () => resolveSearch(q),
    enabled: q.trim().length > 0,
  });

export const useDirectory = (q: string) =>
  useQuery({
    queryKey: queryKeys.directory(q),
    queryFn: () => searchDirectory(q),
    enabled: q.trim().length >= 3,
    staleTime: 60 * 60 * 1000,
  });

export const useDirections = (id: string, enabled = true) =>
  useQuery({
    queryKey: queryKeys.directions(id),
    queryFn: () => getDirections(id),
    enabled,
    staleTime: Infinity,
  });

export const useFaculties = (id: string, enabled = true) =>
  useQuery({
    queryKey: ['faculties', id],
    queryFn: () => fetchFaculties(id),
    enabled,
    staleTime: Infinity,
  });

export const useProgramMatches = (fields: FieldId[], q: string) =>
  useQuery({
    queryKey: queryKeys.programs(fields, q),
    queryFn: () => searchPrograms(fields, q),
    enabled: fields.length > 0 || q.trim().length >= 4,
    placeholderData: keepPreviousData,
  });

export const useDataMeta = () =>
  useQuery({ queryKey: queryKeys.meta, queryFn: getDataMeta, staleTime: Infinity });

export const usePhotoCredit = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: queryKeys.credit(id),
    queryFn: () => getPhotoCredit(id),
    enabled,
    staleTime: Infinity,
  });

export const useField = (id: string) =>
  useQuery({ queryKey: ['field', id], queryFn: () => getField(id), staleTime: Infinity });

export const useFieldOverview = (id: string) =>
  useQuery({
    queryKey: ['fieldOverview', id],
    queryFn: () => getFieldOverview(id),
    staleTime: 10 * 60 * 1000,
  });

export const useCheckerData = (enabled = true) =>
  useQuery({ queryKey: ['checker'], queryFn: getCheckerData, staleTime: Infinity, enabled });
