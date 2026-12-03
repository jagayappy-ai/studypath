import type { InstructionLanguage, StudyForm, University } from '@/types';
import { getStore } from './dataStore';

interface CheckerFile {
  updated?: string;
  forms: StudyForm[];
  subjects: string[];
  universities: string[];
  names: string[];
  /** [university, name, subject 1, subject 2, form, language, [year, contract score][], fee, DTM id] */
  rows: [
    number,
    number,
    number,
    number,
    number,
    InstructionLanguage,
    [number, number][],
    number | null,
    number,
  ][];
}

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

let promise: Promise<CheckerData> | null = null;

/** Every bachelor direction in Uzbekistan with a published contract passing score. */
export function getCheckerData(): Promise<CheckerData> {
  promise ??= Promise.all([
    fetch('/data/checker.json').then((res) => {
      if (!res.ok || !res.headers.get('content-type')?.includes('json'))
        throw new Error(`Checker data: HTTP ${res.status}`);
      return res.json() as Promise<CheckerFile>;
    }),
    getStore(),
  ])
    .then(([file, store]) => {
      const rows: CheckerRow[] = [];
      const pairs = new Map<string, Map<string, number>>();
      for (const [u, n, s1, s2, form, language, history, fee, id] of file.rows) {
        const university = store.byId.get(file.universities[u]);
        if (!university) continue;
        const subjects: [string, string] = [file.subjects[s1], file.subjects[s2]];
        const second = pairs.get(subjects[0]) ?? new Map<string, number>();
        second.set(subjects[1], (second.get(subjects[1]) ?? 0) + 1);
        pairs.set(subjects[0], second);
        rows.push({
          key: `${university.id}-${id}`,
          university,
          name: file.names[n],
          subjects,
          form: file.forms[form],
          language,
          history: [...history].sort((a, b) => b[0] - a[0]),
          fee,
        });
      }
      return { updated: file.updated, rows, pairs };
    })
    .catch((error: unknown) => {
      promise = null;
      throw error;
    });
  return promise;
}
