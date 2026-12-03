import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const GENERATED = resolve(ROOT, 'src/data/generated');
/** Raw downloads from each source (input of build-data). */
export const RAW = resolve(ROOT, 'data/sources');
export const path = (...parts) => resolve(ROOT, ...parts);

export function readJson(file, fallback = null) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

/**
 * Writes JSON atomically (temp file + rename) so a crash never leaves a
 * half-written file. Returns true when the content actually changed.
 */
export function writeJson(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  const text = `${JSON.stringify(data, null, 1)}\n`;
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return false;
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
  return true;
}

export const today = () => new Date().toISOString().slice(0, 10);

/**
 * Refuses to replace a dataset with one that is suspiciously smaller,
 * which usually means the source changed its layout.
 */
export function assertNotShrunk(label, nextCount, previousCount, minRatio = 0.8) {
  if (previousCount && nextCount < previousCount * minRatio) {
    throw new Error(
      `${label}: got ${nextCount} items, previously ${previousCount}. The source may have changed; keeping the old data.`,
    );
  }
}

/** Keeps the previous date when the payload is identical, so unchanged data creates no commit. */
export function stamp(previous, payload, key = 'universities') {
  const same = previous && JSON.stringify(previous[key]) === JSON.stringify(payload[key]);
  return { ...payload, fetchedAt: same ? previous.fetchedAt : today() };
}

/** True when the module is the script being executed directly with node. */
export const isMain = (metaUrl) => {
  const script = process.argv[1];
  return Boolean(script) && fileURLToPath(metaUrl) === resolve(script);
};
