import { expect, test, type Page } from '@playwright/test';
import { AUTH_DIR, createUser, newClient, signUp } from './support/accounts';

/**
 * The admin panel, opened from /login, with no address of its own. Needs ADMIN_EMAIL and
 * ADMIN_PASSWORD of an account in the admins table, in .env.local.
 */
const ADMIN = { email: process.env.ADMIN_EMAIL ?? '', password: process.env.ADMIN_PASSWORD ?? '' };
const TEST_NAME = 'Playwright Test University';

test.skip(!ADMIN.email || !ADMIN.password, 'ADMIN_EMAIL and ADMIN_PASSWORD are not set');
test.describe.configure({ mode: 'serial' });

async function signInAdmin(page: Page, email: string, password: string) {
  // The saved profile language wins after login: keep it Uzbek for these tests.
  if (email === ADMIN.email) {
    const db = newClient();
    const { data } = await db.auth.signInWithPassword(ADMIN);
    await db.from('profiles').update({ preferred_language: 'uz' }).eq('id', data.user!.id);
  }
  await page.addInitScript(() => localStorage.setItem('studypath.lang', 'uz'));
  await page.goto('/login');
  await page.getByLabel('Elektron pochta').fill(email);
  await page.getByLabel('Parol', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Kirish', exact: true }).click();
}

/**
 * Opens a page of the admin panel. The panel has no address of its own: it is
 * kept for the tab, so a reload of "/" reopens the same page.
 */
async function openAdmin(page: Page, path = '') {
  await page.evaluate((p) => sessionStorage.setItem('studypath.adminPanel', p), `/admin${path}`);
  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
}

/** Removes universities made by these tests, also if a test failed halfway. */
async function cleanUp() {
  const db = newClient();
  const { error } = await db.auth.signInWithPassword(ADMIN);
  if (error) throw error;
  // The tests read Uzbek texts: keep the admin's saved language Uzbek.
  const me = (await db.auth.getUser()).data.user!;
  await db.from('profiles').update({ preferred_language: 'uz' }).eq('id', me.id);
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

test('a normal user goes home after login and cannot open the admin panel', async ({ page }) => {
  const user = await signUp('not-admin');
  await signInAdmin(page, user.email, user.password);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
  // There is no /admin address, and the panel does not open for this account.
  await page.goto('/admin');
  await expect(page.locator('[data-stat=universities]')).toHaveCount(0);
  await openAdmin(page);
  await expect(page.locator('main h1').first()).toBeVisible();
  await expect(page.locator('[data-stat=universities]')).toHaveCount(0);
  await page.goto('/universities');
  await expect(page.locator('article').first()).toBeVisible();
  await expect(page.getByTestId('add-university')).toHaveCount(0);
  await expect(page.getByTestId('delete-university')).toHaveCount(0);
});

test('the /admin address does not exist', async ({ page }) => {
  for (const path of ['/admin', '/admin/universities', '/admin/users']) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.locator('[data-stat=universities]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Kirish', exact: true }).first()).toBeVisible();
  }
});

