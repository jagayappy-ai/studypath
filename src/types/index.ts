export type Locale = 'uz' | 'ru' | 'en';

/** A piece of text available in every supported language. */
export type LocalizedText = Record<Locale, string>;

/** Which part of the site a university belongs to. */
export type Section = 'foreign' | 'local';

export type DegreeLevel = 'bachelor' | 'master' | 'phd';

export type InstructionLanguage =
  | 'en'
  | 'uz'
  | 'ru'
  | 'de'
  | 'fr'
  | 'ja'
  | 'ko'
  | 'zh'
  | 'nl'
  | 'it'
  | 'tr'
  | 'kaa'
  | 'kk'
  | 'tg'
  | 'ky'
  | 'tk';

/** ISO 3166-1 alpha-2 country code. */
export type CountryCode = string;

export type FieldId =
  | 'computer-science'
  | 'software-engineering'
  | 'data-science'
  | 'electrical-engineering'
  | 'mechanical-engineering'
  | 'civil-engineering'
  | 'architecture'
  | 'medicine'
  | 'dentistry'
  | 'pharmacy'
  | 'nursing'
  | 'biology'
  | 'chemistry'
  | 'physics'
  | 'mathematics'
  | 'economics'
  | 'business'
  | 'finance'
  | 'accounting'
  | 'marketing'
  | 'law'
  | 'international-relations'
  | 'political-science'
  | 'psychology'
  | 'education'
  | 'linguistics'
  | 'journalism'
  | 'design'
  | 'agriculture'
  | 'environmental-science'
  | 'tourism'
  | 'logistics'
  | 'cybersecurity'
  | 'artificial-intelligence'
  | 'geography'
  | 'geology-mining'
  | 'aviation'
  | 'veterinary'
  | 'food-technology'
  | 'history'
  | 'philosophy'
  | 'sociology'
  | 'sports'
  | 'arts';

export interface Program {
  id: string;
  /** Exact programme name, when known. */
  name?: string;
  field: FieldId;
  fields?: FieldId[];
  degree: DegreeLevel;
  durationYears?: number;
  language?: InstructionLanguage;
  /** Tuition per year in USD, when published. */
  tuitionUsd?: number;
  /** True when it comes from an official source. */
  verified?: boolean;
  sourceUrl?: string;
}

export interface Requirement {
  /** Minimum recommended GPA on a 5-point scale (Uzbek school scale). */
  gpa?: number;
  ielts?: number;
  toefl?: number;
  duolingo?: number;
  sat?: number;
  act?: number;
  /** DTM test: minimum score for a state grant (max 189). */
  dtmGrant?: number;
  /** DTM test: minimum score for contract (paid) study. */
  dtmContract?: number;
  /** University runs its own entrance test instead of / in addition to DTM. */
  internalExam?: boolean;
  notes?: LocalizedText;
  /** Middle 50% of admitted students (College Scorecard). */
  satRange?: [number, number];
  actRange?: [number, number];
  applicationFeeUsd?: number;
}

/** Where a group of values comes from. verified is true only for an official source. */
export interface SourceInfo {
  name: string;
  url?: string;
  date?: string;
  verified: boolean;
}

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

/** Selection of a branch or private university in Uzbekistan with its own exams. */
export interface BranchAdmission {
  exams: ExamCode[];
  english?: EnglishMin;
  /** Other language test when teaching is not in English (shown as is). */
  language?: string;
  /** Extra tests accepted instead of the entrance test. */
  accepts?: ExamCode[];
}

/** Usual admission rules of a country (hand-collected, approximate). */
export interface CountryRules {
  bachelor: { english: EnglishMin; exams: ExamCode[]; language?: string };
  master: { english: EnglishMin; exams: ExamCode[]; language?: string };
  /** Where applications are usually sent (shown as a link). */
  portal?: { name: string; url: string };
  /** Usual application window, as month numbers (start, end). */
  window: [number, number];
}

export type DocumentType =
  | 'transcript'
  | 'diploma'
  | 'passport'
  | 'photo'
  | 'motivation-letter'
  | 'recommendation-letters'
  | 'cv'
  | 'language-certificate'
  | 'test-scores'
  | 'portfolio'
  | 'medical-certificate'
  | 'financial-proof'
  | 'research-proposal'
  | 'dtm-certificate'
  | 'military-id';

