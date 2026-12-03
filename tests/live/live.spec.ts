import { expect, test } from '@playwright/test';
import { newClient, newUser, track, deleteTrackedUsers } from '../e2e/support/accounts';

test.afterAll(async () => {
  const { failed } = await deleteTrackedUsers();
  expect(failed).toEqual([]);
});

test('live site: accounts work end to end', async ({ page }) => {
  // A fresh visitor never sees the old test mode and cannot open the site.
  await page.goto('/');
  await expect(page).toHaveURL(/\/welcome$/);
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

  // Register: signed in at once, home page opens.
  const user = newUser('live');
  track(user);
  await page.goto('/register');
  await expect(page.locator('body')).not.toContainText('Sinov rejimi');
  await page.getByLabel('Ismingiz').fill(user.fullName);
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  await page.getByLabel('Parolni takrorlang').fill(user.password);
  await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();
  await page.getByRole('button', { name: 'Hisob yaratish' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
  await expect(page.locator('main h1')).toBeVisible();

  // Log out: access is blocked again.
  await page.getByRole('button', { name: /^Hisob:/ }).click();
  await page.getByRole('menuitem', { name: 'Chiqish' }).click();
  // Logged out on the home page, so the site root shows the welcome page.
  await expect(page).toHaveURL(/\/welcome$/);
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
});
