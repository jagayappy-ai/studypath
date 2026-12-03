/**
 * Thin HTTP client for an optional university-data API.
 * Set VITE_API_BASE_URL in .env to use it. While it is empty the services use
 * the data bundled with the site. Accounts use Supabase (src/lib/supabase.ts).
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export const hasBackend = API_BASE_URL.length > 0;

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (!response.ok) throw new ApiError(response.status, response.statusText);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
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

/** Simulated network latency for local data, so loading states are visible. */
export const delay = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
