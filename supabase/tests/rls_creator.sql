-- Creator role checks (20261229100100_creator_role).
--
-- Paste into the Supabase SQL editor and run. Same approach as the other rls_*.sql files:
-- impersonates users with `set local role` + `request.jwt.claims`, stops at the first
-- failure with a "FAIL n: ..." error, and rolls everything back (nothing is saved).
-- If every check passes, the last result row says so.
--
-- Users: C = creator, A and B = admins, D = moderator, M and N = members, O = outsider.
-- Join order (for who inherits the creator role): A, B, D, M, N.

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
select v.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  v.email, jsonb_build_object('full_name', v.name), '{}', now(), now()
from (values
  ('c3000000-0000-4000-8000-00000000000c', 'cr-creator@example.test', 'Cr Creator'),
  ('a3000000-0000-4000-8000-00000000000a', 'cr-admin-a@example.test', 'Cr Admin A'),
  ('b3000000-0000-4000-8000-00000000000b', 'cr-admin-b@example.test', 'Cr Admin B'),
  ('d3000000-0000-4000-8000-00000000000d', 'cr-mod@example.test', 'Cr Mod'),
  ('e3000000-0000-4000-8000-00000000000e', 'cr-member-m@example.test', 'Cr Member M'),
  ('f3000000-0000-4000-8000-00000000000f', 'cr-member-n@example.test', 'Cr Member N'),
  ('03000000-0000-4000-8000-000000000000', 'cr-outsider@example.test', 'Cr Outsider')
) v(id, email, name);

set local role authenticated;

-- 0. The creator makes the classroom; everyone else joins ---------------------
set local request.jwt.claims to '{"sub": "c3000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
begin
  v_room := public.create_classroom('Creator Test', null);
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('cr.room', v_room::text, true);
  perform set_config('cr.code', v_code, true);

  if (select role from public.classroom_members
      where classroom_id = v_room and user_id = 'c3000000-0000-4000-8000-00000000000c') <> 'creator' then
    raise exception 'FAIL 0a: create_classroom did not make the caller creator';
  end if;
  if not public.has_role(v_room, '{admin}') or not public.has_role(v_room, '{admin,moderator}') then
    raise exception 'FAIL 0b: the creator does not pass admin checks';
  end if;
  if not public.has_role(v_room, '{creator}') then
    raise exception 'FAIL 0c: has_role(creator) is false for the creator';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "a3000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
select public.join_classroom(current_setting('cr.code'));
set local request.jwt.claims to '{"sub": "b3000000-0000-4000-8000-00000000000b", "role": "authenticated"}';
select public.join_classroom(current_setting('cr.code'));
set local request.jwt.claims to '{"sub": "d3000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
select public.join_classroom(current_setting('cr.code'));
set local request.jwt.claims to '{"sub": "e3000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('cr.code'));
set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
select public.join_classroom(current_setting('cr.code'));

-- Everything in one transaction shares now(); spread the join times out by hand.
reset role;
update public.classroom_members m
set joined_at = now() + make_interval(mins => v.n)
from (values
  ('a3000000-0000-4000-8000-00000000000a'::uuid, 1),
  ('b3000000-0000-4000-8000-00000000000b'::uuid, 2),
  ('d3000000-0000-4000-8000-00000000000d'::uuid, 3),
  ('e3000000-0000-4000-8000-00000000000e'::uuid, 4),
  ('f3000000-0000-4000-8000-00000000000f'::uuid, 5)
) v(user_id, n)
where m.classroom_id = current_setting('cr.room')::uuid and m.user_id = v.user_id;
set local role authenticated;

-- 1. The creator makes admins and a moderator, but can't touch their own role ---
set local request.jwt.claims to '{"sub": "c3000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cr.room')::uuid;
  n integer;
