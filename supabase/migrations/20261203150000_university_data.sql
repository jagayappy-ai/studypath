-- University data: everything the site shows about universities, fields,
-- professions and admission now lives here instead of in the frontend.
-- Signed-in users can read it; only admins can change it.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

/* ---------- Admins ---------- */

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create policy "admins: see own row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

revoke all on public.admins from anon;
grant select on public.admins to authenticated;

/* ---------- Text search helper ---------- */

-- Lower case, no apostrophes or accents: the same rules as normalize() in the app.
create function public.sp_normalize(value text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select trim(regexp_replace(regexp_replace(
    extensions.unaccent('extensions.unaccent'::regdictionary,
      replace(translate(lower(coalesce(value, '')), 'ʻʼ''`’‘', ''), 'ё', 'е')),
    '[^[:alnum:][:space:]-]', ' ', 'g'), '\s+', ' ', 'g'));
$$;

/* ---------- Sources and sync log ---------- */

create table public.data_sources (
  id text primary key,
  name text not null,
  url text not null,
  official boolean not null default false,
  license text,
  description jsonb not null default '{}'::jsonb,
  fetched_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.sync_runs (
  id bigint generated always as identity primary key,
  source text not null,
  status text not null default 'running' check (status in ('requested', 'running', 'success', 'failed')),
  trigger text not null default 'schedule',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  counts jsonb not null default '{}'::jsonb,
  log text not null default ''
);

create index sync_runs_started_idx on public.sync_runs (started_at desc);

create table public.exchange_rates (
  code text primary key,
  rate_uzs numeric not null,
  rate_date date not null,
  source_name text not null,
  source_url text not null,
  fetched_at timestamptz not null default now(),
  verified boolean not null default true
);

/* ---------- Places ---------- */

create table public.countries (
  code text primary key check (code ~ '^[A-Z]{2}$'),
  name_uz text,
  name_ru text,
  name_en text not null,
  flag_url text,
  admissions_note jsonb,
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.cities (
  id bigint generated always as identity primary key,
  country_code text not null references public.countries (code) on update cascade,
  key text not null,
  name_uz text,
  name_ru text,
  name_en text not null,
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (country_code, key)
);

create index cities_country_idx on public.cities (country_code);

/* ---------- Fields of study and professions ---------- */

create table public.fields (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name_uz text not null,
  name_ru text not null,
  name_en text not null,
  -- What you study, in three languages.
  about jsonb not null default '{}'::jsonb,
  -- School subject keys (translated in the app), e.g. 'math', 'physics'.
  school_subjects text[] not null default '{}',
  -- Exam keys usually asked abroad, e.g. 'ielts', 'sat', 'portfolio'.
  abroad_exams text[] not null default '{}',
  -- Keyword for the global university directory.
  directory_keyword text,
  sort integer not null default 0,
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.professions (
  id text primary key,
  -- {"uz": ["shifokor", ...], "ru": [...], "en": [...]}: first name is the main one.
  names jsonb not null,
  search_text text not null default '',
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.profession_fields (
  profession_id text not null references public.professions (id) on delete cascade,
  field_id text not null references public.fields (id) on delete cascade on update cascade,
  position smallint not null default 0,
  primary key (profession_id, field_id)
);

create index profession_fields_field_idx on public.profession_fields (field_id);

/* ---------- Universities ---------- */

create table public.universities (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  section text not null check (section in ('foreign', 'local')),
  kind text check (kind in ('dtm', 'branch')),
  qid text,
  dtm_id integer,
  ipeds_id integer,
  name text not null,
  name_uz text,
  name_ru text,
  name_en text,
  short_name text,
  country_code text not null references public.countries (code) on update cascade,
  city_id bigint references public.cities (id) on delete set null,
  region text,
  ownership text check (ownership in ('state', 'private')),
  partner_country text,
  partner_name text,
  founded integer,
  students integer,
  website text,
  website_source text,
  admissions_url text,
  phone text,
  email text,
  address text,
  logo_url text,
  photo_url text,
  photo_credit jsonb,
  description jsonb,
  wiki_description jsonb,
  languages text[] not null default '{}',
  degree_levels text[] not null default '{}',
  intake_months integer[] not null default '{}',
  fields text[] not null default '{}',
  fields_source text,
  tests text[] not null default '{}',
  has_scholarship boolean not null default false,
  -- Admission facts shown in lists. facts_verified is true only when they
  -- come from an official source (e.g. College Scorecard, DTM).
  rank integer,
  tuition_min_usd integer,
  tuition_max_usd integer,
  fee_min_uzs bigint,
  fee_max_uzs bigint,
  acceptance_rate numeric(5, 2),
  facts_source_name text,
  facts_source_url text,
  facts_verified boolean not null default false,
  direction_count integer,
  score_year integer,
  score_min numeric(5, 1),
  score_max numeric(5, 1),
  notability integer not null default 0,
  search_text text not null default '',
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  -- Set when an admin edits the row: syncs then leave the edited values alone.
  edited_by_admin boolean not null default false,
  updated_at timestamptz not null default now()
);

create index universities_section_idx on public.universities (section);
create index universities_country_idx on public.universities (country_code);
create index universities_city_idx on public.universities (city_id);
create index universities_qid_idx on public.universities (qid);
create index universities_fields_idx on public.universities using gin (fields);
create index universities_search_trgm_idx on public.universities
  using gin (search_text extensions.gin_trgm_ops);
create index universities_search_fts_idx on public.universities
  using gin (to_tsvector('simple', search_text));
create index universities_rank_idx on public.universities (rank nulls last, notability desc);

-- search_text: every name, short name and city name, normalised.
create function public.universities_search_text()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  city record;
begin
  select c.name_uz, c.name_ru, c.name_en into city from public.cities c where c.id = new.city_id;
  new.search_text := public.sp_normalize(concat_ws(' ',
    new.name, new.name_uz, new.name_ru, new.name_en, new.short_name, new.partner_name,
    city.name_uz, city.name_ru, city.name_en));
  new.updated_at := now();
  return new;
end;
$$;

create trigger universities_search_text
  before insert or update on public.universities
  for each row execute function public.universities_search_text();

create table public.faculties (
  id bigint generated always as identity primary key,
  university_id text not null references public.universities (id) on delete cascade on update cascade,
  qid text,
  name text not null,
  fields text[] not null default '{}',
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (university_id, name)
);

create index faculties_university_idx on public.faculties (university_id);

/* ---------- Programmes and passing scores ---------- */

create table public.programs (
  id text primary key,
  university_id text not null references public.universities (id) on delete cascade on update cascade,
  dtm_id integer,
  name text not null,
  name_ru text,
  name_en text,
  degree text not null check (degree in ('bachelor', 'master', 'phd')),
  form text check (form in ('full-time', 'evening', 'part-time', 'distance')),
  language text,
  subjects text[] not null default '{}',
  fields text[] not null default '{}',
  duration_years numeric(3, 1),
  contract_fee_uzs bigint,
  tuition_usd integer,
  grant_quota integer,
  contract_quota integer,
  search_text text generated always as (public.sp_normalize(name)) stored,
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

create index programs_university_idx on public.programs (university_id);
create index programs_fields_idx on public.programs using gin (fields);
create index programs_subjects_idx on public.programs (degree, (subjects[1]), (subjects[2]));
create index programs_search_trgm_idx on public.programs
  using gin (search_text extensions.gin_trgm_ops);

create table public.passing_scores (
  program_id text not null references public.programs (id) on delete cascade on update cascade,
  year integer not null check (year between 2000 and 2100),
  grant_score numeric(5, 1),
  contract_score numeric(5, 1),
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  primary key (program_id, year)
);

/* ---------- Admission requirements ---------- */

-- One row per university (program_id null), per programme, or per country
-- (general rules). Values without an official source stay unverified.
create table public.admission_requirements (
  id bigint generated always as identity primary key,
  scope text not null check (scope in ('university', 'program', 'country')),
  university_id text references public.universities (id) on delete cascade on update cascade,
  program_id text references public.programs (id) on delete cascade on update cascade,
  country_code text references public.countries (code) on update cascade,
  gpa numeric(3, 2),
  ielts numeric(2, 1),
  toefl integer,
  duolingo integer,
  sat_min integer,
  sat_25 integer,
  sat_75 integer,
  act_25 integer,
  act_75 integer,
  dtm_subjects text[] not null default '{}',
  dtm_grant numeric(5, 1),
  dtm_contract numeric(5, 1),
  internal_exam boolean,
  exams text[] not null default '{}',
  accepts text[] not null default '{}',
  english jsonb,
  language_test text,
  documents jsonb not null default '[]'::jsonb,
  deadlines jsonb not null default '[]'::jsonb,
  application_fee_usd numeric(8, 2),
  application_fee_note jsonb,
  notes jsonb,
  source_name text not null,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  updated_at timestamptz not null default now(),
  check (
    (scope = 'university' and university_id is not null and program_id is null)
    or (scope = 'program' and program_id is not null)
    or (scope = 'country' and country_code is not null and university_id is null)
  )
);

create unique index admission_requirements_university_source_idx
  on public.admission_requirements (university_id, source_name) where scope = 'university';
create unique index admission_requirements_country_source_idx
  on public.admission_requirements (country_code, source_name) where scope = 'country';
create index admission_requirements_program_idx on public.admission_requirements (program_id);

/* ---------- Scholarships and preparation ---------- */

create table public.scholarships (
  id text primary key,
  name jsonb not null,
  coverage text not null check (coverage in ('full', 'partial', 'tuition', 'grant')),
  amount jsonb,
  description jsonb not null default '{}'::jsonb,
  url text,
  country_code text references public.countries (code) on update cascade,
  source_name text,
  source_url text,
  fetched_at timestamptz,
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.university_scholarships (
  university_id text not null references public.universities (id) on delete cascade on update cascade,
  scholarship_id text not null references public.scholarships (id) on delete cascade,
  primary key (university_id, scholarship_id)
);

create index university_scholarships_scholarship_idx on public.university_scholarships (scholarship_id);

-- General preparation steps. track: 'foreign', 'local-dtm' or 'local-exam';
-- condition: shown only when the university asks for it ('ielts', 'sat', 'portfolio').
create table public.preparation_steps (
  id bigint generated always as identity primary key,
  track text not null check (track in ('foreign', 'local-dtm', 'local-exam')),
  condition text,
  months_before integer not null,
  position integer not null default 0,
  title jsonb not null,
  description jsonb not null,
  source_name text,
  source_url text,
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

create index preparation_steps_track_idx on public.preparation_steps (track, position);

/* ---------- Views for the app ---------- */

-- Distinct pairs of DTM test subjects, for the "Can I get in?" page.
create view public.checker_pairs
with (security_invoker = true) as
  select p.subjects[1] as subject1, p.subjects[2] as subject2, count(*)::integer as programs
  from public.programs p
  where p.degree = 'bachelor'
    and cardinality(p.subjects) >= 2
    and exists (
      select 1 from public.passing_scores s
      where s.program_id = p.id and s.contract_score is not null
    )
  group by 1, 2;

/* ---------- Functions for the app ---------- */

-- Instant name search in any language.
create function public.search_university_names(q text, max_rows integer default 8)
returns table (
  id text,
  name text,
  name_uz text,
  name_ru text,
  name_en text,
  short_name text,
  section text,
  country_code text,
  logo_url text,
  score real
)
language sql
stable
set search_path = ''
as $$
  with term as (select public.sp_normalize(q) as t)
  select u.id, u.name, u.name_uz, u.name_ru, u.name_en, u.short_name, u.section,
         u.country_code, u.logo_url,
         greatest(
           extensions.word_similarity(term.t, u.search_text),
           case when public.sp_normalize(u.short_name) = term.t then 1 else 0 end,
           case when u.search_text like term.t || '%' then 0.95
                when u.search_text like '% ' || term.t || '%' then 0.9 else 0 end
         )::real as score
  from public.universities u, term
  where length(term.t) >= 2
    and (u.search_text like '%' || term.t || '%'
         or extensions.word_similarity(term.t, u.search_text) > 0.45)
  order by score desc, u.notability desc, u.name
  limit least(greatest(max_rows, 1), 30);
$$;

-- Programmes that match fields of study or a query, best match per university.
create function public.search_programs(match_fields text[], q text)
returns table (
  university_id text,
  name text,
  degree text,
  score numeric,
  score_year integer,
  subjects text[],
  approximate boolean,
  relevance integer
)
language sql
stable
set search_path = ''
as $$
  with term as (select public.sp_normalize(coalesce(q, '')) as t),
  scored as (
    select p.*,
      (case
        when p.fields[1] = match_fields[1] then 4
        when match_fields[1] = any (p.fields) then 3
        when p.fields[1] = any (match_fields) then 2
        when p.fields && match_fields then 1
        else 0
      end
      + case when length(term.t) >= 4 and p.search_text like '%' || term.t || '%' then 2 else 0 end
      ) as rel
    from public.programs p, term
    where p.fields && match_fields
       or (length(term.t) >= 4 and p.search_text like '%' || term.t || '%')
  ),
  latest as (
    select s.*, ls.year as score_year, ls.contract_score
    from scored s
    left join lateral (
      select ps.year, ps.contract_score from public.passing_scores ps
      where ps.program_id = s.id order by ps.year desc limit 1
    ) ls on true
    where s.rel > 0
  ),
  best as (
    select l.*, max(l.rel) over (partition by l.university_id) as top
    from latest l
  )
  select b.university_id, b.name, b.degree, b.contract_score, b.score_year,
         case when cardinality(b.subjects) >= 2 then b.subjects[1:2] end,
         not b.verified, b.rel
  from best b
  where b.rel = b.top
  order by b.university_id, (b.degree = 'master'), b.contract_score desc nulls last;
$$;

-- Lists for the filter sidebar of a section.
create function public.university_filter_options(p_section text default null)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with pool as (
    select * from public.universities u where p_section is null or u.section = p_section
  )
  select jsonb_build_object(
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object('code', country_code, 'count', n) order by n desc)
      from (select country_code, count(*) n from pool group by 1) c), '[]'::jsonb),
    'cities', coalesce((
      select jsonb_agg(jsonb_build_object('id', key,
        'name', jsonb_build_object('uz', coalesce(name_uz, name_en), 'ru', coalesce(name_ru, name_en), 'en', name_en),
        'count', n) order by n desc)
      from (
        select ci.key, ci.name_uz, ci.name_ru, ci.name_en, count(*) n
        from pool join public.cities ci on ci.id = pool.city_id
        group by 1, 2, 3, 4
        having p_section = 'local' or count(*) > 1
      ) c), '[]'::jsonb),
    'fields', coalesce((select jsonb_agg(distinct f) from pool, unnest(pool.fields) f), '[]'::jsonb),
    'languages', coalesce((select jsonb_agg(distinct l) from pool, unnest(pool.languages) l), '[]'::jsonb),
    'tuition', jsonb_build_object(
      'min', coalesce((select min(tuition_min_usd) from pool), 0),
      'max', coalesce((select max(tuition_max_usd) from pool), 0)),
    'rank', jsonb_build_object(
      'min', coalesce((select min(rank) from pool), 0),
      'max', coalesce((select max(rank) from pool), 0)),
    'hasOwnership', exists (select 1 from pool where ownership is not null)
  );
$$;

create function public.site_stats()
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
    'logos', (select count(*) from public.universities where logo_url is not null),
    'byCountry', coalesce((
      select jsonb_agg(jsonb_build_object('code', country_code, 'count', n) order by n desc)
      from (select country_code, count(*) n from public.universities group by 1) c), '[]'::jsonb)
  );
$$;

-- Read-only list of users for the admin panel.
create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  is_admin boolean,
  favorites integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, p.full_name, u.created_at, u.last_sign_in_at,
           exists (select 1 from public.admins a where a.user_id = u.id),
           (select count(*)::integer from public.favorites f where f.user_id = u.id)
    from auth.users u
    left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public;
grant execute on function public.admin_list_users() to authenticated;

-- Admin asks for a data sync; the GitHub workflow picks it up.
create function public.request_sync()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id bigint;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.sync_runs (source, status, trigger) values ('all', 'requested', 'admin')
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.request_sync() from public;
grant execute on function public.request_sync() to authenticated;

/* ---------- Row Level Security ---------- */

do $$
declare
  t text;
begin
  foreach t in array array[
    'data_sources', 'sync_runs', 'exchange_rates', 'countries', 'cities', 'fields',
    'professions', 'profession_fields', 'universities', 'faculties', 'programs',
    'passing_scores', 'admission_requirements', 'scholarships', 'university_scholarships',
    'preparation_steps'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    if t = 'sync_runs' then
      execute format('create policy "admins read" on public.%I for select to authenticated using ((select public.is_admin()))', t);
    else
      execute format('create policy "signed-in users read" on public.%I for select to authenticated using (true)', t);
    end if;
    execute format('create policy "admins insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admins update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admins delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end;
$$;

revoke all on public.checker_pairs from anon;
grant select on public.checker_pairs to authenticated;

revoke all on function public.search_university_names(text, integer) from public;
revoke all on function public.search_programs(text[], text) from public;
revoke all on function public.university_filter_options(text) from public;
revoke all on function public.site_stats() from public;
grant execute on function public.search_university_names(text, integer) to authenticated;
grant execute on function public.search_programs(text[], text) to authenticated;
grant execute on function public.university_filter_options(text) to authenticated;
grant execute on function public.site_stats() to authenticated;
grant execute on function public.sp_normalize(text) to authenticated;

/* ---------- Storage for logos, photos and flags ---------- */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880,
        array['image/webp', 'image/png', 'image/jpeg', 'image/svg+xml'])
on conflict (id) do nothing;

create policy "media: admins upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media: admins update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "media: admins delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
