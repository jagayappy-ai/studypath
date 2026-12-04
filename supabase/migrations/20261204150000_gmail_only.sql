-- Sign-up only with real Gmail addresses, proven by the 6-digit code.
--   * gmail_problem(): the Gmail rules, used by the sign-up hook (the site
--     checks the same rules before sending anything);
--   * accounts that never entered their code are removed 15 minutes after
--     the last code was sent; the admin user count leaves them out;
--   * the unconfirmed accounts that exist now are removed.
-- Accounts made with the server key (admin panel, scripts) skip the hook.

/* ---------- Gmail rules ---------- */

-- null when fine, 'not_gmail' for other domains, 'bad_gmail' when the part
-- before the @ cannot be a Gmail name. Anything after "+" is ignored, and
-- dots do not count towards the length.
create function public.gmail_problem(p_email text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  e text := lower(trim(coalesce(p_email, '')));
  local_part text := split_part(e, '@', 1);
  domain text := split_part(e, '@', 2);
  base text := split_part(local_part, '+', 1);
  letters integer := char_length(replace(base, '.', ''));
begin
  if domain not in ('gmail.com', 'googlemail.com') then
    return 'not_gmail';
  end if;
  if base !~ '^[a-z0-9]([a-z0-9]|\.(?=[a-z0-9]))*$' or letters < 6 or letters > 30 then
    return 'bad_gmail';
  end if;
  return null;
end;
$$;

revoke all on function public.gmail_problem(text) from public;
grant execute on function public.gmail_problem(text) to anon, authenticated;

create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  email text := event -> 'user' ->> 'email';
  problem text := public.email_problem(email);
  gmail text;
begin
  if problem is not null then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', case problem
          when 'disposable' then 'disposable_email_domain'
          else 'invalid_email_format'
        end
      )
    );
  end if;
  gmail := public.gmail_problem(email);
  if gmail is not null then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', case gmail when 'not_gmail' then 'gmail_only' else 'gmail_invalid' end
      )
    );
  end if;
  return '{}'::jsonb;
end;
$$;

/* ---------- Unconfirmed accounts live 15 minutes ---------- */

-- Counted from the last code sent, so "resend code" keeps the account alive.
create or replace function public.cleanup_unconfirmed_users(older_than interval default interval '15 minutes')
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
    and greatest(u.created_at, coalesce(u.confirmation_sent_at, u.created_at)) < now() - older_than
    and not exists (select 1 from public.admins a where a.user_id = u.id);
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.cleanup_unconfirmed_users(interval) from public, anon, authenticated;
grant execute on function public.cleanup_unconfirmed_users(interval) to service_role;

select cron.unschedule('studypath-cleanup-unconfirmed');
select cron.schedule(
  'studypath-cleanup-unconfirmed',
  '*/5 * * * *',
  $$select public.cleanup_unconfirmed_users()$$
);

/* ---------- Admin numbers: confirmed accounts only ---------- */

create or replace function public.admin_stats()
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
    'users', (select count(*) from auth.users where email_confirmed_at is not null),
    'universities', (select count(*) from public.universities),
    'foreign', (select count(*) from public.universities where section = 'foreign'),
    'local', (select count(*) from public.universities where section = 'local'),
    'programs', (select count(*) from public.programs),
    'countries', (select count(*) from public.countries),
    'unverified', (select count(*) from public.universities where not facts_verified and (tuition_min_usd is not null or acceptance_rate is not null))
  );
end;
$$;

/* ---------- Remove the unconfirmed accounts that exist now ---------- */

select public.cleanup_unconfirmed_users(interval '0 seconds');
