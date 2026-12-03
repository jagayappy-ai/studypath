/*
 * How admission works where there is no DTM test: universities in Uzbekistan
 * with their own entrance exams, and universities abroad.
 *
 * These are hand-collected from the universities' admission pages and the
 * usual rules of each country. Requirements change every year and differ by
 * programme, so the site always shows them as approximate, with a link to the
 * official website.
 */

/** Ways of being selected, explained in `howto.exam.<code>`. */
export type ExamCode =
  | 'test-math-english'
  | 'test-math-physics'
  | 'test-general'
  | 'russian-exams'
  | 'english-test'
  | 'interview'
  | 'essay'
  | 'foundation'
  | 'sat'
  | 'sat-optional'
  | 'act'
  | 'a-levels'
  | 'studienkolleg'
  | 'yos'
  | 'eju'
  | 'national-exam'
  | 'entrance-exam'
  | 'imat'
  | 'gre'
  | 'gre-some'
  | 'gmat';

export interface EnglishMin {
  ielts: number;
  toefl?: number;
  duolingo?: number;
}

export interface BranchAdmission {
  exams: ExamCode[];
  english?: EnglishMin;
  /** Other language test when teaching is not in English (shown as is). */
  language?: string;
  /** Extra tests accepted instead of the entrance test. */
  accepts?: ExamCode[];
}

/** International branches and private universities in Uzbekistan with their own selection. */
export const BRANCH_ADMISSION: Record<string, BranchAdmission> = {
  wiut: { exams: ['test-math-english', 'foundation'], english: { ielts: 6.0 }, accepts: ['sat'] },
  'inha-tashkent': { exams: ['test-math-english'], english: { ielts: 5.5 }, accepts: ['sat'] },
  turin: { exams: ['test-math-physics', 'foundation'], english: { ielts: 5.5 } },
  mdis: { exams: ['english-test', 'interview', 'foundation'], english: { ielts: 5.5 } },
  amity: { exams: ['test-general', 'interview'], english: { ielts: 5.5 } },
  webster: {
    exams: ['essay', 'interview'],
    english: { ielts: 6.0, toefl: 79, duolingo: 105 },
    accepts: ['sat-optional'],
  },
  ajou: { exams: ['test-math-english'], english: { ielts: 5.5 } },
  bucheon: { exams: ['english-test', 'interview'], english: { ielts: 5.0 } },
  akfa: { exams: ['test-math-english', 'interview'], english: { ielts: 5.5 }, accepts: ['sat'] },
  'millat-umidi': { exams: ['test-math-english', 'interview'], english: { ielts: 5.5 } },
  newuu: { exams: ['test-math-english', 'interview'], english: { ielts: 5.5 }, accepts: ['sat'] },
  'msu-tashkent': { exams: ['russian-exams'], language: 'Русский язык' },
  'gubkin-tashkent': { exams: ['russian-exams'], language: 'Русский язык' },
  'mpei-tashkent': { exams: ['russian-exams'], language: 'Русский язык' },
  bmu: { exams: ['english-test', 'interview', 'foundation'], english: { ielts: 5.5 } },
};

export interface CountryRules {
  bachelor: { english: EnglishMin; exams: ExamCode[]; language?: string };
  master: { english: EnglishMin; exams: ExamCode[]; language?: string };
  /** Where applications are usually sent (shown as a link). */
  portal?: { name: string; url: string };
  /** Usual application window, as month numbers (start, end). */
  window: [number, number];
}

const EN_65: EnglishMin = { ielts: 6.5, toefl: 90, duolingo: 115 };
const EN_60: EnglishMin = { ielts: 6.0, toefl: 80, duolingo: 105 };
const EN_55: EnglishMin = { ielts: 5.5, toefl: 72, duolingo: 95 };

const europe = (english: EnglishMin, language?: string): CountryRules => ({
  bachelor: { english, exams: ['entrance-exam'], language },
  master: { english, exams: ['gre-some'], language },
  window: [1, 5],
});

