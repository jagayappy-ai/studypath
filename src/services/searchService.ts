import { supabase } from '@/lib/supabase';
import { normalize } from '@/lib/format';
import type {
  FieldId,
  Locale,
  Profession,
  ProgramMatch,
  SearchResolution,
  SearchSuggestion,
} from '@/types';
import { type Reference, currentReference, getReference, must } from './db';

const LOCALES: Locale[] = ['uz', 'ru', 'en'];

interface Terms {
  fields: { id: FieldId; names: Record<Locale, string>; terms: string[] }[];
  professions: {
    profession: Profession;
    terms: { locale: Locale; raw: string; norm: string }[];
  }[];
}

/** Field and profession names in every language, normalised once per reference load. */
const termsCache = new WeakMap<Reference, Terms>();
function termsOf(ref: Reference): Terms {
  let terms = termsCache.get(ref);
  if (!terms) {
    terms = {
      fields: ref.fields.map((f) => ({
        id: f.id,
        names: f.name,
        terms: [f.id.replace(/-/g, ' '), ...LOCALES.map((l) => f.name[l])].map(normalize),
      })),
      professions: ref.professions.map((p) => ({
        profession: p,
        terms: LOCALES.flatMap((l) =>
          p.names[l].map((name) => ({ locale: l, raw: name, norm: normalize(name) })),
        ),
      })),
    };
    termsCache.set(ref, terms);
  }
  return terms;
}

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

function matchFields(terms: Terms, q: string): FieldId[] {
  return terms.fields
    .map(({ id, terms: t }) => ({ id, s: Math.max(...t.map((x) => score(x, q))) }))
    .filter((m) => m.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((m) => m.id);
}

function matchProfessions(
  terms: Terms,
  q: string,
): { profession: Profession; s: number; raw: string; locale: Locale }[] {
  const out: { profession: Profession; s: number; raw: string; locale: Locale }[] = [];
  for (const { profession, terms: list } of terms.professions) {
    let best = { s: 0, raw: '', locale: 'en' as Locale };
    for (const term of list) {
      const s = score(term.norm, q);
      if (s > best.s) best = { s, raw: term.raw, locale: term.locale };
    }
    if (best.s > 0) out.push({ profession, ...best });
  }
  return out.sort((a, b) => b.s - a.s);
}

/** Fields of study whose name (in any language) matches the query. */
export async function searchByField(field: string): Promise<FieldId[]> {
  return matchFields(termsOf(await getReference()), normalize(field));
}

/** Professions matching the query (any language) and the fields that lead to them. */
export async function searchByProfession(
  query: string,
): Promise<{ professions: Profession[]; fields: FieldId[] }> {
  const found = matchProfessions(termsOf(await getReference()), normalize(query));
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

/**
 * Autocomplete suggestions, labelled in the current UI language. Synchronous:
 * returns nothing until the reference data has loaded (see useReference).
 */
export function getSuggestions(query: string, locale: Locale, limit = 7): SearchSuggestion[] {
  const ref = currentReference();
  const q = normalize(query);
  if (!ref || q.length < 2) return [];
  const terms = termsOf(ref);
  const fields: (SearchSuggestion & { s: number })[] = terms.fields
    .map(({ id, names, terms: t }) => ({
      kind: 'field' as const,
      id,
      label: names[locale],
      fields: [id],
      s: Math.max(...t.map((x) => score(x, q))) + 5,
    }))
    .filter((m) => m.s > 5);
  const profs: (SearchSuggestion & { s: number })[] = matchProfessions(terms, q).map((m) => {
    const label = m.profession.names[locale][0] ?? m.raw;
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
export const directoryKeywordFor = (field?: FieldId): string | undefined =>
  field ? currentReference()?.fields.find((f) => f.id === field)?.directoryKeyword : undefined;

/**
 * Exact programmes that match the selected fields (or the raw query), grouped
 * by university and best match first: official DTM directions in Uzbekistan
 * with their latest contract passing score, programmes published by College
 * Scorecard, and named programmes collected by hand (approximate).
 */
export async function searchPrograms(
  fields: FieldId[],
  query: string,
): Promise<Record<string, ProgramMatch[]>> {
  const rows = must(
    await supabase.rpc('search_programs', { match_fields: fields, q: query.trim() }),
  );
  const out: Record<string, ProgramMatch[]> = {};
  for (const r of rows) {
    (out[r.university_id] ??= []).push({
      universityId: r.university_id,
      name: r.name,
      degree: r.degree as ProgramMatch['degree'],
      score: r.score === null ? null : Number(r.score),
      scoreYear: r.score_year,
      subjects: r.subjects?.length === 2 ? [r.subjects[0], r.subjects[1]] : undefined,
      approximate: r.approximate,
      relevance: r.relevance,
    });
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
