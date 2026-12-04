-- Guests browse the site: they can run the read-only helper functions that
-- signed-in users run. Admin, account and trigger functions stay closed.
do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind = 'f'
      and p.prorettype <> 'trigger'::regtype
      and has_function_privilege('authenticated', p.oid, 'execute')
      and not has_function_privilege('anon', p.oid, 'execute')
      and p.proname not in (
        'is_admin', 'admin_list_users', 'request_sync', 'delete_account',
        'cleanup_unconfirmed_users', 'hook_before_user_created', 'handle_new_user',
        'limit_compare_items', 'set_updated_at'
      )
      and p.proname not like 'admin%'
  loop
    execute format('grant execute on function %s to anon', f);
    raise notice 'anon can run %', f;
  end loop;
end;
$$;
