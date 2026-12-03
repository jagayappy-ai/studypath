/** Letters for the fallback badge: short name, or initials of the main words. */
export function initialsOf(name: string, shortName?: string): string {
  if (shortName && shortName.length <= 5) return shortName;
  const skip = new Set([
    'of',
    'the',
    'and',
    'for',
    'in',
    'de',
    'di',
    'du',
    'la',
    'va',
    'и',
    'имени',
    'nomidagi',
  ]);
  const words = name
    .replace(/[“”"«»()]/g, ' ')
    .split(/[\s\-–,]+/)
    .filter((w) => w && !skip.has(w.toLowerCase()));
  return (
    words
      .slice(0, 3)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || name.slice(0, 2).toUpperCase()
  );
}