begin
  update public.classroom_members set role = 'admin'
  where classroom_id = v_room and user_id in ('a3000000-0000-4000-8000-00000000000a', 'b3000000-0000-4000-8000-00000000000b');
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'FAIL 1a: the creator could not make admins (% rows)', n; end if;

  update public.classroom_members set role = 'moderator'
  where classroom_id = v_room and user_id = 'd3000000-0000-4000-8000-00000000000d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 1b: the creator could not make a moderator'; end if;

  update public.classroom_members set role = 'admin'
  where classroom_id = v_room and user_id = 'c3000000-0000-4000-8000-00000000000c';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 1c: the creator changed their own role'; end if;

  begin
    update public.classroom_members set role = 'creator'
    where classroom_id = v_room and user_id = 'a3000000-0000-4000-8000-00000000000a';
    raise exception 'FAIL 1d: someone was made a second creator' using errcode = 'TF000';
  exception when insufficient_privilege then null;
  end;

  if not public.moderates_member('e3000000-0000-4000-8000-00000000000e') then
    raise exception 'FAIL 1e: the creator can''t read members'' student IDs';
  end if;
end $$;

-- 2. An admin manages moderators and members, nothing above --------------------
set local request.jwt.claims to '{"sub": "a3000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cr.room')::uuid;
  n integer;
begin
  update public.classroom_members set role = 'moderator'
  where classroom_id = v_room and user_id = 'e3000000-0000-4000-8000-00000000000e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 2a: an admin could not make a moderator'; end if;

  update public.classroom_members set role = 'member'
  where classroom_id = v_room and user_id = 'e3000000-0000-4000-8000-00000000000e';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 2b: an admin could not demote a moderator'; end if;

  begin
    update public.classroom_members set role = 'admin'
    where classroom_id = v_room and user_id = 'e3000000-0000-4000-8000-00000000000e';
    raise exception 'FAIL 2c: an admin made another admin' using errcode = 'TF000';
  exception when insufficient_privilege then null;
  end;

  update public.classroom_members set role = 'member'
  where classroom_id = v_room and user_id = 'b3000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2d: an admin demoted another admin'; end if;

  delete from public.classroom_members
  where classroom_id = v_room and user_id = 'b3000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2e: an admin removed another admin'; end if;

  update public.classroom_members set role = 'member'
  where classroom_id = v_room and user_id = 'c3000000-0000-4000-8000-00000000000c';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2f: an admin demoted the creator'; end if;

  delete from public.classroom_members
  where classroom_id = v_room and user_id = 'c3000000-0000-4000-8000-00000000000c';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2g: an admin removed the creator'; end if;

  delete from public.classrooms where id = v_room;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2h: an admin deleted the classroom'; end if;
end $$;

-- 3. An admin can step down; the creator can demote an admin ----------------------
set local request.jwt.claims to '{"sub": "b3000000-0000-4000-8000-00000000000b", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set role = 'member'
  where classroom_id = current_setting('cr.room')::uuid and user_id = 'b3000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 3a: an admin could not step down'; end if;
end $$;

set local request.jwt.claims to '{"sub": "c3000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cr.room')::uuid;
  n integer;
begin
  update public.classroom_members set role = 'admin'
  where classroom_id = v_room and user_id = 'b3000000-0000-4000-8000-00000000000b';
  update public.classroom_members set role = 'moderator'
  where classroom_id = v_room and user_id = 'b3000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 3b: the creator could not demote an admin'; end if;
end $$;

-- 4. Members and outsiders change nothing -----------------------------------------
set local request.jwt.claims to '{"sub": "e3000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set role = 'admin'
  where classroom_id = current_setting('cr.room')::uuid and user_id = 'e3000000-0000-4000-8000-00000000000e';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4a: a member promoted themselves'; end if;
end $$;

set local request.jwt.claims to '{"sub": "03000000-0000-4000-8000-000000000000", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  delete from public.classroom_members where classroom_id = current_setting('cr.room')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4b: an outsider removed members'; end if;
end $$;

