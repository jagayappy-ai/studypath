import type {
  BranchAdmission,
  CountryRules,
  DegreeLevel,
  EnglishMin,
  ExamCode,
  University,
} from '@/types';

export interface ForeignPlan {
  english: EnglishMin;
  exams: ExamCode[];
  language?: string;
  sat?: number;
  act?: number;
  gpa?: number;
  portal?: { name: string; url: string };
  window: [number, number];
  /** True when the numbers were checked for this university, not taken from country rules. */
  specific: boolean;
}

/** Used only when no rules are stored for a country: nothing is assumed. */
const NO_RULES: CountryRules = {
  bachelor: { english: { ielts: 0 }, exams: [] },
  master: { english: { ielts: 0 }, exams: [] },
  window: [1, 12],
};

/** What a university abroad asks for: its own requirements if known, else the country's usual rules. */
export function foreignPlan(u: University, degree: DegreeLevel): ForeignPlan {
  const rules = u.countryRules ?? NO_RULES;
  const base = degree === 'master' ? rules.master : rules.bachelor;
  const r = u.requirements;
  const specific = Boolean(r && (r.ielts || r.toefl || r.sat || r.act));
  const english: EnglishMin = {
    ielts: r?.ielts ?? base.english.ielts,
    toefl: r?.toefl ?? base.english.toefl,
    duolingo: r?.duolingo ?? base.english.duolingo,
  };
  let exams = base.exams;
  if (degree === 'bachelor' && (r?.sat || r?.act || r?.satRange))
    exams = [...new Set<ExamCode>(['sat', ...exams])];
  return {
    english,
    exams,
    language: base.language,
    sat: degree === 'bachelor' ? (r?.sat ?? r?.satRange?.[0]) : undefined,
    act: degree === 'bachelor' ? (r?.act ?? r?.actRange?.[0]) : undefined,
    gpa: r?.gpa,
    portal: rules.portal,
    window: rules.window,
    specific,
  };
}

export const branchPlan = (u: University): BranchAdmission | undefined => u.branchAdmission;
