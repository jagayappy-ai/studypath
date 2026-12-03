/**
 * Every sign-in call goes through this file. With VITE_API_BASE_URL set it
 * talks to the backend described in docs/API.md; without it a mock adapter
 * keeps demo accounts in memory, so the whole flow can be tried today.
 *
 * The access token is kept in a module variable only (never in storage).
 * The refresh token is expected in an httpOnly cookie set by the backend.
 */
import { ApiError, apiFetch, delay, hasBackend, setAuthHooks } from './apiClient';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface LoginInput {
  email: string;
  password: string;
  remember: boolean;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export type ListKind = 'favorites' | 'compare';

interface AuthAdapter {
  register(input: RegisterInput): Promise<{ user: User }>;
  login(input: LoginInput): Promise<{ user: User; accessToken: string }>;
  logout(): Promise<void>;
  refresh(): Promise<{ accessToken: string }>;
  me(): Promise<{ user: User }>;
  updateProfile(input: { name: string }): Promise<{ user: User }>;
  changePassword(input: { currentPassword: string; newPassword: string }): Promise<void>;
  forgotPassword(input: { email: string }): Promise<void>;
  resetPassword(input: { token: string; password: string }): Promise<void>;
  getList(kind: ListKind): Promise<{ ids: string[] }>;
  putList(kind: ListKind, ids: string[]): Promise<{ ids: string[] }>;
}

const json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
const noRetry = { noRetry: true };

const httpAdapter: AuthAdapter = {
  register: (input) => apiFetch('/auth/register', json(input), noRetry),
  login: (input) => apiFetch('/auth/login', json(input), noRetry),
  logout: () => apiFetch('/auth/logout', { method: 'POST' }, noRetry),
  refresh: () => apiFetch('/auth/refresh', { method: 'POST' }, noRetry),
  me: () => apiFetch('/auth/me'),
  updateProfile: (input) => apiFetch('/users/me', { method: 'PATCH', body: JSON.stringify(input) }),
  changePassword: (input) =>
    apiFetch('/users/me/password', { method: 'PUT', body: JSON.stringify(input) }),
  forgotPassword: (input) => apiFetch('/auth/forgot-password', json(input), noRetry),
  resetPassword: (input) => apiFetch('/auth/reset-password', json(input), noRetry),
  getList: (kind) => apiFetch(`/users/me/${kind}`),
  putList: (kind, ids) =>
    apiFetch(`/users/me/${kind}`, { method: 'PUT', body: JSON.stringify({ ids }) }),
};

/* ------------------------------------------------------------------ */
/* Mock adapter: demo accounts in memory, gone after a page reload.     */
/* ------------------------------------------------------------------ */

interface MockAccount {
  user: User;
  password: string;
  favorites: string[];
  compare: string[];
}

export const DEMO_ACCOUNT = { email: 'demo@studypath.uz', password: 'Demo2026' };

const accounts = new Map<string, MockAccount>([
  [
    DEMO_ACCOUNT.email,
    {
      user: { id: 'u-demo', name: 'Demo', email: DEMO_ACCOUNT.email, createdAt: '2026-01-01' },
      password: DEMO_ACCOUNT.password,
      favorites: [],
      compare: [],
    },
  ],
]);
/** Stands in for the httpOnly refresh cookie. */
let mockSession: string | null = null;
const resetTokens = new Map<string, string>();
let lastResetToken: string | null = null;

const latency = () => delay(450 + Math.random() * 300);
const randomId = () => Math.random().toString(36).slice(2, 12);
const fail = (status: number, code: ConstructorParameters<typeof ApiError>[1]) =>
  new ApiError(status, code);

function current(): MockAccount {
  const account = mockSession ? accounts.get(mockSession) : undefined;
  if (!account) throw fail(401, 'UNAUTHORIZED');
  return account;
}

const mockAdapter: AuthAdapter = {
  async register({ name, email, password }) {
    await latency();
    const key = email.trim().toLowerCase();
    if (accounts.has(key)) throw fail(409, 'EMAIL_TAKEN');
    const user: User = {
      id: `u-${randomId()}`,
      name: name.trim(),
      email: key,
      createdAt: new Date().toISOString(),
    };
    accounts.set(key, { user, password, favorites: [], compare: [] });
    return { user };
  },
  async login({ email, password }) {
    await latency();
    const key = email.trim().toLowerCase();
    const account = accounts.get(key);
    if (!account || account.password !== password) throw fail(401, 'INVALID_CREDENTIALS');
    mockSession = key;
    return { user: account.user, accessToken: `mock.${randomId()}` };
  },
  async logout() {
    await delay(150);
    mockSession = null;
  },
  async refresh() {
    await delay(100);
    current();
    return { accessToken: `mock.${randomId()}` };
  },
  async me() {
    await delay(100);
    return { user: current().user };
  },
  async updateProfile({ name }) {
    await latency();
    const account = current();
    account.user = { ...account.user, name: name.trim() };
    return { user: account.user };
  },
  async changePassword({ currentPassword, newPassword }) {
    await latency();
    const account = current();
    if (account.password !== currentPassword) throw fail(403, 'WRONG_PASSWORD');
    account.password = newPassword;
  },
  async forgotPassword({ email }) {
    await latency();
    // Same answer whether or not the address exists, like a real server.
    const key = email.trim().toLowerCase();
    if (accounts.has(key)) {
      lastResetToken = randomId() + randomId();
      resetTokens.set(lastResetToken, key);
    }
  },
  async resetPassword({ token, password }) {
    await latency();
    const key = resetTokens.get(token);
    const account = key ? accounts.get(key) : undefined;
    if (!account) throw fail(400, 'INVALID_TOKEN');
    account.password = password;
    resetTokens.delete(token);
  },
  async getList(kind) {
    await delay(120);
    return { ids: [...current()[kind]] };
  },
  async putList(kind, ids) {
    await delay(120);
    current()[kind] = [...ids];
    return { ids };
  },
};

/** True while no backend is configured and the demo accounts are used. */
export const isMockAuth = !hasBackend;

/** Mock only: the link a real server would have sent by email. */
export function mockResetLink(): string | null {
  return isMockAuth && lastResetToken ? `/reset-password?token=${lastResetToken}` : null;
}

const adapter: AuthAdapter = isMockAuth ? mockAdapter : httpAdapter;

/* ------------------------------------------------------------------ */
/* Session state shared with apiClient.                                 */
/* ------------------------------------------------------------------ */

let accessToken: string | null = null;
let expiredListener: () => void = () => {};

async function refreshToken(): Promise<boolean> {
  try {
    accessToken = (await adapter.refresh()).accessToken;
    return true;
  } catch {
    accessToken = null;
    return false;
  }
}

setAuthHooks({
  getToken: () => accessToken,
  refresh: refreshToken,
  onExpired: () => {
    accessToken = null;
    expiredListener();
  },
});

/** Lets the auth context react when the session ends on its own. */
export function onSessionExpired(listener: () => void): void {
  expiredListener = listener;
}

/** Restores a session from the refresh cookie, or resolves null for guests. */
export async function restoreSession(): Promise<User | null> {
  if (!(await refreshToken())) return null;
  try {
    return (await adapter.me()).user;
  } catch {
    accessToken = null;
    return null;
  }
}

export async function login(input: LoginInput): Promise<User> {
  const result = await adapter.login(input);
  accessToken = result.accessToken;
  return result.user;
}

export async function register(input: RegisterInput): Promise<User> {
  await adapter.register(input);
  // The contract returns no token on sign-up, so sign in right away.
  return login({ email: input.email, password: input.password, remember: true });
}

export async function logout(): Promise<void> {
  try {
    await adapter.logout();
  } finally {
    accessToken = null;
  }
}

export const updateProfile = (name: string) => adapter.updateProfile({ name }).then((r) => r.user);
export const changePassword = (currentPassword: string, newPassword: string) =>
  adapter.changePassword({ currentPassword, newPassword });
export const forgotPassword = (email: string) => adapter.forgotPassword({ email });
export const resetPassword = (token: string, password: string) =>
  adapter.resetPassword({ token, password });
export const getList = (kind: ListKind) => adapter.getList(kind).then((r) => r.ids);
export const putList = (kind: ListKind, ids: string[]) =>
  adapter.putList(kind, ids).then((r) => r.ids);