export interface Document {
  type: DocumentType;
  required: boolean;
  note?: LocalizedText;
}

export type DeadlineType =
  | 'application-open'
  | 'early'
  | 'regular'
  | 'scholarship'
  | 'decision'
  | 'enrollment'
  | 'dtm-registration'
  | 'dtm-exam'
  | 'classes-start';

export interface Deadline {
  type: DeadlineType;
  /** ISO date (YYYY-MM-DD). */
  date: string;
}

export type ScholarshipCoverage = 'full' | 'partial' | 'tuition' | 'grant';

export interface Scholarship {
  id: string;
  name: LocalizedText;
  coverage: ScholarshipCoverage;
  /** Short human-readable amount, already localized where needed. */
  amount?: LocalizedText;
  description: LocalizedText;
  url?: string;
  verified?: boolean;
  /** Only for women (e.g. women in STEM). */
  forWomen?: boolean;
}

export interface PrepStep {
  /** Months before the main deadline when this step should start. */
  monthsBefore: number;
  title: LocalizedText;
  description: LocalizedText;
}

export type StudyForm = 'full-time' | 'evening' | 'part-time' | 'distance';

/** [year, grant passing score, contract passing score] */
export type ScoreRow = [number, number | null, number | null];

/** One direction (programme) of a university in Uzbekistan, from the DTM portal. */
export interface Direction {
  id: number;
  /** Official name in Uzbek, exactly as published. */
  name: string;
  degree: DegreeLevel;
  form: StudyForm;
  language: InstructionLanguage;
  /** Entrance test subjects (Uzbek names as published). */
  subjects: string[];
  fields: FieldId[];
  /** Contract fee per year, so'm. */
  contractFee?: number;
  grantQuota?: number;
  contractQuota?: number;
  /** Newest year first. */
  scores: ScoreRow[];
}

export interface PhotoCredit {
  author?: string | null;
  license?: string | null;
  licenseUrl?: string | null;
  url?: string;
}

export type Ownership = 'state' | 'private';

export interface University {
  id: string;
  section: Section;
  /** Wikidata item id (Q...). */
  qid?: string;
  /** University id on the DTM admissions portal. */
  dtmId?: number;
  /** For Uzbekistan: admitted through DTM, or a branch / international university with its own exams. */
  kind?: 'dtm' | 'branch';
  /** Name in its main language (English abroad, Uzbek for DTM universities). */
  name: string;
  names: Partial<LocalizedText>;
  shortName?: string;
  country: CountryCode;
  city?: LocalizedText;
  region?: string;
  ownership?: Ownership;
  /** Partner university of a branch campus. */
  partner?: { country: CountryCode; name: string };
  /** World rank, only when an admin confirmed it from an official source. */
  rank?: number;
  founded?: number;
  website?: string;
  websiteSource?: 'wikidata' | 'hipolabs';
  phone?: string;
  email?: string;
  address?: string;
  /** Page on the official source this record was taken from. */
  sourceUrl?: string;
  logo?: string;
  photo?: string;
  photoCredit?: PhotoCredit;
  students?: number;
  /** 0..100; see factsSource for where it comes from. */
  acceptanceRate?: number;
  tuitionUsd?: { min: number; max: number };
  /** Contract fee range in so'm (DTM). */
  feeUzs?: [number, number];
  languages: InstructionLanguage[];
  intakeMonths: number[];
  degreeLevels: DegreeLevel[];
  fields: FieldId[];
  hasScholarship: boolean;
  /** Hand-written summary. */
  description?: LocalizedText;
  /** Short description from Wikidata. */
  wikiDescription?: Partial<LocalizedText>;
  requirements?: Requirement;
  documents: Document[];
  deadlines: Deadline[];
  scholarships: Scholarship[];
  programs: Program[];
  prepPlan: PrepStep[];
  /** True when admission details were collected by hand (approximate). */
  curated: boolean;
  /** Source of rank, tuition and acceptance rate. */
  factsSource?: SourceInfo;
  /** Source of the requirements, documents and deadlines. */
  requirementSource?: SourceInfo;
  /** Official admissions page, when known. */
  admissionsUrl?: string;
  /** Usual rules of the university's country (abroad). */
  countryRules?: CountryRules;
  /** How a branch or private university in Uzbekistan selects students. */
  branchAdmission?: BranchAdmission;
  tests?: ('internal' | 'ielts')[];
  directionCount?: number;
  /** Year of the newest published passing scores. */
  scoreYear?: number;
  /** Lowest and highest contract passing score in scoreYear. */
  scoreRange?: [number, number];
  /** Popularity proxy used for default ordering (Wikidata sitelinks). */
  notability: number;
  /** Where `fields` came from for foreign universities: faculties on Wikidata, or a guess from the name. */
  fieldsSource?: 'wikidata' | 'name';
}

