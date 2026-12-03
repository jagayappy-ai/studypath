// Links foreign universities to fields of study through their faculties,
// schools and departments on Wikidata (P749 parent organisation, P361 part
// of, P355 subsidiary, P527 has part) and their "field of work" (P101).
import { sleep } from './lib/http.mjs';
import { classifyDiscipline, classifyFaculty } from './lib/classify.mjs';
import { RAW, isMain, readJson, stamp, writeJson } from './lib/io.mjs';
import { qid, sparql } from './lib/wikidata.mjs';

const OUT = `${RAW}/wikidata-faculties.json`;

const partsQuery = (ids) => `SELECT DISTINCT ?u ?part ?en ?ru ?de WHERE {
  VALUES ?u { ${ids.map((i) => `wd:${i}`).join(' ')} }
  { ?part wdt:P749 ?u } UNION { ?part wdt:P361 ?u } UNION { ?u wdt:P355 ?part } UNION { ?u wdt:P527 ?part }
  FILTER NOT EXISTS { ?part wdt:P576 ?closed }
  OPTIONAL { ?part rdfs:label ?en FILTER(LANG(?en) = 'en') }
  OPTIONAL { ?part rdfs:label ?ru FILTER(LANG(?ru) = 'ru') }
  OPTIONAL { ?part rdfs:label ?de FILTER(LANG(?de) = 'de') }
}`;

const fieldsQuery = (ids) => `SELECT DISTINCT ?u ?label WHERE {
  VALUES ?u { ${ids.map((i) => `wd:${i}`).join(' ')} }
  ?u wdt:P101 ?f . ?f rdfs:label ?label FILTER(LANG(?label) = 'en')
}`;

export async function run() {
  const foreign = readJson(`${RAW}/wikidata-foreign.json`)?.universities ?? [];
  if (!foreign.length) throw new Error('Run fetch-wikidata first.');
  const previous = readJson(OUT, { items: {} });
  const ids = foreign.map((u) => u.qid);
  const items = {};
  const failures = [];
  for (let i = 0; i < ids.length; i += 60) {
    const batch = ids.slice(i, i + 60);
    try {
      const parts = await sparql(partsQuery(batch));
      await sleep(500);
      const disciplines = await sparql(fieldsQuery(batch));
      await sleep(500);
      const units = new Map();
      for (const r of parts) {
        const u = qid(r.u.value);
        const name = r.en?.value ?? r.de?.value ?? r.ru?.value;
        if (!name) continue;
        const fields = classifyFaculty(name);
        if (!fields.length) continue;
        const key = `${u}|${qid(r.part.value)}`;
        if (!units.has(key)) units.set(key, { u, qid: qid(r.part.value), name, fields });
      }
      for (const unit of units.values()) {
        const entry = (items[unit.u] ??= { faculties: [], disciplines: [] });
        entry.faculties.push({ qid: unit.qid, name: unit.name, fields: unit.fields });
      }
      for (const r of disciplines) {
        const u = qid(r.u.value);
        const fields = classifyDiscipline(r.label.value);
        if (!fields.length) continue;
        const entry = (items[u] ??= { faculties: [], disciplines: [] });
        entry.disciplines.push({ name: r.label.value, fields });
      }
      if (process.env.DEBUG) console.error(`${i + batch.length}/${ids.length}`);
    } catch (error) {
      failures.push(`${batch[0]}…: ${error.message}`);
      for (const q of batch) if (previous.items[q]) items[q] = previous.items[q];
    }
  }
  for (const entry of Object.values(items))
    entry.faculties.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const sorted = Object.fromEntries(
    Object.entries(items).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })),
  );
  writeJson(
    OUT,
    stamp(
      previous,
      {
        source: { name: 'Wikidata', url: 'https://www.wikidata.org' },
        items: sorted,
      },
      'items',
    ),
  );
  const summary = `${Object.keys(sorted).length} universities linked to fields through faculties`;
  if (failures.length) throw new Error(`${summary}; failed batches:\n  ${failures.join('\n  ')}`);
  return summary;
}

if (isMain(import.meta.url)) {
  run().then(console.log, (e) => {
    console.error(e.message);
    process.exit(1);
  });
}
