-- StudyPath user data: profiles, saved universities, comparison list,
-- saved searches and "Can I get in?" checks. Every table has Row Level
-- Security, so each user can only see and change their own rows.

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (one row per account, created on sign-up)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 80),
  avatar_url text check (char_length(avatar_url) <= 500),
  preferred_language text check (preferred_language in ('uz', 'ru', 'en')),
  theme text check (theme in ('light', 'dark')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, preferred_language)
  values (
    new.id,
    nullif(left(trim(new.raw_user_meta_data ->> 'full_name'), 80), ''),
    case
      when new.raw_user_meta_data ->> 'preferred_language' in ('uz', 'ru', 'en')
        then new.raw_user_meta_data ->> 'preferred_language'
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Saved universities
-- ---------------------------------------------------------------------------

create table public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  university_id text not null check (char_length(university_id) between 1 and 120),
  created_at timestamptz not null default now(),
  primary key (user_id, university_id)
);

create index favorites_user_id_idx on public.favorites (user_id);

-- ---------------------------------------------------------------------------
-- Comparison list (at most three universities per user)
-- ---------------------------------------------------------------------------

create table public.compare_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  university_id text not null check (char_length(university_id) between 1 and 120),
  position smallint not null default 0 check (position between 0 and 2),
  created_at timestamptz not null default now(),
  primary key (user_id, university_id)
);

create index compare_items_user_id_idx on public.compare_items (user_id);

create or replace function public.limit_compare_items()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Serialise inserts of one user so two tabs cannot both add a fourth item.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if (select count(*) from public.compare_items where user_id = new.user_id) >= 3 then
    raise exception 'compare list is full' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger compare_items_limit
  before insert on public.compare_items
  for each row execute function public.limit_compare_items();

-- ---------------------------------------------------------------------------
-- Saved searches
-- ---------------------------------------------------------------------------

create table public.saved_searches (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  query text not null check (char_length(query) <= 200),
  filters jsonb not null default '{}'::jsonb
    check (jsonb_typeof(filters) = 'object' and pg_column_size(filters) <= 4000),
  created_at timestamptz not null default now()
);

create index saved_searches_user_id_idx on public.saved_searches (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- "Can I get in?" checker history
-- ---------------------------------------------------------------------------

create table public.admission_checks (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subjects jsonb not null
    check (jsonb_typeof(subjects) = 'array' and jsonb_array_length(subjects) = 2),
  score numeric(4, 1) not null check (score between 0 and 189),
  created_at timestamptz not null default now()
);

create index admission_checks_user_id_idx on public.admission_checks (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.compare_items enable row level security;
alter table public.saved_searches enable row level security;
alter table public.admission_checks enable row level security;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Users update their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Users read their own favorites" on public.favorites
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add their own favorites" on public.favorites
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users remove their own favorites" on public.favorites
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Users read their own comparison" on public.compare_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add to their own comparison" on public.compare_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users reorder their own comparison" on public.compare_items
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users remove from their own comparison" on public.compare_items
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Users read their own searches" on public.saved_searches
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users save their own searches" on public.saved_searches
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users delete their own searches" on public.saved_searches
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Users read their own checks" on public.admission_checks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users save their own checks" on public.admission_checks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users delete their own checks" on public.admission_checks
  for delete to authenticated using (user_id = (select auth.uid()));

-- Only signed-in users reach these tables through the API.
revoke all on public.profiles, public.favorites, public.compare_items,
  public.saved_searches, public.admission_checks from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.compare_items to authenticated;
grant select, insert, delete on public.saved_searches to authenticated;
grant select, insert, delete on public.admission_checks to authenticated;

-- ---------------------------------------------------------------------------
-- Account deletion: removes only the account of the user who calls it.
-- Their profile and lists go with it (on delete cascade).
-- ---------------------------------------------------------------------------

create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.limit_compare_items() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Keep-alive: a harmless read used by a scheduled GitHub workflow, so the
-- free project is never paused for inactivity. It returns no user data.
-- ---------------------------------------------------------------------------

create or replace function public.keepalive()
returns text
language sql
stable
set search_path = ''
as $$
  select 'ok'::text;
$$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
