import { expect, test, type Page } from '@playwright/test';
import {
  createUser,
  emailToken,
  newClient,
  newUser,
  track,
  type TestUser,
} from './support/accounts';
import {
  endCooldown,
  mockPasswordUpdate,
  mockRecover,
  mockResend,
  mockMx,
  mockSignUp,
  typeCode,
} from './support/email';

/**
 * Email confirmation, password reset and fake-email protection. No real
 * email is sent: the calls that send one are answered by the test, and links
 * from emails are made with the server key.
 */

const SIZES = [
  { name: 'phone', viewport: { width: 375, height: 812 } },
  { name: 'desktop', viewport: { width: 1280, height: 860 } },
];

const SPAM = 'Xat kelmasa, Spam papkasini tekshiring.';
const NEUTRAL = 'Agar bu email roʻyxatdan oʻtgan boʻlsa, unga 6 xonali kod yuborildi.';

async function fillRegister(page: Page, user: TestUser) {
  await page.getByLabel('Ismingiz').fill(user.fullName);
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  await page.getByLabel('Parolni takrorlang').fill(user.password);
  await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();
}

async function login(page: Page, user: TestUser) {
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Kirish', exact: true }).click();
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

    test('check-email screen: address, spam note, resend wait, change email', async ({ page }) => {
      const user = newUser(`check-${size.name}`);
      const signups = await mockSignUp(page);
      const resends = await mockResend(page);
      await mockMx(page);

      await page.goto('/register');
      await fillRegister(page, user);
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();

      const screen = page.getByTestId('email-sent');
      // Six boxes under the address, ready for the code from the email.
      const boxes = page.getByTestId('code-input').locator('input');
      await expect(boxes).toHaveCount(6);
      await expect(boxes.first()).toBeFocused();
      await expect(boxes.first()).toHaveAttribute('autocomplete', 'one-time-code');
      await expect(boxes.nth(3)).toHaveAttribute('inputmode', 'numeric');
      await expect(screen.getByRole('heading', { name: 'Pochtangizni tekshiring' })).toBeVisible();
      await expect(page.getByTestId('sent-to')).toHaveText(user.email);
      await expect(screen).toContainText(SPAM);
      await expect(screen.getByRole('link', { name: 'Kirish sahifasiga oʻtish' })).toHaveAttribute(
        'href',
        '/login',
      );
      await expectNoOverflow(page);

      // Right after sign-up the button waits 60 seconds.
      const resend = page.getByTestId('resend-email');
      await expect(resend).toBeDisabled();
      await expect(resend).toHaveText(/Qayta yuborish (60|59|58) soniyadan keyin/);
      await expect(resend).toHaveText(/Qayta yuborish (5\d|60) soniyadan keyin/);

      // Once the wait is over the email can be sent again, then the wait starts over.
      await endCooldown(page, `signup:${user.email}`);
      await expect(resend).toBeEnabled();
      await expect(resend).toHaveText('Xatni qayta yuborish');
      await resend.click();
      await expect(screen.getByText('Xat qayta yuborildi. Pochtangizni tekshiring.')).toBeVisible();
      await expect(resend).toBeDisabled();
      expect(resends).toHaveLength(1);
      expect(resends[0].body).toMatchObject({ type: 'signup', email: user.email });

      // A typo in the address: back to the form, which keeps what was typed.
      await screen.getByRole('button', { name: 'Pochta manzilini oʻzgartirish' }).click();
      const email = page.getByLabel('Elektron pochta');
      await expect(email).toBeFocused();
      await expect(email).toHaveValue(user.email);
      await expect(page.getByLabel('Ismingiz')).toHaveValue(user.fullName);
      const fixed = user.email.replace('@', '-fixed@');
      await email.fill(fixed);
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();
      await expect(page.getByTestId('sent-to')).toHaveText(fixed);
      expect(signups.map((s) => s.body.email)).toEqual([user.email, fixed]);
    });

    test('forgot password: neutral answer, resend wait, change email', async ({ page }) => {
      const recovers = await mockRecover(page);
      await page.goto('/login');
      await page.getByRole('link', { name: 'Parolni unutdingizmi?' }).click();
      await expect(page).toHaveURL(/\/forgot-password$/);
      await expect(page.getByRole('heading', { name: 'Parolni unutdingizmi?' })).toBeVisible();

      await page.getByRole('button', { name: 'Kod yuborish' }).click();
      await expect(page.getByText('Elektron pochtani yozing.')).toBeVisible();

      const address = `nobody-${Date.now()}@studypath-test.dev`;
      await page.getByLabel('Elektron pochta').fill(address);
      await page.getByRole('button', { name: 'Kod yuborish' }).click();

      const screen = page.getByTestId('email-sent');
      await expect(screen).toContainText(NEUTRAL);
      await expect(page.getByTestId('code-input').locator('input')).toHaveCount(6);
      await expect(page.getByLabel('Yangi parol')).toBeVisible();
      await expect(page.getByLabel('Parolni takrorlang')).toBeVisible();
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
  await page.getByRole('button', { name: 'Kod yuborish' }).click();
  await expect(page.getByTestId('email-sent')).toContainText(NEUTRAL);
});

test('login with an unconfirmed email sends a new code and opens the code screen', async ({
  page,
}) => {
  const user = await createUser('unconfirmed', { confirmed: false });
  const resends = await mockResend(page);
  await page.goto('/login');
  await login(page, user);
  const screen = page.getByTestId('email-sent');
  await expect(screen).toContainText('Hisobingiz hali tasdiqlanmagan.');
  await expect(page.getByTestId('sent-to')).toHaveText(user.email);
  expect(resends[0].body).toMatchObject({ type: 'signup', email: user.email });
  await expect(page.getByTestId('resend-email')).toBeDisabled();

  // A wrong code first, then the right one: signed in, home page.
  await typeCode(page, '000000');
  await expect(page.getByRole('alert')).toContainText('Kod notoʻgʻri.');
  await expect(page.getByTestId('code-input').locator('input').first()).toBeFocused();
  const { code } = await emailToken('signup', user);
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
});

test('register: the code from the email (pasted) signs in and opens the home page', async ({
  page,
}) => {
  const user = newUser('code');
  track(user);
  // Makes the account and its code without sending an email.
  const { code } = await emailToken('signup', user);
  await mockResend(page);
  await mockMx(page);
  await page.goto('/register');
  await fillRegister(page, user);
  await page.getByRole('button', { name: 'Hisob yaratish' }).click();
  // The account exists (made above) but is not confirmed: ask for a code.
  await page.getByRole('button', { name: 'Yangi kod yuborish' }).click();
  const first = page.getByTestId('code-input').locator('input').first();
  await expect(first).toBeFocused();
  await first.evaluate((el, text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    el.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, `Kod: ${code}`);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
  const { data } = await newClient().auth.signInWithPassword(user);
  expect(data.user?.email_confirmed_at).toBeTruthy();
});

test('forgot password: code and new password, then signed in', async ({ page }) => {
  const user = await createUser('reset-code');
  await mockRecover(page);
  const updates = await mockPasswordUpdate(page);
  await page.goto('/forgot-password');
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByRole('button', { name: 'Kod yuborish' }).click();
  await expect(page.getByTestId('sent-to')).toHaveText(user.email);

  const next = `New-${Date.now().toString(36)}-Pass9`;
  await page.getByLabel('Yangi parol').fill(next);
  await page.getByLabel('Parolni takrorlang').fill(next);
  await page.getByRole('button', { name: 'Parolni saqlash' }).click();
  await expect(page.getByText('Xatdagi 6 xonali kodni toʻliq kiriting.')).toBeVisible();

  await typeCode(page, '000000');
  await page.getByRole('button', { name: 'Parolni saqlash' }).click();
  await expect(page.getByRole('alert')).toContainText('Kod notoʻgʻri.');

  const { code } = await emailToken('recovery', user);
  await typeCode(page, code);
  await expect(page.getByLabel('Yangi parol')).toBeFocused();
  await page.getByRole('button', { name: 'Parolni saqlash' }).click();
  await expect(page.getByTestId('auth-result-success')).toContainText('Parol oʻzgartirildi');
  expect(updates[0].body.password).toBe(next);
  await page.getByRole('link', { name: 'Saytga oʻtish' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
});

test('a domain without a mail server is refused before anything is sent', async ({ page }) => {
  const signups = await mockSignUp(page);
  await mockMx(page, false);
  await page.goto('/register');
  await fillRegister(page, newUser('nomx'));
  await page.getByRole('button', { name: 'Hisob yaratish' }).click();
  await expect(page.getByRole('alert')).toContainText('Bu pochta manzili mavjud emas.');
  await expect(page.getByLabel('Elektron pochta')).toBeFocused();
  expect(signups).toHaveLength(0);
});

test('the confirmation link signs the user in and opens the site', async ({ page }) => {
  const user = newUser('confirm');
  track(user);
  // The same token the confirmation email carries (this also makes the account).
  const { tokenHash } = await emailToken('signup', user);
  await page.goto(`/auth/callback?token_hash=${tokenHash}&type=email`);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText('Pochtangiz tasdiqlandi. Xush kelibsiz!')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();

  // The account is confirmed and the password works.
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword(user);
  expect(error).toBeNull();
  expect(data.user?.email_confirmed_at).toBeTruthy();

  // The link works only once.
  await page.goto(`/auth/callback?token_hash=${tokenHash}&type=email`);
  await expect(page.getByTestId('auth-result-error')).toContainText('Havola ishlamadi');
});

test('an email link that landed on the home page still works', async ({ page }) => {
  const user = newUser('confirm-root');
  track(user);
  const { tokenHash } = await emailToken('signup', user);
  await page.goto(`/?token_hash=${tokenHash}&type=email`);
  await expect(page.getByText('Pochtangiz tasdiqlandi. Xush kelibsiz!')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
});

test('an expired confirmation link explains and offers a new email', async ({ page }) => {
  const resends = await mockResend(page);
  await page.goto('/auth/callback?token_hash=expired-or-used&type=email');
  const box = page.getByTestId('auth-result-error');
  await expect(box).toContainText('Havola ishlamadi');
  await expect(page.getByTestId('resend-email')).toHaveCount(0);
  const address = `late-${Date.now()}@studypath-test.dev`;
  await box.getByLabel('Elektron pochta').fill(address);
  await page.getByTestId('resend-email').click();
  await expect(page.getByText('Xat qayta yuborildi. Pochtangizni tekshiring.')).toBeVisible();
  expect(resends[0].body).toMatchObject({ type: 'signup', email: address });

  // Supabase's own error in the address is handled the same way.
  await page.goto('/auth/callback#error=access_denied&error_code=otp_expired');
  await expect(page.getByTestId('auth-result-error')).toContainText('Havola ishlamadi');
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
