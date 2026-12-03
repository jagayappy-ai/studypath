// Refreshes every data source and writes the result to Supabase.
// A failing source never deletes data: its previous file in data/sources stays
// in place and the database keeps its rows. The run is logged in the sync_runs
// table, and the process exits with code 1 if anything failed, so CI shows a
// red run.
//
//   node scripts/update-data.mjs            every step
//   node scripts/update-data.mjs rates      one source, then the sync
import { run as fetchFaculties } from './fetch-faculties.mjs';
import { run as fetchHipolabs } from './fetch-hipolabs.mjs';
import { run as fetchMedia } from './fetch-media.mjs';
import { run as fetchRates } from './fetch-rates.mjs';
import { run as fetchScorecard } from './fetch-scorecard.mjs';
import { run as fetchUzbekistan } from './fetch-uzbekistan.mjs';
import { run as fetchWikidata } from './fetch-wikidata.mjs';
import { adminClient } from './lib/supabase.mjs';
import { sync } from './sync-supabase.mjs';

const only = process.argv.slice(2);
const steps = [
  ['uzbekistan', fetchUzbekistan],
  ['wikidata', fetchWikidata],
  ['faculties', fetchFaculties],
  ['hipolabs', fetchHipolabs],
  ['rates', fetchRates],
  ['scorecard', fetchScorecard],
  ['media', fetchMedia],
];

const db = adminClient();
const lines = [];
const log = (line) => {
  lines.push(line);
  console.log(line);
};

// A run asked for in the admin panel already has a row; otherwise make one.
const requestedId = Number(process.env.SYNC_RUN_ID) || null;
const trigger = process.env.SYNC_TRIGGER || (process.env.CI ? 'schedule' : 'local');
async function startRun() {
  const row = { status: 'running', started_at: new Date().toISOString() };
  if (requestedId) {
    const { error } = await db.from('sync_runs').update(row).eq('id', requestedId);
    if (error) throw new Error(`sync_runs: ${error.message}`);
    return requestedId;
  }
  const { data, error } = await db
    .from('sync_runs')
    .insert({ ...row, source: only.length ? only.join(',') : 'all', trigger })
    .select('id')
    .single();
  if (error) throw new Error(`sync_runs: ${error.message}`);
  return data.id;
}

async function finishRun(id, status, counts) {
  const { error } = await db
    .from('sync_runs')
    .update({
      status,
      finished_at: new Date().toISOString(),
      counts,
      log: lines.join('\n').slice(-20000),
    })
    .eq('id', id);
  if (error) console.error(`sync_runs: ${error.message}`);
}

const runId = await startRun();
const failures = [];
for (const [name, step] of steps) {
  if (only.length && !only.includes(name)) continue;
  const started = Date.now();
  try {
    const result = await step();
    log(`ok   ${name.padEnd(11)} ${result} (${Math.round((Date.now() - started) / 1000)}s)`);
  } catch (error) {
    failures.push(name);
    log(`FAIL ${name.padEnd(11)} ${error.message}`);
  }
}

let counts = {};
try {
  const started = Date.now();
  counts = await sync({ log: () => {} });
  log(`ok   ${'database'.padEnd(11)} (${Math.round((Date.now() - started) / 1000)}s)`);
} catch (error) {
  failures.push('database');
  log(`FAIL ${'database'.padEnd(11)} ${error.message}`);
}

if (failures.length) {
  log(`Failed: ${failures.join(', ')}. Previous data was kept for these sources.`);
  await finishRun(runId, 'failed', counts);
  process.exit(1);
}
await finishRun(runId, 'success', counts);