-- 5. The role passes on: earliest admin, then moderator, then member -------------
-- Now: C creator, A admin, B moderator (joined 2nd), D moderator (3rd), M and N members.
-- Checks read as N, who stays to the end (people who left can't see the member list).
set local request.jwt.claims to '{"sub": "c3000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
delete from public.classroom_members where classroom_id = current_setting('cr.room')::uuid and user_id = 'c3000000-0000-4000-8000-00000000000c';
set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
begin
  if (select user_id from public.classroom_members
      where classroom_id = current_setting('cr.room')::uuid and role = 'creator')
    is distinct from 'a3000000-0000-4000-8000-00000000000a' then
    raise exception 'FAIL 5a: the creator role did not pass to the admin';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "a3000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
delete from public.classroom_members where classroom_id = current_setting('cr.room')::uuid and user_id = 'a3000000-0000-4000-8000-00000000000a';
set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
begin
  if (select user_id from public.classroom_members
      where classroom_id = current_setting('cr.room')::uuid and role = 'creator')
    is distinct from 'b3000000-0000-4000-8000-00000000000b' then
    raise exception 'FAIL 5b: with no admin, the role did not pass to the earliest moderator';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "b3000000-0000-4000-8000-00000000000b", "role": "authenticated"}';
delete from public.classroom_members where classroom_id = current_setting('cr.room')::uuid and user_id = 'b3000000-0000-4000-8000-00000000000b';
set local request.jwt.claims to '{"sub": "d3000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
delete from public.classroom_members where classroom_id = current_setting('cr.room')::uuid and user_id = 'd3000000-0000-4000-8000-00000000000d';
set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
begin
  if (select user_id from public.classroom_members
      where classroom_id = current_setting('cr.room')::uuid and role = 'creator')
    is distinct from 'e3000000-0000-4000-8000-00000000000e' then
    raise exception 'FAIL 5c: with no moderator, the role did not pass to the earliest member';
  end if;
end $$;
do $$
begin
  if (select count(*) from public.classroom_members
      where classroom_id = current_setting('cr.room')::uuid and role = 'creator') <> 1 then
    raise exception 'FAIL 5d: the classroom does not have exactly one creator';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "e3000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
delete from public.classroom_members where classroom_id = current_setting('cr.room')::uuid and user_id = 'e3000000-0000-4000-8000-00000000000e';
set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
begin
  delete from public.classroom_members
  where classroom_id = current_setting('cr.room')::uuid and user_id = 'f3000000-0000-4000-8000-00000000000f';
  raise exception 'FAIL 5e: the creator left as the only member' using errcode = 'TF000';
exception when raise_exception then
  if sqlerrm not like '%only member%' then raise; end if;
end $$;

-- 6. Account deletion: nothing blocks it, and the role passes on -----------------
set local request.jwt.claims to '{"sub": "03000000-0000-4000-8000-000000000000", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
begin
  v_room := public.create_classroom('Creator Test 2', null);
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('cr.room2', v_room::text, true);
  perform set_config('cr.code2', v_code, true);

  if exists (select 1 from public.account_deletion_blockers()) then
    raise exception 'FAIL 6a: account_deletion_blockers still returns rows';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
select public.join_classroom(current_setting('cr.code2'));

reset role;
delete from auth.users where id = '03000000-0000-4000-8000-000000000000';
do $$
begin
  if (select user_id from public.classroom_members
      where classroom_id = current_setting('cr.room2')::uuid and role = 'creator')
    is distinct from 'f3000000-0000-4000-8000-00000000000f' then
    raise exception 'FAIL 6b: deleting the creator''s account did not pass the role on';
  end if;
end $$;

-- 7. The creator deletes the classroom ----------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  delete from public.classrooms where id = current_setting('cr.room2')::uuid;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 7a: the creator could not delete the classroom'; end if;
end $$;

reset role;
select 'All creator role checks passed' as result;

rollback;
