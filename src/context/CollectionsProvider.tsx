import { useCallback, useMemo, type ReactNode } from 'react';
import { useLocalStorageState } from '@/hooks/useLocalStorageState';
import { CollectionsContext, MAX_COMPARE } from './collections';

/** Favorites and the comparison list, both stored in localStorage. */
export function CollectionsProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useLocalStorageState<string[]>('studypath.favorites', []);
  const [compare, setCompare] = useLocalStorageState<string[]>('studypath.compare', []);

  const toggleFavorite = useCallback(
    (id: string) =>
      setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [setFavorites],
  );

  const toggleCompare = useCallback(
    (id: string) => {
      if (compare.includes(id)) {
        setCompare(compare.filter((x) => x !== id));
        return true;
      }
      if (compare.length >= MAX_COMPARE) return false;
      setCompare([...compare, id]);
      return true;
    },
    [compare, setCompare],
  );

  const value = useMemo(
    () => ({
      favorites,
      compare,
      isFavorite: (id: string) => favorites.includes(id),
      toggleFavorite,
      isCompared: (id: string) => compare.includes(id),
      toggleCompare,
      removeCompare: (id: string) => setCompare((prev) => prev.filter((x) => x !== id)),
      clearCompare: () => setCompare([]),
    }),
    [favorites, compare, toggleFavorite, toggleCompare, setCompare],
  );

  return <CollectionsContext.Provider value={value}>{children}</CollectionsContext.Provider>;
}
