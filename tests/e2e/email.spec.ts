import { expect, test, type Page } from '@playwright/test';
import {
  createUser,
  emailToken,
  newClient,
  newUser,
  track,
  type TestUser,
} from './support/accounts';
import { endCooldown, mockPasswordUpdate, mockRecover, mockSignUp } from './support/email';

/**
 * Sign-up, password reset and fake-email protection. No real
 * email is sent: the calls that send one are answered by the test, and links
 * from emails are made with the server key.
 */

const SIZES = [
  { name: 'phone', viewport: { width: 375, height: 812 } },
  { name: 'desktop', viewport: { width: 1280, height: 860 } },
];

const SPAM = 'Xat kelmasa, Spam papkasini tekshiring.';
const NEUTRAL = 'Agar bu email roʻyxatdan oʻtgan boʻlsa, xat yuborildi.';

async function fillRegister(page: Page, user: TestUser) {
  await page.getByLabel('Ismingiz').fill(user.fullName);
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  await page.getByLabel('Parolni takrorlang').fill(user.password);
  await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();
}

/** The page never scrolls sideways. */
async function expectNoOverflow(page: Page) {
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(1);
}

for (const size of SIZES) {
  test.describe(`email on ${size.name}`, () => {
    test.use({ viewport: size.viewport });

    test('sign-up logs in at once; a used email shows login and reset links', async ({ page }) => {
      const user = newUser(`signup-${size.name}`);
      track(user);
      await page.goto('/register');
      await fillRegister(page, user);
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
      await expectNoOverflow(page);

      // The same address again: a clear notice with the way back in.
      await page.context().clearCookies();
      await page.evaluate(() => localStorage.clear());
      await page.goto('/register');
      await fillRegister(page, user);
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();
      const notice = page.getByTestId('email-exists');
      await expect(notice).toContainText('Bu email bilan akkaunt allaqachon mavjud.');
      await expect(notice.getByRole('link', { name: 'Parolni unutdingizmi?' })).toBeVisible();
      await notice.getByRole('link', { name: 'Kirish' }).click();
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByLabel('Elektron pochta')).toHaveValue(user.email);
    });

    test('forgot password: neutral answer, resend wait, change email', async ({ page }) => {
      const recovers = await mockRecover(page);
      await page.goto('/login');
      await page.getByRole('link', { name: 'Parolni unutdingizmi?' }).click();
      await expect(page).toHaveURL(/\/forgot-password$/);
      await expect(page.getByRole('heading', { name: 'Parolni unutdingizmi?' })).toBeVisible();

      await page.getByRole('button', { name: 'Havolani yuborish' }).click();
      await expect(page.getByText('Elektron pochtani yozing.')).toBeVisible();

      const address = `nobody-${Date.now()}@studypath-test.dev`;
      await page.getByLabel('Elektron pochta').fill(address);
      await page.getByRole('button', { name: 'Havolani yuborish' }).click();

      const screen = page.getByTestId('email-sent');
      await expect(screen).toContainText(NEUTRAL);
      await expect(screen).toContainText(SPAM);
      await expect(page.getByTestId('sent-to')).toHaveText(address);
      await expect(page.getByTestId('resend-email')).toBeDisabled();
      await expectNoOverflow(page);
      expect(recovers).toHaveLength(1);
      expect(recovers[0].body.email).toBe(address);
      expect(recovers[0].url).toContain(encodeURIComponent('/reset-password'));

      await endCooldown(page, `reset:${address}`);
      await page.getByTestId('resend-email').click();
      await expect(screen.getByText('Xat qayta yuborildi. Pochtangizni tekshiring.')).toBeVisible();
      expect(recovers).toHaveLength(2);

      await screen.getByRole('button', { name: 'Pochta manzilini oʻzgartirish' }).click();
      await expect(page.getByLabel('Elektron pochta')).toBeFocused();
    });
  });
}

test('the real reset request gives the same answer for an unknown address', async ({ page }) => {
  // Supabase does not send anything to an address without an account.
  await page.goto('/forgot-password');
  await page.getByLabel('Elektron pochta').fill(`nobody-${Date.now()}@studypath-test.dev`);
  await page.getByRole('button', { name: 'Havolani yuborish' }).click();
  await expect(page.getByTestId('email-sent')).toContainText(NEUTRAL);
});

