import { expect, test, type Page } from '@playwright/test';
import { createUser, newClient, newUser, deleteTrackedUsers, track } from '../e2e/support/accounts';

test.afterAll(async () => {
  const { failed } = await deleteTrackedUsers();
  expect(failed).toEqual([]);
});

async function login(page: Page, email: string, password: string) {
  await page.getByLabel('Elektron pochta').fill(email);
  await page.getByLabel('Parol', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Kirish', exact: true }).click();
}

test('live site: open to guests, accounts work end to end', async ({ page }) => {
  // Guests browse; a university asks for an account.
  for (const path of ['/', '/universities', '/uzbekistan', '/search', '/checker']) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.locator('main h1').first()).toBeVisible();
  }
  await expect(page.locator('body')).not.toContainText('Sinov rejimi');
  await page.goto('/university/mit');
  await expect(page.getByTestId('account-prompt')).toBeVisible();
  for (const path of ['/compare', '/profile']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }

  // A disposable address is refused.
  const draft = newUser('live-draft');
  await page.goto('/register');
  await page.getByLabel('Ismingiz').fill(draft.fullName);
  await page.getByLabel('Elektron pochta').fill(`x${Date.now()}@mailinator.com`);
  await page.getByLabel('Parol', { exact: true }).fill(draft.password);
  await page.getByLabel('Parolni takrorlang').fill(draft.password);
  await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();
  await page.getByRole('button', { name: 'Hisob yaratish' }).click();
  await expect(page.getByRole('alert')).toContainText('Vaqtinchalik');

  // Sign-up logs in at once.
  track(draft);
  await page.getByLabel('Elektron pochta').fill(draft.email);
  await page.getByRole('button', { name: 'Hisob yaratish' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();

  // Log out: the site stays open.
  await page.getByRole('button', { name: /^Hisob:/ }).click();
  await page.getByRole('menuitem', { name: 'Chiqish' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Hisobdan chiqasizmi?' });
  await dialog.getByRole('button', { name: 'Chiqish' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toHaveCount(0);

  // Log in from the university prompt and save a favorite.
  const user = await createUser('live');
  await page.goto('/university/mit');
  await page.getByTestId('account-prompt').getByRole('link', { name: 'Kirish' }).click();
  await login(page, user.email, user.password);
  await expect(page).toHaveURL(/\/university\/mit$/);
  await page
    .getByRole('button', { name: /^Saqlash:/ })
    .first()
    .click();
  await expect(page.getByRole('button', { name: /^Saqlangan:/ }).first()).toBeVisible();
  const client = newClient();
  const { error } = await client.auth.signInWithPassword(user);
  expect(error).toBeNull();
  await expect
    .poll(async () => (await client.from('favorites').select('university_id')).data)
    .toEqual([{ university_id: 'mit' }]);

  // There is no /admin address.
  await page.goto('/admin');
  await expect(page.locator('[data-stat=universities]')).toHaveCount(0);
});

test('live admin panel: the admin lands on the panel after login', async ({ page }) => {
  test.skip(!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD, 'no admin account set');
  await page.goto('/login');
  await login(page, process.env.ADMIN_EMAIL!, process.env.ADMIN_PASSWORD!);
  await expect(page.locator('[data-stat=universities]')).toHaveText(/\d/);
  await expect(page).toHaveURL(/\/$/);
  for (const name of ['Universitetlar', 'Davlatlar', 'Tayyorgarlik rejasi', 'Foydalanuvchilar']) {
    await page.locator('nav').getByRole('link', { name }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  }
  await page.getByRole('button', { name: 'Saytga oʻtish' }).click();
  await page.goto('/universities');
  await expect(page.getByTestId('add-university')).toBeVisible();
});
