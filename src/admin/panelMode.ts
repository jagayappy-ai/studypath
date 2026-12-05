import { useSyncExternalStore } from 'react';

/**
 * The admin panel has no address of its own: it opens as a mode of the app
 * (kept for this tab in sessionStorage) and the address bar stays on "/".
 * Inside the panel, pages still use "/admin/..." paths in an in-memory router.
 */
const KEY = 'studypath.adminPanel';
const EVENT = 'studypath:admin-panel';

function read(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function write(path: string | null) {
  try {
    if (path) sessionStorage.setItem(KEY, path);
    else sessionStorage.removeItem(KEY);
  } catch {
    // Private mode without storage: the panel still opens for this page view.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Opens the admin panel at one of its pages, e.g. "/admin/universities/new". */
export function openAdminPanel(path = '/admin') {
  window.history.replaceState(null, '', '/');
  write(path);
}

/** Saves the page open in the panel (no re-render), so a reload reopens it. */
export function rememberAdminPath(path: string) {
  try {
    if (sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, path);
  } catch {
    // No storage: a reload opens the dashboard.
  }
}

/** Back to the site (home page). */
export function closeAdminPanel() {
  window.history.replaceState(null, '', '/');
  write(null);
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};

/** The admin page to show, or null when the site is shown. */
export const useAdminPanelPath = () => useSyncExternalStore(subscribe, read, () => null);
