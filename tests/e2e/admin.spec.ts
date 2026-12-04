import { expect, test, type Page } from '@playwright/test';
import { AUTH_DIR, createUser, newClient, signUp } from './support/accounts';

/**
 * The admin panel (served on port 4174). Needs ADMIN_EMAIL and
 * ADMIN_PASSWORD of an account in the admins table, in .env.local.
 */
const ADMIN_URL = 'http://localhost:4174';
const ADMIN = { email: process.env.ADMIN_EMAIL ?? '', password: process.env.ADMIN_PASSWORD ?? '' };
const TEST_NAME = 'Playwright Test University';

test.skip(!ADMIN.email || !ADMIN.password, 'ADMIN_EMAIL and ADMIN_PASSWORD are not set');
test.describe.configure({ mode: 'serial' });

async function signInAdmin(page: Page, email: string, password: string) {
  await page.addInitScript(() => localStorage.setItem('studypath.lang', 'uz'));
  await page.goto(`${ADMIN_URL}/login`);
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[autocomplete=current-password]').fill(password);
  await page.locator('button[type=submit]').click();
}

/** Removes universities made by these tests, also if a test failed halfway. */
async function cleanUp() {
  const db = newClient();
  const { error } = await db.auth.signInWithPassword(ADMIN);
  if (error) throw error;
  const { data } = await db.from('universities').select('id').ilike('name', `${TEST_NAME}%`);
  const ids = (data ?? []).map((r) => r.id);
  const gone = await db
    .from('deleted_universities')
    .select('id')
    .like('id', 'playwright-test-university%');
  ids.push(...(gone.data ?? []).map((r) => r.id));
  if (ids.length) {
    await db.from('universities').delete().in('id', ids);
    await db.from('deleted_universities').delete().in('id', ids);
  }
}

test.beforeAll(cleanUp);
test.afterAll(cleanUp);

test('a signed-in user who is not an admin is turned away and signed out', async ({ page }) => {
  const user = await signUp('not-admin');
  await signInAdmin(page, user.email, user.password);
  await expect(page.getByRole('heading', { name: "Ruxsat yo'q" })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });
  await expect(page.getByRole('alert')).toContainText("Ruxsat yo'q");
  await page.goto(`${ADMIN_URL}/`);
  await expect(page).toHaveURL(/\/login$/);
});

