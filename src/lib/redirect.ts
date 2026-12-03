/** Where to go after signing in: the page that asked for it, or the profile. */
export function redirectTarget(state: unknown): string {
  const from = (state as { from?: { pathname?: string; search?: string } } | null)?.from;
  if (from?.pathname && from.pathname.startsWith('/') && !from.pathname.startsWith('//'))
    return `${from.pathname}${from.search ?? ''}`;
  return '/profile';
}