/** Usual rules by country, for universities without hand-checked requirements. */
export const COUNTRY_RULES: Record<string, CountryRules> = {
  US: {
    bachelor: { english: { ielts: 6.5, toefl: 80, duolingo: 110 }, exams: ['sat', 'act', 'essay'] },
    master: { english: { ielts: 7.0, toefl: 90, duolingo: 120 }, exams: ['gre', 'gmat'] },
    portal: { name: 'Common App', url: 'https://www.commonapp.org' },
    window: [9, 1],
  },
  GB: {
    bachelor: { english: EN_65, exams: ['a-levels', 'foundation'] },
    master: { english: EN_65, exams: ['gre-some'] },
    portal: { name: 'UCAS', url: 'https://www.ucas.com' },
    window: [9, 1],
  },
  CA: {
    bachelor: { english: { ielts: 6.5, toefl: 86, duolingo: 115 }, exams: ['sat-optional'] },
    master: { english: EN_65, exams: ['gre-some'] },
    window: [10, 2],
  },
  AU: {
    bachelor: { english: EN_65, exams: ['foundation'] },
    master: { english: EN_65, exams: [] },
    window: [6, 11],
  },
  NZ: {
    bachelor: { english: EN_60, exams: ['foundation'] },
    master: { english: EN_65, exams: [] },
    window: [6, 11],
  },
  DE: {
    bachelor: { english: EN_65, exams: ['studienkolleg'], language: 'TestDaF 4×4 / DSH-2' },
    master: { english: EN_65, exams: ['gre-some'], language: 'TestDaF 4×4 / DSH-2' },
    portal: { name: 'uni-assist', url: 'https://www.uni-assist.de' },
    window: [4, 7],
  },
  AT: {
    bachelor: { english: EN_65, exams: ['studienkolleg'], language: 'ÖSD / Goethe B2' },
    master: { english: EN_65, exams: [], language: 'ÖSD / Goethe B2' },
    window: [3, 9],
  },
  CH: {
    bachelor: { english: EN_65, exams: ['entrance-exam'], language: 'Deutsch / Français C1' },
    master: { english: { ielts: 7.0, toefl: 100 }, exams: ['gre-some'] },
    window: [11, 4],
  },
  FR: {
    ...europe(EN_65, 'DELF / TCF B2'),
    portal: { name: 'Campus France', url: 'https://www.campusfrance.org' },
    window: [10, 1],
  },
  IT: {
    bachelor: { english: EN_60, exams: ['entrance-exam', 'imat'], language: 'CILS / CELI B2' },
    master: { english: EN_60, exams: ['gre-some'] },
    portal: { name: 'Universitaly', url: 'https://www.universitaly.it' },
    window: [1, 5],
  },
  ES: europe(EN_60, 'DELE B2'),
  PT: europe(EN_60, 'CAPLE B2'),
  NL: {
    ...europe(EN_65),
    bachelor: { english: EN_65, exams: ['foundation'] },
    portal: { name: 'Studielink', url: 'https://www.studielink.nl' },
    window: [10, 5],
  },
  BE: europe(EN_65, 'Français / Nederlands B2'),
  IE: europe(EN_65),
  SE: {
    ...europe(EN_65),
    portal: { name: 'University Admissions', url: 'https://www.universityadmissions.se' },
    window: [10, 1],
  },
  FI: {
    ...europe(EN_65),
    portal: { name: 'Studyinfo', url: 'https://studyinfo.fi' },
    window: [12, 1],
  },
  DK: europe(EN_65),
  NO: europe(EN_65),
  PL: europe(EN_55, 'Polski B2'),
  CZ: europe(EN_55, 'Čeština B2'),
  SK: europe(EN_55, 'Slovenčina B2'),
  HU: {
    ...europe(EN_55),
    portal: { name: 'Stipendium Hungaricum', url: 'https://stipendiumhungaricum.hu' },
    window: [11, 1],
  },
  RO: europe(EN_55, 'Română B2'),
  LV: europe(EN_55),
  LT: europe(EN_55),
  EE: europe(EN_60),
  TR: {
    bachelor: { english: EN_60, exams: ['yos', 'sat'], language: 'TÖMER C1' },
    master: { english: EN_60, exams: ['national-exam'] },
    portal: { name: 'Türkiye Burslari', url: 'https://www.turkiyeburslari.gov.tr' },
    window: [1, 7],
  },
  KR: {
    bachelor: { english: EN_55, exams: ['essay', 'interview'], language: 'TOPIK 3+' },
    master: { english: EN_60, exams: ['interview'], language: 'TOPIK 4+' },
    portal: { name: 'Study in Korea', url: 'https://www.studyinkorea.go.kr' },
    window: [9, 11],
  },
  JP: {
    bachelor: { english: EN_60, exams: ['eju', 'sat-optional'], language: 'JLPT N2' },
    master: { english: EN_65, exams: ['entrance-exam', 'gre-some'] },
    portal: { name: 'Study in Japan', url: 'https://www.studyinjapan.go.jp' },
    window: [10, 1],
  },
  CN: {
    bachelor: { english: EN_60, exams: ['entrance-exam', 'interview'], language: 'HSK 4–5' },
    master: { english: EN_60, exams: ['interview'], language: 'HSK 5' },
    portal: { name: 'Study in China', url: 'https://www.campuschina.org' },
    window: [11, 4],
  },
  TW: {
    bachelor: { english: EN_55, exams: ['essay'], language: 'TOCFL B1' },
    master: { english: EN_60, exams: [] },
    window: [12, 3],
  },
  HK: {
    bachelor: { english: EN_65, exams: ['sat', 'a-levels'] },
    master: { english: EN_65, exams: ['gre-some'] },
    window: [10, 1],
  },
  SG: {
    bachelor: { english: EN_65, exams: ['sat', 'a-levels'] },
    master: { english: EN_65, exams: ['gre-some'] },
    window: [10, 3],
  },
  MY: {
    bachelor: { english: EN_55, exams: ['foundation'] },
    master: { english: EN_60, exams: [] },
    window: [1, 8],
  },
  IN: {
    bachelor: { english: EN_55, exams: ['entrance-exam'] },
    master: { english: EN_60, exams: ['entrance-exam'] },
    window: [1, 6],
  },
  AE: {
    bachelor: { english: EN_60, exams: ['sat-optional'] },
    master: { english: EN_65, exams: ['gre-some', 'gmat'] },
    window: [10, 5],
  },
  QA: {
    bachelor: { english: EN_65, exams: ['sat'] },
    master: { english: EN_65, exams: ['gre-some'] },
    window: [10, 2],
  },
  SA: {
    bachelor: { english: EN_55, exams: ['national-exam'] },
    master: { english: EN_60, exams: ['gre-some'] },
    window: [1, 4],
  },
  IL: {
    bachelor: { english: EN_65, exams: ['entrance-exam'] },
    master: { english: EN_65, exams: ['gre-some'] },
    window: [11, 3],
  },
  RU: {
    bachelor: { english: EN_55, exams: ['russian-exams'], language: 'ТРКИ-1 (B1)' },
    master: { english: EN_55, exams: ['entrance-exam'], language: 'ТРКИ-1 (B1)' },
    portal: { name: 'Education in Russia', url: 'https://education-in-russia.com' },
    window: [6, 7],
  },
  KZ: {
    bachelor: { english: EN_55, exams: ['national-exam'] },
    master: { english: EN_55, exams: ['entrance-exam'] },
    window: [6, 8],
  },
  KG: {
    bachelor: { english: EN_55, exams: ['national-exam'] },
    master: { english: EN_55, exams: ['entrance-exam'] },
    window: [6, 8],
  },
  AZ: {
    bachelor: { english: EN_55, exams: ['entrance-exam'] },
    master: { english: EN_55, exams: ['entrance-exam'] },
    window: [5, 8],
  },
  GE: {
    bachelor: { english: EN_55, exams: ['entrance-exam'] },
    master: { english: EN_55, exams: ['entrance-exam'] },
    window: [5, 8],
  },
};

export const DEFAULT_RULES: CountryRules = {
  bachelor: { english: EN_60, exams: ['entrance-exam'] },
  master: { english: EN_65, exams: ['gre-some'] },
  window: [1, 5],
};
