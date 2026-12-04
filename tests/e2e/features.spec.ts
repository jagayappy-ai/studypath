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
    await expect(page).toHaveURL(/\/$/);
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

test.describe('achievements', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('add, edit and delete; can I apply; universities I can get into', async ({ browser }) => {
    test.setTimeout(150_000);
    const user = await signUp('achieve');
    const context = await browser.newContext({ storageState: storageState(user.session) });
    const page = await context.newPage();
    await page.goto('/profile');
    const box = page.getByTestId('achievements');
    await expect(box).toContainText('Hali yutuq qoʻshilmagan.');

    const add = async (kind: string, fill: () => Promise<void>) => {
      await box.getByTestId('achievement-add').click();
      const form = box.getByTestId('achievement-form');
      await form.getByLabel('Turi').selectOption({ label: kind });
      await fill();
      await form.getByRole('button', { name: 'Saqlash' }).click();
      await expect(form).toHaveCount(0);
    };
    const form = () => box.getByTestId('achievement-form');

    // A score out of range is refused.
    await box.getByTestId('achievement-add').click();
    await form().getByLabel('Ball', { exact: true }).fill('10');
    await form().getByRole('button', { name: 'Saqlash' }).click();
    await expect(form().getByRole('alert')).toContainText('0 dan 9 gacha');
    await form().getByRole('button', { name: 'Bekor qilish' }).click();

    await add('IELTS', () => form().getByLabel('Ball', { exact: true }).fill('6.5'));
    await add('SAT', () => form().getByLabel('Ball', { exact: true }).fill('1500'));
    await add('Milliy sertifikat', async () => {
      await form().getByLabel('Fan', { exact: true }).fill('Matematika');
      await form().locator('select').nth(1).selectOption({ label: 'A+' });
    });
    await expect(box).toContainText('IELTS 6.5');
    await expect(box).toContainText('Milliy sertifikat: Matematika A+');

    // Edit and delete.
    await box.getByRole('button', { name: 'Tahrirlash: IELTS 6.5' }).click();
    await form().getByLabel('Ball', { exact: true }).fill('7');
    await form().getByRole('button', { name: 'Saqlash' }).click();
    await expect(box).toContainText('IELTS 7');
    await box.getByRole('button', { name: /^Oʻchirish: Milliy sertifikat/ }).click();
    await box.getByRole('button', { name: 'Ha, oʻchirish' }).click();
    await expect(box).not.toContainText('Matematika');

    // Stored for this user only.
    const own = await user.client.from('achievements').select('kind, score');
    expect(own.data).toHaveLength(2);
    const other = await signUp('achieve-other');
    const theirs = await other.client.from('achievements').select('id');
    expect(theirs.data).toEqual([]);

    // Universities whose verified requirements match.
    await expect(page.getByTestId('my-matches').locator('a').first()).toBeVisible();

    // "Topshirsam boʻladimi?" on a university page.
    await page.goto('/university/mit');
    const can = page.getByTestId('can-apply');
    await can.getByTestId('can-apply-button').click();
    await expect(can.getByTestId('verdict')).toHaveText(/Mos keladi|Biroz yetmaydi|Mos kelmaydi/);
    await expect(can).toContainText(/SAT \d+ kerak, sizda 1500/);
    await context.close();
  });
});

test('the preparation roadmap: Uzbekistan, abroad and "am I late"', async ({ page }) => {
  await page.goto('/checker');
  const map = page.getByTestId('roadmap');
  await expect(map.getByRole('heading', { name: 'Qanday tayyorlanish kerak' })).toBeVisible();
  await expect(map).toContainText('8-sinf');
  await expect(map).toContainText('DTM');
  await map.getByRole('button', { name: 'Chet elda' }).click();
  await expect(map).toContainText('IELTS');
  await map.getByText('Kech qoldimmi?').click();
  await expect(map.getByTestId('roadmap-late')).toContainText('Foundation');

  await page.goto('/university/mit?tab=prepare');
  await expect(page.getByTestId('roadmap')).toBeVisible();
});

test('cover photos are sharp: sized WebP with srcset, or the gradient header', async ({ page }) => {
  await page.goto('/universities');
  const imgs = page.locator('article img[srcset]');
  await expect(imgs.first()).toBeVisible();
  for (const img of await imgs.all()) {
    const src = (await img.getAttribute('src')) ?? '';
    expect(src).toMatch(/-(\d+)\.webp$/);
    expect(Number(/-(\d+)\.webp$/.exec(src)![1])).toBeGreaterThanOrEqual(1600);
    expect(await img.getAttribute('srcset')).toContain('-640.webp 640w');
  }
  await page.goto('/university/mit');
  const hero = page.locator('article img[srcset]').first();
  await expect(
    page.locator('article img[srcset], [data-testid=cover-gradient]').first(),
  ).toBeVisible();
  if (await hero.count()) {
    await expect(hero).toHaveAttribute('sizes', '100vw');
    await expect
      .poll(() => hero.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThanOrEqual(640);
  } else {
    await expect(page.getByTestId('cover-gradient')).toBeVisible();
  }
});
