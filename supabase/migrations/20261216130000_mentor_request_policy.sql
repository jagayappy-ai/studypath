-- Students cannot see mentor rows under RLS, so check the mentor through a definer function.
create or replace function public.mentor_is_open(p_mentor uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mentors m
    where m.id = p_mentor and m.status = 'approved' and m.user_id <> auth.uid());
$$;
revoke all on function public.mentor_is_open(uuid) from public, anon;
grant execute on function public.mentor_is_open(uuid) to authenticated;

drop policy "students send requests" on public.mentor_requests;
create policy "students send requests" on public.mentor_requests
  for insert to authenticated with check (
    student_id = (select auth.uid()) and status = 'pending' and public.mentor_is_open(mentor_id));
