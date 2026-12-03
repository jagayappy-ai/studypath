/**
 * Test accounts on the real Supabase project. Every account made here is
 * written to a list, and global teardown deletes them all with the
 * delete_account() function, so no test users are left behind.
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

export async function signUp(tag: string, extra: Partial<TestUser> = {}): Promise<SignedInUser> {
  const user = { ...newUser(tag), ...extra };
  track(user);
  const client = newClient();
  const { data, error } = await client.auth.signUp({
    email: user.email,
    password: user.password,
    options: { data: { full_name: user.fullName, preferred_language: 'uz' } },
  });
  if (error) throw error;
  if (!data.session || !data.user)
    throw new Error('Sign-up returned no session: is "Confirm email" off?');
  return { ...user, id: data.user.id, session: data.session, client };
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
  for (const user of users) {
    const client = newClient();
    const { error } = await client.auth.signInWithPassword(user);
    if (error) {
      // Already deleted by the test itself, or never created.
      if (error.code !== 'invalid_credentials') failed.push(`${user.email}: ${error.message}`);
      continue;
    }
    const res = await client.rpc('delete_account');
    if (res.error) failed.push(`${user.email}: ${res.error.message}`);
    else deleted++;
  }
  fs.rmSync(USERS_FILE, { force: true });
  return { deleted, failed };
}
