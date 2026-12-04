import { supabase } from '@/lib/supabase';
import { mergeRequirements, must, type RequirementLite } from '@/services/db';
import type { Requirement } from '@/types';

export interface MatchCandidate {
  id: string;
  name: string;
  names: { uz?: string; ru?: string; en?: string };
  section: 'local' | 'foreign';
  country: string;
  logo?: string;
  requirement: Requirement;
}

const COLUMNS =
  'gpa, ielts, toefl, duolingo, sat_min, sat_25, sat_75, act_min, act_25, act_75, dtm_grant, dtm_contract, internal_exam, notes, details, application_fee_usd, source_name, source_url, fetched_at, verified';

/** Every university with verified requirements, for "universities I can get into". */
export async function fetchMatchCandidates(): Promise<MatchCandidate[]> {
  const rows = must(
    await supabase
      .from('universities')
      .select(
        `id, name, name_uz, name_ru, name_en, section, country_code, logo_url, reqs:admission_requirements!inner(${COLUMNS})`,
      )
      .eq('reqs.verified', true)
      .eq('reqs.scope', 'university'),
  );
  return rows.flatMap((r) => {
    const requirement = mergeRequirements(r.reqs as unknown as RequirementLite[], r.section);
    if (!requirement) return [];
    return [
      {
        id: r.id,
        name: r.name,
        names: {
          uz: r.name_uz ?? undefined,
          ru: r.name_ru ?? undefined,
          en: r.name_en ?? undefined,
        },
        section: r.section as 'local' | 'foreign',
        country: r.country_code,
        logo: r.logo_url ?? undefined,
        requirement,
      },
    ];
  });
}
