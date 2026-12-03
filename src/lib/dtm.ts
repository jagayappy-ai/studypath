/**
 * Structure of the DTM entrance test (Knowledge and Skills Assessment Agency):
 * two specialty subjects chosen by the direction plus a mandatory block.
 * 30 × 3.1 + 30 × 2.1 + 3 × 10 × 1.1 = 93 + 63 + 33 = 189.
 */
export const DTM_MAX = 189;

export const DTM_BLOCKS = {
  first: { questions: 30, points: 3.1 },
  second: { questions: 30, points: 2.1 },
  mandatory: { questions: 10, points: 1.1, subjects: 3 },
} as const;

export const blockMax = (b: { questions: number; points: number; subjects?: number }) =>
  Math.round(b.questions * b.points * (b.subjects ?? 1) * 10) / 10;

export const CREATIVE_EXAM = 'Kasbiy ijodiy imtihon';

export type Chance = 'likely' | 'borderline' | 'reach' | 'unlikely';

/** Compares an expected score with last year's contract passing score. */
export function chanceOf(score: number, passing: number): Chance {
  const diff = score - passing;
  if (diff >= 5) return 'likely';
  if (diff >= -5) return 'borderline';
  if (diff >= -15) return 'reach';
  return 'unlikely';
}
