// Writes all university data to Supabase: the merged downloads from
// data/sources (DTM, Wikidata, Hipolabs, Central Bank, College Scorecard),
// the media files in data/media, and the hand-collected seed in
// scripts/seed (stored as unverified). Rows an admin edited are left alone.
// Nothing is deleted unless a newer copy of the same source replaces it.
import { readdirSync, readFileSync } from 'node:fs';
import { build } from './build-data.mjs';
import { SOURCE_URL as SCORECARD_URL, cipFields } from './fetch-scorecard.mjs';
import { mapLimit } from './lib/http.mjs';
import { RAW, isMain, path, readJson } from './lib/io.mjs';
import { adminClient, mediaUrl, selectAll, upsert } from './lib/supabase.mjs';

const LOCALES = ['uz', 'ru', 'en'];
const MANUAL = 'StudyPath (hand-collected)';
const GUIDANCE = 'StudyPath (general guidance)';
const DTM = 'DTM (Bilim va malakalarni baholash agentligi)';
const SCORECARD = 'College Scorecard (U.S. Department of Education)';
const WIKIDATA = 'Wikidata';

const i18n = Object.fromEntries(
  LOCALES.map((l) => [l, JSON.parse(readFileSync(path(`src/i18n/${l}.json`), 'utf8'))]),
);

