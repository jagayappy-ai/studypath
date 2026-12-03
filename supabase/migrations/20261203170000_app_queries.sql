-- Queries used by the website: filtered and paged university lists, field
-- pages, the DTM score checker and saved results of the abroad checker.

/* ---------- University cards ---------- */

-- Card data of one university: the row, its city and its own requirement rows.
create function public.university_card(u public.universities)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select (to_jsonb(u) - 'search_text')
    || jsonb_build_object(
      'city', (
        select jsonb_build_object('key', c.key, 'uz', c.name_uz, 'ru', c.name_ru, 'en', c.name_en)
        from public.cities c where c.id = u.city_id),
      'reqs', coalesce((
        select jsonb_agg(jsonb_build_object(
          'gpa', r.gpa, 'ielts', r.ielts, 'toefl', r.toefl, 'duolingo', r.duolingo,
          'sat_min', r.sat_min, 'sat_25', r.sat_25, 'sat_75', r.sat_75,
          'act_min', r.act_min, 'act_25', r.act_25, 'act_75', r.act_75,
          'dtm_grant', r.dtm_grant, 'dtm_contract', r.dtm_contract,
          'internal_exam', r.internal_exam, 'notes', r.notes, 'details', r.details,
          'application_fee_usd', r.application_fee_usd,
          'source_name', r.source_name, 'source_url', r.source_url,
          'fetched_at', r.fetched_at, 'verified', r.verified))
        from public.admission_requirements r
        where r.university_id = u.id and r.scope = 'university'), '[]'::jsonb)
    );
$$;

-- Text array from a JSON array (null or empty -> empty array).
create function public.sp_text_array(v jsonb)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(v) = 'array'
    then array(select jsonb_array_elements_text(v)) else '{}'::text[] end;
$$;

-- Universities that pass the filters of the list pages.
create function public.filter_universities(f jsonb)
returns setof public.universities
language sql
stable
set search_path = ''
as $$
  with q as (
    select public.sp_normalize(coalesce(f ->> 'query', '')) as words,
      public.sp_text_array(f -> 'ids') as ids,
      public.sp_text_array(f -> 'countries') as countries,
      public.sp_text_array(f -> 'cities') as cities,
      public.sp_text_array(f -> 'fields') as fields
  )
  select u.*
  from public.universities u, q
  where (f ->> 'section' is null or u.section = f ->> 'section')
    and (cardinality(q.ids) = 0 or u.id = any (q.ids))
    and not exists (
      select 1 from unnest(string_to_array(q.words, ' ')) w
      where w <> '' and position(w in u.search_text) = 0)
    and (cardinality(q.countries) = 0 or u.country_code = any (q.countries))
    and (cardinality(q.cities) = 0 or exists (
      select 1 from public.cities c where c.id = u.city_id and c.key = any (q.cities)))
    -- Unknown degree levels are not excluded: every university awards degrees.
    and (f ->> 'degree' is null or cardinality(u.degree_levels) = 0
         or (f ->> 'degree') = any (u.degree_levels))
    and (cardinality(q.fields) = 0 or u.fields && q.fields)
    and (f ->> 'tuitionMin' is null or u.tuition_max_usd >= (f ->> 'tuitionMin')::numeric)
    and (f ->> 'tuitionMax' is null or u.tuition_min_usd <= (f ->> 'tuitionMax')::numeric)
    and (coalesce((f ->> 'scholarship')::boolean, false) = false or u.has_scholarship)
    and (f ->> 'intakeMonth' is null or (f ->> 'intakeMonth')::integer = any (u.intake_months))
    and (f ->> 'language' is null or (f ->> 'language') = any (u.languages))
    and (f ->> 'rankMin' is null or u.rank >= (f ->> 'rankMin')::integer)
    and (f ->> 'rankMax' is null or u.rank <= (f ->> 'rankMax')::integer)
    and (f ->> 'ownership' is null or u.ownership = f ->> 'ownership');
