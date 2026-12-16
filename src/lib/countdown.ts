/** Application steps, counted back from the intake month. */
export const PLAN_STEPS = [
  { id: 'shortlist', monthsBefore: 18 },
  { id: 'english', monthsBefore: 16 },
  { id: 'testBook', monthsBefore: 15 },
  { id: 'testTake', monthsBefore: 13 },
  { id: 'letters', monthsBefore: 12 },
  { id: 'essay', monthsBefore: 12 },
  { id: 'documents', monthsBefore: 11 },
  { id: 'translations', monthsBefore: 11 },
  { id: 'apply', monthsBefore: 10 },
  { id: 'scholarship', monthsBefore: 9 },
  { id: 'results', monthsBefore: 5 },
  { id: 'visa', monthsBefore: 4 },
  { id: 'housing', monthsBefore: 3 },
  { id: 'flight', monthsBefore: 2 },
  { id: 'packing', monthsBefore: 1 },
] as const;
export type StepId = (typeof PLAN_STEPS)[number]['id'];

export interface PlannedStep {
  id: StepId;
  /** First day of the month the step belongs to. */
  month: Date;
}

/** Builds the plan; steps already in the past move to the current month. */
export function buildPlan(intake: Date, today = new Date()): PlannedStep[] {
  const now = new Date(today.getFullYear(), today.getMonth(), 1);
  return PLAN_STEPS.map((s) => {
    const m = new Date(intake.getFullYear(), intake.getMonth() - s.monthsBefore, 1);
    return { id: s.id, month: m < now ? now : m };
  });
}

export const sameMonth = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
