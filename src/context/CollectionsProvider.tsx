import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocalStorageState } from '@/hooks/useLocalStorageState';
import { getList, putList, type ListKind } from '@/services/authService';
import { useAuth } from './auth';
import { CollectionsContext, MAX_COMPARE } from './collections';

const merge = (server: string[], local: string[]) => [...new Set([...server, ...local])];

/**
 * Keeps one list in step with the account: after sign-in the server list and
 * the guest list are merged, then every change is saved back (debounced).
 */
function useAccountSync(
  kind: ListKind,
  list: string[],
  setList: (next: string[]) => void,
  limit = Infinity,
) {
  const { status, user } = useAuth();
  const userId = status === 'authenticated' ? user?.id : undefined;
  const [syncedFor, setSyncedFor] = useState<string | null>(null);
  const saved = useRef<string>('');
  const latest = useRef(list);
  useEffect(() => {
    latest.current = list;
  }, [list]);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    getList(kind)
      .then(async (server) => {
        if (!alive) return;
        const merged = merge(server, latest.current).slice(0, limit);
        setList(merged);
        saved.current = JSON.stringify(server);
        if (JSON.stringify(merged) !== saved.current) {
          await putList(kind, merged);
          saved.current = JSON.stringify(merged);
        }
      })
      .catch(() => {
        /* offline: the local list keeps working and is saved on the next change */
      })
      .finally(() => alive && setSyncedFor(userId));
    return () => {
      alive = false;
    };
  }, [kind, userId, limit, setList]);

  const ready = userId !== undefined && syncedFor === userId;
  useEffect(() => {
    if (!ready) return;
    const body = JSON.stringify(list);
    if (body === saved.current) return;
    const timer = setTimeout(() => {
      putList(kind, list)
        .then(() => {
          saved.current = body;
        })
        .catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [kind, list, ready]);
}

/**
 * Favorites and the comparison list. Guests keep them in localStorage;
 * signed-in users also have them saved to their account.
 */
export function CollectionsProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useLocalStorageState<string[]>('studypath.favorites', []);
  const [compare, setCompare] = useLocalStorageState<string[]>('studypath.compare', []);

  useAccountSync('favorites', favorites, setFavorites);
  useAccountSync('compare', compare, setCompare, MAX_COMPARE);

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
