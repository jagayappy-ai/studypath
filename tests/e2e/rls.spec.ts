import { expect, test } from '@playwright/test';
import { newClient, signUp, type SignedInUser } from './support/accounts';

/**
 * Row Level Security: these checks talk to the database directly with the
 * public key, the same way anyone on the internet could.
 */
test.describe.configure({ mode: 'serial' });

let alice: SignedInUser;
let bob: SignedInUser;

test.beforeAll(async () => {
  alice = await signUp('rls-a', { fullName: 'Alice Test' });
  bob = await signUp('rls-b', { fullName: 'Bob Test' });
  const writes = await Promise.all([
    alice.client.from('favorites').insert({ university_id: 'mit' }),
    alice.client.from('compare_items').insert({ university_id: 'mit', position: 0 }),
    alice.client.from('saved_searches').insert({ query: 'alice', filters: {} }),
    alice.client
      .from('admission_checks')
      .insert({ subjects: ['Matematika', 'Fizika'], score: 150 }),
  ]);
  for (const w of writes) expect(w.error).toBeNull();
});

const TABLES = ['favorites', 'compare_items', 'saved_searches', 'admission_checks'] as const;

test('a user only sees their own rows', async () => {
  for (const table of TABLES) {
    const mine = await alice.client.from(table).select('user_id');
    expect(mine.error).toBeNull();
    expect(mine.data!.length, `alice sees her ${table}`).toBeGreaterThan(0);
    expect(mine.data!.every((r) => r.user_id === alice.id)).toBe(true);

    const theirs = await bob.client.from(table).select('user_id').eq('user_id', alice.id);
    expect(theirs.error).toBeNull();
    expect(theirs.data, `bob cannot read alice's ${table}`).toEqual([]);
  }
  const profile = await bob.client.from('profiles').select('id').eq('id', alice.id);
  expect(profile.data).toEqual([]);
  const own = await bob.client.from('profiles').select('full_name').eq('id', bob.id).single();
  expect(own.data?.full_name).toBe('Bob Test');
});

test("a user cannot change or delete someone else's rows", async () => {
  const rename = await bob.client
    .from('profiles')
    .update({ full_name: 'Hacked' })
    .eq('id', alice.id)
    .select();
  expect(rename.data ?? []).toEqual([]);

  for (const table of TABLES) {
    const removed = await bob.client.from(table).delete().eq('user_id', alice.id).select();
    expect(removed.data ?? [], `bob cannot delete alice's ${table}`).toEqual([]);
  }
  const moved = await bob.client
    .from('saved_searches')
    .update({ query: 'hacked' })
    .eq('user_id', alice.id)
    .select();
  expect(moved.data ?? []).toEqual([]);

  // Alice's data is untouched.
  const name = await alice.client.from('profiles').select('full_name').eq('id', alice.id).single();
  expect(name.data?.full_name).toBe('Alice Test');
  const searches = await alice.client.from('saved_searches').select('query');
  expect(searches.data).toEqual([{ query: 'alice' }]);
});

test("a user cannot write rows in someone else's name", async () => {
  const fav = await bob.client
    .from('favorites')
    .insert({ user_id: alice.id, university_id: 'tuit' });
  expect(fav.error).not.toBeNull();
  const check = await bob.client
    .from('admission_checks')
    .insert({ user_id: alice.id, subjects: ['Matematika', 'Fizika'], score: 100 });
  expect(check.error).not.toBeNull();
});

test('visitors without an account read nothing', async () => {
  const anon = newClient();
  for (const table of [...TABLES, 'profiles'] as const) {
    const res = await anon.from(table).select('*');
    expect(res.data ?? [], `anonymous ${table}`).toEqual([]);
  }
  const del = await anon.rpc('delete_account');
  expect(del.error).not.toBeNull();
});

test('the comparison list holds at most three universities', async () => {
  const add = await bob.client.from('compare_items').insert([
    { university_id: 'mit', position: 0 },
    { university_id: 'tuit', position: 1 },
    { university_id: 'wiut', position: 2 },
  ]);
  expect(add.error).toBeNull();
  const fourth = await bob.client
    .from('compare_items')
    .insert({ university_id: 'harvard-university', position: 2 });
  expect(fourth.error).not.toBeNull();
});

test('deleting an account removes only that account', async () => {
  const res = await bob.client.rpc('delete_account');
  expect(res.error).toBeNull();
  const gone = await newClient().auth.signInWithPassword({
    email: bob.email,
    password: bob.password,
  });
  expect(gone.error?.code).toBe('invalid_credentials');
  const still = await alice.client.from('favorites').select('university_id');
  expect(still.data).toEqual([{ university_id: 'mit' }]);
});
