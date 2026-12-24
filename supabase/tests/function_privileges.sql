-- Function privilege checks.
--
-- Paste into the Supabase SQL editor and run (as postgres, the editor's default). Stops at
-- the first failure with a "FAIL n: ..." error and rolls everything back. If every check
-- passes, the last result row says so.
--
-- 1. anon can execute no function in public except preview_invite (link previews).
-- 2. Trigger functions and internal helpers can't be called by signed-in users either.
-- 3. The RPCs the app calls are still executable by signed-in users.
-- 4. A function created now starts closed to anon (default privileges).

begin;

do $$
declare
  r record;
  v_bad text[] := '{}';
begin
  for r in
    select p.oid::regprocedure as fn, p.proname, p.prorettype = 'trigger'::regtype as is_trigger
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind in ('f', 'p')
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    if r.fn <> 'public.preview_invite(text)'::regprocedure
      and has_function_privilege('anon', r.fn, 'execute')
    then
      v_bad := v_bad || r.fn::text;
    end if;
  end loop;
  if cardinality(v_bad) > 0 then
    raise exception 'FAIL 1: anon can execute %', array_to_string(v_bad, ', ');
  end if;

  if not has_function_privilege('anon', 'public.preview_invite(text)', 'execute') then
    raise exception 'FAIL 1b: anon lost preview_invite, so invite link previews break';
  end if;
end $$;

do $$
declare
  r record;
  v_bad text[] := '{}';
begin
  for r in
    select p.oid::regprocedure as fn
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind in ('f', 'p')
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
      and (
        p.prorettype = 'trigger'::regtype
        or p.proname in (
          'generate_invite_code', 'normalize_invite_code', 'insert_invite',
          'require_platform_admin', 'counted_users'
        )
      )
  loop
    if has_function_privilege('authenticated', r.fn, 'execute') then
      v_bad := v_bad || r.fn::text;
    end if;
  end loop;
  if cardinality(v_bad) > 0 then
    raise exception 'FAIL 2: signed-in users can execute internal functions: %',
      array_to_string(v_bad, ', ');
  end if;
end $$;

do $$
declare
  v_fn text;
begin
  foreach v_fn in array array[
    'public.create_classroom(text, text)',
    'public.join_classroom(text)',
    'public.invite_membership(text)',
    'public.regenerate_invite(uuid, timestamptz, integer)',
    'public.my_classrooms()',
    'public.set_my_section(uuid, uuid)',
    'public.calendar_range(uuid[], date, date, text)',
    'public.set_semester(uuid, date, date)',
    'public.admin_overview()',
    'public.admin_daily()',
    'public.admin_classrooms()'
  ] loop
    if not has_function_privilege('authenticated', v_fn, 'execute') then
      raise exception 'FAIL 3: signed-in users can''t execute %', v_fn;
    end if;
  end loop;
end $$;

create function public.zz_privilege_probe() returns integer language sql as 'select 1';
do $$
begin
  if has_function_privilege('anon', 'public.zz_privilege_probe()', 'execute') then
    raise exception 'FAIL 4: new functions are executable by anon by default';
  end if;
end $$;

rollback;

select 'All function privilege checks passed (changes rolled back)' as result;
