// Official USD exchange rate from the Central Bank of Uzbekistan (cbu.uz),
// used to show contract fees in dollars next to the so'm amount.
import { getJson } from './lib/http.mjs';
import { RAW, isMain, readJson, writeJson } from './lib/io.mjs';

const OUT = `${RAW}/rates.json`;
const URL = 'https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/';

export async function run() {
  const [usd] = await getJson(URL);
  const rate = Number(usd?.Rate);
  if (!Number.isFinite(rate) || rate < 1000 || rate > 100_000)
    throw new Error(`Unexpected USD rate: ${usd?.Rate}`);
  const [d, m, y] = String(usd.Date).split('.');
  const previous = readJson(OUT);
  // Only rewrite when the rate moved by more than 1%, to avoid daily commits.
  if (previous && Math.abs(previous.usdUzs - rate) / previous.usdUzs < 0.01)
    return `USD ${previous.usdUzs} (unchanged)`;
  writeJson(OUT, {
    usdUzs: rate,
    date: `${y}-${m}-${d}`,
    source: {
      name: "O'zbekiston Respublikasi Markaziy banki",
      url: 'https://cbu.uz/uz/arkhiv-kursov-valyut/',
    },
  });
  return `USD ${rate}`;
}

if (isMain(import.meta.url)) {
  run().then(console.log, (e) => {
    console.error(e.message);
    process.exit(1);
  });
}
