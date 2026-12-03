import { FIELD_IDS } from '@/data/fields';
import { professions } from '@/data/professions';
import { resources } from '@/i18n';
import { normalize } from '@/lib/format';
import type {
  FieldId,
  Locale,
  Profession,
  ProgramMatch,
  SearchResolution,
  SearchSuggestion,
} from '@/types';
import { apiFetch, hasBackend, toQuery } from './apiClient';
import { getDirectionIndex, getStore } from './dataStore';

const LOCALES: Locale[] = ['uz', 'ru', 'en'];

/** Field names in every language, normalised once. */
const FIELD_TERMS: { id: FieldId; terms: string[] }[] = FIELD_IDS.map((id) => ({
  id,
  terms: [id.replace(/-/g, ' '), ...LOCALES.map((l) => resources[l].translation.fields[id])].map(
    normalize,
  ),
}));

const PROFESSION_TERMS = professions.map((p) => ({
  profession: p,
  terms: LOCALES.flatMap((l) =>
    p.names[l].map((name) => ({ locale: l, raw: name, norm: normalize(name) })),
  ),
}));

/**
 * Scores how well a term matches the query. Prefix matches on any word rank
 * higher than plain substring matches; Russian case endings are tolerated by
 * also trying the query without its last letter.
 */
function score(term: string, q: string): number {
  if (!q) return 0;
  if (term === q) return 100;
  if (term.startsWith(q)) return 80;
  if (term.split(' ').some((w) => w.startsWith(q))) return 60;
  if (q.length >= 4 && term.includes(q)) return 40;
  if (q.length >= 5 && term.startsWith(q.slice(0, -1))) return 30;
  if (q.length >= 4 && q.startsWith(term)) return 25;
  return 0;
}

