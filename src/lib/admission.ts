import {
  BRANCH_ADMISSION,
  COUNTRY_RULES,
  DEFAULT_RULES,
  type EnglishMin,
  type ExamCode,
} from '@/data/admissionRules';
import type { DegreeLevel, University } from '@/types';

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

/** What a university abroad asks for: its own requirements if known, else the country's usual rules. */
export function foreignPlan(u: University, degree: DegreeLevel): ForeignPlan {
  const rules = COUNTRY_RULES[u.country] ?? DEFAULT_RULES;
  const base = degree === 'master' ? rules.master : rules.bachelor;
  const r = u.requirements;
  const specific = Boolean(r && (r.ielts || r.toefl || r.sat || r.act));
  const english: EnglishMin = {
    ielts: r?.ielts ?? base.english.ielts,
    toefl: r?.toefl ?? base.english.toefl,
    duolingo: r?.duolingo ?? base.english.duolingo,
  };
  let exams = base.exams;
  if (degree === 'bachelor' && (r?.sat || r?.act))
    exams = [...new Set<ExamCode>(['sat', ...exams])];
  return {
    english,
    exams,
    language: base.language,
    sat: degree === 'bachelor' ? r?.sat : undefined,
    act: degree === 'bachelor' ? r?.act : undefined,
    gpa: r?.gpa,
    portal: rules.portal,
    window: rules.window,
    specific,
  };
}

export const branchPlan = (u: University) => BRANCH_ADMISSION[u.id];
