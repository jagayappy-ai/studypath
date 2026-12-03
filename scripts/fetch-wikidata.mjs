// Builds the university directory from Wikidata: the most notable
// universities in countries popular with students from Uzbekistan, plus every
// higher-education institution located in Uzbekistan (used for matching).
import { assertNotShrunk, RAW, isMain, path, readJson, stamp, writeJson } from './lib/io.mjs';
import {
  claimIds,
  claimValue,
  description,
  domainOf,
  getEntities,
  label,
  latestQuantity,
  qid,
  sparql,
  year,
} from './lib/wikidata.mjs';
import { sleep } from './lib/http.mjs';

const OUT_FOREIGN = `${RAW}/wikidata-foreign.json`;
const OUT_UZ = `${RAW}/wikidata-uz.json`;

/** ISO code -> [Wikidata country id, how many universities to take]. */
export const COUNTRIES = {
  US: ['Q30', 70],
  GB: ['Q145', 45],
  DE: ['Q183', 40],
  CA: ['Q16', 30],
  AU: ['Q408', 25],
  FR: ['Q142', 30],
  IT: ['Q38', 30],
  ES: ['Q29', 25],
  NL: ['Q55', 15],
  BE: ['Q31', 12],
  CH: ['Q39', 12],
  AT: ['Q40', 12],
  SE: ['Q34', 12],
  FI: ['Q33', 10],
  DK: ['Q35', 8],
  NO: ['Q20', 8],
  IE: ['Q27', 8],
  PT: ['Q45', 10],
  PL: ['Q36', 20],
  CZ: ['Q213', 15],
  SK: ['Q214', 8],
  HU: ['Q28', 15],
  RO: ['Q218', 10],
  LV: ['Q211', 8],
  LT: ['Q37', 8],
  EE: ['Q191', 6],
  TR: ['Q43', 30],
  KR: ['Q884', 30],
  JP: ['Q17', 30],
  CN: ['Q148', 35],
  TW: ['Q865', 10],
  HK: ['Q8646', 8],
  SG: ['Q334', 6],
  MY: ['Q833', 15],
  IN: ['Q668', 20],
  AE: ['Q878', 10],
  QA: ['Q846', 5],
  SA: ['Q851', 8],
  IL: ['Q801', 8],
  RU: ['Q159', 35],
  KZ: ['Q232', 15],
  KG: ['Q813', 8],
  AZ: ['Q227', 8],
  GE: ['Q230', 8],
  NZ: ['Q664', 8],
};

const TYPES =
  'wd:Q3918 wd:Q875538 wd:Q902104 wd:Q1371037 wd:Q15936437 wd:Q62078547 wd:Q3354859 wd:Q1188663';

function topQuery(countryQid, limit) {
  return `SELECT ?u (MAX(?sl) AS ?sitelinks) WHERE {
    VALUES ?type { ${TYPES} }
    ?u wdt:P31 ?type ; wdt:P17 wd:${countryQid} ; wikibase:sitelinks ?sl .
    FILTER NOT EXISTS { ?u wdt:P576 ?dissolved }
  } GROUP BY ?u ORDER BY DESC(?sitelinks) LIMIT ${limit}`;
}

const UZ_QUERY = `SELECT DISTINCT ?u WHERE {
  ?u wdt:P31/wdt:P279* wd:Q38723 ; wdt:P17 wd:Q265 .
}`;

function pickFile(value) {
  return typeof value === 'string' ? value : undefined;
}

function toRecord(id, e, cities, extra = {}) {
  const cityId = claimIds(e, 'P131')[0] ?? claimIds(e, 'P159')[0];
  const city = cityId ? cities[cityId] : undefined;
  const website = claimValue(e, 'P856');
  return {
    qid: id,
    names: { en: label(e, 'en'), ru: label(e, 'ru'), uz: label(e, 'uz') },
    descriptions: { en: description(e, 'en'), ru: description(e, 'ru'), uz: description(e, 'uz') },
    shortName: claimValue(e, 'P1813')?.text,
    founded: year(e, 'P571'),
    students: latestQuantity(e, 'P2196'),
    website,
    domain: website ? domainOf(website) : undefined,
    logoFile: pickFile(claimValue(e, 'P154')),
    imageFile: pickFile(claimValue(e, 'P18')),
    city: city
      ? {
          qid: cityId,
          names: { en: label(city, 'en'), ru: label(city, 'ru'), uz: label(city, 'uz') },
        }
      : undefined,
    sitelinks: Object.keys(e.sitelinks ?? {}).length,
    ...extra,
  };
}

