// Fails when university data is shipped with the website instead of being
// read from Supabase: JSON imported into src (other than interface texts in
// src/i18n), data folders in src or public, or data found in the built files.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { path } from './lib/io.mjs';

const problems = [];
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

for (const dir of ['src/data', 'public/data']) {
  if (existsSync(path(dir))) problems.push(`${dir} must not exist: data lives in Supabase`);
}

const IMPORT = /(?:import|export)[^'"]*from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
for (const file of [...walk(path('src')), ...walk(path('admin/src'))]) {
  const rel = relative(path(), file).split(sep).join('/');
  if (rel.endsWith('.json') && !rel.startsWith('src/i18n/'))
    problems.push(`${rel}: JSON data file in src`);
  if (!/\.(ts|tsx|js|jsx)$/.test(rel) || rel.startsWith('src/i18n/')) continue;
  for (const m of readFileSync(file, 'utf8').matchAll(IMPORT)) {
    const spec = m[1] ?? m[2];
    if (spec.endsWith('.json') || /(^|\/)data(\/|$)/.test(spec.replace(/^@\//, '')))
      problems.push(`${rel}: imports ${spec}`);
  }
}

// Text that only appears in the university data, never in the interface.
const MARKERS = ['Massachusetts Institute of Technology', 'Toshkent davlat iqtisodiyot', 'dtm-326'];
for (const out of ['dist', 'dist-admin'].filter((dir) => existsSync(path(dir)))) {
  for (const file of walk(path(out)).filter((f) => /\.(js|json|html)$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    for (const marker of MARKERS)
      if (text.includes(marker))
        problems.push(`${relative(path(), file)}: contains university data ("${marker}")`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('No data files in the app.');
