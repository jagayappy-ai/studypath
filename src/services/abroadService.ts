import { supabase } from '@/lib/supabase';
import type { AbroadCandidate, AbroadInput } from '@/lib/abroad';
import type { Json } from '@/types/database';
import { getReference, must, selectAll } from './db';

const num = (v: number | string | null | undefined): number | undefined =>
  v === null || v === undefined ? undefined : Number(v);

/** Universities abroad with the numbers the abroad checker needs. */
export async function getAbroadCandidates(
  filter: Pick<AbroadInput, 'field' | 'country' | 'degree'>,
): Promise<AbroadCandidate[]> {
  const [ref, rows] = await Promise.all([
    getReference(),
    selectAll((from, to) => {
      let q = supabase
        .from('universities')
        .select(
          'id, name, name_uz, name_ru, name_en, short_name, country_code, logo_url, website, admissions_url, notability, degree_levels, tuition_min_usd, tuition_max_usd, facts_verified, reqs:admission_requirements(gpa, ielts, toefl, duolingo, sat_min, sat_25, sat_75, act_min, act_25, act_75, details, verified, scope)',
        )
        .eq('section', 'foreign')
        .eq('reqs.scope', 'university')
        .order('notability', { ascending: false });
      if (filter.field) q = q.contains('fields', [filter.field]);
      if (filter.country) q = q.eq('country_code', filter.country);
      return q.range(from, to);
    }),
  ]);

  return rows
    .filter((u) => !u.degree_levels.length || u.degree_levels.includes(filter.degree))
    .map((u) => {
      const own = u.reqs.find((r) => !r.verified && (r.ielts || r.gpa || r.sat_min || r.toefl));
      const sc = u.reqs.find((r) => r.verified && (r.sat_25 || r.act_25));
      const details = sc?.details as { testRequirements?: number } | null;
      return {
        id: u.id,
        name: u.name,
        names: {
          ...(u.name_uz ? { uz: u.name_uz } : {}),
          ...(u.name_ru ? { ru: u.name_ru } : {}),
          ...(u.name_en ? { en: u.name_en } : {}),
        },
        shortName: u.short_name ?? undefined,
        country: u.country_code,
        logo: u.logo_url ?? undefined,
        website: u.website ?? undefined,
        admissionsUrl: u.admissions_url ?? undefined,
        notability: u.notability,
        tuition:
          u.tuition_min_usd !== null
            ? {
                min: u.tuition_min_usd,
                max: u.tuition_max_usd ?? u.tuition_min_usd,
                verified: u.facts_verified,
              }
            : undefined,
        own: {
          gpa: num(own?.gpa),
          ielts: num(own?.ielts),
          toefl: num(own?.toefl),
          duolingo: num(own?.duolingo),
          sat: num(own?.sat_min),
          act: num(own?.act_min),
          verified: own?.verified ?? false,
        },
        satRange: sc?.sat_25 != null && sc.sat_75 != null ? [sc.sat_25, sc.sat_75] : undefined,
        actRange: sc?.act_25 != null && sc.act_75 != null ? [sc.act_25, sc.act_75] : undefined,
        testRequirements: details?.testRequirements,
        rules: ref.countryRules.get(u.country_code) ?? ref.countryRules.get('ZZ'),
      } satisfies AbroadCandidate;
    });
}

export interface AbroadCheck {
  id: string;
  input: AbroadInput;
  summary: { match: number; reach: number; no: number };
  createdAt: string;
}

/** The signed-in user's saved abroad checks, newest first. */
export async function getAbroadChecks(): Promise<AbroadCheck[]> {
  const rows = must(
    await supabase
      .from('abroad_checks')
      .select('id, input, summary, created_at')
      .order('created_at', { ascending: false })
      .limit(10),
  );
  return rows.map((r) => ({
    id: r.id,
    input: r.input as unknown as AbroadInput,
    summary: r.summary as unknown as AbroadCheck['summary'],
    createdAt: r.created_at,
  }));
}

export async function saveAbroadCheck(
  input: AbroadInput,
  summary: AbroadCheck['summary'],
): Promise<void> {
  must(
    await supabase.from('abroad_checks').insert({
      input: input as unknown as NonNullable<Json>,
      summary: summary as unknown as NonNullable<Json>,
    }),
  );
}

export async function deleteAbroadCheck(id: string): Promise<void> {
  must(await supabase.from('abroad_checks').delete().eq('id', id));
}
