import { foreignUniversities } from '@/data/foreignUniversities';
import { localUniversities } from '@/data/localUniversities';
import { normalize } from '@/lib/format';
import type { DirectoryEntry } from '@/types';
import { resources } from '@/i18n';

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

const OWN = [...foreignUniversities, ...localUniversities];

function linkOwn(entry: DirectoryEntry): DirectoryEntry {
  const n = normalize(entry.name);
  const own = OWN.find((u) => normalize(u.name) === n);
  return own ? { ...entry, universityId: own.id } : entry;
}

function fallback(query: string): DirectoryEntry[] {
  const q = normalize(query);
  return OWN.filter((u) => normalize(`${u.name} ${u.shortName}`).includes(q)).map((u) => ({
    name: u.name,
    country: resources.en.translation.countries[u.country],
    countryCode: u.country,
    website: u.website,
    universityId: u.id,
  }));
}

/** Searches the global directory by name; falls back to local data on any failure. */
export async function searchDirectory(query: string, limit = 12): Promise<DirectoryResult> {
  const q = query.trim();
  if (q.length < 3) return { source: 'live', items: [] };
  try {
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
        linkOwn({
          name: d.name,
          country: d.country,
          countryCode: d.alpha_two_code,
          website: d.web_pages?.[0],
        }),
      );
    return { source: 'live', items };
  } catch {
    return { source: 'fallback', items: fallback(q).slice(0, limit) };
  }
}