$$;

-- Filtered, sorted and paginated university cards.
-- f: the UniversityFilters object of the app (camelCase keys).
create function public.browse_universities(f jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_size integer := least(greatest(coalesce((f ->> 'pageSize')::integer, 12), 1), 100);
  v_sort text := coalesce(f ->> 'sort', 'rank');
  v_match text[] := public.sp_text_array(f -> 'matchFields');
  v_term text := public.sp_normalize(coalesce(f ->> 'matchQuery', ''));
  v_by_match boolean;
  v_total integer;
  v_pages integer;
  v_page integer;
  v_items jsonb;
begin
  -- Search results: closest programme match first, unless a sort is chosen.
  v_by_match := cardinality(v_match) > 0 and f ->> 'sort' is null;
  select count(*) into v_total from public.filter_universities(f);
  v_pages := greatest(1, ceil(v_total / v_size::numeric)::integer);
  v_page := least(greatest(coalesce((f ->> 'page')::integer, 1), 1), v_pages);

  with list as (select * from public.filter_universities(f)),
  rel as (
    select p.university_id,
      max((case
          when p.fields[1] = v_match[1] then 4
          when v_match[1] = any (p.fields) then 3
          when p.fields[1] = any (v_match) then 2
          when p.fields && v_match then 1
          else 0 end
        + case when length(v_term) >= 4 and p.search_text like '%' || v_term || '%' then 2 else 0 end)
        * 1000 + coalesce((
          select ps.contract_score from public.passing_scores ps
          where ps.program_id = p.id order by ps.year desc limit 1), 0)) as score
    from public.programs p
    where v_by_match and p.university_id in (select id from list)
      and (p.fields && v_match or (length(v_term) >= 4 and p.search_text like '%' || v_term || '%'))
    group by p.university_id
  ),
  page as (
    select l, row_number() over (order by
        case when v_by_match then coalesce(rel.score, 0) end desc nulls last,
        case when v_sort = 'name' then l.name end,
        case when v_sort = 'tuition-asc' then l.tuition_min_usd end asc nulls last,
        case when v_sort = 'tuition-desc' then l.tuition_max_usd end desc nulls last,
        case when v_sort = 'acceptance-desc' then l.acceptance_rate end desc nulls last,
        case when v_sort = 'acceptance-asc' then l.acceptance_rate end asc nulls last,
        case when v_sort = 'score-desc' then l.score_max end desc nulls last,
        case when v_sort = 'score-asc' then l.score_min end asc nulls last,
        l.rank asc nulls last, l.score_max desc nulls last, l.notability desc, l.name) as ord
    from list l left join rel on rel.university_id = l.id
  )
  select coalesce(jsonb_agg(public.university_card(p.l) order by p.ord), '[]'::jsonb)
  into v_items
  from page p
  where p.ord > (v_page - 1) * v_size and p.ord <= v_page * v_size;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page,
    'pageSize', v_size, 'pageCount', v_pages);
end;
$$;

/* ---------- Statistics ---------- */

create or replace function public.site_stats()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'universities', (select count(*) from public.universities),
    'foreign', (select count(*) from public.universities where section = 'foreign'),
    'local', (select count(*) from public.universities where section = 'local'),
    'countries', (select count(distinct country_code) from public.universities),
    'directions', (select count(*) from public.programs where dtm_id is not null),
    'scholarships', (select count(*) from public.scholarships),
    'professions', (select count(*) from public.professions),
    'logos', (select count(*) from public.universities where logo_url is not null),
    'byCountry', coalesce((
      select jsonb_agg(jsonb_build_object('code', country_code, 'count', n) order by n desc)
      from (select country_code, count(*) n from public.universities group by 1) c), '[]'::jsonb)
  );
$$;

/* ---------- Field pages ---------- */