function countryName(code, locale) {
  const own = i18n[locale].countries?.[code];
  if (own) return own;
  try {
    return new Intl.DisplayNames([locale, 'en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Documents usually asked abroad: a general list, not a promise of any university. */
function foreignDocuments(req, fields, degrees) {
  const docs = [
    { type: 'transcript', required: true },
    { type: 'passport', required: true },
    { type: 'language-certificate', required: true },
    { type: 'motivation-letter', required: true },
    { type: 'recommendation-letters', required: true },
    { type: 'cv', required: false },
  ];
  if (req.sat || req.act || req.sat25) docs.push({ type: 'test-scores', required: true });
  if (fields.some((f) => f === 'architecture' || f === 'design'))
    docs.push({ type: 'portfolio', required: true });
  if (degrees.includes('master') || degrees.includes('phd'))
    docs.push({ type: 'diploma', required: false });
  if (degrees.includes('phd')) docs.push({ type: 'research-proposal', required: false });
  docs.push({ type: 'financial-proof', required: false });
  return docs;
}

const nowIso = () => new Date().toISOString();
const dateIso = (d) => (d ? new Date(d).toISOString() : null);

async function uploadMedia(db, log) {
  let uploaded = 0;
  for (const dir of ['logos', 'photos']) {
    const existing = new Set();
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.storage
        .from('media')
        .list(dir, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } });
      if (error) throw new Error(`storage list: ${error.message}`);
      data.forEach((f) => existing.add(f.name));
      if (data.length < 1000) break;
    }
    const files = readdirSync(path(`data/media/${dir}`)).filter(
      (f) => f.endsWith('.webp') && !existing.has(f),
    );
    await mapLimit(files, 6, async (file) => {
      const body = readFileSync(path(`data/media/${dir}/${file}`));
      const { error } = await db.storage.from('media').upload(`${dir}/${file}`, body, {
        contentType: 'image/webp',
        cacheControl: '604800',
        upsert: true,
      });
      if (error) throw new Error(`upload ${dir}/${file}: ${error.message}`);
      uploaded++;
    });
  }
  log(`media: ${uploaded} new file(s) uploaded`);
  return uploaded;
}

/** Refuses to replace a source's rows with a much smaller set. */
function assertSize(label, next, previous) {
  if (previous > 50 && next < previous * 0.8)
    throw new Error(
      `${label}: ${next} rows instead of ${previous}; source probably changed, nothing replaced`,
    );
}

export async function sync({ log = console.log } = {}) {
  const db = adminClient();
  const counts = {};
  const { universities: built, directions, faculties, meta } = build();
  const seed = readJson(path('scripts/seed/curated.json'));
  if (!seed) throw new Error('scripts/seed/curated.json is missing');
  const fieldSeed = readJson(path('scripts/seed/fields.json'), {});
  const scorecard = readJson(`${RAW}/scorecard.json`);
  const rates = readJson(`${RAW}/rates.json`);
  const curated = new Map(seed.curated.map((u) => [u.id, u]));

  counts.media = await uploadMedia(db, log);

  /* ---- Sources ---- */
  const sources = [
    ['dtm', DTM, meta.sources.dtm, true, meta.updated.dtm],
    ['scorecard', SCORECARD, SCORECARD_URL, true, scorecard?.fetchedAt],
    [
      'cbu',
      "O'zbekiston Respublikasi Markaziy banki",
      meta.sources.rates,
      true,
      meta.updated.rates,
    ],
    ['wikidata', WIKIDATA, meta.sources.wikidata, false, meta.updated.wikidata],
    [
      'hipolabs',
      'Hipolabs university domains list',
      meta.sources.hipolabs,
      false,
      meta.updated.hipolabs,
    ],
    ['commons', 'Wikimedia Commons', meta.sources.media, false, meta.updated.media],
    ['cldr', 'Unicode CLDR', 'https://cldr.unicode.org', true, null],
    ['manual', MANUAL, 'https://github.com/jagayappy-ai/studypath', false, seed.exportedAt],
  ];
  await upsert(
    db,
    'data_sources',
    sources.map(([id, name, url, official, fetched]) => ({
      id,
      name,
      url,
      official,
      fetched_at: dateIso(fetched),
      updated_at: nowIso(),
    })),
  );

  if (rates?.usdUzs)
    await upsert(db, 'exchange_rates', [
      {
        code: 'USD',
        rate_uzs: rates.usdUzs,
        rate_date: rates.date,
        source_name: rates.source?.name ?? "O'zbekiston Respublikasi Markaziy banki",
        source_url: rates.source?.url ?? meta.sources.rates,
        fetched_at: nowIso(),
        verified: true,
      },
    ]);

  /* ---- Countries and cities ---- */
  const codes = new Set(['ZZ']);
  for (const u of built) {
    codes.add(u.country);
    if (u.partner?.country) codes.add(u.partner.country);
  }
  for (const c of seed.curated) codes.add(c.country);
  for (const code of Object.keys(seed.countryRules)) codes.add(code);
  const countryRows = [...codes].map((code) => ({
    code,
    name_uz: code === 'ZZ' ? 'Boshqa davlatlar' : countryName(code, 'uz'),
    name_ru: code === 'ZZ' ? 'Другие страны' : countryName(code, 'ru'),
    name_en: code === 'ZZ' ? 'Other countries' : countryName(code, 'en'),
    source_name: 'Unicode CLDR',
    source_url: 'https://cldr.unicode.org',
    fetched_at: nowIso(),
    verified: true,
  }));
  // New countries are added; names an admin changed are kept.
  counts.countries = await upsert(db, 'countries', countryRows, {
    onConflict: 'code',
    ignoreDuplicates: true,
  });

  const cityKey = (u) => {
    const c = curated.get(u.id)?.city ?? u.city;
    return c?.en ? { country: u.country, city: c } : null;
  };
  const cityMap = new Map();
  for (const u of [...built, ...seed.curated]) {
    const k = cityKey(u);
    if (k) cityMap.set(`${k.country}|${k.city.en}`, k);
  }
  await upsert(
    db,
    'cities',
    [...cityMap.values()].map(({ country, city }) => ({
      country_code: country,
      key: city.en,
      name_uz: city.uz || null,
      name_ru: city.ru || null,
      name_en: city.en,
      source_name: WIKIDATA,
      source_url: 'https://www.wikidata.org',
      fetched_at: nowIso(),
    })),
    { onConflict: 'country_code,key', ignoreDuplicates: true },
  );
  const cityIds = new Map(
    (await selectAll(db, 'cities', 'id, country_code, key')).map((c) => [
      `${c.country_code}|${c.key}`,
      c.id,
    ]),
  );
  counts.cities = cityIds.size;

  /* ---- Universities ---- */
  const edited = new Set(
    (await selectAll(db, 'universities', 'id', (q) => q.eq('edited_by_admin', true))).map(
      (r) => r.id,
    ),
  );
  // Universities an admin deleted stay deleted.
  const deleted = new Set(
    (await selectAll(db, 'deleted_universities', 'id')).map((r) => r.id),
  );
  const scByQid = scorecard?.schools ?? {};
  const all = built.filter((u) => !deleted.has(u.id));
  const seen = new Set(all.map((u) => u.id));
  for (const c of seed.curated)
    if (!seen.has(c.id) && !deleted.has(c.id))
      all.push({ ...c, section: 'foreign', names: { en: c.name }, notability: 0 });

  const uniRows = all.map((g) => {
    const c = curated.get(g.id);
    const sc = g.qid ? scByQid[g.qid] : undefined;
    const k = cityKey(g);
    const local = g.section === 'local';
    const branch = g.kind === 'branch';
    const overlay = branch ? seed.branchOverlays[g.id] : undefined;
    const degreeLevels = c?.degreeLevels ?? g.degreeLevels ?? (local ? ['bachelor'] : []);
    const fields = [...new Set([...(c?.fields ?? []), ...(g.fields ?? [])])];
    let facts = {
      tuition_min_usd: null,
      tuition_max_usd: null,
      acceptance_rate: null,
      facts_source_name: null,
      facts_source_url: null,
      facts_verified: false,
    };
    if (sc && (sc.tuition != null || sc.admissionRate != null)) {
      facts = {
        tuition_min_usd: sc.tuition,
        tuition_max_usd: sc.tuition,
        acceptance_rate: sc.admissionRate != null ? Math.round(sc.admissionRate * 1000) / 10 : null,
        facts_source_name: SCORECARD,
        facts_source_url: `https://collegescorecard.ed.gov/school/?${sc.ipeds}`,
        facts_verified: true,
      };
    } else if (c?.tuitionUsd || c?.acceptanceRate != null) {
      facts = {
        tuition_min_usd: c.tuitionUsd?.min ?? null,
        tuition_max_usd: c.tuitionUsd?.max ?? null,
        acceptance_rate: c.acceptanceRate ?? null,
        facts_source_name: MANUAL,
        facts_source_url: c.website ?? null,
        facts_verified: false,
      };
    } else if (overlay?.tuitionUsd) {
      facts = {
        tuition_min_usd: overlay.tuitionUsd.min,
        tuition_max_usd: overlay.tuitionUsd.max,
        acceptance_rate: null,
        facts_source_name: MANUAL,
        facts_source_url: g.website ?? null,
        facts_verified: false,
      };
    } else if (local && g.feeUzs) {
      facts = {
        ...facts,
        facts_source_name: DTM,
        facts_source_url: g.sourceUrl,
        facts_verified: true,
      };
    }
    return {
      id: g.id,
      section: g.section,
      kind: g.kind ?? null,
      qid: g.qid ?? null,
      dtm_id: g.dtmId ?? null,
      ipeds_id: sc?.ipeds ?? null,
      name: g.name,
      name_uz: g.names?.uz ?? null,
      name_ru: g.names?.ru ?? null,
      name_en: g.names?.en ?? null,
      short_name: c?.shortName ?? g.shortName ?? null,
      country_code: g.country,
      city_id: k ? (cityIds.get(`${k.country}|${k.city.en}`) ?? null) : null,
      region: g.region ?? null,
      ownership: g.ownership ?? null,
      partner_country: g.partner?.country ?? null,
      partner_name: g.partner?.name ?? null,
      founded: g.founded ?? c?.founded ?? null,
      students: sc?.students ?? g.students ?? c?.students ?? null,
      website: g.website ?? c?.website ?? null,
      website_source: g.websiteSource ?? null,
      admissions_url: sc?.priceCalculator ?? null,
      phone: g.phone ?? null,
      email: g.email ?? null,
      address: g.address ?? null,
      logo_url: mediaUrl(g.logo),
      photo_url: mediaUrl(g.photo),
      photo_credit: g.photoCredit ?? null,
      description: c?.description ?? null,
      wiki_description: g.wikiDescription ?? null,
      languages: c?.languages ?? g.languages ?? (local && !branch ? ['uz'] : []),
      degree_levels: degreeLevels,
      intake_months: c?.intakeMonths ?? (local ? [9] : []),
      fields,
      fields_source: g.fieldsSource ?? null,
      tests: g.tests ?? [],
      has_scholarship: local ? !branch : (c?.scholarships?.length ?? 0) > 0,
      rank: null,
      ...facts,
      fee_min_uzs: g.feeUzs?.[0] ?? null,
      fee_max_uzs: g.feeUzs?.[1] ?? null,
      direction_count: g.directionCount ?? null,
      score_year: g.scoreYear ?? null,
      score_min: g.scoreRange?.[0] ?? null,
      score_max: g.scoreRange?.[1] ?? null,
      notability: g.notability ?? 0,
      source_name: local && !branch ? DTM : WIKIDATA,
      source_url: g.sourceUrl ?? (g.qid ? `https://www.wikidata.org/wiki/${g.qid}` : null),
      fetched_at: dateIso(local && !branch ? meta.updated.dtm : meta.updated.wikidata),
      verified: local && !branch,
    };
  });
  const uniWrite = uniRows.filter((r) => !edited.has(r.id));
  counts.universities = await upsert(db, 'universities', uniWrite, {
    onConflict: 'id',
    chunk: 200,
  });
  const known = new Set((await selectAll(db, 'universities', 'id')).map((r) => r.id));

  /* ---- Faculties (Wikidata) ---- */
  const facultyRows = [];
  for (const [id, list] of Object.entries(faculties)) {
    if (!known.has(id)) continue;
    const names = new Set();
    for (const f of list) {
      if (names.has(f.name)) continue;
      names.add(f.name);
      facultyRows.push({
        university_id: id,
        qid: f.qid,
        name: f.name,
        fields: f.fields,
        source_name: WIKIDATA,
        source_url: `https://www.wikidata.org/wiki/${f.qid}`,
        fetched_at: dateIso(meta.updated.faculties),
      });
    }
  }
  counts.faculties = await upsert(db, 'faculties', facultyRows, {
    onConflict: 'university_id,name',
  });

  /* ---- Programmes and passing scores ---- */
  const replacePrograms = async (sourceName, rows) => {
    const before = await selectAll(db, 'programs', 'id', (q) => q.eq('source_name', sourceName));
    assertSize(sourceName, rows.length, before.length);
    await upsert(db, 'programs', rows, { onConflict: 'id' });
    const keep = new Set(rows.map((r) => r.id));
    const stale = before.map((r) => r.id).filter((id) => !keep.has(id));
    for (let i = 0; i < stale.length; i += 200) {
      const { error } = await db
        .from('programs')
        .delete()
        .in('id', stale.slice(i, i + 200));
      if (error) throw new Error(`programs delete: ${error.message}`);
    }
    return rows.length;
  };

  const dtmPrograms = [];
  const scores = [];
  for (const [id, list] of Object.entries(directions)) {
    if (!known.has(id)) continue;
    const src = built.find((u) => u.id === id)?.sourceUrl ?? meta.sources.dtm;
    for (const d of list) {
      const pid = `dtm-${d.id}`;
      dtmPrograms.push({
        id: pid,
        university_id: id,
        dtm_id: d.id,
        name: d.name,
        degree: d.degree,
        form: d.form ?? null,
        language: d.language ?? null,
        subjects: d.subjects ?? [],
        fields: d.fields ?? [],
        contract_fee_uzs: d.contractFee ?? null,
        grant_quota: d.grantQuota ?? null,
        contract_quota: d.contractQuota ?? null,
        source_name: DTM,
        source_url: src,
        fetched_at: dateIso(meta.updated.dtm),
        verified: true,
      });
      for (const [year, grant, contract] of d.scores ?? []) {
        if (grant == null && contract == null) continue;
        scores.push({
          program_id: pid,
          year,
          grant_score: grant,
          contract_score: contract,
          source_name: DTM,
          source_url: src,
          fetched_at: dateIso(meta.updated.dtm),
          verified: true,
        });
      }
    }
  }
  counts.dtmPrograms = await replacePrograms(DTM, dtmPrograms);
  counts.passingScores = await upsert(db, 'passing_scores', scores, {
    onConflict: 'program_id,year',
  });

  if (scorecard) {
    const scRows = [];
    for (const [qid, s] of Object.entries(scorecard.schools)) {
      const uni = all.find((u) => u.qid === qid);
      if (!uni || !known.has(uni.id)) continue;
      const ids = new Set();
      for (const p of s.programs) {
        const id = `sc-${s.ipeds}-${p.code}-${p.degree}`;
        if (ids.has(id)) continue;
        ids.add(id);
        scRows.push({
          id,
          university_id: uni.id,
          name: p.title,
          degree: p.degree,
          language: 'en',
          fields: cipFields(p.code, p.title),
          source_name: SCORECARD,
          source_url: `https://collegescorecard.ed.gov/school/?${s.ipeds}`,
          fetched_at: dateIso(scorecard.fetchedAt),
          verified: true,
        });
      }
    }
    counts.scorecardPrograms = await replacePrograms(SCORECARD, scRows);
  }

  const namedRows = seed.curated.flatMap((c) =>
    known.has(c.id)
      ? c.programs.map((p) => ({
          id: `${c.id}-${p.id}`,
          university_id: c.id,
          name: p.name,
          degree: p.degree,
          language: c.languages?.[0] ?? null,
          fields: [p.field],
          duration_years: p.durationYears ?? null,
          source_name: MANUAL,
          source_url: c.website ?? null,
          verified: false,
        }))
      : [],
  );
  counts.namedPrograms = await upsert(db, 'programs', namedRows, {
    onConflict: 'id',
    ignoreDuplicates: true,
  });

  /* ---- Admission requirements ---- */
  // Rows made by the sync are replaced; hand-collected ones are only added once.
  for (const src of [DTM, SCORECARD, GUIDANCE]) {
    const { error } = await db.from('admission_requirements').delete().eq('source_name', src);
    if (error) throw new Error(`requirements delete: ${error.message}`);
  }
  const manualHave = new Set(
    (
      await selectAll(db, 'admission_requirements', 'university_id, country_code', (q) =>
        q.eq('source_name', MANUAL),
      )
    ).map((r) => r.university_id ?? `country:${r.country_code}`),
  );
  const reqRows = [];
  const manualRows = [];
  const base = {
    program_id: null,
    country_code: null,
    documents: [],
    deadlines: [],
    exams: [],
    accepts: [],
    dtm_subjects: [],
  };
  for (const g of all) {
    if (!known.has(g.id)) continue;
    const c = curated.get(g.id);
    const local = g.section === 'local';
    const branch = g.kind === 'branch';
    const sc = g.qid ? scByQid[g.qid] : undefined;
    if (local && !branch && g.scoreRange) {
      reqRows.push({
        ...base,
        scope: 'university',
        university_id: g.id,
        dtm_contract: g.scoreRange[0],
        source_name: DTM,
        source_url: g.sourceUrl,
        fetched_at: dateIso(meta.updated.dtm),
        verified: true,
      });
    }
    if (sc && (sc.sat25 != null || sc.act25 != null)) {
      reqRows.push({
        ...base,
        scope: 'university',
        university_id: g.id,
        sat_25: sc.sat25,
        sat_75: sc.sat75,
        act_25: sc.act25,
        act_75: sc.act75,
        details: { testRequirements: sc.testRequirements },
        source_name: SCORECARD,
        source_url: `https://collegescorecard.ed.gov/school/?${sc.ipeds}`,
        fetched_at: dateIso(scorecard.fetchedAt),
        verified: true,
      });
    }
    if (c) {
      if (!manualHave.has(g.id))
        manualRows.push({
          ...base,
          scope: 'university',
          university_id: g.id,
          gpa: c.requirements?.gpa ?? null,
          ielts: c.requirements?.ielts ?? null,
          toefl: c.requirements?.toefl ?? null,
          duolingo: c.requirements?.duolingo ?? null,
          sat_min: c.requirements?.sat ?? null,
          act_min: c.requirements?.act ?? null,
          documents: c.documents ?? [],
          deadlines: c.deadlines ?? [],
          notes: c.requirements?.notes ?? null,
          source_name: MANUAL,
          source_url: c.website ?? null,
          verified: false,
        });
    } else if (branch) {
      if (!manualHave.has(g.id)) {
        const o = seed.branchOverlays[g.id]?.requirements ?? { internalExam: true };
        const a = seed.branchAdmission[g.id];
        manualRows.push({
          ...base,
          scope: 'university',
          university_id: g.id,
          gpa: o.gpa ?? null,
          ielts: a?.english?.ielts ?? o.ielts ?? null,
          toefl: a?.english?.toefl ?? null,
          duolingo: a?.english?.duolingo ?? null,
          internal_exam: true,
          exams: a?.exams ?? [],
          accepts: a?.accepts ?? [],
          language_test: a?.language ?? null,
          english: a?.english ?? null,
          details: a ?? null,
          documents: seed.localDocuments.exam,
          deadlines: seed.internalCycle,
          source_name: MANUAL,
          source_url: g.website ?? null,
          verified: false,
        });
      }
    } else if (local) {
      reqRows.push({
        ...base,
        scope: 'university',
        university_id: g.id,
        documents: seed.localDocuments.dtm,
        deadlines: seed.dtmCycle,
        source_name: GUIDANCE,
        source_url: 'https://my.uzbmb.uz',
        verified: false,
      });
    } else {
      reqRows.push({
        ...base,
        scope: 'university',
        university_id: g.id,
        documents: foreignDocuments({ sat25: sc?.sat25 }, g.fields ?? [], g.degreeLevels ?? []),
        source_name: GUIDANCE,
        source_url: g.website ?? null,
        verified: false,
      });
    }
  }
  for (const [code, rules] of [...Object.entries(seed.countryRules), ['ZZ', seed.defaultRules]]) {
    if (manualHave.has(`country:${code}`)) continue;
    manualRows.push({
      ...base,
      scope: 'country',
      university_id: null,
      program_id: null,
      country_code: code,
      details: rules,
      source_name: MANUAL,
      source_url: rules.portal?.url ?? null,
      verified: false,
    });
  }
  for (let i = 0; i < reqRows.length; i += 500) {
    const { error } = await db.from('admission_requirements').insert(reqRows.slice(i, i + 500));
    if (error) throw new Error(`requirements: ${error.message}`);
  }
  for (let i = 0; i < manualRows.length; i += 500) {
    const { error } = await db.from('admission_requirements').insert(manualRows.slice(i, i + 500));
    if (error) throw new Error(`requirements (manual): ${error.message}`);
  }
  counts.requirements = reqRows.length + manualRows.length;

  /* ---- Scholarships ---- */
  const scholarshipRows = Object.values(seed.scholarships).map((s) => ({
    id: s.id,
    name: s.name,
    coverage: s.coverage,
    amount: s.amount ?? null,
    description: s.description ?? {},
    source_name: MANUAL,
    verified: false,
  }));
  await upsert(db, 'scholarships', scholarshipRows, { onConflict: 'id', ignoreDuplicates: true });
  const dtmScholarships = seed.dtmScholarships.filter(Boolean);
  const links = [];
  for (const g of all) {
    if (!known.has(g.id)) continue;
    const c = curated.get(g.id);
    const ids = c
      ? c.scholarships
      : g.section === 'local' && g.kind !== 'branch'
        ? dtmScholarships
        : [];
    for (const id of ids ?? []) if (id) links.push({ university_id: g.id, scholarship_id: id });
  }
  counts.scholarshipLinks = await upsert(db, 'university_scholarships', links, {
    onConflict: 'university_id,scholarship_id',
    ignoreDuplicates: true,
  });

  /* ---- Fields, professions, preparation steps (seeded once, then edited by admins) ---- */
  const fieldRows = seed.fields.map((id, i) => {
    const s = fieldSeed[id] ?? {};
    return {
      id,
      name_uz: i18n.uz.fields[id],
      name_ru: i18n.ru.fields[id],
      name_en: i18n.en.fields[id],
      about: s.about ?? {},
      school_subjects: s.schoolSubjects ?? [],
      abroad_exams: s.abroadExams ?? [],
      directory_keyword: s.directoryKeyword ?? null,
      sort: i,
      source_name: MANUAL,
      verified: false,
    };
  });
  counts.fields = await upsert(db, 'fields', fieldRows, {
    onConflict: 'id',
    ignoreDuplicates: true,
  });
  await upsert(
    db,
    'professions',
    seed.professions.map((p) => ({
      id: p.id,
      names: p.names,
      search_text: LOCALES.flatMap((l) => p.names[l])
        .join(' | ')
        .toLowerCase(),
      source_name: MANUAL,
      verified: false,
    })),
    { onConflict: 'id', ignoreDuplicates: true },
  );
  await upsert(
    db,
    'profession_fields',
    seed.professions.flatMap((p) =>
      p.fields.map((field_id, position) => ({ profession_id: p.id, field_id, position })),
    ),
    { onConflict: 'profession_id,field_id', ignoreDuplicates: true },
  );
  counts.professions = seed.professions.length;

  const { count: prepCount } = await db
    .from('preparation_steps')
    .select('id', { count: 'exact', head: true });
  if (!prepCount) {
    const { error } = await db.from('preparation_steps').insert(
      seed.prep.map((s) => ({
        track: s.track,
        condition: s.condition,
        months_before: s.monthsBefore,
        position: s.position,
        title: s.title,
        description: s.description,
        source_name: GUIDANCE,
        verified: false,
      })),
    );
    if (error) throw new Error(`preparation_steps: ${error.message}`);
  }

  log(`sync: ${JSON.stringify(counts)}`);
  return counts;
}

export async function run() {
  const counts = await sync({ log: () => {} });
  return Object.entries(counts)
    .map(([k, v]) => `${k} ${v}`)
    .join(', ');
}

if (isMain(import.meta.url)) {
  run()
    .then((r) => console.log(r))
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
}
