/**
 * Test accounts on the real Supabase project. Accounts are made with the
 * server key (SUPABASE_SERVICE_ROLE_KEY in .env.local) so no email has to be
 * confirmed and no real email is sent. Every account made here is written to
 * a list, and global teardown deletes them all, so no test users are left.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../../src/types/database';

export const BASE_URL = 'http://localhost:4173';
export const AUTH_DIR = path.resolve('test-results/.auth');
const USERS_FILE = path.join(AUTH_DIR, 'users.jsonl');

export interface TestUser {
  email: string;
  password: string;
  fullName: string;
}

export interface SignedInUser extends TestUser {
  id: string;
  session: Session;
  client: SupabaseClient<Database>;
}

function settings() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new Error('VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY must be set in .env');
  return { url, key };
}

/** A client that keeps its session in memory only. */
export function newClient(): SupabaseClient<Database> {
  const { url, key } = settings();
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * A client with the server key, for making and deleting test accounts. It
 * only runs in Node during tests and never reaches the browser.
 */
export function serverClient(): SupabaseClient<Database> {
  const { url } = settings();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY must be set in .env.local for the tests');
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

const domain = process.env.TEST_EMAIL_DOMAIN || 'studypath-test.dev';

/** New account details that no other run uses. */
export function newUser(tag: string): TestUser {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return {
    email: `sp-${tag}-${id}@${domain}`,
    password: `Test-${id}-9a`,
    fullName: 'Test Foydalanuvchi',
  };
}

/** Remembers an account so teardown can delete it, even if the test fails. */
export function track(user: TestUser): void {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.appendFileSync(
    USERS_FILE,
    JSON.stringify({ email: user.email, password: user.password }) + '\n',
  );
}

/** Makes an account without sending an email. Confirmed unless told otherwise. */
export async function createUser(
  tag: string,
  { confirmed = true, ...extra }: Partial<TestUser> & { confirmed?: boolean } = {},
): Promise<TestUser & { id: string }> {
  const user = { ...newUser(tag), ...extra };
  track(user);
  const { data, error } = await serverClient().auth.admin.createUser({
    email: user.email,
    password: user.password,
    email_confirm: confirmed,
    user_metadata: { full_name: user.fullName, preferred_language: 'uz' },
  });
  if (error) throw error;
  return { ...user, id: data.user.id };
}

/** A new confirmed account, signed in. */
export async function signUp(tag: string, extra: Partial<TestUser> = {}): Promise<SignedInUser> {
  return signIn(await createUser(tag, extra));
}

/**
 * The one-time token and 6-digit code that an email would carry, made
 * without sending the email. Open it as /auth/callback or /reset-password?token_hash=...
 */
export async function emailToken(
  type: 'recovery' | 'signup',
  user: TestUser,
): Promise<{ tokenHash: string; type: string; code: string }> {
  const { data, error } =
    type === 'recovery'
      ? await serverClient().auth.admin.generateLink({ type, email: user.email })
      : await serverClient().auth.admin.generateLink({
          type,
          email: user.email,
          password: user.password,
        });
  if (error) throw error;
  return {
    tokenHash: data.properties.hashed_token,
    type: data.properties.verification_type,
    code: data.properties.email_otp,
  };
}

/** Deletes one account by email, whether it was confirmed or not. */
export async function deleteUserByEmail(email: string): Promise<boolean> {
  const admin = serverClient().auth.admin;
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) {
      const res = await admin.deleteUser(found.id);
      if (res.error) throw res.error;
      return true;
    }
    if (data.users.length < 1000) return false;
  }
  return false;
}

export async function signIn(user: TestUser): Promise<SignedInUser> {
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: user.email,
    password: user.password,
  });
  if (error) throw error;
  return { ...user, id: data.user.id, session: data.session, client };
}

/** Browser storage that makes the site start signed in as this user. */
export function storageState(session: Session, extra: Record<string, string> = {}) {
  const items = {
    'studypath.auth': JSON.stringify(session),
    'studypath.remember': '1',
    'studypath.lang': 'uz',
    ...extra,
  };
  return {
    cookies: [],
    origins: [
      {
        origin: BASE_URL,
        localStorage: Object.entries(items).map(([name, value]) => ({ name, value })),
      },
    ],
  };
}

/** Deletes every account that was made during the run. */
export async function deleteTrackedUsers(): Promise<{ deleted: number; failed: string[] }> {
  if (!fs.existsSync(USERS_FILE)) return { deleted: 0, failed: [] };
  const users = fs
    .readFileSync(USERS_FILE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as TestUser);
  let deleted = 0;
  const failed: string[] = [];
  const admin = serverClient().auth.admin;
  const wanted = new Set(users.map((u) => u.email.toLowerCase()));
  // One pass over all accounts; accounts already deleted by a test are skipped.
  for (let page = 1; wanted.size > 0 && page < 50; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: 1000 });
    if (error) {
      failed.push(error.message);
      break;
    }
    for (const u of data.users) {
      const email = u.email?.toLowerCase();
      if (!email || !wanted.has(email)) continue;
      wanted.delete(email);
      const res = await admin.deleteUser(u.id);
      if (res.error) failed.push(`${email}: ${res.error.message}`);
      else deleted++;
    }
    if (data.users.length < 1000) break;
  }
  fs.rmSync(USERS_FILE, { force: true });
  return { deleted, failed };
}
