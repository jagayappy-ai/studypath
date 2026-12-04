import type { EmailOtpType } from '@supabase/supabase-js';
import { supabase } from './supabase';

/** Seconds before the same email can be sent again (Supabase allows one a minute). */
export const RESEND_SECONDS = 60;

/** Address of a page on this site for links in emails. */
export const emailLinkUrl = (path: string) => `${window.location.origin}${path}`;

/**
 * Asks the database whether an address may register. Returns 'invalid',
 * 'disposable' or null. A network problem returns null: sign-up itself is
 * checked again by the database.
 */
export async function checkEmail(email: string): Promise<'invalid' | 'disposable' | null> {
  const { data, error } = await supabase.rpc('email_problem', { p_email: email.trim() });
  if (error) return null;
  return data === 'invalid' || data === 'disposable' ? data : null;
}

/**
 * Whether an email already has an account: 'none', 'confirmed' or
 * 'unconfirmed'. Null when the check itself failed.
 */
export async function emailStatus(
  email: string,
): Promise<'none' | 'confirmed' | 'unconfirmed' | null> {
  const { data, error } = await supabase.rpc('email_status', { p_email: email.trim() });
  if (error) return null;
  return data === 'confirmed' || data === 'unconfirmed' || data === 'none' ? data : null;
}

/* ---------- Resend cooldown, kept across reloads of the tab ---------- */

const cooldownKey = (key: string) => `studypath.sent.${key}`;

export function startCooldown(key: string): void {
  try {
    sessionStorage.setItem(cooldownKey(key), String(Date.now()));
  } catch {
    /* storage unavailable */
  }
}

/** When the email for `key` was last sent (milliseconds), or 0. */
export function sentAt(key: string): number {
  try {
    return Number(sessionStorage.getItem(cooldownKey(key))) || 0;
  } catch {
    return 0;
  }
}

/** Seconds left before the email for `key` can be sent again. */
export function cooldownLeft(key: string): number {
  try {
    const sent = Number(sessionStorage.getItem(cooldownKey(key)));
    if (!sent) return 0;
    return Math.max(0, Math.ceil(RESEND_SECONDS - (Date.now() - sent) / 1000));
  } catch {
    return 0;
  }
}

/* ---------- Sending ---------- */

export async function resendConfirmation(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: emailLinkUrl('/auth/callback') },
  });
  if (error) throw error;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: emailLinkUrl('/reset-password'),
  });
  if (error) throw error;
}

/* ---------- Opening links from emails ---------- */

const LINK_TYPES: EmailOtpType[] = [
  'signup',
  'email',
  'magiclink',
  'recovery',
  'email_change',
  'invite',
];

export interface EmailLink {
  /** What the link was for, when the address says so. */
  type: EmailOtpType | null;
  /** True when Supabase already reported the link as expired or used. */
  failed: boolean;
  tokenHash: string | null;
  code: string | null;
}

/** Reads the token (or error) that an email link put in the address. */
export function readEmailLink(location: { search: string; hash: string }): EmailLink {
  const query = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  const get = (name: string) => query.get(name) ?? hash.get(name);
  const type = get('type') as EmailOtpType | null;
  return {
    type: type && LINK_TYPES.includes(type) ? type : null,
    failed: !!(get('error') || get('error_code')),
    tokenHash: get('token_hash'),
    code: get('code'),
  };
}

// One request per link, even when React runs an effect twice.
const pending = new Map<string, Promise<void>>();

/** Signs in with the token from an email link. Throws when it is expired or used. */
export function openEmailLink(link: EmailLink): Promise<void> {
  const id = link.tokenHash ?? link.code ?? '';
  const existing = pending.get(id);
  if (existing) return existing;
  const run = (async () => {
    if (link.failed || !id) throw Object.assign(new Error('link'), { code: 'otp_expired' });
    if (link.tokenHash) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: link.tokenHash,
        type: link.type ?? 'email',
      });
      if (error) throw error;
    } else if (link.code) {
      const { error } = await supabase.auth.exchangeCodeForSession(link.code);
      if (error) throw error;
    }
  })();
  pending.set(id, run);
  return run;
}

/* ---------- Password reset session ---------- */

const RECOVERY_KEY = 'studypath.recovery';

/** Marks that this tab opened a valid password reset link. */
export function setRecovering(on: boolean): void {
  try {
    if (on) sessionStorage.setItem(RECOVERY_KEY, '1');
    else sessionStorage.removeItem(RECOVERY_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function isRecovering(): boolean {
  try {
    return sessionStorage.getItem(RECOVERY_KEY) === '1';
  } catch {
    return false;
  }
}
