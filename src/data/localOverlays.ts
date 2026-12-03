import type { Deadline, Requirement, Scholarship } from '@/types';
import { deadlines } from './builders';
import { S } from './scholarships';

/*
 * Typical admission calendar in Uzbekistan. Exact dates are announced every
 * spring, so the site marks these as approximate.
 */
export const DTM_CYCLE: Deadline[] = deadlines(
  ['application-open', '2027-06-01'],
  ['dtm-registration', '2027-07-05'],
  ['dtm-exam', '2027-07-20'],
  ['decision', '2027-08-15'],
  ['enrollment', '2027-08-25'],
  ['classes-start', '2027-09-02'],
);

/** Universities with their own entrance exam (international branches). */
export const INTERNAL_CYCLE: Deadline[] = deadlines(
  ['application-open', '2027-03-01'],
  ['regular', '2027-07-31'],
  ['decision', '2027-08-15'],
  ['classes-start', '2027-09-15'],
);

export const DTM_SCHOLARSHIPS: Scholarship[] = [S.stateGrant, S.presidential];

interface BranchOverlay {
  tuitionUsd?: { min: number; max: number };
  requirements: Requirement;
}

/** Hand-collected, approximate values for universities with their own exams. */
export const BRANCH_OVERLAYS: Record<string, BranchOverlay> = {
  wiut: {
    tuitionUsd: { min: 3800, max: 5200 },
    requirements: { gpa: 4.0, ielts: 6.0, internalExam: true },
  },
  'inha-tashkent': {
    tuitionUsd: { min: 3200, max: 3800 },
    requirements: { gpa: 4.2, ielts: 5.5, internalExam: true },
  },
  turin: {
    tuitionUsd: { min: 2200, max: 3000 },
    requirements: { gpa: 4.0, ielts: 5.5, internalExam: true },
  },
  mdis: {
    tuitionUsd: { min: 2400, max: 3200 },
    requirements: { gpa: 3.8, ielts: 5.5, internalExam: true },
  },
};
