import { normalize } from '@/lib/format';
import type { DirectoryEntry } from '@/types';
import {
  type UniversityIndexEntry,
  getUniversityIndex,
  searchUniversityNames,
} from './universityService';

/**
 * Global university directory from the free Hipolabs API
 * (https://github.com/Hipo/university-domains-list). It only serves plain
 * HTTP, so requests go through a same-origin proxy: Vite's dev server in
 * development and a rewrite in vercel.json in production.
 */
const HIPOLABS_URL = import.meta.env.VITE_HIPOLABS_URL ?? '/api/hipolabs';

interface HipolabsItem {
  name: string;
  country: string;
  alpha_two_code?: string;
  web_pages?: string[];
}

export interface DirectoryResult {
  source: 'live' | 'fallback';
  items: DirectoryEntry[];
}

const domainOf = (url?: string) =>
  url
    ?.toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '');

let indexPromise: Promise<UniversityIndexEntry[]> | null = null;
const ownIndex = () =>
  (indexPromise ??= getUniversityIndex().catch((error: unknown) => {
    indexPromise = null;
    throw error;
  }));

function linkOwn(own: UniversityIndexEntry[], entry: DirectoryEntry): DirectoryEntry {
  const n = normalize(entry.name);
  const d = domainOf(entry.website);
  const match = own.find(
    (u) =>
      normalize(u.name) === n ||
      (d && u.country === entry.countryCode && domainOf(u.website) === d),
  );
  return match ? { ...entry, universityId: match.id } : entry;
}

async function fallback(query: string, limit: number): Promise<DirectoryEntry[]> {
  const regionNames =
    typeof Intl.DisplayNames === 'function'
      ? new Intl.DisplayNames(['en'], { type: 'region' })
      : null;
  const [found, own] = await Promise.all([searchUniversityNames(query, limit), ownIndex()]);
  const website = new Map(own.map((u) => [u.id, u.website]));
  return found.map((u) => ({
    name: u.name,
    country: regionNames?.of(u.country) ?? u.country,
    countryCode: u.country,
    website: website.get(u.id),
    universityId: u.id,
  }));
}

/** Searches the global directory by name; falls back to local data on any failure. */
export async function searchDirectory(query: string, limit = 12): Promise<DirectoryResult> {
  const q = query.trim();
  if (q.length < 3) return { source: 'live', items: [] };
  try {
    const all = await ownIndex();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${HIPOLABS_URL}/search?name=${encodeURIComponent(q)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`Directory responded ${res.status}`);
    const data = (await res.json()) as HipolabsItem[];
    if (!Array.isArray(data)) throw new Error('Unexpected directory response');
    const seen = new Set<string>();
    const items = data
      .filter((d) => {
        const key = `${d.name}|${d.country}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, limit)
      .map((d) =>
        linkOwn(all, {
          name: d.name,
          country: d.country,
          countryCode: d.alpha_two_code,
          website: d.web_pages?.[0],
        }),
      );
    return { source: 'live', items };
  } catch {
    return { source: 'fallback', items: await fallback(q, limit).catch(() => []) };
  }
}
