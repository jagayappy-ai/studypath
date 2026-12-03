import { expect, test, type Page } from '@playwright/test';

// The site runs without VITE_API_BASE_URL here, so the built-in demo adapter
// answers every auth call (accounts live in memory for one page load).
const DEMO = { email: 'demo@studypath.uz', password: 'Demo2026' };

const SIZES = [
  { name: 'phone', viewport: { width: 375, height: 812 } },
  { name: 'desktop', viewport: { width: 1280, height: 860 } },
];

async function openAccountMenu(page: Page) {
  await page.getByRole('button', { name: /^Hisob:/ }).click();
  await expect(page.getByRole('menu')).toBeVisible();
}

for (const size of SIZES) {
  test.describe(`auth on ${size.name}`, () => {
    test.use({ viewport: size.viewport });

    test('register: validation, strength meter, sign-up and logout', async ({ page }) => {
      await page.goto('/register');
      await expect(page.getByRole('heading', { name: 'Hisob yaratish' })).toBeVisible();

      await page.getByRole('button', { name: 'Hisob yaratish' }).click();
      await expect(page.getByText('Ismingizni yozing.')).toBeVisible();
      await expect(page.getByText('Elektron pochtani yozing.')).toBeVisible();
      await expect(page.getByText('Davom etish uchun shartlarga rozilik bering.')).toBeVisible();

      await page.getByLabel('Ismingiz').fill('Dilnoza Karimova');
      await page.getByLabel('Elektron pochta').fill('dilnoza@');
      await page.getByLabel('Parol', { exact: true }).fill('abcdefgh');
      await page.getByLabel('Parolni takrorlang').fill('abcdefgx');
      await page.getByLabel('Ismingiz').click();
      await expect(page.getByText(/Elektron pochta notoʻgʻri/)).toBeVisible();
      await expect(
        page.getByText('Parolda kamida bitta harf va bitta raqam boʻlsin.'),
      ).toBeVisible();
      await expect(page.getByText('Parollar bir xil emas.')).toBeVisible();
      await expect(page.getByText('Zaif')).toBeVisible();

      await page.getByLabel('Elektron pochta').fill('dilnoza@example.com');
      await page.getByLabel('Parol', { exact: true }).fill('Samarqand2026!');
      await page.getByLabel('Parolni takrorlang').fill('Samarqand2026!');
      await expect(page.getByText('Kuchli')).toBeVisible();
      await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();

      const submit = page.getByRole('button', { name: /Hisob yaratish|Yaratilmoqda/ });
      await submit.click();
      await expect(page.getByRole('button', { name: 'Yaratilmoqda…' })).toBeDisabled();

      await expect(page).toHaveURL(/\/profile$/);
      await expect(page.getByRole('heading', { name: 'Dilnoza Karimova' })).toBeVisible();

      await openAccountMenu(page);
      await page.getByRole('menuitem', { name: 'Chiqish' }).click();
      await expect(page.getByRole('link', { name: 'Kirish' }).first()).toBeVisible();
    });

    test('register: an email that is already used', async ({ page }) => {
      await page.goto('/register');
      await page.getByLabel('Ismingiz').fill('Demo');
      await page.getByLabel('Elektron pochta').fill(DEMO.email);
      await page.getByLabel('Parol', { exact: true }).fill('Another2026');
      await page.getByLabel('Parolni takrorlang').fill('Another2026');
      await page.getByRole('checkbox', { name: /Foydalanish shartlari/ }).check();
      await page.getByRole('button', { name: 'Hisob yaratish' }).click();
      await expect(page.getByRole('alert')).toContainText(
        'Bu elektron pochta bilan hisob allaqachon bor.',
      );
    });

    test('login: protected page, wrong password, then back to the page', async ({ page }) => {
      await page.goto('/profile');
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole('heading', { name: 'Xush kelibsiz' })).toBeVisible();

      await page.getByLabel('Elektron pochta').fill(DEMO.email);
      await page.getByLabel('Parol', { exact: true }).fill('wrong-password1');
      await page.getByRole('button', { name: 'Kirish', exact: true }).click();
      await expect(page.getByRole('alert')).toContainText('Elektron pochta yoki parol notoʻgʻri');

      await page.getByRole('button', { name: 'Parolni koʻrsatish' }).click();
      await expect(page.getByLabel('Parol', { exact: true })).toHaveAttribute('type', 'text');

      await page.getByLabel('Parol', { exact: true }).fill(DEMO.password);
      await page.getByRole('button', { name: 'Kirish', exact: true }).click();
      await expect(page).toHaveURL(/\/profile$/);
      await expect(page.getByText(DEMO.email).first()).toBeVisible();
    });

    test('guest lists are kept and synced after login', async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem('studypath.favorites', JSON.stringify(['mit', 'tuit']));
        localStorage.setItem('studypath.compare', JSON.stringify(['mit']));
      });
      await page.goto('/login');
      await page.getByRole('button', { name: /Sinov hisobi bilan/ }).click();
      await page.getByRole('button', { name: 'Kirish', exact: true }).click();
      await expect(page).toHaveURL(/\/profile$/);
      const saved = page.locator('aside').getByRole('link', { name: /Saqlanganlar/ });
      await expect(saved).toContainText('2');
      await expect(page.locator('aside').getByRole('link', { name: /Solishtirish/ })).toContainText(
        '1',
      );
    });

    test('forgot and reset password', async ({ page }) => {
      await page.goto('/login');
      await page.getByRole('link', { name: 'Parolni unutdingizmi?' }).click();
      await expect(page).toHaveURL(/\/forgot-password$/);
      await page.getByRole('button', { name: 'Havolani yuborish' }).click();
      await expect(page.getByText('Elektron pochtani yozing.')).toBeVisible();
      await page.getByLabel('Elektron pochta').fill(DEMO.email);
      await page.getByRole('button', { name: 'Havolani yuborish' }).click();
      await expect(page.getByRole('heading', { name: 'Pochtangizni tekshiring' })).toBeVisible();

      await page.getByRole('link', { name: 'Parolni yangilash havolasini ochish' }).click();
      await expect(page).toHaveURL(/\/reset-password\?token=/);
      await page.getByLabel('Yangi parol').fill('Buxoro2027');
      await page.getByLabel('Parolni takrorlang').fill('Buxoro2027');
      await page.getByRole('button', { name: 'Parolni saqlash' }).click();
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole('status')).toContainText('Parol yangilandi');

      await page.getByLabel('Elektron pochta').fill(DEMO.email);
      await page.getByLabel('Parol', { exact: true }).fill('Buxoro2027');
      await page.getByRole('button', { name: 'Kirish', exact: true }).click();
      await expect(page).toHaveURL(/\/profile$/);
    });

    test('reset link without a token', async ({ page }) => {
      await page.goto('/reset-password');
      await expect(page.getByRole('alert')).toContainText('Havola eskirgan yoki notoʻgʻri.');
    });

    test('pages switch language and keep the form', async ({ page }) => {
      await page.goto('/login');
      await page.getByRole('button', { name: 'en', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
      await page.getByRole('button', { name: 'Log in', exact: true }).click();
      await expect(page.getByText('Enter your email.')).toBeVisible();
      await page.getByRole('button', { name: 'ru', exact: true }).click();
      await expect(page.getByText('Укажите электронную почту.')).toBeVisible();
    });
  });
}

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
