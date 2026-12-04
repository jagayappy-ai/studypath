import { expect, test } from '@playwright/test';
import { createUser, newClient, newUser, deleteTrackedUsers } from '../e2e/support/accounts';
import { mockMx, mockSignUp } from '../e2e/support/email';

const ADMIN_URL = process.env.LIVE_ADMIN_URL || 'https://studypath-admin.vercel.app';

test.afterAll(async () => {
  const { failed } = await deleteTrackedUsers();
  expect(failed).toEqual([]);
});

test('live site: accounts work end to end', async ({ page }) => {
  // A fresh visitor never sees the old test mode and cannot open the site.
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('body')).not.toContainText('Sinov rejimi');
  for (const path of [
    '/universities',
    '/uzbekistan',
    '/search',
    '/university/mit',
    '/compare',
    '/profile',
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
  await expect(page.locator('body')).not.toContainText('Sinov rejimi');
  await expect(page.locator('body')).not.toContainText('demo@studypath.uz');

  // Register: the site asks to confirm the email (the request is answered
  // by the test, so no email goes to a made-up address).
  const signups = await mockSignUp(page);
  await mockMx(page);
  const draft = newUser('live-draft');
  await page.goto('/register');
  await expect(page.locator('body')).not.toContainText('Sinov rejimi');
  await page.getByLabel('Ismingiz').fill(draft.fullName);
  await page.getByLabel('Elektron pochta').fill(draft.email);
  await page.getByLabel('Parol', { exact: true }).fill(draft.password);
  await page.getByLabel('Parolni takrorlang').fill(draft.password);
  await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();
  await page.getByRole('button', { name: 'Hisob yaratish' }).click();
  await expect(page.getByTestId('sent-to')).toHaveText(draft.email);
  expect(signups[0].url).toContain(encodeURIComponent('/auth/callback'));
  await page.unroute('**/auth/v1/signup*');

  // A disposable address is refused.
  await page.goto('/register');
  await page.getByLabel('Ismingiz').fill(draft.fullName);
  await page.getByLabel('Elektron pochta').fill(`x${Date.now()}@mailinator.com`);
  await page.getByLabel('Parol', { exact: true }).fill(draft.password);
  await page.getByLabel('Parolni takrorlang').fill(draft.password);
  await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();
  await page.getByRole('button', { name: 'Hisob yaratish' }).click();
  await expect(page.getByRole('alert')).toContainText('Vaqtinchalik');

  // A confirmed account logs in and lands on the home page.
  const user = await createUser('live');
  await page.goto('/login');
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Kirish', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
  await expect(page.locator('main h1')).toBeVisible();

  // Log out: access is blocked again.
  await page.getByRole('button', { name: /^Hisob:/ }).click();
  await page.getByRole('menuitem', { name: 'Chiqish' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Hisobdan chiqasizmi?' });
  await dialog.getByRole('button', { name: 'Chiqish' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toHaveCount(0);
  await page.goto('/universities');
  await expect(page).toHaveURL(/\/login$/);

  // Log in and save a favorite.
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Kirish', exact: true }).click();
  await expect(page).toHaveURL(/\/universities$/);
  await page.goto('/university/mit');
  await page
    .getByRole('button', { name: /^Saqlash:/ })
    .first()
    .click();
  await expect(page.getByRole('button', { name: /^Saqlangan:/ }).first()).toBeVisible();

  // The row is in Supabase.
  const client = newClient();
  const { error } = await client.auth.signInWithPassword(user);
  expect(error).toBeNull();
  await expect
    .poll(async () => (await client.from('favorites').select('university_id')).data)
    .toEqual([{ university_id: 'mit' }]);
  const profile = await client.from('profiles').select('full_name').single();
  expect(profile.data?.full_name).toBe(user.fullName);

  // New pages: a field page and the abroad checker.
  await page.goto('/field/computer-science');
  await expect(page.getByText('Qaysi kasblarga olib boradi')).toBeVisible();
  await page.goto('/checker?tab=abroad');
  await page.getByLabel('Maktab oʻrtacha bahosi (5 ballik)').fill('4.6');
  await page.getByRole('button', { name: 'Tekshirish' }).click();
  await expect(page.getByRole('group', { name: 'Natijalar guruhlari' })).toBeVisible({
    timeout: 30_000,
  });

  // The admin panel turns this account away.
  await page.goto(`${ADMIN_URL}/login`);
  await page.locator('input[type=email]').fill(user.email);
  await page.locator('input[autocomplete=current-password]').fill(user.password);
  await page.locator('button[type=submit]').click();
  await expect(page.getByRole('alert')).toContainText(/Ruxsat yo'q|Нет доступа|Access denied/, {
    timeout: 20_000,
  });
});

test('live admin panel: the admin signs in', async ({ page }) => {
  test.skip(!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD, 'no admin account set');
  await page.goto(`${ADMIN_URL}/`);
  await expect(page).toHaveURL(/\/login$/);
  await page.locator('input[type=email]').fill(process.env.ADMIN_EMAIL!);
  await page.locator('input[autocomplete=current-password]').fill(process.env.ADMIN_PASSWORD!);
  await page.locator('button[type=submit]').click();
  await expect(page.locator('[data-stat=universities]')).toHaveText(/\d/);
  for (const path of ['/universities', '/countries', '/fields', '/users', '/sync']) {
    await page.goto(`${ADMIN_URL}${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await page.goto(`${ADMIN_URL}/universities/mit`);
  await expect(page.getByTestId('requirements-list')).toBeVisible();
});
