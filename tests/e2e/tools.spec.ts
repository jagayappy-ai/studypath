import { expect, test } from '@playwright/test';
import { AUTH_DIR, newClient, serverClient, signUp, storageState } from './support/accounts';

/** Student tools: parent letter, community check, stories, grades, interview, story finder, ambassadors. */
test.use({ storageState: `${AUTH_DIR}/light.json` });

test('grade converter shows approximate US and German grades', async ({ page }) => {
  await page.goto('/tools/grades');
  await page.getByLabel('Baholaringiz yoki oʻrtacha bahoingiz').fill('5 4');
  const results = page.getByTestId('grade-results');
  await expect(results).toContainText('4.50');
  await expect(results).toContainText('3.50');
  await expect(results).toContainText('1.8');
  await page.getByRole('button', { name: 'Yutuqlarimga saqlash' }).click();
  await expect(page.getByText('Yutuqlarga saqlandi')).toBeVisible();
});

test('parent guide: sections with sources, costs in soʻm, share actions', async ({ page }) => {
  await page.goto('/university/mit');
  await page.getByTestId('parent-letter-link').click();
  await expect(page).toHaveURL(/\/parents\/mit$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'ota-onalar uchun toʻliq maʼlumot',
  );
  const guide = page.getByTestId('parent-letter');
  for (const key of ['about', 'study', 'housing', 'safety', 'health', 'money', 'visa']) {
    const section = guide.locator(`section[data-section="${key}"]`);
    await expect(section).toBeVisible();
    await expect(section.getByRole('link', { name: 'Manba' })).toHaveAttribute('href', /^https:\/\//);
  }
  await expect(guide.locator('section[data-section="money"]')).toContainText('soʻm');
  // Sections without verified data are hidden.
  await expect(guide.locator('section[data-section="family"]')).toHaveCount(0);
  await expect(page.getByTestId('guide-footer')).toContainText('StudyPath rasmiy manbalar asosida tayyorladi');
  await expect(page.getByRole('link', { name: 'Telegram' })).toHaveAttribute('href', /t\.me\/share/);
  await expect(page.getByRole('button', { name: 'PDF' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Havolani nusxalash' })).toBeVisible();
});

test('guests can open the parent guide, in every language', async ({ browser }) => {
  const page = await browser.newPage({ storageState: { cookies: [], origins: [] } });
  for (const [id, lang, text] of [
    ['harvard', 'ru', 'полная информация для родителей'],
    ['oxford', 'en', 'a complete guide for parents'],
  ] as const) {
    await page.addInitScript((l) => localStorage.setItem('studypath.lang', l), lang);
    await page.goto(`/parents/${id}`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(text);
    await expect(page.locator('section[data-section="attractions"]')).toBeVisible();
  }
  await page.close();
});

test('community check: confirm counts at once, a change waits for review', async ({ page }) => {
  await page.goto('/university/mit?tab=admission');
  const box = page.getByTestId('fact-check');
  await box.getByRole('button', { name: 'Tasdiqlayman' }).click();
  await expect(box).toContainText('Oxirgi tasdiqlangan: 0 kun oldin');
  await box.getByRole('button', { name: 'Oʻzgardi' }).click();
  await box.getByLabel('Yangi qiymat').fill('IELTS 7.5');
  await box.getByLabel('Manba (havola)').fill('https://mitadmissions.org');
  await box.getByRole('button', { name: 'Yuborish' }).click();
  await expect(page.getByText('admin tekshiruviga yuborildi')).toBeVisible();
});

test('fee waiver letter is drafted in English and editable', async ({ page }) => {
  await page.goto('/university/mit');
  const box = page.getByTestId('fee-waiver');
  await box.locator('summary').click();
  await box.getByLabel('Toʻliq ismingiz (lotin)').fill('Aziza Karimova');
  await box.getByRole('button', { name: 'Xatni tayyorlash' }).click();
  const letter = box.getByLabel('Xat matni');
  await expect(letter).toHaveValue(/Dear Admissions Office/);
  await expect(letter).toHaveValue(/Aziza Karimova/);
  await expect(letter).toBeEditable();
});

test('admission stories: private until approved, then shown as similar students', async ({ browser }) => {
  const user = await signUp('stories');
  const ins = await user.client
    .from('admission_stories')
    .insert({
      country_code: 'US',
      university_id: 'mit',
      university_name: 'MIT',
      year: 2026,
      ielts: 7.5,
      result: 'admitted',
      advice: 'Start early.',
      consent: true,
    })
    .select('id, status')
    .single();
  expect(ins.error).toBeNull();
  expect(ins.data?.status).toBe('pending');
  const anon = newClient();
  const before = await anon.rpc('published_stories', { p_university: 'mit' });
  expect(before.data?.some((s) => s.id === ins.data!.id)).toBe(false);
  // Without consent the database refuses it.
  const noConsent = await user.client.from('admission_stories').insert({
    country_code: 'US',
    university_name: 'MIT',
    year: 2026,
    result: 'admitted',
    consent: false,
  });
  expect(noConsent.error).not.toBeNull();

  await serverClient().from('admission_stories').update({ status: 'approved' }).eq('id', ins.data!.id);
  // This user has no scores of their own, so every published story counts.
  const context = await browser.newContext({ storageState: storageState(user.session) });
  const page = await context.newPage();
  await page.goto('/university/mit');
  await expect(page.getByTestId('similar-stories')).toContainText('Sizga oʻxshash');
  await context.close();
});

test('interview practice saves an answer to history', async ({ page }) => {
  await page.goto('/tools/interview');
  await page.getByRole('tab', { name: 'Chevening' }).click();
  await expect(page.getByTestId('interview-question')).toBeVisible();
  await page.getByLabel('Javobingiz').fill('I want to study public policy in the UK.');
  await page.getByLabel('Aniq misol keltirdim').check();
  await page.getByRole('button', { name: 'Javobni saqlash' }).click();
  await expect(page.getByText('I want to study public policy in the UK.')).toBeVisible();
});

test('story finder suggests a theme and outline, never an essay', async ({ page }) => {
  await page.goto('/tools/story');
  const first = page.getByRole('textbox').first();
  await first.fill(
    'Otam kasal boʻlib qolganda men oʻn besh yoshda edim va oilamiz doʻkonini bir yil davomida oʻzim yuritdim, kechqurun esa darsga tayyorlandim',
  );
  await page.getByRole('button', { name: 'Mavzularni koʻrish' }).click();
  const themes = page.getByTestId('story-themes');
  await expect(themes).toContainText('Qiyinchilikni yengish');
  await expect(themes).toContainText('Reja');
  await expect(themes).toContainText('inshoni siz uchun yozmaydi');
  await page.getByRole('button', { name: 'Javoblarni saqlash' }).click();
  await expect(page.getByText('Javoblar saqlandi')).toBeVisible();
});

test('ambassadors: apply, hidden until approved, then listed by first name', async ({ browser }) => {
  const user = await signUp('ambassador');
  const context = await browser.newContext({ storageState: storageState(user.session) });
  const page = await context.newPage();
  await page.goto('/ambassadors');
  await page.getByLabel('Ismingiz').fill('Dilnoza Rahimova');
  await page.getByLabel('Viloyat').selectOption('Fargʻona viloyati');
  await page.getByLabel('Tuman yoki shahar').fill('Rishton tumani');
  await page.getByLabel('Telegram yoki telefon').fill('@dilnoza');
  await page.getByLabel('Nega elchi boʻlmoqchisiz?').fill('Maktab oʻquvchilariga yordam bermoqchiman.');
  await page.getByRole('button', { name: 'Arizani yuborish' }).click();
  await expect(page.getByText('Arizangiz koʻrib chiqilmoqda.')).toBeVisible();

  const anon = newClient();
  const hidden = await anon.rpc('ambassador_list');
  expect(hidden.data?.some((a) => a.district === 'Rishton tumani')).toBe(false);
  await serverClient()
    .from('ambassadors')
    .update({ status: 'approved', approved_at: new Date().toISOString() })
    .eq('user_id', user.id);
  await page.reload();
  await expect(page.getByTestId('ambassador-list')).toContainText('Dilnoza');
  await expect(page.getByTestId('ambassador-list')).not.toContainText('Rahimova');
  await expect(page.getByRole('button', { name: 'Sertifikat (PDF)' })).toBeVisible();
  await context.close();
});
