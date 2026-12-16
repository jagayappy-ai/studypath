-- Scam check, countdown plan, full costs, women's scholarships, mentors, study buddies, weekly tasks.

/* 1. Reported agencies: public only after admin review, reporter never shown. */
create table public.reported_agencies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  reason text not null check (char_length(reason) between 10 and 1500),
  source_url text check (char_length(source_url) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create trigger reported_agencies_status before insert on public.reported_agencies
  for each row execute function public.sp_status_default();
alter table public.reported_agencies enable row level security;
grant select, insert, update, delete on public.reported_agencies to authenticated;
create policy "users report agencies" on public.reported_agencies
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users and admins read reports" on public.reported_agencies
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins review agencies" on public.reported_agencies
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete agencies" on public.reported_agencies
  for delete to authenticated using ((select public.is_admin()));

create or replace function public.find_reported_agencies(p_query text)
returns table (id uuid, name text, reason text, source_url text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.id, a.name, a.reason, a.source_url, a.created_at
  from public.reported_agencies a
  where a.status = 'approved'
    and (coalesce(trim(p_query), '') = '' or a.name ilike '%' || trim(p_query) || '%')
  order by a.name limit 50;
$$;
grant execute on function public.find_reported_agencies(text) to anon, authenticated;

/* 2. Countdown plan: one goal per user, with the steps they ticked. */
create table public.countdown_plans (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  intake date not null,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  degree text not null check (degree in ('bachelor', 'master', 'phd')),
  done text[] not null default '{}',
  updated_at timestamptz not null default now()
);
create trigger countdown_plans_updated_at before update on public.countdown_plans
  for each row execute function public.set_updated_at();
alter table public.countdown_plans enable row level security;
revoke all on public.countdown_plans from anon;
grant select, insert, update, delete on public.countdown_plans to authenticated;
create policy "own plan" on public.countdown_plans
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

/* 3. Full cost: admin-entered amounts, each with a source. */
create table public.cost_items (
  id uuid primary key default gen_random_uuid(),
  university_id text not null references public.universities (id) on delete cascade,
  kind text not null check (kind in ('tuition', 'living', 'ielts', 'sat', 'application', 'translation',
    'visa', 'flight', 'first_month', 'insurance', 'other')),
  stage text not null check (stage in ('before', 'after')),
  amount numeric not null check (amount > 0),
  currency text not null default 'USD' check (currency in ('USD', 'UZS', 'GBP', 'EUR')),
  per text not null default 'once' check (per in ('once', 'year', 'month')),
  grant_covers boolean not null default false,
  note jsonb,
  source_url text not null check (source_url ~ '^https?://'),
  updated_at timestamptz not null default now()
);
create index cost_items_uni_idx on public.cost_items (university_id);
create trigger cost_items_updated_at before update on public.cost_items
  for each row execute function public.set_updated_at();
alter table public.cost_items enable row level security;
grant select on public.cost_items to anon;
grant select, insert, update, delete on public.cost_items to authenticated;
create policy "Anyone reads costs" on public.cost_items for select to anon, authenticated using (true);
create policy "admins write costs" on public.cost_items
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

/* 6. Scholarships for women. */
alter table public.scholarships add column if not exists for_women boolean not null default false;
grant update (for_women) on public.scholarships to authenticated;
drop policy if exists "admins update scholarships" on public.scholarships;
create policy "admins update scholarships" on public.scholarships
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

/* Reports about people (mentors, buddies), reviewed by admins. */
create table public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_kind text not null check (target_kind in ('mentor', 'buddy')),
  target_id uuid not null,
  reason text not null check (char_length(reason) between 5 and 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create trigger user_reports_status before insert on public.user_reports
  for each row execute function public.sp_status_default();
alter table public.user_reports enable row level security;
grant select, insert, update, delete on public.user_reports to authenticated;
create policy "users report" on public.user_reports
  for insert to authenticated with check (reporter = (select auth.uid()));
create policy "admins read reports" on public.user_reports
  for select to authenticated using (reporter = (select auth.uid()) or (select public.is_admin()));
create policy "admins handle reports" on public.user_reports
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

/* 7. Mentors: students abroad. Telegram stays private until a request is accepted. */
create table public.mentors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 2 and 40),
  region text not null check (char_length(region) between 2 and 60),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  university_name text not null check (char_length(university_name) between 2 and 200),
  telegram text not null check (telegram ~ '^@?[A-Za-z0-9_]{5,32}$'),
  about text check (char_length(about) <= 600),
  over16 boolean not null check (over16),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create trigger mentors_status before insert on public.mentors
  for each row execute function public.sp_status_default();
alter table public.mentors enable row level security;
grant select, insert, update, delete on public.mentors to authenticated;
create policy "users apply as mentor" on public.mentors
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own or admin reads mentor" on public.mentors
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins review mentors" on public.mentors
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "owner or admin deletes mentor" on public.mentors
  for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create or replace function public.mentor_list()
returns table (id uuid, first_name text, region text, country_code text, university_name text, about text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.first_name, m.region, m.country_code, m.university_name, m.about
  from public.mentors m where m.status = 'approved' order by m.region, m.first_name;
$$;
grant execute on function public.mentor_list() to anon, authenticated;

create table public.mentor_requests (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.mentors (id) on delete cascade,
  student_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  message text not null check (char_length(message) between 10 and 500),
  over16 boolean not null check (over16),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (mentor_id, student_id)
);
alter table public.mentor_requests enable row level security;
grant select, insert, update on public.mentor_requests to authenticated;
create policy "students send requests" on public.mentor_requests
  for insert to authenticated with check (
    student_id = (select auth.uid()) and status = 'pending'
    and exists (select 1 from public.mentors m where m.id = mentor_id and m.status = 'approved'
      and m.user_id <> (select auth.uid())));
create policy "both sides read requests" on public.mentor_requests
  for select to authenticated using (
    student_id = (select auth.uid())
    or exists (select 1 from public.mentors m where m.id = mentor_id and m.user_id = (select auth.uid()))
    or (select public.is_admin()));
create policy "mentor answers requests" on public.mentor_requests
  for update to authenticated
  using (exists (select 1 from public.mentors m where m.id = mentor_id and m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.mentors m where m.id = mentor_id and m.user_id = (select auth.uid())));

-- The student's own requests, with the mentor's Telegram only once accepted.
create or replace function public.my_mentor_requests()
returns table (id uuid, mentor_id uuid, first_name text, university_name text, status text, telegram text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, r.mentor_id, m.first_name, m.university_name, r.status,
    case when r.status = 'accepted' then m.telegram end, r.created_at
  from public.mentor_requests r join public.mentors m on m.id = r.mentor_id
  where r.student_id = (select auth.uid())
  order by r.created_at desc;
$$;
grant execute on function public.my_mentor_requests() to authenticated;

/* 8. Study buddies. */
create table public.buddy_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 2 and 40),
  region text not null check (char_length(region) between 2 and 60),
  scholarship text check (char_length(scholarship) <= 120),
  contact text not null check (char_length(contact) between 3 and 120),
  over16 boolean not null check (over16),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.buddy_profiles enable row level security;
revoke all on public.buddy_profiles from anon;
grant select, insert, update, delete on public.buddy_profiles to authenticated;
create policy "own buddy profile" on public.buddy_profiles
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.buddy_pairs (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  a_agreed boolean not null default false,
  b_agreed boolean not null default false,
  status text not null default 'active' check (status in ('active', 'ended')),
  created_at timestamptz not null default now(),
  check (user_a <> user_b)
);
alter table public.buddy_pairs enable row level security;
revoke all on public.buddy_pairs from anon;
grant select on public.buddy_pairs to authenticated;
create policy "members read pair" on public.buddy_pairs
  for select to authenticated using ((select auth.uid()) in (user_a, user_b) or (select public.is_admin()));

create table public.buddy_tasks (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.buddy_pairs (id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text text not null check (char_length(text) between 2 and 200),
  done boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger buddy_tasks_updated_at before update on public.buddy_tasks
  for each row execute function public.set_updated_at();
alter table public.buddy_tasks enable row level security;
revoke all on public.buddy_tasks from anon;
grant select, insert, update, delete on public.buddy_tasks to authenticated;
create policy "pair members use tasks" on public.buddy_tasks
  for all to authenticated
  using (exists (select 1 from public.buddy_pairs p where p.id = pair_id and p.status = 'active'
    and (select auth.uid()) in (p.user_a, p.user_b)))
  with check (exists (select 1 from public.buddy_pairs p where p.id = pair_id and p.status = 'active'
    and (select auth.uid()) in (p.user_a, p.user_b)));

-- Pairs the caller with an active, unpaired user from the same region or scholarship.
create or replace function public.find_buddy()
returns uuid language plpgsql security definer set search_path = '' as $$
declare me public.buddy_profiles; other uuid; pair uuid;
begin
  select * into me from public.buddy_profiles where user_id = auth.uid() and active;
  if me.user_id is null then raise exception 'no buddy profile'; end if;
  select p.id into pair from public.buddy_pairs p
    where p.status = 'active' and auth.uid() in (p.user_a, p.user_b);
  if pair is not null then return pair; end if;
  select b.user_id into other from public.buddy_profiles b
    where b.active and b.user_id <> me.user_id
      and (b.region = me.region or (me.scholarship is not null and b.scholarship ilike me.scholarship))
      and not exists (select 1 from public.buddy_pairs p where p.status = 'active' and b.user_id in (p.user_a, p.user_b))
      and not exists (select 1 from public.buddy_pairs p where me.user_id in (p.user_a, p.user_b)
        and b.user_id in (p.user_a, p.user_b))
    order by (b.region = me.region) desc, b.created_at
    limit 1;
  if other is null then return null; end if;
  insert into public.buddy_pairs (user_a, user_b) values (me.user_id, other) returning id into pair;
  return pair;
end;
$$;

-- The caller's active pair, with the buddy's first name and region, and contact once both agreed.
create or replace function public.my_buddy()
returns table (pair_id uuid, first_name text, region text, scholarship text, i_agreed boolean,
  they_agreed boolean, contact text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, b.first_name, b.region, b.scholarship,
    case when p.user_a = auth.uid() then p.a_agreed else p.b_agreed end,
    case when p.user_a = auth.uid() then p.b_agreed else p.a_agreed end,
    case when p.a_agreed and p.b_agreed then b.contact end,
    p.created_at
  from public.buddy_pairs p
  join public.buddy_profiles b on b.user_id = case when p.user_a = auth.uid() then p.user_b else p.user_a end
  where p.status = 'active' and auth.uid() in (p.user_a, p.user_b)
  limit 1;
$$;

create or replace function public.buddy_agree(p_pair uuid)
returns void language sql security definer set search_path = '' as $$
  update public.buddy_pairs set
    a_agreed = a_agreed or user_a = auth.uid(),
    b_agreed = b_agreed or user_b = auth.uid()
  where id = p_pair and status = 'active' and auth.uid() in (user_a, user_b);
$$;

create or replace function public.buddy_leave(p_pair uuid)
returns void language sql security definer set search_path = '' as $$
  update public.buddy_pairs set status = 'ended'
  where id = p_pair and auth.uid() in (user_a, user_b);
$$;
revoke all on function public.find_buddy(), public.my_buddy(), public.buddy_agree(uuid), public.buddy_leave(uuid) from public, anon;
grant execute on function public.find_buddy(), public.my_buddy(), public.buddy_agree(uuid), public.buddy_leave(uuid) to authenticated;

/* 9. Weekly tasks: which of the 3 tasks a user finished in each week. */
create table public.weekly_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null,
  tasks text[] not null default '{}',
  primary key (user_id, week_start)
);
alter table public.weekly_progress enable row level security;
revoke all on public.weekly_progress from anon;
grant select, insert, update on public.weekly_progress to authenticated;
create policy "own progress" on public.weekly_progress
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
