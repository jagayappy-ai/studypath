-- Sign-up is simple again: no email confirmation and no Gmail-only rule.
-- The hook keeps refusing invalid and disposable addresses.

create or replace function public.hook_before_user_created(event jsonb)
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

drop function public.gmail_problem(text);

-- Accounts are confirmed at sign-up now; the daily job only removes leftovers.
select cron.unschedule('studypath-cleanup-unconfirmed');
select cron.schedule(
  'studypath-cleanup-unconfirmed',
  '15 3 * * *',
  $$select public.cleanup_unconfirmed_users(interval '48 hours')$$
);

-- Remove every unconfirmed account that exists now.
select public.cleanup_unconfirmed_users(interval '0 seconds');
