import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { AUTH_DIR } from './support/accounts';

/**
 * Header layout: the language switcher stays in one row, the same height as
 * the other buttons, and nothing in the header overlaps. Also the hero
 * heading keeps its final period next to the last word.
 */
const WIDTHS = [360, 768, 1024, 1280, 1366, 1440, 1536, 1760, 1920];
const LANGS = ['uz', 'ru', 'en'] as const;
const ADMIN = { email: process.env.ADMIN_EMAIL ?? '', password: process.env.ADMIN_PASSWORD ?? '' };

interface Box {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Visible controls in the header bar, with their boxes. */
async function headerBoxes(page: Page, header: string): Promise<Box[]> {
  return page.evaluate((sel) => {
    const bar = document.querySelector(sel)!;
    const out: Box[] = [];
    const items = bar.querySelectorAll(
      'a, button, input, [data-testid="language-pills"], [role="combobox"]',
    );
    for (const el of items) {
      if (el.closest('[data-testid="language-pills"]') && el.tagName === 'BUTTON') continue;
      if (el.closest('#admin-nav, [role="menu"], [role="dialog"]')) continue;
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (!r.width || !r.height || style.visibility === 'hidden') continue;
      // Skip elements nested inside another collected one (icons inside links).
      out.push({
        name: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30),
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
      });
    }
    return out.filter(
      (b, i) =>
        !out.some(
          (o, j) =>
            j !== i &&
            o.x <= b.x &&
            o.y <= b.y &&
            o.x + o.w >= b.x + b.w &&
            o.y + o.h >= b.y + b.h &&
            (o.w > b.w || o.h > b.h),
        ),
    );
  }, header);
}

async function checkHeader(page: Page, header: string, label: string) {
  const width = page.viewportSize()!.width;
  const pills = page.locator(`${header} [data-testid="language-pills"]`);
  const wantPills = width >= 1024;
  await expect(pills, `${label}: pills shown`).toBeVisible({ visible: wantPills });
  if (wantPills) {
    const buttons = await pills.getByRole('button').all();
    expect(buttons, `${label}: three pills`).toHaveLength(3);
    const boxes = await Promise.all(buttons.map((b) => b.boundingBox()));
    const names = await Promise.all(buttons.map((b) => b.getAttribute('aria-label')));
    expect(names, `${label}: order`).toEqual(['Oʻzbekcha', 'Русский', 'English']);
    for (const b of boxes) {
      expect(Math.round(b!.y), `${label}: one row`).toBe(Math.round(boxes[0]!.y));
      expect(Math.round(b!.height), `${label}: button height`).toBe(44);
    }
    expect(boxes[1]!.x, `${label}: left to right`).toBeGreaterThan(boxes[0]!.x);
    expect(boxes[2]!.x).toBeGreaterThan(boxes[1]!.x);
    expect(boxes[2]!.x + boxes[2]!.width, `${label}: inside the screen`).toBeLessThanOrEqual(width);
    // Wide screens show names, medium ones codes.
    const text = (await pills.innerText()).replace(/\s+/g, ' ');
    if (width >= 1920) expect(text, label).toContain('Русский');
    else expect(text, label).toContain('RU');
  } else if (width >= 640) {
    // Phones open the dropdown from the menu; wider screens show it in the bar.
    await expect(page.locator(`${header} button[aria-haspopup="menu"]`).first()).toBeVisible();
  }

  const boxes = await headerBoxes(page, header);
  for (const [i, a] of boxes.entries()) {
    expect(a.x + a.w, `${label}: ${a.name} inside the screen`).toBeLessThanOrEqual(width + 1);
    for (const b of boxes.slice(i + 1)) {
      const overlap =
        Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 &&
        Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
      expect(overlap, `${label}: "${a.name}" overlaps "${b.name}"`).toBe(false);
    }
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, `${label}: no sideways scroll`).toBeLessThanOrEqual(0);
}

async function checkHero(page: Page, label: string) {
  const ok = await page.evaluate(() => {
    const h1 = document.querySelector('main h1')!;
    const accent = h1.querySelector('.text-primary')!;
    const svg = accent.querySelector('svg')!;
    // The period (the text right after the accent) sits on the accent's last line.
    const period = accent.nextSibling!;
    const range = document.createRange();
    range.selectNodeContents(period);
    const p = range.getBoundingClientRect();
    const words = document.createRange();
    words.selectNodeContents(accent.firstChild!);
    const lines = [...words.getClientRects()];
    const last = lines[lines.length - 1];
    const a = accent.getBoundingClientRect();
    const u = svg.getBoundingClientRect();
    return {
      sameLine:
        period.textContent === '.' && Math.abs(p.top - last.top) < 4 && p.left >= last.right - 1,
      underline: u.left >= a.left - 1 && u.right <= a.right + 1 && u.top >= a.top,
    };
  });
  expect(ok.sameLine, `${label}: period stays with the last word`).toBe(true);
  expect(ok.underline, `${label}: underline under the words`).toBe(true);
}

for (const signedIn of [false, true]) {
  test.describe(signedIn ? 'header, signed in' : 'header, guest', () => {
    test.use({
      storageState: signedIn ? path.join(AUTH_DIR, 'light.json') : { cookies: [], origins: [] },
    });
    for (const lang of LANGS) {
      test(lang, async ({ page }) => {
        await page.addInitScript((l) => localStorage.setItem('studypath.lang', l), lang);
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto('/');
          await expect(page.locator('main h1')).toBeVisible();
          if (signedIn)
            await expect(
              page.getByRole('button', { name: /^(Hisob|Аккаунт|Account):/ }),
            ).toBeVisible();
          await checkHeader(page, 'header', `${lang} ${width}px`);
          await checkHero(page, `${lang} ${width}px`);
        }
      });
    }
  });
}

test('admin header', async ({ page }) => {
  test.skip(!ADMIN.email || !ADMIN.password, 'no admin account set');
  test.setTimeout(240_000);
  await page.goto('/login');
  await page.getByLabel(/Elektron pochta|Эл\. почта|Email/).fill(ADMIN.email);
  await page.getByLabel(/^(Parol|Пароль|Password)$/).fill(ADMIN.password);
  await page.locator('button[type=submit]').click();
  await expect(page.locator('[data-stat=universities]')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  for (const lang of LANGS) {
    await page.evaluate((l) => localStorage.setItem('studypath.lang', l), lang);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await expect(page.locator('[data-stat=universities]')).toBeVisible();
      await checkHeader(page, 'header', `admin ${lang} ${width}px`);
    }
  }
});