test('the admin adds a university, it shows on the site, then deletes it there', async ({
  page,
  browser,
}) => {
  await signInAdmin(page, ADMIN.email, ADMIN.password);
  // The admin lands on the panel; the address stays "/".
  await expect(page.locator('[data-stat=universities]')).toHaveText(/\d/);
  await expect(page).toHaveURL(/\/$/);

  // Back to the site: its lists show the add button to the admin.
  await page.getByRole('button', { name: 'Saytga oʻtish' }).click();
  await page.goto('/universities');
  await page.getByTestId('add-university').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Universitet qoʻshish');
  await expect(page).toHaveURL(/\/$/);

  // Create (a source link is required).
  const name = `${TEST_NAME} ${Date.now().toString(36)}`;
  await page.locator('input[name=name]').fill(name);
  await page.locator('input[name=name_en]').fill(name);
  await page.locator('select[name=country]').selectOption('DE');
  await page.getByTestId('university-save').click();
  await expect(page.getByRole('alert').filter({ hasText: 'Manba havolasi' })).toBeVisible();
  await page.getByLabel('Manba havolasi').fill('https://www.daad.de');
  await page.getByTestId('university-save').click();
  await expect(page.getByTestId('requirements-list')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  const db = newClient();
  await db.auth.signInWithPassword(ADMIN);
  const made = await db.from('universities').select('id').eq('name', name).single();
  const id = made.data!.id;

  // Requirements: IELTS 6.5 and the passport, with their source.
  await page.getByRole('button', { name: 'Qoʻshish', exact: true }).first().click();
  const form = page.getByTestId('requirement-form');
  await form.getByLabel('IELTS', { exact: true }).fill('6.5');
  await form.getByRole('button', { name: 'Pasport', exact: true }).click();
  await form.getByLabel('Manba havolasi').fill('https://www.daad.de');
  await page.getByTestId('requirement-save').click();
  await expect(page.getByTestId('requirements-list')).toContainText('IELTS 6.5');

  // The site shows it to signed-in users.
  const site = await browser.newContext({ storageState: `${AUTH_DIR}/light.json` });
  const sitePage = await site.newPage();
  await sitePage.goto(`/university/${id}`);
  await expect(sitePage.getByRole('heading', { level: 1 })).toHaveText(name);
  await sitePage.getByRole('tab', { name: 'Talablar' }).click();
  await expect(sitePage.getByText('6.5').first()).toBeVisible();

  // "Tahrirlash" on the site opens the panel at this university, still at "/".
  await page.getByRole('button', { name: 'Saytga oʻtish' }).click();
  await page.goto(`/university/${id}`);
  await page.getByTestId('edit-university').click();
  await expect(page.locator('input[name=name]')).toHaveValue(name);
  await expect(page).toHaveURL(/\/$/);

  // Delete from the site page, with the confirm dialog.
  await page.getByRole('button', { name: 'Saytga oʻtish' }).click();
  await page.goto(`/university/${id}`);
  await page.getByTestId('delete-university').click();
  await expect(page.getByTestId('delete-dialog')).toContainText(name);
  await page.getByTestId('delete-confirm').click();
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
    '',
    '/universities',
    '/universities/mit',
    '/countries',
    '/fields',
    '/roadmap',
    '/users',
    '/sync',
  ]) {
    await openAdmin(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `${path} is wider than the screen`).toBeLessThanOrEqual(0);
  }

  // Dark mode, the menu, languages and the logout question.
  await openAdmin(page);
  await openMenu();
  const toggle = nav.getByRole('button', { name: /rejimga oʻtish/ });
  if (!(await page.locator('html').getAttribute('class'))?.includes('dark')) await toggle.click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('[data-stat=users]')).toBeVisible();
  for (const [lang, title] of [
    ['Русский', 'Главная'],
    ['English', 'Dashboard'],
    ['Oʻzbekcha', 'Bosh sahifa'],
  ] as const) {
    await openMenu();
    await nav.getByRole('button', { name: lang }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  }
  await page.getByRole('button', { name: 'Chiqish' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Chiqish' }).click();
  await expect(page).toHaveURL(/\/$/);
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
  await openAdmin(page, '/users');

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
  await form.getByRole('button', { name: 'Qoʻshish' }).click();
  const list = page.getByTestId('blocked-list');
  await expect(list.getByText(domain, { exact: true })).toBeVisible();
  const check = await newClient().rpc('email_problem', { p_email: `a@${domain}` });
  expect(check.data).toBe('disposable');

  await list.locator('li', { hasText: domain }).getByRole('button').click();
  await list.getByRole('button', { name: 'Ha, oʻchirish' }).click();
  await expect(list.getByText(domain, { exact: true })).toHaveCount(0);
  const after = await newClient().rpc('email_problem', { p_email: `a@${domain}` });
  expect(after.data).toBeNull();
});