function matchFields(q: string): FieldId[] {
  return FIELD_TERMS.map(({ id, terms }) => ({ id, s: Math.max(...terms.map((t) => score(t, q))) }))
    .filter((m) => m.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((m) => m.id);
}

function matchProfessions(
  q: string,
): { profession: Profession; s: number; raw: string; locale: Locale }[] {
  const out: { profession: Profession; s: number; raw: string; locale: Locale }[] = [];
  for (const { profession, terms } of PROFESSION_TERMS) {
    let best = { s: 0, raw: '', locale: 'en' as Locale };
    for (const term of terms) {
      const s = score(term.norm, q);
      if (s > best.s) best = { s, raw: term.raw, locale: term.locale };
    }
    if (best.s > 0) out.push({ profession, ...best });
  }
  return out.sort((a, b) => b.s - a.s);
}

/** Fields of study whose name (in any language) matches the query. */
export async function searchByField(field: string): Promise<FieldId[]> {
  if (hasBackend) return apiFetch(`/search/fields${toQuery({ q: field })}`);
  return matchFields(normalize(field));
}

/** Professions matching the query (any language) and the fields that lead to them. */
export async function searchByProfession(
  query: string,
): Promise<{ professions: Profession[]; fields: FieldId[] }> {
  if (hasBackend) return apiFetch(`/search/professions${toQuery({ q: query })}`);
  const found = matchProfessions(normalize(query));
  const top = found
    .filter((m) => m.s >= (found[0]?.s ?? 0) - 20)
    .slice(0, 4)
    .map((m) => m.profession);
  return { professions: top, fields: [...new Set(top.flatMap((p) => p.fields))] };
}

/** Combines field and profession matching for the search page. */
export async function resolveSearch(query: string): Promise<SearchResolution> {
  const trimmed = query.trim();
  if (!trimmed) return { query: trimmed, professions: [], fields: [] };
  const [fields, prof] = await Promise.all([searchByField(trimmed), searchByProfession(trimmed)]);
  const fieldSet = new Set<FieldId>([...fields.slice(0, 3), ...prof.fields]);
  return { query: trimmed, professions: prof.professions, fields: [...fieldSet] };
}

/** Autocomplete suggestions, labelled in the current UI language. */
export function getSuggestions(query: string, locale: Locale, limit = 7): SearchSuggestion[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const fieldNames = resources[locale].translation.fields;
  const fields: (SearchSuggestion & { s: number })[] = FIELD_TERMS.map(({ id, terms }) => ({
    kind: 'field' as const,
    id,
    label: fieldNames[id],
    fields: [id],
    s: Math.max(...terms.map((t) => score(t, q))) + 5,
  })).filter((m) => m.s > 5);
  const profs: (SearchSuggestion & { s: number })[] = matchProfessions(q).map((m) => {
    const label = m.profession.names[locale][0];
    return {
      kind: 'profession' as const,
      id: m.profession.id,
      label,
      matched: normalize(m.raw) !== normalize(label) ? m.raw : undefined,
      fields: m.profession.fields,
      s: m.s,
    };
  });
  return [...fields, ...profs]
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map(({ s: _s, ...rest }) => rest);
}

/** Example queries shown under the search box, per language. */
export const POPULAR_QUERIES: Record<Locale, string[]> = {
  uz: ['shifokor', 'dasturchi', 'yurist', 'iqtisodchi', 'arxitektor', 'psixolog'],
  ru: ['врач', 'программист', 'юрист', 'экономист', 'архитектор', 'психолог'],
  en: ['doctor', 'programmer', 'lawyer', 'economist', 'architect', 'psychologist'],
};

/** English keyword used to look up a field in the global directory (matched against names). */
const DIRECTORY_KEYWORDS: Partial<Record<FieldId, string>> = {
  medicine: 'Medical',
  dentistry: 'Medical',
  pharmacy: 'Pharma',
  nursing: 'Medical',
  'computer-science': 'Technology',
  'software-engineering': 'Technology',
  'data-science': 'Technology',
  'electrical-engineering': 'Technical',
  'mechanical-engineering': 'Technical',
  'civil-engineering': 'Civil Engineering',
  architecture: 'Architecture',
  design: 'Design',
  law: 'Law',
  economics: 'Economics',
  finance: 'Finance',
  accounting: 'Economics',
  business: 'Business',
  marketing: 'Business',
  education: 'Pedagogical',
  agriculture: 'Agricultur',
  tourism: 'Tourism',
  'international-relations': 'International',
  linguistics: 'Languages',
  journalism: 'Journalism',
  logistics: 'Transport',
};

export const directoryKeywordFor = (field?: FieldId): string | undefined =>
  field ? DIRECTORY_KEYWORDS[field] : undefined;

/**
 * How well a programme matches the search. The main field counts most when it
 * is the programme's own main field; related fields count less; a name that
 * contains the query adds a bonus.
 */
function relevance(programFields: FieldId[], name: string, fields: FieldId[], q: string): number {
  const nameHit = q.length >= 4 && normalize(name).includes(q) ? 2 : 0;
  const [main] = programFields;
  if (main === fields[0]) return 4 + nameHit;
  if (programFields.includes(fields[0])) return 3 + nameHit;
  if (fields.includes(main)) return 2 + nameHit;
  if (programFields.some((f) => fields.includes(f))) return 1 + nameHit;
  return nameHit;
}

/**
 * Exact programmes that match the selected fields (or the raw query), grouped
 * by university and best match first: official DTM directions in Uzbekistan
 * with their latest contract passing score, and named programmes collected for
 * universities abroad.
 */
export async function searchPrograms(
  fields: FieldId[],
  query: string,
): Promise<Record<string, ProgramMatch[]>> {
  if (hasBackend) return apiFetch(`/search/programs${toQuery({ fields, q: query })}`);
  const [index, { all }] = await Promise.all([getDirectionIndex(), getStore()]);
  const q = normalize(query);
  const out: Record<string, ProgramMatch[]> = {};
  const push = (id: string, m: ProgramMatch) => (out[id] ??= []).push(m);
  for (const entry of index.entries) {
    const rel = relevance(entry.fields, entry.name, fields, q);
    if (!rel) continue;
    for (const [id, master, year, score, s1, s2] of entry.offers) {
      push(id, {
        universityId: id,
        name: entry.name,
        degree: master ? 'master' : 'bachelor',
        score,
        scoreYear: year,
        subjects: s1 >= 0 && s2 >= 0 ? [index.subjects[s1], index.subjects[s2]] : undefined,
        approximate: false,
        relevance: rel,
      });
    }
  }
  for (const u of all) {
    for (const p of u.programs) {
      if (!p.name) continue;
      const rel = relevance([p.field], p.name, fields, q);
      if (rel)
        push(u.id, {
          universityId: u.id,
          name: p.name,
          degree: p.degree,
          approximate: true,
          relevance: rel,
        });
    }
  }
  // Best match first, then bachelor before master, then highest passing score;
  // only the closest matches of each university are kept.
  for (const [id, list] of Object.entries(out)) {
    list.sort(
      (a, b) =>
        b.relevance - a.relevance ||
        Number(a.degree === 'master') - Number(b.degree === 'master') ||
        (b.score ?? -1) - (a.score ?? -1),
    );
    out[id] = list.filter((m) => m.relevance === list[0].relevance);
  }
  return out;
}

/** Relevance of each university for a search: its best programme match. */
export async function searchRelevance(
  fields: FieldId[],
  query: string,
): Promise<Map<string, number>> {
  const matches = await searchPrograms(fields, query);
  // Relevance first; among equals, the more competitive programme.
  return new Map(
    Object.entries(matches).map(([id, list]) => [
      id,
      (list[0]?.relevance ?? 0) * 1000 + (list[0]?.score ?? 0),
    ]),
  );
}
