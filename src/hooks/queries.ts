import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  getFeaturedUniversities,
  getFilterOptions,
  getSiteStats,
  getUniversities,
  getUniversitiesByIds,
  getUniversityById,
  getUniversityIndex,
  resolveSearch,
  searchDirectory,
} from '@/services';
import type { Section, UniversityFilters } from '@/types';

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
};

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
