// Merges the raw downloads in data/sources into the compact JSON files the
// site loads (src/data/generated). Nothing here calls the network.
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import {
  classifyDirection,
  classifyUniversityName,
  isMasters,
  normalize,
} from './lib/classify.mjs';
import { GENERATED, RAW, isMain, path, readJson, writeJson } from './lib/io.mjs';

const REGIONS = {
  'Toshkent shahri': ['Toshkent shahri', 'г. Ташкент', 'Tashkent city'],
  'Toshkent viloyati': ['Toshkent viloyati', 'Ташкентская область', 'Tashkent region'],
  'Andijon viloyati': ['Andijon viloyati', 'Андижанская область', 'Andijan region'],
  'Buxoro viloyati': ['Buxoro viloyati', 'Бухарская область', 'Bukhara region'],
  'Farg‘ona viloyati': ['Farg‘ona viloyati', 'Ферганская область', 'Fergana region'],
  'Jizzax viloyati': ['Jizzax viloyati', 'Джизакская область', 'Jizzakh region'],
  'Namangan viloyati': ['Namangan viloyati', 'Наманганская область', 'Namangan region'],
  'Navoiy viloyati': ['Navoiy viloyati', 'Навоийская область', 'Navoiy region'],
  'Qashqadaryo viloyati': ['Qashqadaryo viloyati', 'Кашкадарьинская область', 'Kashkadarya region'],
  'Qoraqalpog‘iston Respublikasi': [
    'Qoraqalpog‘iston Respublikasi',
    'Республика Каракалпакстан',
    'Republic of Karakalpakstan',
  ],
  'Samarqand viloyati': ['Samarqand viloyati', 'Самаркандская область', 'Samarkand region'],
  'Sirdaryo viloyati': ['Sirdaryo viloyati', 'Сырдарьинская область', 'Syrdarya region'],
  'Surxondaryo viloyati': [
    'Surxondaryo viloyati',
    'Сурхандарьинская область',
    'Surkhandarya region',
  ],
  'Xorazm viloyati': ['Xorazm viloyati', 'Хорезмская область', 'Khorezm region'],
};
const regionText = (r) => {
  const v = REGIONS[r] ?? [r, r, r];
  return { uz: v[0], ru: v[1], en: v[2] };
};

const LANGUAGES = {
  'O‘zbekcha': 'uz',
  Ruscha: 'ru',
  Qoraqalpoqcha: 'kaa',
  'Ingliz tili': 'en',
  Qozoqcha: 'kk',
  Tojikcha: 'tg',
  "Qirg'izcha": 'ky',
  Turkmancha: 'tk',
};
const FORMS = {
  Kunduzgi: 'full-time',
  Kechki: 'evening',
  Sirtqi: 'part-time',
  'PART-TIME': 'part-time',
  Masofaviy: 'distance',
  Magistratura: 'full-time',
};

const cleanDomain = (d) =>
  (d ?? '')
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '');

function slugify(s) {
  return normalize(s)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
}

