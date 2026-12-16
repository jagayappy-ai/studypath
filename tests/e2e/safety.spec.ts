import { expect, test } from '@playwright/test';
import { AUTH_DIR, newClient, serverClient, signUp, storageState } from './support/accounts';

/** Scam check, countdown plan, full cost, achievement translator, next steps, women's filter, mentors, buddies, weekly tasks. */
test.use({ storageState: `${AUTH_DIR}/light.json` });
const tag = Date.now().toString(36);

test('scam check: red flags raise the risk; reported agencies show only after review', async ({
  page,
}) => {
  const user = await signUp('scam');
  const name = `Test Agency ${tag}`;
  const ins = await user.client
    .from('reported_agencies')
    .insert({ name, reason: 'Asked for 2000 dollars upfront and disappeared.' })
    .select('id, status')
    .single();
  expect(ins.data?.status).toBe('pending');
  const hidden = await newClient().rpc('find_reported_agencies', { p_query: name });
  expect(hidden.data ?? []).toHaveLength(0);

  await page.goto('/tools/scam');
  const risk = page.getByTestId('scam-risk');
  await expect(risk).toHaveAttribute('data-risk', 'low');
  await page.getByLabel('Natijadan oldin katta pul soʻrashyapti').check();
  await expect(risk).toHaveAttribute('data-risk', 'medium');
  await page.getByLabel('"100% grant kafolati" deyishyapti').check();
  await expect(risk).toHaveAttribute('data-risk', 'high');

  await serverClient()
    .from('reported_agencies')
    .update({ status: 'approved' })
    .eq('id', ins.data!.id);
  await page.getByLabel('Agentlik nomi yoki taklif').fill(name);
  await expect(page.getByTestId('reported-match')).toContainText(name);
});

