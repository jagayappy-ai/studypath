/**
 * Thin HTTP client for the StudyPath backend.
 * Set VITE_API_BASE_URL in .env (see .env.example). While it is empty the
 * services keep using the bundled data and a mock sign-in (see authService).
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export const hasBackend = API_BASE_URL.length > 0;

/**
 * Error codes the UI understands. The backend sends them as
 * `{ "error": { "code": "...", "message": "..." } }` (see docs/API.md).
 * NETWORK means the server could not be reached at all.
 */
export type ApiErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_TAKEN'
  | 'INVALID_TOKEN'
  | 'WRONG_PASSWORD'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'UNAUTHORIZED'
  | 'NETWORK'
  | 'UNKNOWN';

const KNOWN = new Set<string>([
  'INVALID_CREDENTIALS',
  'EMAIL_TAKEN',
  'INVALID_TOKEN',
  'WRONG_PASSWORD',
  'VALIDATION_ERROR',
  'RATE_LIMITED',
  'UNAUTHORIZED',
]);

function codeFromStatus(status: number): ApiErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 409) return 'EMAIL_TAKEN';
  if (status === 422 || status === 400) return 'VALIDATION_ERROR';
  if (status === 429) return 'RATE_LIMITED';
  return 'UNKNOWN';
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  constructor(status: number, code: ApiErrorCode, message: string = code) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'ApiError';
  }
}

interface AuthHooks {
  /** Current access token (kept in memory only). */
  getToken: () => string | null;
  /** Asks for a new access token with the refresh cookie; resolves false if that fails. */
  refresh: () => Promise<boolean>;
  /** Called when the session cannot be renewed. */
  onExpired: () => void;
}

let hooks: AuthHooks = {
  getToken: () => null,
  refresh: async () => false,
  onExpired: () => {},
};

/** Connects the auth module to the client. */
export function setAuthHooks(next: AuthHooks): void {
  hooks = next;
}

/** Several requests failing at once share a single refresh call. */
let refreshing: Promise<boolean> | null = null;
function refreshOnce(): Promise<boolean> {
  refreshing ??= hooks.refresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function readError(response: Response): Promise<ApiError> {
  let code: ApiErrorCode = codeFromStatus(response.status);
  let message = response.statusText;
  try {
    const body = (await response.json()) as {
      error?: { code?: string; message?: string };
      code?: string;
      message?: string;
    };
    const raw = body.error?.code ?? body.code;
    if (raw && KNOWN.has(raw)) code = raw as ApiErrorCode;
    message = body.error?.message ?? body.message ?? message;
  } catch {
    /* no JSON body */
  }
  return new ApiError(response.status, code, message);
}

export interface ApiOptions {
  /** Skip the refresh-and-retry step (used by the auth endpoints themselves). */
  noRetry?: boolean;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  options: ApiOptions = {},
): Promise<T> {
  const send = () => {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    const token = hooks.getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    // The refresh token lives in an httpOnly cookie, so cookies must be sent.
    return fetch(`${API_BASE_URL}${path}`, { ...init, headers, credentials: 'include' });
  };

  let response: Response;
  try {
    response = await send();
    if (response.status === 401 && !options.noRetry && hooks.getToken()) {
      if (await refreshOnce()) response = await send();
      else {
        hooks.onExpired();
      }
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'NETWORK', 'Network request failed');
  }
  if (!response.ok) throw await readError(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Builds a query string, skipping empty values and joining arrays with commas. */
export function toQuery(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) search.set(key, value.join(','));
    } else search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : '';
}

/** Simulated network latency for mock data, so loading states are visible. */
export const delay = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
