export const WEEKLY_TASKS = ['save', 'practice', 'achievements'] as const;
export type WeeklyTask = (typeof WEEKLY_TASKS)[number];

/** Monday of the week (local time) as YYYY-MM-DD. */
export function weekStart(d = new Date()): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
}

/** Level from completed weeks: 1 at the start, +1 for every 2 full weeks, up to 10. */
export const levelOf = (fullWeeks: number) => Math.min(10, 1 + Math.floor(fullWeeks / 2));
