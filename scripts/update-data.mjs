// Refreshes every data source, then rebuilds the site data.
// A failing source never deletes data: its previous file stays in place.
// The process exits with code 1 if anything failed, so CI shows a red run.
import { run as buildData } from './build-data.mjs';
import { run as fetchFaculties } from './fetch-faculties.mjs';
import { run as fetchHipolabs } from './fetch-hipolabs.mjs';
import { run as fetchMedia } from './fetch-media.mjs';
import { run as fetchRates } from './fetch-rates.mjs';
import { run as fetchUzbekistan } from './fetch-uzbekistan.mjs';
import { run as fetchWikidata } from './fetch-wikidata.mjs';

const only = process.argv.slice(2);
const steps = [
  ['uzbekistan', fetchUzbekistan],
  ['wikidata', fetchWikidata],
  ['faculties', fetchFaculties],
  ['hipolabs', fetchHipolabs],
  ['rates', fetchRates],
  ['build', buildData],
  ['media', fetchMedia],
  ['build', buildData],
];

const failures = [];
for (const [name, step] of steps) {
  if (only.length && !only.includes(name) && name !== 'build') continue;
  const started = Date.now();
  try {
    const result = await step();
    console.log(
      `ok   ${name.padEnd(11)} ${result} (${Math.round((Date.now() - started) / 1000)}s)`,
    );
  } catch (error) {
    failures.push(name);
    console.error(`FAIL ${name.padEnd(11)} ${error.message}`);
  }
}

if (failures.length) {
  console.error(`\nFailed: ${failures.join(', ')}. Previous data was kept for these sources.`);
  process.exit(1);
}
