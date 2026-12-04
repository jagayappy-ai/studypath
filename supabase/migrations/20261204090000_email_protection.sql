-- Protection against fake email addresses:
--   * a list of disposable email domains, edited in the admin panel;
--   * one check used by the sign-up form and by the Auth "before user
--     created" hook, so the rule holds even for direct API calls;
--   * a daily job that removes accounts never confirmed within 48 hours;
--   * the admin user list shows whether an email is confirmed.

/* ---------- Disposable domains ---------- */

create table public.blocked_email_domains (
  domain text primary key
    check (domain = lower(domain) and domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

alter table public.blocked_email_domains enable row level security;
revoke all on public.blocked_email_domains from anon;
grant select, insert, update, delete on public.blocked_email_domains to authenticated;
create policy "admins read" on public.blocked_email_domains
  for select to authenticated using ((select public.is_admin()));
create policy "admins insert" on public.blocked_email_domains
  for insert to authenticated with check ((select public.is_admin()));
create policy "admins update" on public.blocked_email_domains
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete" on public.blocked_email_domains
  for delete to authenticated using ((select public.is_admin()));

insert into public.blocked_email_domains (domain) values
  ('mailinator.com'), ('mailinator.net'), ('mailinator.org'),
  ('tempmail.com'), ('tempmail.net'), ('temp-mail.org'), ('temp-mail.io'), ('tempmailo.com'),
  ('tempmail.plus'), ('tempail.com'), ('tempr.email'), ('tmpmail.org'), ('tmpmail.net'),
  ('10minutemail.com'), ('10minutemail.net'), ('10minemail.com'), ('20minutemail.com'),
  ('guerrillamail.com'), ('guerrillamail.net'), ('guerrillamail.org'), ('guerrillamail.biz'),
  ('guerrillamail.de'), ('guerrillamailblock.com'), ('sharklasers.com'), ('grr.la'), ('pokemail.net'),
  ('yopmail.com'), ('yopmail.net'), ('yopmail.fr'),
  ('trashmail.com'), ('trashmail.de'), ('trashmail.net'), ('throwawaymail.com'),
  ('getnada.com'), ('nada.email'), ('dispostable.com'), ('maildrop.cc'), ('mailnesia.com'),
  ('mailcatch.com'), ('mailpoof.com'), ('fakeinbox.com'), ('fakemail.net'),
  ('emailondeck.com'), ('mohmal.com'), ('discard.email'), ('discardmail.com'),
  ('mintemail.com'), ('mytemp.email'), ('spamgourmet.com'), ('spambox.us'), ('moakt.com'),
  ('burnermail.io'), ('minuteinbox.com'), ('1secmail.com'), ('1secmail.net'), ('1secmail.org'),
  ('emailfake.com'), ('crazymailing.com'), ('inboxkitten.com'), ('mail.tm'), ('mail.gw'),
  ('mailsac.com'), ('mvrht.com'), ('dropmail.me'), ('emltmp.com'), ('tempinbox.com'),
  ('anonbox.net'), ('jetable.org'), ('spam4.me'), ('getairmail.com'), ('mailexpire.com'),
  ('mailforspam.com'), ('trbvm.com'), ('emailtemporanea.net'), ('linshiyouxiang.net'),
  ('harakirimail.com'), ('incognitomail.org'), ('mailtemp.info'), ('tempemail.net'),
  ('instantemailaddress.com'), ('owlymail.com'), ('byom.de'), ('wegwerfmail.de');

/* ---------- One email check for the form, the hook and the API ---------- */

-- Returns null when the address may register, otherwise 'invalid' or 'disposable'.
create function public.email_problem(p_email text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  e text := lower(trim(coalesce(p_email, '')));
  d text := split_part(e, '@', 2);
begin
  if char_length(e) > 254
     or e !~ '^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$'
  then
    return 'invalid';
  end if;
  if exists (
    select 1 from public.blocked_email_domains b
    where d = b.domain or d like '%.' || b.domain
  ) then
    return 'disposable';
  end if;
  return null;
end;
$$;

revoke all on function public.email_problem(text) from public;
grant execute on function public.email_problem(text) to anon, authenticated;

-- Auth hook: runs before every new user (sign-up, admin API) and refuses
-- invalid or disposable addresses with a 400 error.
create function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  problem text := public.email_problem(event -> 'user' ->> 'email');
begin
  if problem is null then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 400,
      'message', case problem
        when 'disposable' then 'disposable_email_domain'
        else 'invalid_email_format'
      end
    )
  );
end;
$$;

revoke all on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;

/* ---------- Remove accounts that were never confirmed ---------- */

-- Deleting the auth user also deletes the profile and every list of that
-- user (all their tables reference auth.users with on delete cascade).
create function public.cleanup_unconfirmed_users(older_than interval default interval '48 hours')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  delete from auth.users u
  where u.email_confirmed_at is null
    and u.created_at < now() - older_than
    and not exists (select 1 from public.admins a where a.user_id = u.id);
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.cleanup_unconfirmed_users(interval) from public, anon, authenticated;
grant execute on function public.cleanup_unconfirmed_users(interval) to service_role;

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;

select cron.schedule(
  'studypath-cleanup-unconfirmed',
  '15 3 * * *',
  $$select public.cleanup_unconfirmed_users()$$
);

/* ---------- Admin user list with confirmation status ---------- */

drop function public.admin_list_users();

create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  confirmed boolean,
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
           u.email_confirmed_at is not null,
           exists (select 1 from public.admins a where a.user_id = u.id),
           (select count(*)::integer from public.favorites f where f.user_id = u.id)
    from auth.users u
    left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;
