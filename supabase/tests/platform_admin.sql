-- Platform admin stats checks (20261231100000_platform_admin_stats).
--
-- Paste into the Supabase SQL editor and run. Same approach as the other rls_*.sql files:
-- impersonates users with `set local role` + `request.jwt.claims`, stops at the first
-- failure with a "FAIL n: ..." error, and rolls everything back (nothing is saved).
-- If every check passes, the last result row says so.
--
-- Users: P and Q = platform admins, C = creator of a classroom, M = member of it,
--        B = banned member of it (must not be counted), O = outsider.

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at, banned_until)
select v.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  v.email, jsonb_build_object('full_name', v.name), '{}', now(), now(), v.banned::timestamptz
from (values
  ('a5000000-0000-4000-8000-00000000000a', 'pa-admin@example.test', 'Pa Admin', null),
  ('a5000000-0000-4000-8000-00000000000b', 'pa-admin2@example.test', 'Pa Admin Two', null),
  ('c5000000-0000-4000-8000-00000000000c', 'pa-creator@example.test', 'Pa Creator', null),
  ('e5000000-0000-4000-8000-00000000000e', 'pa-member@example.test', 'Pa Member', null),
  ('b5000000-0000-4000-8000-00000000000b', 'pa-banned@example.test', 'Pa Banned', '2999-01-01'),
  ('05000000-0000-4000-8000-000000000000', 'pa-outsider@example.test', 'Pa Outsider', null)
) v(id, email, name, banned);

-- Only the dashboard (postgres here) adds platform admins.
insert into public.platform_admins (user_id)
values ('a5000000-0000-4000-8000-00000000000a'), ('a5000000-0000-4000-8000-00000000000b');

set local role authenticated;

-- 0. C makes a classroom, M joins; B is put in directly ---------------------------
set local request.jwt.claims to '{"sub": "c5000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
begin
  v_room := public.create_classroom('Platform Admin Test', null);
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('pa.room', v_room::text, true);
  perform set_config('pa.code', v_code, true);
end $$;

set local request.jwt.claims to '{"sub": "e5000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('pa.code'));

reset role;
insert into public.classroom_members (classroom_id, user_id)
values (current_setting('pa.room')::uuid, 'b5000000-0000-4000-8000-00000000000b');
set local role authenticated;

-- 1. Everyone else is refused by all three RPCs ------------------------------------
set local request.jwt.claims to '{"sub": "05000000-0000-4000-8000-000000000000", "role": "authenticated"}';
do $$
declare
  v_fn text;
begin
  foreach v_fn in array array['admin_overview', 'admin_daily', 'admin_classrooms'] loop
    begin
      execute format('select * from public.%I()', v_fn);
      raise exception 'FAIL 1: an outsider could call %', v_fn;
    exception when insufficient_privilege then
      null;
    end;
  end loop;
end $$;

-- A classroom creator is no platform admin either.
set local request.jwt.claims to '{"sub": "c5000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
begin
  perform * from public.admin_overview();
  raise exception 'FAIL 1b: a classroom creator could read the platform stats';
exception when insufficient_privilege then
  null;
end $$;

-- 2. Nobody can make themselves a platform admin -----------------------------------
set local request.jwt.claims to '{"sub": "05000000-0000-4000-8000-000000000000", "role": "authenticated"}';
do $$
begin
  insert into public.platform_admins (user_id) values ('05000000-0000-4000-8000-000000000000');
  raise exception 'FAIL 2: an outsider made themselves a platform admin';
exception when insufficient_privilege then
  null;
end $$;

do $$
begin
  if exists (select 1 from public.platform_admins) then
    raise exception 'FAIL 2b: an outsider can see who the platform admins are';
  end if;
end $$;

-- 3. A platform admin sees only their own row --------------------------------------
set local request.jwt.claims to '{"sub": "a5000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  select count(*) into n from public.platform_admins;
  if n <> 1 then
    raise exception 'FAIL 3: a platform admin sees % rows of platform_admins, not just their own', n;
  end if;

  delete from public.platform_admins where user_id = 'a5000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3b: a platform admin removed another'; end if;
exception when insufficient_privilege then
  null;
end $$;

-- 4. ...and gets the stats, without the banned account -----------------------------
do $$
declare
  v_room uuid := current_setting('pa.room')::uuid;
  v_members integer;
  v_rows integer;
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_last date;
  v_signups integer;
  o record;
begin
  select * into strict o from public.admin_overview();
  if o.users < 5 or o.users_new_7d < 5 or o.classrooms < 1 then
    raise exception 'FAIL 4: admin_overview misses the test users or classroom';
  end if;

  select c.members into strict v_members from public.admin_classrooms() c where c.id = v_room;
  if v_members <> 2 then
    raise exception 'FAIL 4b: the test classroom counts % members, expected 2 (banned one left out)', v_members;
  end if;

  select count(*), max(d.day) into v_rows, v_last from public.admin_daily() d;
  if v_rows <> 30 or v_last <> v_today then
    raise exception 'FAIL 4c: admin_daily gave % rows ending %, expected 30 ending %', v_rows, v_last, v_today;
  end if;

  select d.signups into strict v_signups from public.admin_daily() d where d.day = v_today;
  if v_signups < 5 then
    raise exception 'FAIL 4d: today shows % signups, expected at least the 5 test users', v_signups;
  end if;
end $$;

-- 5. anon can't call them at all ---------------------------------------------------
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
do $$
begin
  perform * from public.admin_overview();
  raise exception 'FAIL 5: anon could call admin_overview';
exception when insufficient_privilege then
  null;
end $$;

rollback;

select 'All platform admin checks passed (changes rolled back)' as result;