test('a guest is sent to the login page', async ({ page }) => {
  for (const path of ['/', '/universities', '/users', '/sync']) {
    await page.goto(`${ADMIN_URL}${path}`);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test('the admin adds a university, it shows on the site, then deletes it', async ({
  page,
  browser,
}) => {
  await signInAdmin(page, ADMIN.email, ADMIN.password);
  await expect(page.locator('[data-stat=universities]')).toHaveText(/\d/);

  // Create.
  const name = `${TEST_NAME} ${Date.now().toString(36)}`;
  await page.goto(`${ADMIN_URL}/universities/new`);
  await page.locator('input[name=name]').fill(name);
  await page.locator('input[name=name_en]').fill(name);
  await page.locator('select[name=country]').selectOption('DE');
  await page.getByTestId('university-save').click();
  await expect(page).toHaveURL(/\/universities\/playwright-test-university-[a-z0-9-]+$/);
  const id = page.url().split('/').pop()!;

  // Requirements: IELTS 6.5 and the passport.
  await page.getByRole('button', { name: "Qo'shish", exact: true }).first().click();
  const form = page.getByTestId('requirement-form');
  await form.getByLabel('IELTS', { exact: true }).fill('6.5');
  await form.getByRole('button', { name: 'Pasport', exact: true }).click();
  await page.getByTestId('requirement-save').click();
  await expect(page.getByTestId('requirements-list')).toContainText('IELTS 6.5');

  // The site shows it to signed-in users.
  const site = await browser.newContext({ storageState: `${AUTH_DIR}/light.json` });
  const sitePage = await site.newPage();
  await sitePage.goto(`/university/${id}`);
  await expect(sitePage.getByRole('heading', { level: 1 })).toHaveText(name);
  await sitePage.getByRole('tab', { name: 'Talablar' }).click();
  await expect(sitePage.getByText('6.5').first()).toBeVisible();

  // Delete.
  await page.getByRole('button', { name: "O'chirish", exact: true }).first().click();
  await page.getByRole('button', { name: "Ha, o'chirish" }).click();
  await expect(page).toHaveURL(/\/universities$/);
  await sitePage.reload();
  await expect(sitePage.getByText('Bu universitet topilmadi.')).toBeVisible();
  await expect(sitePage.getByText(name)).toHaveCount(0);
  await site.close();
});

test('admin pages work on a phone, in dark mode and in every language', async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await signInAdmin(page, ADMIN.email, ADMIN.password);
  await expect(page.locator('[data-stat=users]')).toBeVisible();

  const nav = page.locator('#admin-nav');
  const openMenu = async () => {
    if (!(await nav.isVisible()))
      await page.getByRole('button', { name: /menyu|меню|menu/i }).click();
  };
  for (const path of [
    '/',
    '/universities',
    '/universities/mit',
    '/countries',
    '/fields',
    '/users',
    '/sync',
  ]) {
    await page.goto(`${ADMIN_URL}${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `${path} is wider than the screen`).toBeLessThanOrEqual(0);
  }

  // Dark mode, the menu, languages and the logout question.
  await page.goto(`${ADMIN_URL}/`);
  await openMenu();
  const toggle = nav.getByRole('button', { name: /rejimga oʻtish/ });
  if (!(await page.locator('html').getAttribute('class'))?.includes('dark')) await toggle.click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('[data-stat=users]')).toBeVisible();
  for (const [lang, title] of [
    ['ru', 'Главная'],
    ['en', 'Dashboard'],
    ['uz', 'Bosh sahifa'],
  ] as const) {
    await openMenu();
    await nav.getByRole('button', { name: new RegExp(`^${lang}$`, 'i') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  }
  await page.getByRole('button', { name: 'Chiqish' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Chiqish' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(errors).toEqual([]);
  await context.close();
});

test('users list marks unconfirmed emails; the blocked domain list can be edited', async ({
  page,
}) => {
  const waiting = await createUser('admin-unconfirmed', { confirmed: false });
  const done = await createUser('admin-confirmed');
  await signInAdmin(page, ADMIN.email, ADMIN.password);
  await expect(page.locator('[data-stat=universities]')).toHaveText(/\d/);
  await page.goto(`${ADMIN_URL}/users`);

  const table = page.getByTestId('users-table');
  const row = (email: string) => table.locator('tr', { hasText: email });
  await expect(row(waiting.email).getByTestId('unconfirmed-badge')).toHaveText('Tasdiqlanmagan');
  await expect(row(done.email)).toBeVisible();
  await expect(row(done.email).getByTestId('unconfirmed-badge')).toHaveCount(0);

  const filter = page.getByTestId('users-filter');
  await filter.selectOption('unconfirmed');
  await expect(row(waiting.email)).toBeVisible();
  await expect(row(done.email)).toHaveCount(0);
  await expect(table.locator('tbody tr')).toHaveCount(
    await table.getByTestId('unconfirmed-badge').count(),
  );
  await filter.selectOption('confirmed');
  await expect(row(done.email)).toBeVisible();
  await expect(row(waiting.email)).toHaveCount(0);

  // Block a domain, check the database refuses it, then remove it again.
  const domain = `pw-${Date.now().toString(36)}.example`;
  const form = page.getByTestId('blocked-form');
  await form.getByLabel('Domen').fill(`Someone@${domain.toUpperCase()}`);
  await form.getByRole('button', { name: "Qo'shish" }).click();
  const list = page.getByTestId('blocked-list');
  await expect(list.getByText(domain, { exact: true })).toBeVisible();
  const check = await newClient().rpc('email_problem', { p_email: `a@${domain}` });
  expect(check.data).toBe('disposable');

  await list.locator('li', { hasText: domain }).getByRole('button').click();
  await list.getByRole('button', { name: "Ha, o'chirish" }).click();
  await expect(list.getByText(domain, { exact: true })).toHaveCount(0);
  const after = await newClient().rpc('email_problem', { p_email: `a@${domain}` });
  expect(after.data).toBeNull();
});
