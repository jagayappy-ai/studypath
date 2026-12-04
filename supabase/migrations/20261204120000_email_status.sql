-- Lets the register page tell, before anything is sent, whether an email
-- already has an account: 'none', 'confirmed' or 'unconfirmed'.
create function public.email_status(p_email text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select case when u.email_confirmed_at is null then 'unconfirmed' else 'confirmed' end
     from auth.users u
     where lower(u.email) = lower(trim(coalesce(p_email, '')))
     limit 1),
    'none'
  );
$$;

revoke all on function public.email_status(text) from public;
grant execute on function public.email_status(text) to anon, authenticated;