/** Short names only when they are a Latin abbreviation (Wikidata mixes scripts). */
const latinShort = (s) => (s && /^[A-Za-z0-9 .&'-]{2,12}$/.test(s) ? s : undefined);
const count = (q) => (typeof q === 'number' ? q : q?.value) || undefined;
const textOf = (names) => Object.fromEntries(Object.entries(names ?? {}).filter(([, v]) => v));
const hasFile = (dir, qid) => qid && existsSync(path(`public/${dir}/${qid}.webp`));

function media(qid, credits) {
  const out = {};
  if (hasFile('logos', qid)) out.logo = `/logos/${qid}.webp`;
  if (hasFile('photos', qid)) {
    out.photo = `/photos/${qid}.webp`;
    const c = credits[qid]?.photo;
    if (c)
      out.photoCredit = {
        author: c.author,
        license: c.license,
        licenseUrl: c.licenseUrl,
        url: c.page,
      };
  }
  return out;
}

function cityOf(w) {
  if (!w?.city) return undefined;
  const { en, ru, uz } = w.city.names;
  const any = en ?? ru ?? uz;
  return any ? { uz: uz ?? en ?? any, ru: ru ?? en ?? any, en: en ?? any } : undefined;
}

export function build() {
  const dtm = readJson(`${RAW}/uz-dtm.json`);
  const wdForeign = readJson(`${RAW}/wikidata-foreign.json`);
  const wdUz = readJson(`${RAW}/wikidata-uz.json`);
  const hipo = readJson(`${RAW}/hipolabs.json`);
  const rates = readJson(`${RAW}/rates.json`);
  const credits = readJson(`${RAW}/media.json`, { items: {} }).items;
  const curated = readJson(path('scripts/manual/wikidata-ids.json'), {});
  const branches = readJson(path('scripts/manual/uz-branches.json')).universities;
  if (!dtm || !wdForeign || !wdUz)
    throw new Error('Raw data is missing: run the fetch scripts first.');

  const keyByQid = Object.fromEntries(Object.entries(curated).map(([k, q]) => [q, k]));
  const used = new Set();
  const uniqueId = (base, qid) => {
    let id = base || qid?.toLowerCase() || 'university';
    if (used.has(id)) id = `${id}-${(qid ?? String(used.size)).toLowerCase()}`;
    used.add(id);
    return id;
  };

  // Hipolabs websites by normalised name, to fill gaps in Wikidata.
  const hipoByName = new Map();
  for (const h of hipo?.universities ?? []) hipoByName.set(`${h.country}|${normalize(h.name)}`, h);

  /* ---------- Foreign ---------- */
  const foreign = [];
  for (const w of [...wdForeign.universities].sort((a, b) => b.sitelinks - a.sitelinks)) {
    const name = w.names.en ?? w.names.ru ?? w.names.uz;
    let website = w.website;
    const hip = hipoByName.get(`${w.country}|${normalize(name)}`);
    if (!website && hip?.website) website = hip.website;
    foreign.push({
      id: uniqueId(keyByQid[w.qid] ?? slugify(name), w.qid),
      section: 'foreign',
      qid: w.qid,
      name,
      names: textOf(w.names),
      shortName: latinShort(w.shortName),
      country: w.country,
      city: cityOf(w),
      founded: w.founded,
      students: count(w.students),
      website,
      websiteSource: w.website ? 'wikidata' : website ? 'hipolabs' : undefined,
      fields: classifyUniversityName(w.names.en ?? ''),
      notability: w.sitelinks,
      wikiDescription: textOf(w.descriptions),
      ...media(w.qid, credits),
    });
  }

  /* ---------- Uzbekistan: DTM + Wikidata match ---------- */
  const wdByDomain = new Map();
  const wdByName = new Map();
  const excluded = new Set(
    readJson(path('scripts/manual/wikidata-exclude.json'), { items: [] }).items,
  );
  for (const w of wdUz.universities) {
    if (excluded.has(w.qid)) continue;
    if (w.domain) wdByDomain.set(cleanDomain(w.domain), w);
    if (w.names.uz) wdByName.set(normalize(w.names.uz), w);
  }
  const wdByQid = new Map(wdUz.universities.map((w) => [w.qid, w]));
  /*
   * Match each DTM university / branch to Wikidata. An exact Uzbek name match
   * is trusted. A website match is only used when the item is not a branch on
   * one side only and no other record claims the same item, because several
   * institutions publish a shared or wrong website.
   */
  const isBranchName = (s) => /filial|branch|филиал|kampus/i.test(s ?? '');
  const records = [
    ...dtm.universities.map((u) => ({ key: `dtm:${u.dtmId}`, name: u.name, website: u.website })),
    ...branches.map((b) => ({
      key: `branch:${b.id}`,
      name: b.name.uz,
      website: b.website,
      forced: b.wikidataKey && curated[b.wikidataKey],
    })),
  ];
  const byName = new Map();
  const byDomain = new Map();
  for (const r of records) {
    const named = r.forced ? wdByQid.get(r.forced) : wdByName.get(normalize(r.name));
    if (named) byName.set(r.key, named);
    else if (r.website) {
      const w = wdByDomain.get(cleanDomain(r.website));
      const labels = w ? Object.values(w.names).join(' ') : '';
      if (w && isBranchName(r.name) === isBranchName(labels)) byDomain.set(r.key, w);
    }
  }
  const claimed = new Set([...byName.values()].map((w) => w.qid));
  const domainUses = new Map();
  for (const w of byDomain.values()) domainUses.set(w.qid, (domainUses.get(w.qid) ?? 0) + 1);
  const matchOf = (key) => {
    const named = byName.get(key);
    if (named) return named;
    const w = byDomain.get(key);
    return w && !claimed.has(w.qid) && domainUses.get(w.qid) === 1 ? w : undefined;
  };

  const usd = rates?.usdUzs;
  const local = [];
  const directions = {};
  for (const u of dtm.universities) {
    const w = matchOf(`dtm:${u.dtmId}`);
    const dirs = u.directions.map((d) => {
      const masters = isMasters(d.name, d.form);
      return {
        id: d.id,
        name: d.name.replace(/^Magistratura\s*[-–]\s*/i, ''),
        degree: masters ? 'master' : 'bachelor',
        form: FORMS[d.form] ?? 'full-time',
        language: LANGUAGES[d.language] ?? 'uz',
        subjects: d.subjects,
        fields: classifyDirection(d.name),
        contractFee: d.contractFee ?? undefined,
        grantQuota: d.grantQuota ?? undefined,
        contractQuota: d.contractQuota ?? undefined,
        scores: d.scores.map((s) => [s.year, s.grant, s.contract]),
      };
    });
    const latestYear = Math.max(0, ...dirs.flatMap((d) => d.scores.map((s) => s[0])));
    const latest = dirs
      .map((d) => d.scores.find((s) => s[0] === latestYear)?.[2])
      .filter((v) => v != null);
    const fees = dirs.map((d) => d.contractFee).filter(Boolean);
    const id = uniqueId(w && keyByQid[w.qid] ? keyByQid[w.qid] : `dtm-${u.dtmId}`, w?.qid);
    directions[id] = dirs;
    local.push({
      id,
      section: 'local',
      qid: w?.qid,
      dtmId: u.dtmId,
      kind: 'dtm',
      name: u.name,
      names: { ...textOf(w?.names), uz: u.name },
      shortName: latinShort(w?.shortName),
      country: 'UZ',
      ownership: u.ownership,
      region: u.region,
      city: regionText(u.region),
      founded: w?.founded,
      students: count(w?.students),
      website: u.website ?? w?.website,
      phone: u.phone,
      email: u.email,
      address: u.address,
      sourceUrl: u.sourceUrl,
      fields: [...new Set(dirs.flatMap((d) => d.fields))],
      degreeLevels: [...new Set(dirs.map((d) => d.degree))].sort(),
      languages: [...new Set(dirs.map((d) => d.language))],
      directionCount: dirs.length,
      scoreYear: latestYear || undefined,
      scoreRange: latest.length ? [Math.min(...latest), Math.max(...latest)] : undefined,
      feeUzs: fees.length ? [Math.min(...fees), Math.max(...fees)] : undefined,
      tuitionUsd:
        fees.length && usd
          ? { min: Math.round(Math.min(...fees) / usd), max: Math.round(Math.max(...fees) / usd) }
          : undefined,
      notability: w?.sitelinks ?? 0,
      wikiDescription: textOf(w?.descriptions),
      ...media(w?.qid, credits),
    });
  }

  /* ---------- Foreign branch campuses in Uzbekistan ---------- */
  for (const b of branches) {
    const w = matchOf(`branch:${b.id}`);
    local.push({
      id: uniqueId(b.id, w?.qid),
      section: 'local',
      qid: w?.qid,
      kind: 'branch',
      name: b.name.en,
      names: b.name,
      shortName: b.short,
      country: 'UZ',
      ownership: b.ownership,
      region: 'Toshkent shahri',
      city: regionText('Toshkent shahri'),
      partner: b.partner,
      founded: w?.founded,
      students: count(w?.students),
      website: b.website,
      fields: b.fields,
      degreeLevels: ['bachelor', 'master'],
      languages: b.languages,
      tests: b.tests,
      notability: w?.sitelinks ?? 0,
      wikiDescription: textOf(w?.descriptions),
      ...media(w?.qid, credits),
    });
  }

  const meta = {
    updated: {
      dtm: dtm.fetchedAt,
      wikidata: wdForeign.fetchedAt,
      hipolabs: hipo?.fetchedAt,
      rates: rates?.date,
      media: readJson(`${RAW}/media.json`)?.fetchedAt,
    },
    usdUzs: usd,
    sources: {
      dtm: dtm.source.url,
      wikidata: 'https://www.wikidata.org',
      hipolabs: 'https://github.com/Hipo/university-domains-list',
      rates: 'https://cbu.uz/uz/arkhiv-kursov-valyut/',
      media: 'https://commons.wikimedia.org',
    },
  };
  return { universities: [...foreign, ...local], directions, meta };
}

export function run() {
  const { universities, directions, meta } = build();
  const strip = (o) => JSON.parse(JSON.stringify(o));
  // Photo credits are only needed on the detail page: keep them out of the
  // main data file. Names equal to the main name are not repeated.
  const credits = {};
  const slim = universities.map(({ photoCredit, ...u }) => {
    if (photoCredit) credits[u.id] = photoCredit;
    const names = Object.fromEntries(Object.entries(u.names).filter(([, v]) => v !== u.name));
    return { ...u, names };
  });
  let changed = writeJson(`${GENERATED}/universities.json`, { universities: strip(slim) });
  changed = writeJson(path('public/data/credits.json'), strip(credits)) || changed;
  changed = writeJson(`${GENERATED}/meta.json`, meta) || changed;

  // Full direction lists are fetched per university by the detail page.
  const dir = path('public/data/directions');
  mkdirSync(dir, { recursive: true });
  for (const [id, list] of Object.entries(directions))
    changed = writeJson(`${dir}/${id}.json`, strip(list)) || changed;
  for (const file of readdirSync(dir))
    if (!directions[file.replace(/\.json$/, '')]) rmSync(`${dir}/${file}`);

  // Search index: every distinct direction name with the universities that
  // offer it and the latest contract passing score there.
  const index = new Map();
  for (const [id, list] of Object.entries(directions)) {
    for (const d of list) {
      const entry = index.get(d.name) ?? { name: d.name, fields: d.fields, offers: new Map() };
      const latest = d.scores[0];
      const prev = entry.offers.get(id);
      const score = latest?.[2] ?? null;
      if (!prev)
        entry.offers.set(id, [id, d.degree === 'master' ? 1 : 0, latest?.[0] ?? null, score]);
      else if (score != null && (prev[3] == null || score < prev[3])) prev[3] = score;
      index.set(d.name, entry);
    }
  }
  const directionIndex = [...index.values()]
    .map((e) => ({ name: e.name, fields: e.fields, offers: [...e.offers.values()] }))
    .sort((a, b) => a.name.localeCompare(b.name, 'uz'));
  changed = writeJson(`${GENERATED}/direction-index.json`, directionIndex) || changed;
  const f = universities.filter((u) => u.section === 'foreign');
  const l = universities.filter((u) => u.section === 'local');
  return `${f.length} foreign, ${l.length} in Uzbekistan (${l.filter((u) => u.qid).length} matched to Wikidata), ${universities.filter((u) => u.logo).length} logos, ${universities.filter((u) => u.photo).length} photos${changed ? '' : ' (no changes)'}`;
}

if (isMain(import.meta.url)) {
  try {
    console.log(run());
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
