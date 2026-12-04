import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  AUTH_DIR,
  BASE_URL,
  createUser,
  newUser,
  signIn,
  signUp,
  storageState,
  type TestUser,
} from './support/accounts';
import { mockMx, mockResend, mockSignUp } from './support/email';

const SIZES = [
  { name: 'phone', viewport: { width: 375, height: 812 } },
  { name: 'desktop', viewport: { width: 1280, height: 860 } },
];

/** Every page that needs an account. */
const PROTECTED = [
  '/universities',
  '/uzbekistan',
  '/search?q=dasturchi',
  '/university/mit',
  '/university/tuit?tab=programs',
  '/compare',
  '/favorites',
  '/checker',
  '/about',
  '/profile',
];

async function openAccountMenu(page: Page) {
  await page.getByRole('button', { name: /^Hisob:/ }).click();
  await expect(page.getByRole('menu')).toBeVisible();
}

async function logout(page: Page) {
  await openAccountMenu(page);
  await page.getByRole('menuitem', { name: 'Chiqish' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Hisobdan chiqasizmi?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Chiqish' }).click();
  await expect(page).toHaveURL(/\/login$/);
}

async function login(page: Page, user: TestUser) {
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Kirish', exact: true }).click();
}

async function fillRegister(page: Page, user: TestUser) {
  await page.getByLabel('Ismingiz').fill(user.fullName);
  await page.getByLabel('Elektron pochta').fill(user.email);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  await page.getByLabel('Parolni takrorlang').fill(user.password);
  await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();
}

/** Every protected page sends a guest to /login and remembers where they were going. */
async function expectBlocked(page: Page) {
  for (const path of PROTECTED) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Xush kelibsiz' })).toBeVisible();
  }
}

for (const size of SIZES) {
  test.describe(`accounts on ${size.name}`, () => {
    test.use({ viewport: size.viewport });

    test('guests go straight to login; welcome only by its own link', async ({ page }) => {
      // Every address the app shows, to prove the welcome page never flashes.
      await page.addInitScript(() => {
        const seen: string[] = [location.pathname];
        (window as unknown as { seen: string[] }).seen = seen;
        for (const name of ['pushState', 'replaceState'] as const) {
          const original = history[name].bind(history);
          history[name] = (...args: Parameters<History['pushState']>) => {
            original(...args);
            seen.push(location.pathname);
          };
        }
      });
      for (const path of ['/', '/universities']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByRole('heading', { name: 'Xush kelibsiz' })).toBeVisible();
        const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
        expect(seen.filter((p) => p !== path && p !== '/login')).toEqual([]);
      }
      await expect(page.getByRole('link', { name: 'Roʻyxatdan oʻting' })).toBeVisible();
      await expect(page.locator('a[href="/welcome"]')).toHaveCount(0);

      // The welcome page still opens from its direct link.
      await page.goto('/welcome');
      await expect(page).toHaveURL(/\/welcome$/);
      await expect(page.getByRole('link', { name: 'Roʻyxatdan oʻtish' })).toBeVisible();

      for (const path of ['/privacy', '/terms']) {
        await page.goto(path);
        await expect(page).toHaveURL(new RegExp(`${path}$`));
        await expect(page.locator('main h1')).toBeVisible();
      }
      await expectBlocked(page);
      await page.goto('/no-such-page');
      await expect(page).toHaveURL(/\/login$/);
    });

    test('register asks to confirm the email first', async ({ page }) => {
      const user = newUser(`reg-${size.name}`);
      // No real email is sent: Supabase answers as it does when confirmation is on.
      const signups = await mockSignUp(page);
      await mockMx(page);

      await page.goto('/register');
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();
      await expect(page.getByText('Ismingizni yozing.')).toBeVisible();
      await expect(page.getByText('Davom etish uchun shartlarga rozilik bering.')).toBeVisible();
      await page.getByLabel('Parol', { exact: true }).fill('abcdefgh');
      await expect(page.getByText('Zaif')).toBeVisible();

      await fillRegister(page, user);
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();

      await expect(page.getByRole('heading', { name: 'Pochtangizni tekshiring' })).toBeVisible();
      await expect(page.getByTestId('sent-to')).toHaveText(user.email);
      expect(signups).toHaveLength(1);
      expect(signups[0].url).toContain(
        `redirect_to=${encodeURIComponent(`${BASE_URL}/auth/callback`)}`,
      );
      expect(signups[0].body.email).toBe(user.email);
      await expect(page).toHaveURL(/\/register$/);
      await expect(page.getByRole('button', { name: /^Hisob:/ })).toHaveCount(0);
    });

    test('a confirmed user logs in; logout blocks pages again; login returns to the page', async ({
      page,
    }) => {
      const user = await createUser(`login-${size.name}`);
      await page.goto('/');
      await expect(page).toHaveURL(/\/login$/);
      await login(page, user);

      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole('button', { name: /^Hisob:/ })).toBeVisible();
      for (const path of ['/universities', '/university/mit', '/profile']) {
        await page.goto(path);
        await expect(page).toHaveURL(new RegExp(`${path}$`));
      }
      await expect(page.getByRole('heading', { name: user.fullName })).toBeVisible();

      // The session survives a reload.
      await page.reload();
      await expect(page.getByText(user.email).first()).toBeVisible();

      await logout(page);
      await expectBlocked(page);

      // Wrong password first, then the right one: back to the page the user wanted.
      await page.goto('/checker');
      await expect(page).toHaveURL(/\/login$/);
      await login(page, { ...user, password: 'wrong-Password1' });
      await expect(page.getByRole('alert')).toContainText('Elektron pochta yoki parol notoʻgʻri');
      await page.getByLabel('Parol', { exact: true }).fill(user.password);
      await page.getByRole('button', { name: 'Kirish', exact: true }).click();
      await expect(page).toHaveURL(/\/checker$/);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    });

    test('an email that is already registered: noticed on leaving the field, nothing sent', async ({
      page,
    }) => {
      const taken = await createUser(`taken-${size.name}`);
      const signups = await mockSignUp(page);
      await mockMx(page);
      await page.goto('/register');
      await page.getByLabel('Elektron pochta').fill(taken.email);
      await page.getByLabel('Ismingiz').focus();
      const notice = page.getByTestId('email-exists');
      await expect(notice).toContainText('Bu email bilan akkaunt allaqachon mavjud.');
      await expect(notice.getByRole('link', { name: 'Parolni unutdingizmi?' })).toBeVisible();

      // Submitting anyway sends nothing.
      await fillRegister(page, { ...newUser('dup'), email: taken.email });
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();
      await expect(notice).toBeVisible();
      expect(signups).toHaveLength(0);

      // "Kirish" opens the login page with the email filled in.
      await notice.getByRole('link', { name: 'Kirish', exact: true }).click();
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByLabel('Elektron pochta')).toHaveValue(taken.email);
    });

    test('a registered but unconfirmed email offers a new code', async ({ page }) => {
      const waiting = await createUser(`waiting-${size.name}`, { confirmed: false });
      const signups = await mockSignUp(page);
      const resends = await mockResend(page);
      await mockMx(page);
      await page.goto('/register');
      await fillRegister(page, { ...newUser('dup'), email: waiting.email });
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();
      const notice = page.getByTestId('email-exists');
      await expect(notice).toContainText('Bu email roʻyxatdan oʻtgan, lekin tasdiqlanmagan.');
      expect(signups).toHaveLength(0);
      await notice.getByRole('button', { name: 'Yangi kod yuborish' }).click();
      await expect(page.getByTestId('sent-to')).toHaveText(waiting.email);
      await expect(page.getByTestId('code-input').locator('input')).toHaveCount(6);
      expect(resends[0].body).toMatchObject({ type: 'signup', email: waiting.email });
    });

    test('saved universities are stored in the database', async ({ browser }) => {
      const user = await signUp(`fav-${size.name}`);
      const context = await browser.newContext({
        viewport: size.viewport,
        storageState: storageState(user.session),
      });
      const page = await context.newPage();
      await page.goto('/university/mit');
      await page
        .getByRole('button', { name: /^Saqlash:/ })
        .first()
        .click();
      await expect(page.getByRole('button', { name: /^Saqlangan:/ }).first()).toBeVisible();

      await expect
        .poll(async () => {
          const { data } = await user.client.from('favorites').select('university_id');
          return data?.map((r) => r.university_id);
        })
        .toEqual(['mit']);

      // Still there after a reload and listed on the profile.
      await page.goto('/profile');
      await expect(page.locator('main a[href="/university/mit"]').first()).toBeVisible();
      await page.goto('/favorites');
      await expect(page.locator('main a[href="/university/mit"]').first()).toBeVisible();
      await context.close();
    });

    test('profile: change name, then delete the account', async ({ browser }) => {
      const user = await signUp(`profile-${size.name}`);
      const context = await browser.newContext({
        viewport: size.viewport,
        storageState: storageState(user.session),
      });
      const page = await context.newPage();
      await page.goto('/profile');
      await page.getByLabel('Ismingiz').fill('Yangi Ism');
      await page.getByRole('button', { name: 'Saqlash', exact: true }).click();
      await expect(page.getByRole('status')).toContainText('Oʻzgarishlar saqlandi.');
      await expect(page.getByRole('heading', { name: 'Yangi Ism' })).toBeVisible();
      await expect
        .poll(async () => {
          const { data } = await user.client
            .from('profiles')
            .select('full_name')
            .eq('id', user.id)
            .single();
          return data?.full_name;
        })
        .toBe('Yangi Ism');

      await page.getByRole('button', { name: 'Hisobni oʻchirish' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Bekor qilish' }).click();
      await expect(dialog).toBeHidden();
      await page.getByRole('button', { name: 'Hisobni oʻchirish' }).click();
      await dialog.getByRole('button', { name: 'Ha, oʻchirish' }).click();
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole('status')).toContainText('Hisobingiz va barcha');
      await expect(signIn(user)).rejects.toMatchObject({ code: 'invalid_credentials' });
      await context.close();
    });
  });
}

