import { supabase } from '@/lib/supabase';
import type { InstructionLanguage, StudyForm, University } from '@/types';
import { must } from './db';
import { getUniversities } from './universityService';

/** [university, name, subject 1, subject 2, form, language, [year, contract score][], fee, DTM id] */
type CheckerTuple = [
  string,
  string,
  string,
  string,
  StudyForm | null,
  InstructionLanguage | null,
  [number, number][] | null,
  number | null,
  number,
];

export interface CheckerRow {
  key: string;
  university: University;
  name: string;
  subjects: [string, string];
  form: StudyForm;
  language: InstructionLanguage;
  /** Newest first. */
  history: [number, number][];
  fee: number | null;
}

export interface CheckerData {
  updated?: string;
  rows: CheckerRow[];
  /** 1st subject -> 2nd subjects it is paired with, with the number of directions. */
  pairs: Map<string, Map<string, number>>;
}

/** Every university in Uzbekistan as a card (page by page). */
async function localUniversities(): Promise<Map<string, University>> {
  const out = new Map<string, University>();
  for (let page = 1; ; page += 1) {
    const res = await getUniversities({ section: 'local', page, pageSize: 100 });
    res.items.forEach((u) => out.set(u.id, u));
    if (page >= res.pageCount) return out;
  }
}

let promise: Promise<CheckerData> | null = null;

/** Every bachelor direction in Uzbekistan with a published contract passing score. */
export function getCheckerData(): Promise<CheckerData> {
  promise ??= Promise.all([
    supabase.rpc('checker_rows'),
    localUniversities(),
    supabase.from('data_sources').select('fetched_at').eq('id', 'dtm').maybeSingle(),
  ])
    .then(([result, universities, source]) => {
      const tuples = must(result) as unknown as CheckerTuple[];
      const rows: CheckerRow[] = [];
      const pairs = new Map<string, Map<string, number>>();
      for (const [u, name, s1, s2, form, language, history, fee, id] of tuples) {
        const university = universities.get(u);
        if (!university || !history?.length) continue;
        const subjects: [string, string] = [s1, s2];
        const second = pairs.get(s1) ?? new Map<string, number>();
        second.set(s2, (second.get(s2) ?? 0) + 1);
        pairs.set(s1, second);
        rows.push({
          key: `${university.id}-${id}`,
          university,
          name,
          subjects,
          form: form ?? 'full-time',
          language: language ?? 'uz',
          history: history.map(([y, s]) => [y, Number(s)] as [number, number]),
          fee,
        });
      }
      return { updated: source.data?.fetched_at?.slice(0, 10), rows, pairs };
    })
    .catch((error: unknown) => {
      promise = null;
      throw error;
    });
  return promise;
}

/** Forgets the cached checker data (after an admin change). */
export function resetCheckerData(): void {
  promise = null;
}
