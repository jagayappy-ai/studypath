import type { OLYMPIAD_LEVELS } from './achievements';

export type Level = (typeof OLYMPIAD_LEVELS)[number];

/** Common words in Uzbek achievement titles, longest phrases first. */
const DICTIONARY: [RegExp, string][] = [
  [/ona tili va adabiyot\w*/g, 'Native Language and Literature'],
  [/ingliz tili\w*/g, 'English Language'],
  [/rus tili\w*/g, 'Russian Language'],
  [/oʻzbekiston tarixi\w*|o'zbekiston tarixi\w*/g, 'History of Uzbekistan'],
  [/fan olimpiada\w*/g, 'Subject Olympiad'],
  [/olimpiada\w*/g, 'Olympiad'],
  [/tanlov\w*/g, 'Competition'],
  [/musobaqa\w*/g, 'Competition'],
  [/chempionat\w*/g, 'Championship'],
  [/matematika\w*/g, 'Mathematics'],
  [/fizika\w*/g, 'Physics'],
  [/kimyo\w*/g, 'Chemistry'],
  [/biologiya\w*/g, 'Biology'],
  [/informatika\w*/g, 'Informatics'],
  [/dasturlash\w*/g, 'Programming'],
  [/tarix\w*/g, 'History'],
  [/geografiya\w*/g, 'Geography'],
  [/iqtisod\w*/g, 'Economics'],
  [/huquq\w*/g, 'Law'],
  [/adabiyot\w*/g, 'Literature'],
  [/robototexnika\w*/g, 'Robotics'],
  [/shaxmat\w*/g, 'Chess'],
  [/munozara\w*|debat\w*/g, 'Debate'],
  [/loyiha\w*/g, 'Project'],
  [/ilmiy\b/g, 'Research'],
  [/startap\w*/g, 'Startup'],
  [/volontyor\w*/g, 'Volunteering'],
  [/xakaton\w*/g, 'Hackathon'],
  [/fan\w*\b/g, ''],
  [/\b(respublika|xalqaro|viloyat|tuman|maktab)\w*/g, ''],
  [/\b(bosqich|g'olib|gʻolib|sovrindor|oʻrin|o'rin|yil)\w*/g, ''],
];

const LEVEL_EN: Record<Level, string> = {
  school: 'School',
  district: 'District',
  region: 'Regional',
  national: 'National',
  international: 'International',
};

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};

export interface Translated {
  /** English name of the event, from the words we know. */
  name: string;
  /** Uzbek words we could not translate; the user should check them. */
  unknown: string[];
}

export function translateTitle(uz: string): Translated {
  let text = ` ${uz.toLowerCase().replace(/[“”"«»]/g, ' ')} `;
  const found: { at: number; en: string }[] = [];
  for (const [re, en] of DICTIONARY)
    text = text.replace(re, (m, ...rest) => {
      const at = rest.find((x) => typeof x === 'number') as number;
      if (en) found.push({ at, en });
      return ' '.repeat(m.length);
    });
  const unknown = text.split(/[\s,.;:()-]+/).filter((w) => w.length > 2 && !/^\d+$/.test(w));
  const words = found.sort((a, b) => a.at - b.at).map((f) => f.en);
  // "Olympiad Mathematics" reads better as "Mathematics Olympiad".
  const events = ['Olympiad', 'Subject Olympiad', 'Competition', 'Championship', 'Hackathon'];
  const ordered = [
    ...words.filter((w) => !events.includes(w)),
    ...words.filter((w) => events.includes(w)),
  ];
  return { name: [...new Set(ordered)].join(' '), unknown };
}

export interface AchievementInput {
  name: string;
  level: Level;
  place?: number;
  participants?: number;
  year?: number;
}

/** A Common App style line, at most 150 characters. */
export function commonAppLine(a: AchievementInput): string {
  const where = a.level === 'international' ? '' : ' (Uzbekistan)';
  const parts = [
    a.place ? `${ordinal(a.place)} Place` : '',
    `${LEVEL_EN[a.level]} ${a.name || 'Competition'}${where}`,
    a.year ? String(a.year) : '',
  ].filter(Boolean);
  let line = parts.join(', ');
  if (a.participants) line += ` (out of ${a.participants.toLocaleString('en-US')} participants)`;
  return line.slice(0, 150);
}

/** A short note for admissions officers about the level, using only what the user entered. */
export function admissionsNote(a: AchievementInput): string {
  const rounds: Record<Level, string> = {
    school: 'the school round, the first stage of the competition',
    district: 'the district round, reached by winners of school rounds',
    region: 'the regional round, reached by winners of district rounds',
    national: 'the national final, reached by winners of regional rounds',
    international: 'an international competition',
  };
  const placed = a.place ? `I placed ${ordinal(a.place)}` : 'I took part';
  const among = a.participants
    ? ` among ${a.participants.toLocaleString('en-US')} participants`
    : '';
  return `${placed}${among} in ${rounds[a.level]}${a.level === 'international' ? '' : ' in Uzbekistan'}.`;
}
