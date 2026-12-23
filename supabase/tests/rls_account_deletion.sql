-- Account deletion checks (migration 20261224100000_account_deletion).
--
-- Paste into the Supabase SQL editor and run. It impersonates users with
-- `set local role` + `request.jwt.claims`, stops at the first failure with a
-- "FAIL n: ..." error, and rolls everything back (nothing is saved).
-- If every check passes, the last result row says so.
--
-- Users: A = admin of "Shared" (with member B) and sole member of "Solo A";
--        B = member of "Shared"; C = sole member of "Solo C".

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a1000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'del-admin@example.test', '{"full_name": "Del Admin"}', '{}', now(), now()),
  ('b1000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'del-member@example.test', '{"full_name": "Del Member"}', '{}', now(), now()),
  ('c1000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'del-solo@example.test', '{"full_name": "Del Solo"}', '{}', now(), now());

-- Setup ----------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_shared uuid;
  v_code text;
begin
  v_shared := public.create_classroom('Shared', null);
  perform set_config('del.shared', v_shared::text, true);
  perform set_config('del.solo_a', public.create_classroom('Solo A', null)::text, true);
  select code into strict v_code from public.classroom_invites
  where classroom_id = v_shared and not revoked;
  perform set_config('del.code', v_code, true);
end $$;

set local request.jwt.claims to '{"sub": "b1000000-0000-4000-8000-00000000000b", "role": "authenticated"}';
select public.join_classroom(current_setting('del.code'));

set local request.jwt.claims to '{"sub": "c1000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
select set_config('del.solo_c', public.create_classroom('Solo C', null)::text, true);

-- 1. Blockers: only your own, only classrooms with other members ------------
set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
begin
  if (select count(*) from public.account_deletion_blockers()) <> 1
    or (select classroom_id from public.account_deletion_blockers()) <> current_setting('del.shared')::uuid
  then
    raise exception 'FAIL 1a: admin A should be blocked by "Shared" only (not "Solo A")';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "b1000000-0000-4000-8000-00000000000b", "role": "authenticated"}';
do $$
begin
  if exists (select 1 from public.account_deletion_blockers()) then
    raise exception 'FAIL 1b: member B has no blockers';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "c1000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
begin
  if exists (select 1 from public.account_deletion_blockers()) then
    raise exception 'FAIL 1c: sole member C has no blockers';
  end if;
end $$;

-- 2. Nobody can ask about someone else, and anon can't call either ----------
do $$
begin
  perform public.sole_admin_classrooms('a1000000-0000-4000-8000-00000000000a');
  raise exception 'FAIL 2a: authenticated can call sole_admin_classrooms(other user)';
exception when insufficient_privilege then null;
end $$;

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
do $$
begin
  perform public.account_deletion_blockers();
  raise exception 'FAIL 2b: anon can call account_deletion_blockers';
exception when insufficient_privilege then null;
end $$;

-- 3. Deleting the last admin of a classroom with members is refused ---------
reset role;
do $$
begin
  delete from auth.users where id = 'a1000000-0000-4000-8000-00000000000a';
  raise exception 'FAIL 3a: last admin A was deleted while "Shared" still has a member';
exception when raise_exception then
  if sqlerrm like 'FAIL%' then raise; end if;
end $$;

do $$
begin
  if not exists (select 1 from public.profiles where id = 'a1000000-0000-4000-8000-00000000000a') then
    raise exception 'FAIL 3b: refused deletion still removed the profile';
  end if;
end $$;

-- 4. After promoting B, A's deletion goes through ---------------------------
update public.classroom_members set role = 'admin'
where classroom_id = current_setting('del.shared')::uuid
  and user_id = 'b1000000-0000-4000-8000-00000000000b';

delete from auth.users where id = 'a1000000-0000-4000-8000-00000000000a';

do $$
begin
  if exists (select 1 from public.profiles where id = 'a1000000-0000-4000-8000-00000000000a') then
    raise exception 'FAIL 4a: A''s profile survived';
  end if;
  if exists (select 1 from public.classroom_members where user_id = 'a1000000-0000-4000-8000-00000000000a') then
    raise exception 'FAIL 4b: A''s memberships survived';
  end if;
  if exists (select 1 from public.classrooms where id = current_setting('del.solo_a')::uuid) then
    raise exception 'FAIL 4c: "Solo A" (A was its only member) was not deleted';
  end if;
  if not exists (select 1 from public.classrooms where id = current_setting('del.shared')::uuid) then
    raise exception 'FAIL 4d: "Shared" was deleted although B is still in it';
  end if;
end $$;

-- 5. Sole members take their classroom with them -----------------------------
delete from auth.users where id = 'c1000000-0000-4000-8000-00000000000c';
delete from auth.users where id = 'b1000000-0000-4000-8000-00000000000b';

do $$
begin
  if exists (select 1 from public.classrooms where id = current_setting('del.solo_c')::uuid) then
    raise exception 'FAIL 5a: "Solo C" was not deleted with C';
  end if;
  if exists (select 1 from public.classrooms where id = current_setting('del.shared')::uuid) then
    raise exception 'FAIL 5b: "Shared" was not deleted with its last member B';
  end if;
end $$;

rollback;

select 'All account deletion checks passed (changes rolled back)' as result;
