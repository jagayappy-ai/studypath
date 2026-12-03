-- Universities an admin deleted. The data sync skips these ids, so a deleted
-- university does not come back with the next import.
create table public.deleted_universities (
  id text primary key,
  deleted_at timestamptz not null default now(),
  deleted_by uuid default auth.uid() references auth.users (id) on delete set null
);

alter table public.deleted_universities enable row level security;
revoke all on public.deleted_universities from anon;
grant select, insert, delete on public.deleted_universities to authenticated;

create policy "admins read" on public.deleted_universities
  for select to authenticated using ((select public.is_admin()));
create policy "admins insert" on public.deleted_universities
  for insert to authenticated with check ((select public.is_admin()));
create policy "admins delete" on public.deleted_universities
  for delete to authenticated using ((select public.is_admin()));

-- Admin dashboard numbers in one call.
create function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'universities', (select count(*) from public.universities),
    'foreign', (select count(*) from public.universities where section = 'foreign'),
    'local', (select count(*) from public.universities where section = 'local'),
    'programs', (select count(*) from public.programs),
    'countries', (select count(*) from public.countries),
    'unverified', (select count(*) from public.universities where not facts_verified and (tuition_min_usd is not null or acceptance_rate is not null))
  );
end;
$$;

revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
