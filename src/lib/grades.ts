/** Average of 5-point grades (only 2..5 count). */
export function average(grades: number[]): number | null {
  const ok = grades.filter((g) => g >= 2 && g <= 5);
  if (!ok.length) return null;
  return ok.reduce((a, b) => a + b, 0) / ok.length;
}

/** 5 = 4.0, 4 = 3.0, 3 = 2.0 (linear, capped to 0..4). Approximate. */
export function toUsGpa(avg: number): number {
  return Math.round(Math.min(4, Math.max(0, avg - 1)) * 100) / 100;
}

/** Modified Bavarian formula: 1 + 3 * (Nmax - Nd) / (Nmax - Nmin), Nmax = 5, Nmin = 3. */
export function toGermanGrade(avg: number, nMax = 5, nMin = 3): number {
  const g = 1 + (3 * (nMax - avg)) / (nMax - nMin);
  return Math.round(Math.min(5, Math.max(1, g)) * 10) / 10;
}

/** Parses "5 4 5, 4" into grades. */
export const parseGrades = (text: string): number[] =>
  text
    .split(/[\s,;]+/)
    .map((x) => Number(x.replace(',', '.')))
    .filter((n) => Number.isFinite(n) && n > 0);