test('language and theme are saved to the profile', async ({ browser }) => {
  const user = await signUp('prefs');
  const context = await browser.newContext({
    viewport: { width: 1280, height: 860 },
    storageState: storageState(user.session),
  });
  const page = await context.newPage();
  await page.goto('/profile');
  await page.getByRole('button', { name: 'en', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Change password' })).toBeVisible();
  await page.getByRole('button', { name: 'Switch to night mode' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);

  await expect
    .poll(async () => {
      const { data } = await user.client
        .from('profiles')
        .select('preferred_language, theme')
        .eq('id', user.id)
        .single();
      return data;
    })
    .toEqual({ preferred_language: 'en', theme: 'dark' });
  await context.close();

  // A new device (empty browser) gets the same language and theme after login.
  const fresh = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page2 = await fresh.newPage();
  await page2.goto('/login');
  await login(page2, user);
  await expect(page2.getByRole('heading', { name: /Find|universit/i }).first()).toBeVisible();
  await expect(page2.locator('html')).toHaveClass(/dark/);
  await expect(page2.getByRole('button', { name: 'en', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await fresh.close();
});

test('saved search and checker results appear on the profile', async ({ browser }) => {
  const user = await signUp('lists');
  const context = await browser.newContext({
    viewport: { width: 1280, height: 860 },
    storageState: storageState(user.session),
  });
  const page = await context.newPage();
  await page.goto('/search?q=dasturchi');
  await page.getByRole('button', { name: 'Qidiruvni saqlash' }).click();
  await expect(page.getByRole('button', { name: 'Saqlangan' })).toBeDisabled();

  await page.goto('/checker');
  await page.getByLabel('1-fan').selectOption('Matematika');
  await page.getByLabel('2-fan').selectOption('Fizika');
  await page.getByRole('spinbutton').fill('150');
  await expect(page.getByRole('button', { name: /Imkoniyat yuqori/ })).toBeVisible();
  await expect
    .poll(async () => (await user.client.from('admission_checks').select('score')).data, {
      timeout: 10_000,
    })
    .toEqual([{ score: 150 }]);

  await page.goto('/profile');
  await expect(page.getByRole('link', { name: 'dasturchi' })).toBeVisible();
  await expect(page.getByRole('link', { name: /150/ })).toBeVisible();
  await context.close();
});

test.describe('pages for signed-in users', () => {
  test.use({ storageState: path.join(AUTH_DIR, 'light.json') });

  test('checker lists directions for the chosen subjects', async ({ page }) => {
    await page.goto('/checker');
    await page.getByLabel('1-fan').selectOption('Matematika');
    await page.getByLabel('2-fan').selectOption('Fizika');
    await page.getByRole('spinbutton').fill('150');
    await expect(page.getByRole('button', { name: /Imkoniyat yuqori/ })).toBeVisible();
    await expect(page.locator('main li').first()).toBeVisible();
    await expect(page).toHaveURL(/s1=Matematika.*s2=Fizika.*score=150/);
  });

  test('every direction shows how to get in', async ({ page }) => {
    await page.goto('/university/tuit?tab=programs');
    await page.getByRole('button', { name: 'Qanday kiriladi' }).first().click();
    await expect(page.getByText('Jami eng yuqori ball')).toBeVisible();
    await expect(page.getByText('Kontrakt boʻyicha oʻtish ballari')).toBeVisible();
  });

  test('search cards show subjects and passing score', async ({ page }) => {
    await page.goto('/search?q=dasturchi');
    await expect(page.getByText(/ \+ .*kontrakt .* dan/).first()).toBeVisible();
  });
});
