import { FIELD_IDS } from '@/data/fields';
import { professions } from '@/data/professions';
import { resources } from '@/i18n';
import { normalize } from '@/lib/format';
import type { FieldId, Locale, Profession, SearchResolution, SearchSuggestion } from '@/types';
import { apiFetch, delay, hasBackend, toQuery } from './apiClient';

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
  await delay(60);
  return matchFields(normalize(field));
}

/** Professions matching the query (any language) and the fields that lead to them. */
export async function searchByProfession(
  query: string,
): Promise<{ professions: Profession[]; fields: FieldId[] }> {
  if (hasBackend) return apiFetch(`/search/professions${toQuery({ q: query })}`);
  await delay(60);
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
