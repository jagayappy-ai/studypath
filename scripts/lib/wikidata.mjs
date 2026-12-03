import { getJson, sleep } from './http.mjs';

const SPARQL = 'https://query.wikidata.org/sparql';
const API = 'https://www.wikidata.org/w/api.php';

export async function sparql(query) {
  const url = `${SPARQL}?format=json&query=${encodeURIComponent(query)}`;
  const json = await getJson(url, {
    headers: { Accept: 'application/sparql-results+json' },
    timeout: 60_000,
    retries: 4,
  });
  return json.results.bindings;
}

export const qid = (uri) => uri.split('/').pop();

/** Fetches entities in batches of 50 (API limit). */
export async function getEntities(ids, props = 'labels|descriptions|claims|sitelinks') {
  const out = {};
  const unique = [...new Set(ids)];
  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50);
    const url = `${API}?action=wbgetentities&format=json&props=${props}&languages=en|ru|uz&ids=${batch.join('|')}`;
    const json = await getJson(url, { timeout: 60_000 });
    Object.assign(out, json.entities ?? {});
    await sleep(200);
  }
  return out;
}

/** Best (preferred, else normal) values of a claim. */
export function claims(entity, prop) {
  const list = entity?.claims?.[prop] ?? [];
  const preferred = list.filter((c) => c.rank === 'preferred');
  return (preferred.length ? preferred : list.filter((c) => c.rank !== 'deprecated')).filter(
    (c) => c.mainsnak?.datavalue,
  );
}

export const claimValue = (entity, prop) => claims(entity, prop)[0]?.mainsnak.datavalue.value;

export const claimIds = (entity, prop) =>
  claims(entity, prop)
    .map((c) => c.mainsnak.datavalue.value?.id)
    .filter(Boolean);

export const label = (entity, lang) => entity?.labels?.[lang]?.value;
export const description = (entity, lang) => entity?.descriptions?.[lang]?.value;

export function year(entity, prop) {
  const v = claimValue(entity, prop);
  const m = v?.time?.match(/^[+-](\d{4})/);
  return m ? Number(m[1]) : undefined;
}

/** Latest quantity value, using the "point in time" qualifier when present. */
export function latestQuantity(entity, prop) {
  const list = claims(entity, prop);
  let best;
  for (const c of list) {
    const amount = Number(c.mainsnak.datavalue.value.amount);
    const t = c.qualifiers?.P585?.[0]?.datavalue?.value?.time ?? '';
    if (!best || t > best.t) best = { amount, t };
  }
  return best
    ? { value: Math.round(best.amount), asOf: best.t.slice(1, 5) || undefined }
    : undefined;
}

export function domainOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return undefined;
  }
}
