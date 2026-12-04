import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import * as data from '@/services/userData';
import { useAuth } from './auth';
import { CollectionsContext, MAX_COMPARE } from './collections';
import { useToast } from './toast';
import { askForAccount } from '@/lib/accountPrompt';

interface Lists {
  favorites: string[];
  compare: string[];
}

const EMPTY: Lists = { favorites: [], compare: [] };

/** Lists kept in the browser by earlier versions of the site; no longer used. */
const OLD_KEYS = ['studypath.favorites', 'studypath.compare'];

/**
 * Saved universities and the comparison list of the signed-in user, stored in
 * Supabase. Changes show at once and are rolled back if saving fails.
 */
export function CollectionsProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { notify } = useToast();
  const { status, user } = useAuth();
  const userId = status === 'authenticated' ? user?.id : undefined;
  const [lists, setLists] = useState<Lists & { owner?: string }>(EMPTY);

  useEffect(() => {
    try {
      for (const key of OLD_KEYS) localStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
  }, []);

  // A list read from the database is only shown if nothing changed while it
  // was loading; otherwise it is read again once every pending save is done.
  const version = useRef(0);
  const pending = useRef(0);
  const stale = useRef(false);

  const reload = useCallback(async () => {
    if (!userId) return;
    for (;;) {
      const started = version.current;
      const [favorites, compare] = await Promise.all([data.listFavorites(), data.listCompare()]);
      if (pending.current > 0) {
        stale.current = true;
        return;
      }
      if (version.current === started) {
        setLists({ favorites, compare, owner: userId });
        return;
      }
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const started = version.current;
    Promise.all([data.listFavorites(), data.listCompare()])
      .then(([favorites, compare]) => {
        if (!alive) return;
        if (version.current !== started || pending.current > 0) {
          // Saves still running reload when they finish; otherwise read again now.
          if (pending.current > 0) stale.current = true;
          else reload().catch(() => notify(t('collections.loadError')));
          return;
        }
        setLists({ favorites, compare, owner: userId });
      })
      .catch(() => notify(t('collections.loadError')));
    return () => {
      alive = false;
    };
  }, [userId, notify, t, reload]);

  // Lists of a previous user are never shown to the next one.
  const current = userId && lists.owner === userId ? lists : EMPTY;

  /** Shows the change at once; when saves settle, stale lists are read again. */
  const change = useCallback(
    (next: (prev: Lists) => Lists, save: () => Promise<void>) => {
      version.current++;
      pending.current++;
      setLists((prev) => ({ ...next(prev.owner === userId ? prev : EMPTY), owner: userId }));
      save()
        .catch(() => {
          notify(t('collections.saveError'));
          stale.current = true;
        })
        .finally(() => {
          pending.current--;
          if (pending.current === 0 && stale.current) {
            stale.current = false;
            reload().catch(() => notify(t('collections.loadError')));
          }
        });
    },
    [userId, notify, t, reload],
  );

  const toggleFavorite = useCallback(
    (id: string) => {
      if (!userId) return askForAccount();
      const saved = current.favorites.includes(id);
      change(
        (prev) => ({
          ...prev,
          favorites: saved ? prev.favorites.filter((x) => x !== id) : [...prev.favorites, id],
        }),
        () => (saved ? data.removeFavorite(id) : data.addFavorites([id])),
      );
    },
    [userId, current.favorites, change],
  );

  const removeCompare = useCallback(
    (id: string) =>
      change(
        (prev) => ({ ...prev, compare: prev.compare.filter((x) => x !== id) }),
        () => data.removeCompare(id),
      ),
    [change],
  );

  const toggleCompare = useCallback(
    (id: string) => {
      if (!userId) {
        askForAccount();
        return false;
      }
      if (current.compare.includes(id)) {
        removeCompare(id);
        return true;
      }
      if (current.compare.length >= MAX_COMPARE) return false;
      change(
        (prev) => ({ ...prev, compare: [...prev.compare, id] }),
        () => data.addCompare([id]),
      );
      return true;
    },
    [userId, current.compare, change, removeCompare],
  );

  const clearCompare = useCallback(
    () => change((prev) => ({ ...prev, compare: [] }), data.clearCompare),
    [change],
  );

  const value = useMemo(
    () => ({
      favorites: current.favorites,
      compare: current.compare,
      isFavorite: (id: string) => current.favorites.includes(id),
      toggleFavorite,
      isCompared: (id: string) => current.compare.includes(id),
      toggleCompare,
      removeCompare,
      clearCompare,
    }),
    [current, toggleFavorite, toggleCompare, removeCompare, clearCompare],
  );

  return <CollectionsContext.Provider value={value}>{children}</CollectionsContext.Provider>;
}
