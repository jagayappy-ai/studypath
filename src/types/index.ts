export type Locale = 'uz' | 'ru' | 'en';

/** A piece of text available in every supported language. */
export type LocalizedText = Record<Locale, string>;

/** Which part of the site a university belongs to. */
export type Section = 'foreign' | 'local';

export type DegreeLevel = 'bachelor' | 'master' | 'phd';

export type InstructionLanguage =
  'en' | 'uz' | 'ru' | 'de' | 'fr' | 'ja' | 'ko' | 'zh' | 'nl' | 'it' | 'tr';

/** ISO 3166-1 alpha-2 country code. */
export type CountryCode =
  | 'US'
  | 'GB'
  | 'CH'
  | 'SG'
  | 'CA'
  | 'DE'
  | 'JP'
  | 'KR'
  | 'AU'
  | 'CN'
  | 'NL'
  | 'FR'
  | 'IT'
  | 'TR'
  | 'HU'
  | 'CZ'
  | 'PL'
  | 'MY'
  | 'UZ';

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
  | 'logistics';

export interface Program {
  id: string;
  field: FieldId;
  degree: DegreeLevel;
  durationYears: number;
  language: InstructionLanguage;
  /** Tuition per year in USD. */
  tuitionUsd: number;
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
}

export interface PrepStep {
  /** Months before the main deadline when this step should start. */
  monthsBefore: number;
  title: LocalizedText;
  description: LocalizedText;
}

export interface LocalAdmission {
  grantQuota: number;
  contractQuota: number;
  /** Contract fee per year in Uzbek so'm. */
  contractFeeUzs: number;
}

export interface University {
  id: string;
  section: Section;
  name: string;
  shortName: string;
  country: CountryCode;
  city: LocalizedText;
  /** QS world rank for foreign universities, national rank for Uzbek ones. */
  rank: number;
  founded: number;
  website: string;
  photo: string;
  students: number;
  /** 0..100 */
  acceptanceRate: number;
  tuitionUsd: { min: number; max: number };
  languages: InstructionLanguage[];
  intakeMonths: number[];
  degreeLevels: DegreeLevel[];
  fields: FieldId[];
  hasScholarship: boolean;
  description: LocalizedText;
  requirements: Requirement;
  documents: Document[];
  deadlines: Deadline[];
  scholarships: Scholarship[];
  programs: Program[];
  prepPlan: PrepStep[];
  local?: LocalAdmission;
}

export interface Profession {
  id: string;
  /** Names and synonyms by language. The first entry is the canonical name. */
  names: Record<Locale, string[]>;
  fields: FieldId[];
}

export type SortKey =
  'rank' | 'tuition-asc' | 'tuition-desc' | 'acceptance-desc' | 'acceptance-asc';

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

export interface FilterOptions {
  countries: { code: CountryCode; count: number }[];
  cities: { id: string; name: LocalizedText; count: number }[];
  fields: FieldId[];
  languages: InstructionLanguage[];
  tuition: { min: number; max: number };
  rank: { min: number; max: number };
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