test('countdown plan: this month view and saved checkboxes', async ({ page }) => {
  const user = await signUp('plan');
  const context = await page
    .context()
    .browser()!
    .newContext({ storageState: storageState(user.session) });
  const p = await context.newPage();
  await p.goto('/tools/plan');
  const next = new Date();
  next.setMonth(next.getMonth() + 10);
  await p
    .getByLabel('Qabul oyi')
    .fill(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`);
  await p.getByRole('button', { name: 'Profilga saqlash' }).click();
  await expect(p.getByText('Reja saqlandi')).toBeVisible();
  const thisMonth = p.getByTestId('this-month');
  const box = thisMonth.getByRole('checkbox').first();
  await expect(box).toBeVisible();
  const saved = p.waitForResponse(
    (r) => r.url().includes('countdown_plans') && r.request().method() === 'POST',
  );
  await box.check();
  await saved;
  await p.reload();
  await expect(p.getByTestId('this-month').getByRole('checkbox').first()).toBeChecked();
  await context.close();
});

test('full cost in soʻm from admin-entered amounts with sources', async ({ page }) => {
  const db = serverClient();
  const rows = await db
    .from('cost_items')
    .insert([
      {
        university_id: 'mit',
        kind: 'application',
        stage: 'before',
        amount: 75,
        currency: 'USD',
        per: 'once',
        grant_covers: false,
        source_url: 'https://example.org/test',
      },
      {
        university_id: 'mit',
        kind: 'tuition',
        stage: 'after',
        amount: 60000,
        currency: 'USD',
        per: 'year',
        grant_covers: true,
        source_url: 'https://example.org/test',
      },
    ])
    .select('id');
  try {
    await page.goto('/university/mit?tab=costs');
    const cost = page.getByTestId('full-cost');
    await expect(cost).toContainText('Toʻliq xarajat');
    await expect(cost).toContainText('Ariza toʻlovi');
    await expect(cost).toContainText('soʻm');
    await expect(cost).toContainText('grant qoplaydi');
  } finally {
    await db
      .from('cost_items')
      .delete()
      .in(
        'id',
        (rows.data ?? []).map((r) => r.id),
      );
  }
});

test('achievement translator builds an English line and saves it', async ({ page }) => {
  await page.goto('/tools/achievement');
  await page.getByLabel('Yutuq (oʻzbekcha)').fill('matematika fan olimpiadasi');
  await page.getByLabel('Bosqich').selectOption('national');
  await page.getByLabel('Oʻrin').fill('1');
  await page.getByLabel('Ishtirokchilar soni').fill('350');
  await expect(page.getByTestId('ach-line')).toHaveValue(
    /^1st Place, National Mathematics .*Olympiad \(Uzbekistan\).*out of 350 participants/,
  );
  await expect(page.getByTestId('ach-note')).toContainText('among 350 participants');
  await page.getByRole('button', { name: 'Yutuqlarimga saqlash' }).click();
  await expect(page.getByText('Yutuqlarga saqlandi')).toBeVisible();
});

test('after a rejection: next steps, plan and the scholarships filter', async ({ page }) => {
  await page.goto('/university/mit');
  await page.getByRole('link', { name: 'Rad javobi oldingizmi?' }).click();
  await expect(page).toHaveURL(/\/tools\/next\?university=mit/);
  await expect(page.getByTestId('improvement-plan')).toBeVisible();
  await page.goto('/scholarships');
  await page.getByRole('button', { name: 'Qizlar uchun grantlar' }).click();
  await expect(page).toHaveURL(/women=1/);
});

test('girls info on the university page links to the parent guide', async ({ page }) => {
  await page.goto('/university/mit');
  const box = page.getByTestId('girls-info');
  await expect(box).toContainText('Yotoqxona');
  await box.getByRole('link', { name: 'Ota-onaga xat' }).click();
  await expect(page).toHaveURL(/\/parents\/mit$/);
});

test('mentors: approved only, Telegram hidden until the request is accepted', async ({
  browser,
}) => {
  const mentor = await signUp('mentor');
  const student = await signUp('student');
  const ctx = await browser.newContext({ storageState: storageState(mentor.session) });
  const page = await ctx.newPage();
  await page.goto('/mentors');
  await page.getByLabel('Ismingiz').fill('Jasur');
  await page.getByLabel('Davlat kodi').fill('KR');
  await page.getByLabel('Universitet', { exact: true }).fill('Seoul National University');
  await page.getByLabel('Telegram', { exact: true }).fill(`@mentor_${tag}`);
  await page.getByLabel('Men 16 yoshdan kattaman').check();
  await page.getByRole('button', { name: 'Arizani yuborish' }).click();
  await expect(page.getByText('Arizangiz koʻrib chiqilmoqda.')).toBeVisible();

  const { data: m } = await serverClient()
    .from('mentors')
    .update({ status: 'approved' })
    .eq('user_id', mentor.id)
    .select('id')
    .single();
  const list = await newClient().rpc('mentor_list');
  const row = list.data?.find((x) => x.id === m!.id);
  expect(row).toBeTruthy();
  expect(JSON.stringify(row)).not.toContain('mentor_');

  // Under 16 is refused.
  const young = await student.client
    .from('mentor_requests')
    .insert({ mentor_id: m!.id, message: 'Salom, maslahat kerak edi.', over16: false });
  expect(young.error).not.toBeNull();
  await student.client
    .from('mentor_requests')
    .insert({ mentor_id: m!.id, message: 'Salom, maslahat kerak edi.', over16: true });
  let mine = await student.client.rpc('my_mentor_requests');
  expect(mine.data?.[0].telegram).toBeNull();

  await page.reload();
  await page.getByRole('button', { name: 'Qabul qilish' }).click();
  await expect(page.getByText('Qabul qilindi').first()).toBeVisible();
  mine = await student.client.rpc('my_mentor_requests');
  expect(mine.data?.[0].telegram).toBe(`@mentor_${tag}`);
  await ctx.close();
});

test('study buddies: contacts only after both agree, shared checklist, leave', async () => {
  const a = await signUp('buddy-a');
  const b = await signUp('buddy-b');
  const region = `Test ${tag}`;
  for (const [u, name] of [
    [a, 'Aziz'],
    [b, 'Bekzod'],
  ] as const)
    expect(
      (
        await u.client.from('buddy_profiles').insert({
          first_name: name,
          region,
          contact: `@${name.toLowerCase()}_${tag}`,
          over16: true,
        })
      ).error,
    ).toBeNull();
  const pair = await a.client.rpc('find_buddy');
  expect(pair.data).toBeTruthy();
  let seen = await b.client.rpc('my_buddy');
  expect(seen.data?.[0].first_name).toBe('Aziz');
  expect(seen.data?.[0].contact).toBeNull();
  await a.client.rpc('buddy_agree', { p_pair: pair.data! });
  expect((await b.client.rpc('my_buddy')).data?.[0].contact).toBeNull();
  await b.client.rpc('buddy_agree', { p_pair: pair.data! });
  seen = await b.client.rpc('my_buddy');
  expect(seen.data?.[0].contact).toBe(`@aziz_${tag}`);
  await a.client.from('buddy_tasks').insert({ pair_id: pair.data!, text: 'IELTS mock test' });
  expect((await b.client.from('buddy_tasks').select('text')).data?.[0].text).toBe(
    'IELTS mock test',
  );
  await b.client.rpc('buddy_leave', { p_pair: pair.data! });
  expect((await a.client.rpc('my_buddy')).data ?? []).toHaveLength(0);
});

test('weekly tasks show progress and a level on the profile', async ({ page }) => {
  await page.goto('/profile');
  const box = page.getByTestId('weekly-tasks');
  await expect(box).toContainText('Haftalik vazifalar');
  await expect(box).toContainText('-daraja');
});
