import type { CountryRules, DegreeLevel, FieldId, LocalizedText } from '@/types';

export type EnglishTest = 'ielts' | 'toefl' | 'duolingo';
export type AdmissionTest = 'sat' | 'act';

/** What the student enters in the abroad checker. */
export interface AbroadInput {
  degree: DegreeLevel;
  /** School average on the 5-point scale. */
  gpa?: number;
  englishTest?: EnglishTest;
  englishScore?: number;
  test?: AdmissionTest;
  testScore?: number;
  field?: FieldId;
  /** Most the family can pay per year, USD. */
  budget?: number;
  country?: string;
}

/** A university abroad with the numbers the checker compares. */
export interface AbroadCandidate {
  id: string;
  name: string;
  names: Partial<LocalizedText>;
  shortName?: string;
  country: string;
  logo?: string;
  website?: string;
  admissionsUrl?: string;
  notability: number;
  tuition?: { min: number; max: number; verified: boolean };
  /** Minimums asked by the university itself (hand-collected unless verified). */
  own: {
    gpa?: number;
    ielts?: number;
    toefl?: number;
    duolingo?: number;
    sat?: number;
    act?: number;
    verified: boolean;
  };
  /** Middle 50% of admitted students, from College Scorecard. */
  satRange?: [number, number];
  actRange?: [number, number];
  /** College Scorecard: 1 = tests required, 2 = recommended, 3/5 = optional. */
  testRequirements?: number;
  rules?: CountryRules;
}

export type Verdict = 'match' | 'reach' | 'no';

export type CheckItem =
  'english' | 'englishMissing' | 'sat' | 'act' | 'testMissing' | 'gpa' | 'budget';

export interface Gap {
  item: CheckItem;
  /** Needed value (score, GPA or USD). */
  need: number;
  /** What the student has, when known. */
  have?: number;
  /** Label of the test (IELTS, TOEFL iBT, SAT...). */
  test?: string;
  level: 'reach' | 'no';
  /** True when the needed value comes from an official source. */
  verified: boolean;
  /** The value is the country's usual rule, not the university's own. */
  usual?: boolean;
}

export interface Unknown {
  item: 'english' | 'tuition' | 'gpa' | 'test';
}

export type MetItem = 'english' | 'sat' | 'act' | 'gpa' | 'budget';

export interface Evaluation {
  verdict: Verdict;
  gaps: Gap[];
  met: { item: MetItem; need: number; test?: string; verified: boolean }[];
  unknown: Unknown[];
}

const TEST_LABEL: Record<EnglishTest | AdmissionTest, string> = {
  ielts: 'IELTS',
  toefl: 'TOEFL iBT',
  duolingo: 'Duolingo',
  sat: 'SAT',
  act: 'ACT',
};

/** How far below the minimum still counts as "reach" rather than "no". */
const MARGIN = { ielts: 0.5, toefl: 10, duolingo: 10, sat: 100, act: 2, gpa: 0.3 };
/** Tuition up to 20% over budget is a reach (scholarships, cheaper programmes). */
const BUDGET_MARGIN = 1.2;

function compare(have: number, need: number, margin: number): 'met' | 'reach' | 'no' {
  if (have >= need) return 'met';
  return need - have <= margin ? 'reach' : 'no';
}

/** Compares the student's numbers with one university. Never invents a missing value. */
export function evaluate(input: AbroadInput, c: AbroadCandidate): Evaluation {
  const gaps: Gap[] = [];
  const met: Evaluation['met'] = [];
  const unknown: Unknown[] = [];
  const bachelor = input.degree === 'bachelor';
  const rules = bachelor ? c.rules?.bachelor : c.rules?.master;

  // English: the university's own minimum, else the country's usual one.
  const test = input.englishTest ?? 'ielts';
  const ownNeed = c.own[test];
  const usualNeed = rules?.english[test];
  const need = ownNeed ?? usualNeed;
  if (!need) {
    unknown.push({ item: 'english' });
  } else if (input.englishScore === undefined) {
    gaps.push({
      item: 'englishMissing',
      need,
      test: TEST_LABEL[test],
      level: 'reach',
      verified: ownNeed !== undefined && c.own.verified,
      usual: ownNeed === undefined,
    });
  } else {
    const verified = ownNeed !== undefined && c.own.verified;
    const r = compare(input.englishScore, need, MARGIN[test]);
    if (r === 'met') met.push({ item: 'english', need, test: TEST_LABEL[test], verified });
    else
      gaps.push({
        item: 'english',
        need,
        have: input.englishScore,
        test: TEST_LABEL[test],
        level: r,
        verified,
        usual: ownNeed === undefined,
      });
  }

  // SAT / ACT for bachelor's study.
  if (bachelor) {
    const which = input.test ?? 'sat';
    const range = which === 'sat' ? c.satRange : c.actRange;
    const min = which === 'sat' ? c.own.sat : c.own.act;
    const testNeed = range?.[0] ?? min;
    const verified = range ? true : c.own.verified;
    const required = c.testRequirements === 1 || (!range && min !== undefined);
    if (testNeed !== undefined) {
      if (input.testScore === undefined) {
        if (required)
          gaps.push({
            item: 'testMissing',
            need: testNeed,
            test: TEST_LABEL[which],
            level: 'reach',
            verified,
          });
      } else {
        const r = compare(input.testScore, testNeed, MARGIN[which]);
        if (r === 'met')
          met.push({ item: which, need: testNeed, test: TEST_LABEL[which], verified });
        else
          gaps.push({
            item: which,
            need: testNeed,
            have: input.testScore,
            test: TEST_LABEL[which],
            level: r,
            verified,
          });
      }
    }
  }

  // School grades.
  if (c.own.gpa !== undefined) {
    if (input.gpa === undefined) unknown.push({ item: 'gpa' });
    else {
      const r = compare(input.gpa, c.own.gpa, MARGIN.gpa);
      if (r === 'met') met.push({ item: 'gpa', need: c.own.gpa, verified: c.own.verified });
      else
        gaps.push({
          item: 'gpa',
          need: c.own.gpa,
          have: input.gpa,
          level: r,
          verified: c.own.verified,
        });
    }
  }

  // Budget against the lowest yearly tuition.
  if (input.budget !== undefined) {
    if (!c.tuition) unknown.push({ item: 'tuition' });
    else if (c.tuition.min <= input.budget)
      met.push({ item: 'budget', need: c.tuition.min, verified: c.tuition.verified });
    else
      gaps.push({
        item: 'budget',
        need: c.tuition.min,
        have: input.budget,
        level: c.tuition.min <= input.budget * BUDGET_MARGIN ? 'reach' : 'no',
        verified: c.tuition.verified,
      });
  }

  const verdict: Verdict = gaps.some((g) => g.level === 'no')
    ? 'no'
    : gaps.length
      ? 'reach'
      : 'match';
  return { verdict, gaps, met, unknown };
}
