import type { TFunction } from 'i18next';
import type { Requirement } from '@/types';

export const ACHIEVEMENT_KINDS = [
  'ielts',
  'toefl',
  'duolingo',
  'sat',
  'act',
  'national_cert',
  'gpa',
  'dtm',
  'olympiad',
  'other',
] as const;
export type AchievementKind = (typeof ACHIEVEMENT_KINDS)[number];

export const CERT_LEVELS = ['A+', 'A', 'B+', 'B', 'C+', 'C'] as const;
export const OLYMPIAD_LEVELS = [
  'school',
  'district',
  'region',
  'national',
  'international',
] as const;

export interface Achievement {
  id: string;
  kind: AchievementKind;
  score: number | null;
  subject: string | null;
  level: string | null;
  place: number | null;
  title: string | null;
  taken_on: string | null;
}

/** Score limits of each test, for the form. */
export const SCORE_RULES: Partial<
  Record<AchievementKind, { min: number; max: number; step: number }>
> = {
  ielts: { min: 0, max: 9, step: 0.5 },
  toefl: { min: 0, max: 120, step: 1 },
  duolingo: { min: 10, max: 160, step: 5 },
  sat: { min: 400, max: 1600, step: 10 },
  act: { min: 1, max: 36, step: 1 },
  gpa: { min: 2, max: 5, step: 0.01 },
  dtm: { min: 0, max: 189, step: 0.1 },
};

export type CheckKey = 'ielts' | 'toefl' | 'duolingo' | 'sat' | 'act' | 'gpa' | 'dtm';
export type Verdict = 'yes' | 'close' | 'no';

export interface CheckItem {
  key: CheckKey;
  need: number;
  have?: number;
  verdict: Verdict;
}

export interface MatchResult {
  /** null when the university has no verified requirement to compare with. */
  verdict: Verdict | null;
  items: CheckItem[];
  /** 0..1, for sorting the best matches first. */
  score: number;
}

const best = (list: Achievement[], kind: AchievementKind) => {
  const scores = list.filter((a) => a.kind === kind && a.score != null).map((a) => a.score!);
  return scores.length ? Math.max(...scores) : undefined;
};

/** How far below the requirement still counts as "a little short". */
const MARGIN: Record<CheckKey, number> = {
  ielts: 0.5,
  toefl: 8,
  duolingo: 10,
  sat: 60,
  act: 2,
  gpa: 0.3,
  dtm: 10,
};

function judge(key: CheckKey, need: number, have: number | undefined, soft = false): CheckItem {
  let verdict: Verdict;
  if (have === undefined) verdict = soft ? 'close' : 'no';
  else if (have >= need) verdict = 'yes';
  else verdict = have >= need - MARGIN[key] ? 'close' : 'no';
  return { key, need, have, verdict };
}

/** Compares a user's achievements with a university's verified requirements. */
export function matchRequirements(list: Achievement[], req?: Requirement | null): MatchResult {
  const items: CheckItem[] = [];
  if (req) {
    // English: any accepted test is enough; show the one the user has.
    const english = (['ielts', 'toefl', 'duolingo'] as const).filter((k) => req[k] != null);
    if (english.length) {
      const checks = english.map((k) => judge(k, req[k]!, best(list, k)));
      const order: Verdict[] = ['yes', 'close', 'no'];
      const pick = [...checks].sort(
        (a, b) =>
          order.indexOf(a.verdict) - order.indexOf(b.verdict) ||
          Number(b.have !== undefined) - Number(a.have !== undefined),
      )[0];
      items.push(pick);
    }
    // SAT / ACT: a minimum is required; a middle-50% range is a guide.
    const satNeed = req.sat ?? req.satRange?.[0];
    const actNeed = req.act ?? req.actRange?.[0];
    const soft = req.sat == null && req.act == null;
    const tests = [
      satNeed != null ? judge('sat', satNeed, best(list, 'sat'), soft) : null,
      actNeed != null ? judge('act', actNeed, best(list, 'act'), soft) : null,
    ].filter((x): x is CheckItem => !!x);
    if (tests.length) {
      const have = tests.filter((x) => x.have !== undefined);
      const pool = have.length ? have : tests;
      items.push(pool.find((x) => x.verdict === 'yes') ?? pool[0]);
    }
    if (req.gpa != null) items.push(judge('gpa', req.gpa, best(list, 'gpa')));
    if (req.dtmContract != null) items.push(judge('dtm', req.dtmContract, best(list, 'dtm')));
  }
  if (!items.length) return { verdict: null, items, score: 0 };
  const verdict: Verdict = items.some((i) => i.verdict === 'no')
    ? 'no'
    : items.some((i) => i.verdict === 'close')
      ? 'close'
      : 'yes';
  const score =
    items.reduce((s, i) => s + (i.verdict === 'yes' ? 1 : i.verdict === 'close' ? 0.5 : 0), 0) /
    items.length;
  return { verdict, items, score };
}

/** One line describing an achievement, e.g. "IELTS 7.0" or "Matematika: A+". */
export function describeAchievement(a: Achievement, t: TFunction) {
  const kind = t(`achievements.kinds.${a.kind}`);
  switch (a.kind) {
    case 'national_cert':
      return `${kind}: ${a.subject ?? ''} ${a.level ?? ''}`.trim();
    case 'olympiad':
      return [
        a.subject,
        a.level && t(`achievements.olympiadLevels.${a.level as (typeof OLYMPIAD_LEVELS)[number]}`),
        a.place && t('achievements.placeN', { place: a.place }),
      ]
        .filter(Boolean)
        .join(', ');
    case 'other':
      return a.title ?? kind;
    default:
      return `${kind} ${a.score ?? ''}`.trim();
  }
}
