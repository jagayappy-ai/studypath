/**
 * Stand-ins for the Supabase Auth calls that send email. The tests check the
 * pages without sending real messages (the project allows only a few emails
 * an hour). Links from emails are tested with tokens made by the server key.
 */
import type { Page } from '@playwright/test';

export interface SentRequest {
  url: string;
  body: Record<string, unknown>;
}

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

/** Records the request and answers like Supabase does without sending anything. */
async function mock(page: Page, path: string, reply: (body: Record<string, unknown>) => unknown) {
  const sent: SentRequest[] = [];
  await page.route(`**/auth/v1/${path}*`, async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') return route.fallback();
    const body = (request.postDataJSON() ?? {}) as Record<string, unknown>;
    sent.push({ url: request.url(), body });
    await route.fulfill(json(reply(body)));
  });
  return sent;
}

/** Sign-up with email confirmation on: a user, no session. */
export const mockSignUp = (page: Page) =>
  mock(page, 'signup', (body) => {
    const now = new Date().toISOString();
    return {
      id: '00000000-0000-4000-8000-00000000e2e0',
      aud: 'authenticated',
      role: 'authenticated',
      email: body.email,
      phone: '',
      confirmation_sent_at: now,
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: body.data ?? {},
      identities: [
        {
          id: '00000000-0000-4000-8000-00000000e2e0',
          identity_id: '00000000-0000-4000-8000-00000000e2e1',
          user_id: '00000000-0000-4000-8000-00000000e2e0',
          provider: 'email',
          identity_data: { email: body.email },
          created_at: now,
          updated_at: now,
        },
      ],
      created_at: now,
      updated_at: now,
    };
  });

export const mockResend = (page: Page) => mock(page, 'resend', () => ({}));

export const mockRecover = (page: Page) => mock(page, 'recover', () => ({}));

/**
 * Saving a new password: the request still goes to Supabase with the real
 * session, but as a read of the user, so the password and the "password
 * changed" email are left alone.
 */
export async function mockPasswordUpdate(page: Page) {
  const sent: SentRequest[] = [];
  await page.route('**/auth/v1/user*', async (route) => {
    const request = route.request();
    if (request.method() !== 'PUT') return route.fallback();
    sent.push({ url: request.url(), body: request.postDataJSON() ?? {} });
    const response = await route.fetch({ method: 'GET', postData: undefined });
    await route.fulfill({ response });
  });
  return sent;
}

/** Makes the 60-second wait before resending end now. */
export async function endCooldown(page: Page, key: string) {
  await page.evaluate(
    (k) => sessionStorage.setItem(`studypath.sent.${k}`, String(Date.now() - 61_000)),
    key,
  );
}

/** Answers the mail-server (MX) lookup made before sign-up. */
export async function mockMx(page: Page, hasMail = true) {
  await page.route('https://cloudflare-dns.com/dns-query*', (route) =>
    route.fulfill(
      json({
        Status: 0,
        Answer: hasMail ? [{ name: 'x', type: 15, TTL: 300, data: '10 mx.example.net.' }] : [],
      }),
    ),
  );
}

/** Types a code the way a person does, box by box. */
export async function typeCode(page: Page, code: string) {
  await page.getByTestId('code-input').locator('input').first().click();
  await page.keyboard.type(code, { delay: 30 });
}