test('reset link: new password with checks, then signed in', async ({ page }) => {
  const user = await createUser('reset');
  const { tokenHash } = await emailToken('recovery', user);
  const updates = await mockPasswordUpdate(page);

  await page.goto(`/reset-password?token_hash=${tokenHash}&type=recovery`);
  await expect(page.getByRole('heading', { name: 'Yangi parol oʻrnating' })).toBeVisible();
  // The token is used up and taken out of the address bar.
  await expect(page).toHaveURL(/\/reset-password$/);

  await page.getByRole('button', { name: 'Parolni saqlash' }).click();
  await expect(page.getByText('Parolni yozing.').first()).toBeVisible();
  await page.getByLabel('Yangi parol').fill('abcdefgh');
  await expect(page.getByText('Zaif')).toBeVisible();
  const next = `New-${Date.now().toString(36)}-Pass9`;
  await page.getByLabel('Yangi parol').fill(next);
  await page.getByLabel('Parolni takrorlang').fill(`${next}x`);
  await page.getByRole('button', { name: 'Parolni saqlash' }).click();
  await expect(page.getByText('Parollar bir xil emas.')).toBeVisible();
  await page.getByLabel('Parolni takrorlang').fill(next);
  await page.getByRole('button', { name: 'Parolni saqlash' }).click();

  await expect(page.getByTestId('auth-result-success')).toContainText('Parol oʻzgartirildi');
  expect(updates).toHaveLength(1);
  expect(updates[0].body.password).toBe(next);
  await page.getByRole('link', { name: 'Saytga oʻtish' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
});

test('an expired reset link asks for a new one', async ({ page }) => {
  await page.goto('/reset-password?token_hash=expired-or-used&type=recovery');
  const box = page.getByTestId('auth-result-error');
  await expect(box).toContainText('Havola ishlamadi');
  await expectNoOverflow(page);
  await box.getByRole('link', { name: 'Yangi havola soʻrash' }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);

  // Opening the page without a link shows the same message.
  await page.goto('/reset-password');
  await expect(page.getByTestId('auth-result-error')).toContainText('Havola ishlamadi');
});

test.describe('fake emails', () => {
  test('a disposable address is refused on the register page', async ({ page }) => {
    const signups = await mockSignUp(page);
    await page.goto('/register');
    await fillRegister(page, { ...newUser('fake'), email: `someone${Date.now()}@mailinator.com` });
    await page.getByRole('button', { name: 'Hisob yaratish' }).click();
    await expect(page.getByRole('alert')).toContainText(
      'Vaqtinchalik (bir martalik) pochta manzillari qabul qilinmaydi.',
    );
    await expect(page.getByLabel('Elektron pochta')).toBeFocused();
    expect(signups).toHaveLength(0);
  });

  test('the database check knows the formats and the blocked domains', async () => {
    const client = newClient();
    const check = async (email: string) =>
      (await client.rpc('email_problem', { p_email: email })).data;
    expect(await check('ali.valiyev@gmail.com')).toBeNull();
    expect(await check('a.b+c@mail.ru')).toBeNull();
    expect(await check('x@mailinator.com')).toBe('disposable');
    expect(await check('x@sub.yopmail.com')).toBe('disposable');
    expect(await check('bad@@gmail.com')).toBe('invalid');
    expect(await check('a..b@gmail.com')).toBe('invalid');
    expect(await check('a@b.c')).toBe('invalid');
  });

  test('Supabase itself refuses a disposable address, also without the site', async () => {
    const { error } = await newClient().auth.signUp({
      email: `someone${Date.now()}@yopmail.com`,
      password: 'Test-fake-9a-long',
    });
    expect(error?.message).toContain('disposable_email_domain');
    const subdomain = await newClient().auth.signUp({
      email: `someone${Date.now()}@sub.mailinator.com`,
      password: 'Test-fake-9a-long',
    });
    expect(subdomain.error?.message).toContain('disposable_email_domain');
    const broken = await newClient().auth.signUp({
      email: `someone${Date.now()}@gmail`,
      password: 'Test-fake-9a-long',
    });
    expect(broken.error).not.toBeNull();
  });

  test('users cannot read the blocked list or run the cleanup', async () => {
    const user = await createUser('rules');
    const client = newClient();
    await client.auth.signInWithPassword(user);
    const list = await client.from('blocked_email_domains').select('domain');
    expect(list.data ?? []).toEqual([]);
    const add = await client.from('blocked_email_domains').insert({ domain: 'example-x.com' });
    expect(add.error).not.toBeNull();
    const cleanup = await client.rpc('cleanup_unconfirmed_users');
    expect(cleanup.error).not.toBeNull();
    const guest = await newClient().rpc('cleanup_unconfirmed_users');
    expect(guest.error).not.toBeNull();
  });
});
