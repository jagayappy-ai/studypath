import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const url = import.meta.env.VITE_SUPABASE_URL ?? '';
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';

/** False when the build has no Supabase settings (accounts are then unavailable). */
export const supabaseConfigured = url.length > 0 && key.length > 0;

const REMEMBER_KEY = 'studypath.remember';

function remembered(): boolean {
  try {
    return localStorage.getItem(REMEMBER_KEY) !== '0';
  } catch {
    return true;
  }
}

/** "Remember me": keep the session after the browser closes, or only for this tab. */
export function setRemember(remember: boolean): void {
  try {
    localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}

const safe = <T>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

/**
 * Sessions are stored in localStorage when the user asked to be remembered,
 * otherwise in sessionStorage, which is cleared when the tab closes.
 */
const storage: SupportedStorage = {
  getItem: (name) => safe(() => (remembered() ? localStorage : sessionStorage).getItem(name), null),
  setItem: (name, value) =>
    safe(() => {
      const [target, other] = remembered()
        ? [localStorage, sessionStorage]
        : [sessionStorage, localStorage];
      target.setItem(name, value);
      other.removeItem(name);
    }, undefined),
  removeItem: (name) =>
    safe(() => {
      localStorage.removeItem(name);
      sessionStorage.removeItem(name);
    }, undefined),
};

/** The one Supabase client of the app. */
export const supabase = createClient<Database>(
  supabaseConfigured ? url : 'http://localhost:54321',
  supabaseConfigured ? key : 'not-configured',
  {
    auth: {
      storage,
      storageKey: 'studypath.auth',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      // Email links are opened by /auth/callback and /reset-password.
      flowType: 'pkce',
    },
  },
);
