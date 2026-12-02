import { createContext, useContext } from 'react';

export const MAX_COMPARE = 3;

export interface CollectionsContextValue {
  favorites: string[];
  compare: string[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  isCompared: (id: string) => boolean;
  /** Returns false when the comparison is already full. */
  toggleCompare: (id: string) => boolean;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
}

export const CollectionsContext = createContext<CollectionsContextValue | null>(null);

export function useCollections(): CollectionsContextValue {
  const ctx = useContext(CollectionsContext);
  if (!ctx) throw new Error('useCollections must be used inside CollectionsProvider');
  return ctx;
}
