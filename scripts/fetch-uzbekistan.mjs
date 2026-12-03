// Fetches every state and private university in Uzbekistan from the official
// admissions portal of the Knowledge and Skills Assessment Agency (my.uzbmb.uz):
// directions of study, entrance subjects, quotas and passing scores by year.
import { parse } from 'node-html-parser';
import { getText, mapLimit, sleep } from './lib/http.mjs';
import { assertNotShrunk, RAW, isMain, readJson, stamp, writeJson } from './lib/io.mjs';

const BASE = 'https://my.uzbmb.uz';
const OUT = `${RAW}/uz-dtm.json`;

const clean = (s) =>
  (s ?? '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const toNumber = (s) => {
  const v = clean(s).replace(/\s/g, '').replace(',', '.');
  if (!v || v === '-') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** The list page groups universities into region tabs. */
async function fetchList() {
  const root = parse(await getText(`${BASE}/university/1`));
  const regions = new Map();
  for (const tab of root.querySelectorAll('.bd-university-tkey')) {
    regions.set(tab.getAttribute('data-id'), clean(tab.text));
  }
  const unis = new Map();
  for (const pane of root.querySelectorAll('.bd-university-tab-content')) {
    const region = regions.get(pane.getAttribute('data-id')) ?? null;
    for (const a of pane.querySelectorAll('a[href^="/university-about-direction/"]')) {
      const id = Number(a.getAttribute('href').split('/').pop());
      const spans = a.querySelectorAll('span');
      const name = clean(spans[1]?.text);
      const badge = clean(a.querySelector('.badge')?.text);
      if (!id || !name || unis.has(id)) continue;
      unis.set(id, {
        dtmId: id,
        name,
        ownership: badge === 'Nodavlat' ? 'private' : 'state',
        region,
      });
    }
  }
  if (unis.size === 0)
    throw new Error('University list is empty: the page layout probably changed.');
  return [...unis.values()];
}

function parseDirection(box) {
  const header = box.querySelector('.accordion-button');
  const headDivs = header?.querySelectorAll('div > div') ?? [];
  const name = clean(headDivs[0]?.text);
  const tags = header?.querySelectorAll('span').map((s) => clean(s.text)) ?? [];
  const cells = {};
  for (const col of box.querySelectorAll('.bd-accordion-table-body .col')) {
    const key = clean(col.querySelector('span')?.text);
    const value = clean(col.text.replace(col.querySelector('span')?.text ?? '', ''));
    if (key) cells[key] = value;
  }
  const scores = {};
  for (const row of box.querySelectorAll('.bd-accordion-table-body')) {
    const first = clean(row.querySelector('div')?.text);
    const kind = /Grand/i.test(first) ? 'grant' : /Kontrakt/i.test(first) ? 'contract' : null;
    if (!kind || !/O'tish bali/i.test(first)) continue;
    // A hidden grant row means the direction has no state grant places.
    const hidden = row.classList.contains('d-none');
    for (const div of row.querySelectorAll(':scope > div').slice(1)) {
      const y = Number(clean(div.querySelector('span')?.text));
      const value = toNumber(div.text.replace(div.querySelector('span')?.text ?? '', ''));
      if (!y) continue;
      scores[y] ??= { year: y, grant: null, contract: null };
      scores[y][kind] = hidden || !value ? null : value;
    }
  }
  return {
    id: Number(box.getAttribute('data-key')),
    name,
    form: tags[0] ?? null,
    language: tags[1] ?? null,
    subjects: [cells['Fan 1'], cells['Fan 2']].filter((s) => s && s !== '-'),
    contractFee: toNumber(cells['Kontrakt miqdori']),
    grantQuota: toNumber(cells['Grand soni']),
    contractQuota: toNumber(cells['Kontrakt soni']),
    scores: Object.values(scores).sort((a, b) => b.year - a.year),
  };
}

async function fetchUniversity(u) {
  const url = `${BASE}/university-about-direction/${u.dtmId}`;
  const html = await getText(url);
  await sleep(250);
  const root = parse(html);
  const info = {};
  for (const span of root.querySelectorAll('span')) {
    const t = clean(span.text);
    const m = t.match(/^(Telefon raqam|Pochta manzil|Web sayt):\s*(.+)$/);
    if (m) info[m[1]] = m[2];
    else if (/Respublikasi,/.test(t) && t.length < 200 && !info.address) info.address = t;
  }
  const directions = root
    .querySelectorAll('.card_box')
    .map(parseDirection)
    .filter((d) => d.name);
  // Directions are paginated (20 per page) and each page only links to the
  // next one, so follow the "next" link until there is none.
  const nextPage = (page) => {
    const href = page.querySelector('.page-next:not(.disabled) a.page-link')?.getAttribute('href');
    const n = Number(href?.match(/page=(\d+)/)?.[1]);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  let page = nextPage(root);
  for (let guard = 0; page && guard < 50; guard += 1) {
    const more = parse(await getText(`${url}?page=${page}`));
    await sleep(250);
    directions.push(
      ...more
        .querySelectorAll('.card_box')
        .map(parseDirection)
        .filter((d) => d.name),
    );
    const following = nextPage(more);
    page = following && following > page ? following : null;
  }
  const seen = new Set();
  const unique = directions.filter((d) => !seen.has(d.id) && seen.add(d.id));
  let website = info['Web sayt'] ?? null;
  if (website && !/^https?:\/\//.test(website)) website = `https://${website}`;
  return {
    ...u,
    website,
    phone: info['Telefon raqam'] ?? null,
    email: info['Pochta manzil'] ?? null,
    address: info.address ?? null,
    sourceUrl: url,
    directions: unique,
  };
}

/**
 * The portal only shows the last few years. Keep older years we already
 * stored, so the score history grows instead of being cut off.
 */
function mergeHistory(universities, previous) {
  if (!previous?.universities) return;
  const key = (uniId, d) => `${uniId}|${d.name}|${d.form}|${d.language}`;
  const old = new Map();
  for (const u of previous.universities)
    for (const d of u.directions) old.set(key(u.dtmId, d), d.scores);
  for (const u of universities) {
    for (const d of u.directions) {
      const before = old.get(key(u.dtmId, d));
      if (!before) continue;
      const years = new Set(d.scores.map((s) => s.year));
      d.scores = [...d.scores, ...before.filter((s) => !years.has(s.year))].sort(
        (a, b) => b.year - a.year,
      );
    }
  }
}

export async function run() {
  const previous = readJson(OUT);
  const list = await fetchList();
  assertNotShrunk('Uzbek universities', list.length, previous?.universities?.length);
  const universities = await mapLimit(list, 3, fetchUniversity);
  const directions = universities.reduce((n, u) => n + u.directions.length, 0);
  if (directions < 500)
    throw new Error(`Only ${directions} directions parsed: the page layout probably changed.`);
  const withScores = universities
    .flatMap((u) => u.directions)
    .filter((d) => d.scores.length).length;
  if (withScores < directions * 0.5)
    throw new Error(`Only ${withScores}/${directions} directions have scores.`);
  const prevDirections = previous?.universities?.reduce((n, u) => n + u.directions.length, 0);
  assertNotShrunk('Uzbek directions', directions, prevDirections);
  mergeHistory(universities, previous);

  const changed = writeJson(
    OUT,
    stamp(previous, {
      source: { name: 'Bilim va malakalarni baholash agentligi', url: `${BASE}/university/1` },
      universities: universities.sort((a, b) => a.dtmId - b.dtmId),
    }),
  );
  return `${universities.length} universities, ${directions} directions${changed ? '' : ' (no changes)'}`;
}

if (isMain(import.meta.url)) {
  run().then(console.log, (e) => {
    console.error(e.message);
    process.exit(1);
  });
}
