// Downloads official logos (Wikidata P154) and campus photos (P18) from
// Wikimedia Commons, converts them to small WebP files in public/logos and
// public/photos, and records the author and licence of every photo.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { getBuffer, getJson, mapLimit, sleep } from './lib/http.mjs';
import { GENERATED, RAW, isMain, path, readJson, writeJson } from './lib/io.mjs';

const OUT = `${RAW}/media.json`;
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const LOGO_DIR = path('public/logos');
const PHOTO_DIR = path('public/photos');

const stripHtml = (s) =>
  (s ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Image info for up to 50 Commons files at once. */
async function imageInfo(files, width) {
  const out = {};
  for (let i = 0; i < files.length; i += 50) {
    const batch = files.slice(i, i + 50);
    const url = `${COMMONS}?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=${width}&titles=${encodeURIComponent(batch.map((f) => `File:${f}`).join('|'))}`;
    const json = await getJson(url);
    const normalized = Object.fromEntries(
      (json.query?.normalized ?? []).map((n) => [n.to, n.from]),
    );
    for (const page of json.query?.pages ?? []) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const title = normalized[page.title] ?? page.title;
      const meta = info.extmetadata ?? {};
      out[title.replace(/^File:/, '')] = {
        thumb: info.thumburl ?? info.url,
        page: info.descriptionurl,
        author: stripHtml(meta.Artist?.value).slice(0, 120) || null,
        license: stripHtml(meta.LicenseShortName?.value) || null,
        licenseUrl: meta.LicenseUrl?.value ?? null,
      };
    }
    await sleep(300);
  }
  return out;
}

async function convert(kind, qid, url) {
  const input = await getBuffer(url, { timeout: 60_000 });
  const image = sharp(input, { density: 144 }).rotate();
  const out =
    kind === 'logo'
      ? await image
          .resize(160, 160, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .webp({ quality: 82, alphaQuality: 90 })
          .toBuffer()
      : await image
          .resize(720, 480, { fit: 'cover', position: 'attention' })
          .webp({ quality: 58 })
          .toBuffer();
  writeFileSync(`${kind === 'logo' ? LOGO_DIR : PHOTO_DIR}/${qid}.webp`, out);
  await sleep(150);
}

export async function run() {
  const site = readJson(`${GENERATED}/universities.json`);
  if (!site)
    throw new Error('Run build-data first: src/data/generated/universities.json is missing.');
  const wd = [
    readJson(`${RAW}/wikidata-foreign.json`),
    readJson(`${RAW}/wikidata-uz.json`),
  ].flatMap((d) => d?.universities ?? []);
  const byQid = new Map(wd.map((u) => [u.qid, u]));
  const used = [...new Set(site.universities.map((u) => u.qid).filter(Boolean))];
  const previous = readJson(OUT, { items: {} });
  mkdirSync(LOGO_DIR, { recursive: true });
  mkdirSync(PHOTO_DIR, { recursive: true });

  const items = {};
  const failures = [];
  for (const kind of ['logo', 'photo']) {
    const dir = kind === 'logo' ? LOGO_DIR : PHOTO_DIR;
    const wanted = used
      .map((qid) => ({ qid, file: byQid.get(qid)?.[kind === 'logo' ? 'logoFile' : 'imageFile'] }))
      .filter((w) => w.file);
    const info = await imageInfo(
      [...new Set(wanted.map((w) => w.file))],
      kind === 'logo' ? 320 : 960,
    );
    await mapLimit(wanted, 4, async ({ qid, file }) => {
      const before = previous.items[qid]?.[kind];
      const meta = info[file];
      // Unchanged file already on disk: keep it.
      if (before?.file === file && existsSync(`${dir}/${qid}.webp`)) {
        (items[qid] ??= {})[kind] = before;
        return;
      }
      if (!meta) return;
      try {
        await convert(kind, qid, meta.thumb);
        (items[qid] ??= {})[kind] = { file, ...meta, thumb: undefined };
      } catch (error) {
        failures.push(`${kind} ${qid}: ${error.message}`);
        if (before && existsSync(`${dir}/${qid}.webp`)) (items[qid] ??= {})[kind] = before;
      }
    });
    // Remove images that are no longer used.
    for (const [qid, entry] of Object.entries(previous.items)) {
      if (entry[kind] && !items[qid]?.[kind]) rmSync(`${dir}/${qid}.webp`, { force: true });
    }
  }
  const sorted = Object.fromEntries(
    Object.entries(items).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })),
  );
  const same = JSON.stringify(sorted) === JSON.stringify(previous.items);
  writeJson(OUT, {
    source: { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org' },
    fetchedAt: same ? previous.fetchedAt : new Date().toISOString().slice(0, 10),
    items: sorted,
  });
  const logos = Object.values(sorted).filter((e) => e.logo).length;
  const photos = Object.values(sorted).filter((e) => e.photo).length;
  const summary = `${logos} logos, ${photos} photos`;
  // A few broken files are normal; many mean something is wrong.
  if (failures.length > Math.max(10, used.length * 0.1))
    throw new Error(
      `${summary}; ${failures.length} downloads failed:\n  ${failures.slice(0, 20).join('\n  ')}`,
    );
  return failures.length ? `${summary} (${failures.length} skipped)` : summary;
}

if (isMain(import.meta.url)) {
  run().then(console.log, (e) => {
    console.error(e.message);
    process.exit(1);
  });
}
