import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { AUTH_DIR } from './support/accounts';

const WIDTHS = [360, 375, 390, 414, 768, 1024, 1440];
const THEMES = ['light', 'dark'] as const;
const PAGES = [
  { name: 'home', path: '/' },
  { name: 'abroad', path: '/universities' },
  { name: 'uzbekistan', path: '/uzbekistan' },
  { name: 'search', path: '/search?q=kiberxavfsizlik' },
  { name: 'university-foreign', path: '/university/mit' },
  { name: 'university-local', path: '/university/tuit?tab=programs' },
  { name: 'compare', path: '/compare' },
  { name: 'about', path: '/about' },
  { name: 'university-branch', path: '/university/wiut?tab=admission' },
  { name: 'university-faculties', path: '/university/brown-university' },
  { name: 'admission-abroad', path: '/university/saint-petersburg-state-university?tab=admission' },
  { name: 'checker', path: '/checker?s1=Matematika&s2=Fizika&score=150' },
  { name: 'favorites', path: '/favorites' },
  { name: 'profile', path: '/profile' },
  { name: 'privacy', path: '/privacy' },
];

/** Pages for visitors who are not signed in. */
const PUBLIC_PAGES = [
  { name: 'welcome', path: '/welcome' },
  { name: 'login', path: '/login' },
  { name: 'register', path: '/register' },
  { name: 'terms-guest', path: '/terms' },
];

/** Collects console errors and failed page scripts. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  // Name the request when the server fails, so a failure is easy to trace.
  page.on('response', (res) => {
    if (res.status() >= 500) errors.push(`HTTP ${res.status()} ${res.url().split('?')[0]}`);
  });
  return errors;
}

async function checkPage(page: Page, name: string, theme: string, width: number) {
  await page.waitForLoadState('networkidle');
  await expect(page.locator('main')).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, 'page must not scroll sideways').toBeLessThanOrEqual(0);

  expect(await smallTargets(page), 'tap targets must be at least 44 px').toEqual([]);

  await page.screenshot({ path: `screenshots/${theme}-${width}-${name}.png`, fullPage: false });
}

/** Interactive elements smaller than 44 px (inline links inside text are allowed). */
async function smallTargets(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const nodes = document.querySelectorAll<HTMLElement>(
      'button, [role="button"], [role="tab"], [role="radio"], select, input:not([type="checkbox"]):not([type="radio"]), a',
    );
    for (const el of nodes) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || el.closest('[aria-hidden="true"]')) continue;
      if (el.classList.contains('sr-only')) continue;
      // Links inside running text follow the inline-link exception.
      if (el.tagName === 'A' && el.closest('p, li > span, td, dd') && style.display === 'inline')
        continue;
      if (r.width < 44 && r.height < 44) {
        out.push(
          `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`,
        );
      }
    }
    return out;
  });
}

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test.describe(`${width}px ${theme}`, () => {
      test.use({ viewport: { width, height: width < 768 ? 800 : 900 } });

      test.describe('signed in', () => {
        test.use({ storageState: path.join(AUTH_DIR, `${theme}.json`) });
        for (const p of PAGES) {
          test(p.name, async ({ page }) => {
            const errors = watchErrors(page);
            await page.goto(p.path);
            // Signed in, so the page opens instead of redirecting to /login.
            await expect.poll(() => new URL(page.url()).pathname).toBe(p.path.split('?')[0]);
            await checkPage(page, p.name, theme, width);
            expect(errors, 'no console errors').toEqual([]);
          });
        }
      });

      test.describe('guest', () => {
        test.beforeEach(async ({ page }) => {
          await page.addInitScript((t) => localStorage.setItem('studypath.theme', t), theme);
        });
        for (const p of PUBLIC_PAGES) {
          test(p.name, async ({ page }) => {
            const errors = watchErrors(page);
            await page.goto(p.path);
            await checkPage(page, p.name, theme, width);
            expect(errors, 'no console errors').toEqual([]);
          });
        }
      });
    });
  }
}

test.describe('signed in', () => {
  test.use({ storageState: path.join(AUTH_DIR, 'light.json') });

  test('mobile filters open as a bottom sheet', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/universities');
    await page
      .getByRole('button', { name: /filtr|фильтр|filter/i })
      .first()
      .click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    // The sheet slides up from the bottom edge and ends attached to it.
    await expect
      .poll(async () => {
        const box = await sheet.locator('> div').last().boundingBox();
        return box && Math.round(box.y + box.height);
      })
      .toBe(800);
  });

  test('search finds programmes at home and abroad', async ({ page }) => {
    for (const q of [
      'kiberxavfsizlik',
      'кибербезопасность',
      'cybersecurity',
      'dasturchi',
      'shifokor',
    ]) {
      await page.goto(`/search?q=${encodeURIComponent(q)}`);
      await expect(
        page.locator('#group-foreign ~ * li, section[aria-labelledby="group-foreign"] li').first(),
      ).toBeVisible();
      await expect(page.locator('section[aria-labelledby="group-local"] li').first()).toBeVisible();
    }
  });
});
