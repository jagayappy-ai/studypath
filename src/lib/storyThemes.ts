export const THEMES = [
  'challenge',
  'family',
  'community',
  'curiosity',
  'identity',
  'leadership',
] as const;
export type Theme = (typeof THEMES)[number];

export interface StoryQuestion {
  id: string;
  theme: Theme;
  position: number;
  question: { uz: string; ru: string; en: string };
}

export interface ThemeMatch {
  theme: Theme;
  words: number;
  /** Short quotes from the user's own answers. */
  quotes: string[];
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Ranks themes by how much the user wrote for them; needs at least 15 words. */
export function suggestThemes(
  questions: StoryQuestion[],
  answers: Record<string, string>,
): ThemeMatch[] {
  const byTheme = new Map<Theme, ThemeMatch>();
  for (const q of questions) {
    const a = (answers[q.id] ?? '').trim();
    if (!a) continue;
    const m = byTheme.get(q.theme) ?? { theme: q.theme, words: 0, quotes: [] };
    m.words += words(a);
    m.quotes.push(a.length > 160 ? `${a.slice(0, 157)}...` : a);
    byTheme.set(q.theme, m);
  }
  return [...byTheme.values()]
    .filter((m) => m.words >= 15)
    .sort((a, b) => b.words - a.words)
    .slice(0, 3);
}
