import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { AUTH_DIR, signUp, storageState } from './support/accounts';

/** Features added on top of the account-only site. */
test.use({ storageState: `${AUTH_DIR}/light.json` });

test('the built site carries no university data', async ({ page }) => {
  const supabaseCalls: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/rest/v1/')) supabaseCalls.push(r.url());
  });
  await page.goto('/university/mit');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Massachuset');
  // The data came from Supabase...
  expect(supabaseCalls.some((u) => u.includes('/rest/v1/universities'))).toBe(true);
  // ...and no data file was downloaded.
  const scripts = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((e) => e.name),
  );
  expect(scripts.some((u) => /\/data\/|\.json(\?|$)/.test(new URL(u).pathname))).toBe(false);
  for (const file of fs.readdirSync('dist/assets').filter((f) => f.endsWith('.js'))) {
    const text = fs.readFileSync(`dist/assets/${file}`, 'utf8');
    expect(text.includes('Massachusetts Institute of Technology'), file).toBe(false);
  }
});

test('search a university by name from the header', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Universitetni nomi boʻyicha qidirish' }).click();
  const box = page.getByPlaceholder('Masalan: Inha, MIT, Toshkent davlat').locator('visible=true');
  await box.fill('Massachusetts');
  const option = page.getByRole('option', { name: /Massachuset/ }).first();
  await expect(option).toBeVisible();
  await option.click();
  await expect(page).toHaveURL(/\/university\/mit$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Massachuset');
});

test('name search says when nothing matches', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Universitetni nomi boʻyicha qidirish' }).click();
  await page
    .getByPlaceholder('Masalan: Inha, MIT, Toshkent davlat')
    .locator('visible=true')
    .fill('qqqzzzxxx');
  await expect(page.getByText('Bunday nomli universitet topilmadi.')).toBeVisible();
});

test('a field page shows directions, scores and professions', async ({ page }) => {
  await page.goto('/field/computer-science');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Taʼlim yoʻnalishi')).toBeVisible();
  await expect(page.getByText('Qaysi kasblarga olib boradi')).toBeVisible();
  await expect(page.getByText('DTM test fanlari')).toBeVisible();
  // A university links to the field page.
  await page.goto('/university/tuit');
  await page.locator('a[href^="/field/"]').first().click();
  await expect(page).toHaveURL(/\/field\/[a-z-]+$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the abroad checker sorts universities and keeps a history', async ({ page }) => {
  await page.goto('/checker');
  await page.getByRole('button', { name: 'Xorijga' }).click();
  await expect(page).toHaveURL(/tab=abroad/);
  await page.getByLabel('Maktab oʻrtacha bahosi (5 ballik)').fill('4.6');
  await page.getByRole('button', { name: 'Tekshirish' }).click();
  const groups = page.getByRole('group', { name: 'Natijalar guruhlari' });
  await expect(groups).toBeVisible({ timeout: 30_000 });
  await expect(groups.getByRole('button', { name: /Mos keladi/ })).toBeVisible();
  // Saved in the account: shown again after a reload.
  await page.reload();
  await expect(page.locator('#abroad-history')).toBeVisible();
});

test('a wrong value in the abroad checker shows an error', async ({ page }) => {
  await page.goto('/checker?tab=abroad');
  await page.getByLabel('Maktab oʻrtacha bahosi (5 ballik)').fill('9');
  await expect(page.getByText(/gacha boʻlgan son kiriting/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tekshirish' })).toBeDisabled();
});

test('the welcome page background stays in place while scrolling', async ({ browser }) => {
  // A guest: the welcome page is only for visitors who are not signed in.
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/welcome');
  const bg = page.getByTestId('fixed-background');
  await expect(bg).toHaveCSS('position', 'fixed');
  const before = await bg.boundingBox();
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);
  const after = await bg.boundingBox();
  expect(after?.y).toBe(before?.y);
  await context.close();
});

test.describe('logout', () => {
  // A separate account: signing out ends the session everywhere.
  test.use({ storageState: { cookies: [], origins: [] } });

  test('asks first, can be cancelled, then shows a loader and signs out', async ({ browser }) => {
    const user = await signUp('logout');
    const context = await browser.newContext({ storageState: storageState(user.session) });
    const page = await context.newPage();
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/profile$/);

    const openDialog = async () => {
      await page.getByRole('button', { name: /^Hisob:/ }).click();
      await page.getByRole('menuitem', { name: 'Chiqish' }).click();
      const dialog = page.getByRole('alertdialog', { name: 'Hisobdan chiqasizmi?' });
      await expect(dialog).toBeVisible();
      return dialog;
    };

    // Escape and "Qolish" both keep the user signed in.
    await openDialog();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('alertdialog')).toBeHidden();
    const dialog = await openDialog();
    await dialog.getByRole('button', { name: 'Qolish' }).click();
    await expect(page.getByRole('alertdialog')).toBeHidden();
    await expect(page).toHaveURL(/\/profile$/);

    const again = await openDialog();
    await again.getByRole('button', { name: 'Chiqish' }).click();
    await expect(page.getByTestId('logout-loader')).toBeVisible();
    await expect(page).toHaveURL(/\/welcome$/);
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login$/);
    await context.close();
  });
});

test('a new version shows the update banner', async ({ page }) => {
  await page.goto('/');
  // First visit installs the service worker; it takes control at once.
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, {
    timeout: 30_000,
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await expect(page.getByTestId('update-banner')).toHaveCount(0);
  // A deploy replaces the worker: the browser fires controllerchange.
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  const banner = page.getByTestId('update-banner');
  await expect(banner).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Qayta yuklash' })).toBeVisible();
});
