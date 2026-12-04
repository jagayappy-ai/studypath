-- Keep only data that comes from an official source (DTM, College Scorecard,
-- Wikidata, Hipolabs, CBU) or that an admin entered with a source link.

-- Hand-collected tuition and acceptance rates.
update public.universities
set tuition_min_usd = null,
    tuition_max_usd = null,
    acceptance_rate = null,
    facts_source_name = null,
    facts_source_url = null,
    facts_verified = false
where facts_source_name = 'StudyPath (hand-collected)'
  and not edited_by_admin;

-- Values with no source at all: ranks, foreign scholarships, intake months,
-- hand-written descriptions.
update public.universities
set rank = null,
    intake_months = '{}',
    description = null,
    has_scholarship = case when section = 'foreign' then false else has_scholarship end
where not edited_by_admin;

-- Requirements and programmes without a verified source.
delete from public.admission_requirements
where not verified
   or source_url is null
   or source_name in ('StudyPath (hand-collected)', 'StudyPath (general guidance)');

delete from public.programs
where not verified
   or source_name = 'StudyPath (hand-collected)';

-- Hand-collected scholarships.
delete from public.university_scholarships
where scholarship_id in (
  select id from public.scholarships where not verified
);
delete from public.scholarships where not verified;

-- Universities with no source left.
delete from public.universities
where (source_url is null or source_url = '')
  and not edited_by_admin;