export type SourceKey = 'dtm' | 'wikidata' | 'hipolabs' | 'rates' | 'media' | 'scorecard';

export interface DataMeta {
  updated: Partial<Record<SourceKey, string>>;
  usdUzs?: number;
  sources: Record<SourceKey, string>;
}

/** A matching programme for a search (exact name). */
export interface ProgramMatch {
  universityId: string;
  name: string;
  degree: DegreeLevel;
  /** Latest contract passing score (DTM), if published. */
  score?: number | null;
  /** DTM entrance subjects: 1st and 2nd test subject (Uzbek names). */
  subjects?: [string, string];
  scoreYear?: number | null;
  approximate: boolean;
  /** Higher is a closer match to the search. */
  relevance: number;
}

export interface Profession {
  id: string;
  /** Names and synonyms by language. The first entry is the canonical name. */
  names: Record<Locale, string[]>;
  fields: FieldId[];
}

export type SortKey =
  | 'rank'
  | 'name'
  | 'tuition-asc'
  | 'tuition-desc'
  | 'acceptance-desc'
  | 'acceptance-asc'
  | 'score-desc'
  | 'score-asc';

export interface UniversityFilters {
  section?: Section;
  query?: string;
  countries?: CountryCode[];
  cities?: string[];
  degree?: DegreeLevel;
  fields?: FieldId[];
  tuitionMin?: number;
  tuitionMax?: number;
  scholarship?: boolean;
  intakeMonth?: number;
  language?: InstructionLanguage;
  rankMin?: number;
  rankMax?: number;
  ownership?: Ownership;
  /** Search mode: rank universities by how well their programmes match these fields (main field first). */
  matchFields?: FieldId[];
  matchQuery?: string;
  sort?: SortKey;
  page?: number;
  pageSize?: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

/** A field of study as stored in the database. */
export interface FieldInfo {
  id: FieldId;
  name: LocalizedText;
  about: Partial<LocalizedText>;
  schoolSubjects: string[];
  abroadExams: string[];
  directoryKeyword?: string;
  source?: SourceInfo;
}

/** Numbers for a field page, from the published DTM directions. */
export interface FieldOverview {
  dtmSubjects: { subjects: [string, string]; programs: number }[];
  directions: number;
  scoreYear: number | null;
  contract: { min: number; max: number; median: number; count: number } | null;
  grant: { min: number; max: number; median: number; count: number } | null;
  local: number;
  foreign: number;
  professions: Record<Locale, string[]>[];
}

/** A quick name-search suggestion. */
export interface NameSuggestion {
  id: string;
  name: string;
  names: Partial<LocalizedText>;
  shortName?: string;
  section: Section;
  country: CountryCode;
  logo?: string;
}

export interface FilterOptions {
  countries: { code: CountryCode; count: number }[];
  cities: { id: string; name: LocalizedText; count: number }[];
  fields: FieldId[];
  languages: InstructionLanguage[];
  tuition: { min: number; max: number };
  rank: { min: number; max: number };
  hasOwnership: boolean;
}

export interface SearchSuggestion {
  kind: 'profession' | 'field';
  id: string;
  label: string;
  /** Matched synonym when it differs from the label. */
  matched?: string;
  fields: FieldId[];
}

export interface SearchResolution {
  query: string;
  professions: Profession[];
  fields: FieldId[];
}

/** Lightweight entry from the global directory (Hipolabs or fallback). */
export interface DirectoryEntry {
  name: string;
  country: string;
  countryCode?: string;
  website?: string;
  /** Set when the entry also exists in StudyPath's own data. */
  universityId?: string;
}