async function hydrate(ids, extraById = {}) {
  const entities = await getEntities(ids);
  const cityIds = Object.values(entities)
    .flatMap((e) => [claimIds(e, 'P131')[0] ?? claimIds(e, 'P159')[0]])
    .filter(Boolean);
  const cities = await getEntities(cityIds, 'labels');
  return ids
    .filter((id) => entities[id] && !entities[id].missing)
    .map((id) => toRecord(id, entities[id], cities, extraById[id]))
    .filter((r) => r.names.en || r.names.ru || r.names.uz);
}

export async function run() {
  const curated = readJson(path('scripts/manual/wikidata-ids.json'), {});
  const prevForeign = readJson(OUT_FOREIGN);
  const prevUz = readJson(OUT_UZ);
  const failures = [];
  const countryOf = {};
  for (const [iso, [cq, limit]] of Object.entries(COUNTRIES)) {
    try {
      const rows = await sparql(topQuery(cq, limit));
      if (process.env.DEBUG) console.error(`${iso}: ${rows.length}`);
      for (const r of rows) countryOf[qid(r.u.value)] ??= iso;
    } catch (error) {
      // Keep last month's list for this country instead of dropping it.
      failures.push(`${iso}: ${error.message}`);
      for (const u of prevForeign?.universities ?? [])
        if (u.country === iso) countryOf[u.qid] ??= iso;
    }
    await sleep(400);
  }
  // Make sure every curated foreign university is included.
  const curatedForeign = Object.values(curated).filter((q) => !countryOf[q]);
  if (curatedForeign.length) {
    const ents = await getEntities(curatedForeign, 'claims');
    const isoByQid = Object.fromEntries(Object.entries(COUNTRIES).map(([iso, [q]]) => [q, iso]));
    for (const q of curatedForeign) {
      const iso = isoByQid[claimIds(ents[q], 'P17')[0]];
      if (iso && iso !== 'UZ') countryOf[q] = iso;
    }
  }
  const foreignIds = Object.keys(countryOf);
  const foreign = await hydrate(
    foreignIds,
    Object.fromEntries(foreignIds.map((q) => [q, { country: countryOf[q] }])),
  );

  let uz;
  try {
    const uzIds = (await sparql(UZ_QUERY)).map((r) => qid(r.u.value));
    uz = await hydrate(uzIds, Object.fromEntries(uzIds.map((q) => [q, { country: 'UZ' }])));
  } catch (error) {
    failures.push(`Uzbekistan: ${error.message}`);
    uz = prevUz?.universities ?? [];
  }

  assertNotShrunk(
    'Wikidata foreign universities',
    foreign.length,
    prevForeign?.universities?.length,
  );
  assertNotShrunk('Wikidata Uzbek institutions', uz.length, prevUz?.universities?.length);
  if (foreign.length < 300)
    throw new Error(`Only ${foreign.length} foreign universities from Wikidata.`);

  const source = { name: 'Wikidata', url: 'https://www.wikidata.org' };
  const sort = (list) => list.sort((a, b) => a.qid.localeCompare(b.qid, 'en', { numeric: true }));
  writeJson(OUT_FOREIGN, stamp(prevForeign, { source, universities: sort(foreign) }));
  writeJson(OUT_UZ, stamp(prevUz, { source, universities: sort(uz) }));
  const summary = `${foreign.length} foreign universities, ${uz.length} institutions in Uzbekistan`;
  if (failures.length) {
    // Data that could be refreshed was saved; report the rest as a failure.
    throw new Error(
      `${summary}, but some queries failed (old data kept):\n  ${failures.join('\n  ')}`,
    );
  }
  return summary;
}

if (isMain(import.meta.url)) {
  run().then(console.log, (e) => {
    console.error(e.message);
    process.exit(1);
  });
}
