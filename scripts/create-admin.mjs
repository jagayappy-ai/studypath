// Creates the admin account once (or updates it) and marks it as admin.
// The email and password are read from the environment so they are never
// written in the repository:
//
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run admin:create
//
// Needs SUPABASE_SERVICE_ROLE_KEY in .env.local.
import { adminClient } from './lib/supabase.mjs';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD.');
  process.exit(1);
}

const db = adminClient();

async function findUser() {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === email);
    if (user || data.users.length < 1000) return user ?? null;
  }
}

let user = await findUser();
if (user) {
  const { error } = await db.auth.admin.updateUserById(user.id, {
    password,
    email_confirm: true,
    app_metadata: { ...user.app_metadata, role: 'admin' },
  });
  if (error) throw error;
  console.log('Updated the existing account.');
} else {
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: 'StudyPath Admin' },
    app_metadata: { role: 'admin' },
  });
  if (error) throw error;
  user = data.user;
  console.log('Created the account.');
}

const { error } = await db.from('admins').upsert({ user_id: user.id });
if (error) throw error;
console.log(`${email} is an admin.`);
