// Downloads official logos (Wikidata P154) and campus photos (P18) from
// Wikimedia Commons and converts them to WebP in data/media (uploaded to
// Supabase Storage by sync-supabase.mjs), with the author and licence of every
// photo. Photos are kept only when the original is at least 1600px wide, and
// are stored in several widths for srcset: photos/<qid>-<width>.webp.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { getBuffer, getJson, mapLimit, sleep } from './lib/http.mjs';
import { build } from './build-data.mjs';
import { RAW, isMain, path, readJson, writeJson } from './lib/io.mjs';

const OUT = `${RAW}/media.json`;
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const LOGO_DIR = path('data/media/logos');
const PHOTO_DIR = path('data/media/photos');
const PHOTO_WIDTHS = [640, 1280, 1920, 2560];
const MIN_PHOTO_WIDTH = 1600;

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
    const url = `${COMMONS}?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=${width}&titles=${encodeURIComponent(batch.map((f) => `File:${f}`).join('|'))}`;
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
        width: info.width,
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

/** Widths a photo is stored in: the standard ones, capped at the original width. */
const photoWidths = (original) => [...new Set(PHOTO_WIDTHS.map((w) => Math.min(w, original)))];

async function convert(kind, qid, url, width) {
  const input = await getBuffer(url, { timeout: 120_000 });
  if (kind === 'logo') {
    const out = await sharp(input, { density: 144 })
      .rotate()
      .resize(160, 160, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 82, alphaQuality: 90 })
      .toBuffer();
    writeFileSync(`${LOGO_DIR}/${qid}.webp`, out);
    await sleep(150);
    return undefined;
  }
  const real = (await sharp(input).rotate().metadata()).width ?? width;
  if (!real || real < MIN_PHOTO_WIDTH) throw new Error(`too small (${real}px)`);
  const widths = photoWidths(Math.min(real, width ?? real));
  for (const w of widths) {
    const out = await sharp(input)
      .rotate()
      .resize(w, Math.round((w * 9) / 16), {
        fit: 'cover',
        position: 'attention',
        withoutEnlargement: true,
      })
      .webp({ quality: 85, effort: 5 })
      .toBuffer();
    writeFileSync(`${PHOTO_DIR}/${qid}-${w}.webp`, out);
  }
  await sleep(150);
  return widths;
}

export async function run() {
  const site = build();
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
      kind === 'logo' ? 320 : 3840,
    );
    await mapLimit(wanted, 4, async ({ qid, file }) => {
      const before = previous.items[qid]?.[kind];
      const meta = info[file];
      // Unchanged file already processed (photos are already in storage): keep it.
      const done = kind === 'logo' ? existsSync(`${dir}/${qid}.webp`) : !!before?.widths;
      if (before?.file === file && done) {
        (items[qid] ??= {})[kind] = before;
        return;
      }
      if (!meta) return;
      if (kind === 'photo' && (meta.width ?? 0) < MIN_PHOTO_WIDTH) return;
      try {
        const widths = await convert(kind, qid, meta.thumb, meta.width);
        (items[qid] ??= {})[kind] = { file, ...meta, thumb: undefined, width: undefined, widths };
      } catch (error) {
        failures.push(`${kind} ${qid}: ${error.message}`);
        if (before && done) (items[qid] ??= {})[kind] = before;
      }
    });
    // Remove logos that are no longer used.
    if (kind === 'logo')
      for (const [qid, entry] of Object.entries(previous.items)) {
        if (entry.logo && !items[qid]?.logo) rmSync(`${dir}/${qid}.webp`, { force: true });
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