-- Numbers for the page of one field of study: DTM test subjects and passing
-- scores of the matching directions, and how many universities teach it.
create function public.field_overview(p_field text)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with dtm as (
    select p.id, p.subjects, p.degree
    from public.programs p
    where p.dtm_id is not null and p.degree = 'bachelor' and p.fields[1] = p_field
  ),
  latest as (select max(ps.year) as y from public.passing_scores ps join dtm on dtm.id = ps.program_id),
  scores as (
    select ps.contract_score, ps.grant_score
    from public.passing_scores ps join dtm on dtm.id = ps.program_id, latest
    where ps.year = latest.y
  )
  select jsonb_build_object(
    'dtmSubjects', coalesce((
      select jsonb_agg(jsonb_build_object('subjects', s, 'programs', n) order by n desc)
      from (
        select dtm.subjects[1:2] s, count(*) n from dtm
        where cardinality(dtm.subjects) >= 2 group by 1 order by 2 desc limit 6) x), '[]'::jsonb),
    'directions', (select count(*) from dtm),
    'scoreYear', (select y from latest),
    'contract', (
      select jsonb_build_object('min', min(contract_score), 'max', max(contract_score),
        'median', percentile_cont(0.5) within group (order by contract_score), 'count', count(contract_score))
      from scores where contract_score is not null),
    'grant', (
      select jsonb_build_object('min', min(grant_score), 'max', max(grant_score),
        'median', percentile_cont(0.5) within group (order by grant_score), 'count', count(grant_score))
      from scores where grant_score is not null),
    'local', (select count(*) from public.universities where section = 'local' and p_field = any (fields)),
    'foreign', (select count(*) from public.universities where section = 'foreign' and p_field = any (fields)),
    'professions', coalesce((
      select jsonb_agg(pr.names order by pf.position, pr.id)
      from public.profession_fields pf join public.professions pr on pr.id = pf.profession_id
      where pf.field_id = p_field), '[]'::jsonb)
  );
$$;

/* ---------- DTM score checker ---------- */

-- Every bachelor direction in Uzbekistan with published contract passing scores:
-- [university, name, subject 1, subject 2, form, language, [[year, score]...], fee, DTM id].
create function public.checker_rows()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_array(
      p.university_id, p.name, p.subjects[1], p.subjects[2], p.form, p.language,
      (select jsonb_agg(jsonb_build_array(ps.year, ps.contract_score) order by ps.year desc)
       from public.passing_scores ps
       where ps.program_id = p.id and ps.contract_score is not null),
      p.contract_fee_uzs, p.dtm_id)), '[]'::jsonb)
  from public.programs p
  where p.dtm_id is not null and p.degree = 'bachelor' and cardinality(p.subjects) >= 2
    and exists (
      select 1 from public.passing_scores ps
      where ps.program_id = p.id and ps.contract_score is not null);
$$;

/* ---------- Saved results of the abroad checker ---------- */

create table public.abroad_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  input jsonb not null,
  -- Counts of matching / reach / not matching universities at the time.
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index abroad_checks_user_idx on public.abroad_checks (user_id, created_at desc);

alter table public.abroad_checks enable row level security;

create policy "Users read their own checks" on public.abroad_checks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own checks" on public.abroad_checks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users delete their own checks" on public.abroad_checks
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.abroad_checks from anon;
grant select, insert, delete on public.abroad_checks to authenticated;

/* ---------- Grants ---------- */

revoke all on function public.browse_universities(jsonb) from public, anon;
revoke all on function public.filter_universities(jsonb) from public, anon;
revoke all on function public.university_card(public.universities) from public, anon;
revoke all on function public.field_overview(text) from public, anon;
revoke all on function public.checker_rows() from public, anon;
grant execute on function public.browse_universities(jsonb) to authenticated;
grant execute on function public.filter_universities(jsonb) to authenticated;
grant execute on function public.university_card(public.universities) to authenticated;
grant execute on function public.field_overview(text) to authenticated;
grant execute on function public.checker_rows() to authenticated;
