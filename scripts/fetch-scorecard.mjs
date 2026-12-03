// Official admission facts for universities in the USA from the U.S.
// Department of Education College Scorecard API (api.data.gov).
// Needs SCORECARD_API_KEY; without it the step is skipped and old data kept.
// Universities are matched by their IPEDS id (Wikidata property P1771).
import { classifyDiscipline } from './lib/classify.mjs';
import { getJson, sleep } from './lib/http.mjs';
import { RAW, isMain, readJson, today, writeJson } from './lib/io.mjs';
import { qid as qidOf, sparql } from './lib/wikidata.mjs';

const API = 'https://api.data.gov/ed/collegescorecard/v1/schools';
export const SOURCE_URL = 'https://collegescorecard.ed.gov/data/';

const FIELDS = [
  'id',
  'school.name',
  'school.school_url',
  'school.price_calculator_url',
  'latest.admissions.admission_rate.overall',
  'latest.admissions.sat_scores.25th_percentile.math',
  'latest.admissions.sat_scores.75th_percentile.math',
  'latest.admissions.sat_scores.25th_percentile.critical_reading',
  'latest.admissions.sat_scores.75th_percentile.critical_reading',
  'latest.admissions.act_scores.25th_percentile.cumulative',
  'latest.admissions.act_scores.75th_percentile.cumulative',
  'latest.admissions.test_requirements',
  'latest.cost.tuition.out_of_state',
  'latest.student.size',
  'latest.programs.cip_4_digit',
];

// Official CIP programme codes (4 digits, then 2-digit family) to fields of study.
const CIP = {
  '0402': ['architecture'],
  '0403': ['architecture'],
  '0901': ['journalism'],
  '0904': ['journalism'],
  '0907': ['journalism'],
  '0909': ['journalism'],
  1110: ['cybersecurity'],
  1408: ['civil-engineering'],
  1410: ['electrical-engineering'],
  1409: ['computer-science'],
  1419: ['mechanical-engineering'],
  1402: ['aviation'],
  1407: ['chemistry'],
  1421: ['geology-mining'],
  1435: ['business'],
  2705: ['data-science'],
  3070: ['data-science'],
  3071: ['data-science'],
  4005: ['chemistry'],
  4006: ['geology-mining'],
  4008: ['physics'],
  4002: ['physics'],
  4506: ['economics'],
  4510: ['political-science'],
  4511: ['sociology'],
  4502: ['sociology'],
  4507: ['geography'],
  4509: ['international-relations'],
  5004: ['design'],
  5104: ['dentistry'],
  5112: ['medicine'],
  5120: ['pharmacy'],
  5138: ['nursing'],
  5124: ['veterinary'],
  5203: ['accounting'],
  5208: ['finance'],
  5214: ['marketing'],
  1905: ['food-technology'],
  '0110': ['food-technology'],
  4901: ['aviation'],
  3801: ['philosophy'],
  3802: ['philosophy'],
  5402: ['history'],
  5401: ['history'],
  2301: ['linguistics'],
  1601: ['linguistics'],
};
const CIP_FAMILY = {
  '01': ['agriculture'],
  '03': ['environmental-science'],
  '04': ['architecture'],
  '09': ['journalism'],
  11: ['computer-science'],
  13: ['education'],
  16: ['linguistics'],
  22: ['law'],
  23: ['linguistics'],
  26: ['biology'],
  27: ['mathematics'],
  31: ['sports'],
  38: ['philosophy'],
  40: ['physics'],
  42: ['psychology'],
  44: ['sociology'],
  45: ['sociology'],
  49: ['logistics'],
  50: ['arts'],
  51: ['medicine'],
  52: ['business'],
  54: ['history'],
};
export const cipFields = (code, title) => {
  const own = classifyDiscipline(title);
  if (own.length) return own;
  const c = String(code ?? '').padStart(4, '0');
  return CIP[c] ?? CIP_FAMILY[c.slice(0, 2)] ?? [];
};

const sum = (a, b) => (a != null && b != null ? a + b : null);

async function ipedsIds(qids) {
  const out = new Map();
  for (let i = 0; i < qids.length; i += 150) {
    const values = qids
      .slice(i, i + 150)
      .map((q) => `wd:${q}`)
      .join(' ');
    const rows = await sparql(
      `SELECT ?item ?ipeds WHERE { VALUES ?item { ${values} } ?item wdt:P1771 ?ipeds }`,
    );
    for (const r of rows) out.set(qidOf(r.item.value), Number(r.ipeds.value));
  }
  return out;
}

export async function run() {
  const key = process.env.SCORECARD_API_KEY;
  if (!key) return 'skipped: SCORECARD_API_KEY is not set (old data kept)';

  const foreign = readJson(`${RAW}/wikidata-foreign.json`)?.universities ?? [];
  const us = foreign.filter((u) => u.country === 'US');
  const ids = await ipedsIds(us.map((u) => u.qid));
  const byIpeds = new Map([...ids].map(([q, id]) => [id, q]));

  const schools = {};
  const list = [...byIpeds.keys()];
  for (let i = 0; i < list.length; i += 50) {
    const batch = list.slice(i, i + 50);
    const url = `${API}?api_key=${encodeURIComponent(key)}&per_page=100&id=${batch.join(',')}&fields=${FIELDS.join(',')}`;
    const res = await getJson(url, { timeout: 120_000 });
    for (const r of res.results ?? []) {
      const qid = byIpeds.get(r.id);
      if (!qid) continue;
      const get = (k) => r[`latest.${k}`] ?? null;
      const programs = (get('programs.cip_4_digit') ?? [])
        .filter((p) => p.credential?.level === 3 || p.credential?.level === 5)
        .map((p) => ({
          code: p.code,
          title: String(p.title ?? '').replace(/\.$/, ''),
          degree: p.credential.level === 3 ? 'bachelor' : 'master',
          fields: cipFields(p.code, String(p.title ?? '')),
        }));
      schools[qid] = {
        ipeds: r.id,
        name: r['school.name'],
        url: r['school.school_url'],
        priceCalculator: r['school.price_calculator_url'],
        admissionRate: get('admissions.admission_rate.overall'),
        sat25: sum(
          get('admissions.sat_scores.25th_percentile.math'),
          get('admissions.sat_scores.25th_percentile.critical_reading'),
        ),
        sat75: sum(
          get('admissions.sat_scores.75th_percentile.math'),
          get('admissions.sat_scores.75th_percentile.critical_reading'),
        ),
        act25: get('admissions.act_scores.25th_percentile.cumulative'),
        act75: get('admissions.act_scores.75th_percentile.cumulative'),
        testRequirements: get('admissions.test_requirements'),
        tuition: get('cost.tuition.out_of_state'),
        students: get('student.size'),
        programs,
      };
    }
    await sleep(1000);
  }
  if (!Object.keys(schools).length) throw new Error('College Scorecard returned no schools');
  writeJson(`${RAW}/scorecard.json`, {
    source: { name: 'U.S. Department of Education College Scorecard', url: SOURCE_URL },
    fetchedAt: today(),
    schools,
  });
  return `${Object.keys(schools).length} of ${us.length} US universities (${ids.size} with an IPEDS id)`;
}

if (isMain(import.meta.url)) {
  run()
    .then((r) => console.log(r))
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
}
