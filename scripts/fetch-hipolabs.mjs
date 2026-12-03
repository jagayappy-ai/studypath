// Downloads the open Hipolabs university list (name, country, website). It is
// used to fill in websites that Wikidata does not have.
import { getJson } from './lib/http.mjs';
import { assertNotShrunk, RAW, isMain, readJson, stamp, writeJson } from './lib/io.mjs';

const OUT = `${RAW}/hipolabs.json`;
const URL = 'http://universities.hipolabs.com/search';

export async function run() {
  const previous = readJson(OUT);
  const raw = await getJson(URL, { timeout: 120_000 });
  if (!Array.isArray(raw)) throw new Error('Hipolabs: unexpected response.');
  const universities = raw
    .filter((u) => u.name && u.alpha_two_code)
    .map((u) => ({
      name: u.name.trim(),
      country: u.alpha_two_code,
      website: u.web_pages?.[0] ?? null,
      domains: u.domains ?? [],
    }))
    .sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name));
  assertNotShrunk('Hipolabs universities', universities.length, previous?.universities?.length);
  if (universities.length < 5000) throw new Error(`Hipolabs: only ${universities.length} entries.`);
  const changed = writeJson(
    OUT,
    stamp(previous, {
      source: {
        name: 'Hipolabs universities list',
        url: 'https://github.com/Hipo/university-domains-list',
      },
      universities,
    }),
  );
  return `${universities.length} universities${changed ? '' : ' (no changes)'}`;
}

if (isMain(import.meta.url)) {
  run().then(console.log, (e) => {
    console.error(e.message);
    process.exit(1);
  });
}
