-- Phase 0 RLS checks.
--
-- Paste into the Supabase SQL editor and run. It impersonates users with
-- `set local role` + `request.jwt.claims`, stops at the first failure with a
-- "FAIL n: ..." error, and rolls everything back (nothing is saved).
-- If every check passes, the last result row says so.
--
-- Users: A = admin (creator), M = member, O = outsider.

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rls-admin@example.test', '{"full_name": "RLS Admin", "avatar_url": "https://example.test/a.png"}', '{}', now(), now()),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rls-member@example.test', '{"name": "RLS Member"}', '{}', now(), now()),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rls-outsider@example.test', '{}', '{}', now(), now());

-- 0. Signup trigger --------------------------------------------------------
do $$
begin
  if (select full_name from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a') <> 'RLS Admin'
    or (select avatar_url from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a') is null
    or (select full_name from public.profiles where id = 'b0000000-0000-4000-8000-00000000000b') <> 'RLS Member'
    or (select full_name from public.profiles where id = 'c0000000-0000-4000-8000-00000000000c') <> 'rls-outsider'
  then
    raise exception 'FAIL 0: signup trigger did not build profiles from metadata/email';
  end if;
end $$;

-- 1. Admin creates a classroom --------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

do $$
declare
  v_id uuid;
  v_code text;
begin
  v_id := public.create_classroom('RLS Test Room', 'temporary');
  select code into strict v_code
  from public.classroom_invites
  where classroom_id = v_id and not revoked;

  if not public.has_role(v_id, '{admin}') then
    raise exception 'FAIL 1: creator is not admin';
  end if;

  perform set_config('rls.classroom_id', v_id::text, true);
  perform set_config('rls.code', v_code, true);
end $$;

-- 2. Anonymous visitor: preview only ---------------------------------------
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

do $$
declare
  r record;
  n integer;
begin
  select * into r from public.preview_invite(current_setting('rls.code'));
  if r.name is distinct from 'RLS Test Room' or r.member_count is distinct from 1 then
    raise exception 'FAIL 2a: preview_invite did not return name + member count';
  end if;

  select count(*) into n from public.preview_invite('ZZZZZZZZ');
  if n <> 0 then
    raise exception 'FAIL 2b: preview_invite returned a row for an unknown code';
  end if;

  begin
    perform 1 from public.classrooms;
    raise exception 'FAIL 2c: anon can query classrooms';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.join_classroom(current_setting('rls.code'));
    raise exception 'FAIL 2d: anon can call join_classroom';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 3. Outsider: sees nothing, writes nothing --------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-00000000000c", "role": "authenticated"}';

do $$
declare
  v_id uuid := current_setting('rls.classroom_id')::uuid;
  n integer;
begin
  select count(*) into n from public.classrooms where id = v_id;
  if n <> 0 then raise exception 'FAIL 3a: outsider can read the classroom'; end if;

  select count(*) into n from public.classroom_members where classroom_id = v_id;
  if n <> 0 then raise exception 'FAIL 3b: outsider can read the member list'; end if;

  select count(*) into n from public.classroom_invites where classroom_id = v_id;
  if n <> 0 then raise exception 'FAIL 3c: outsider can read invites'; end if;

  select count(*) into n from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a';
  if n <> 0 then raise exception 'FAIL 3d: outsider can read a stranger''s profile'; end if;

  update public.classrooms set name = 'Hacked' where id = v_id;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3e: outsider can rename the classroom'; end if;

  begin
    perform public.regenerate_invite(v_id);
    raise exception 'FAIL 3f: outsider can regenerate invites';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.classroom_members (classroom_id, user_id, role)
    values (v_id, 'c0000000-0000-4000-8000-00000000000c', 'admin');
    raise exception 'FAIL 3g: outsider can insert a membership directly';
  exception when insufficient_privilege then null;
  end;

  select count(*) into n from public.my_classrooms();
  if n <> 0 then raise exception 'FAIL 3h: my_classrooms leaks classrooms to an outsider'; end if;
end $$;

-- 4. Member joins and tries to escalate ------------------------------------
set local request.jwt.claims to '{"sub": "b0000000-0000-4000-8000-00000000000b", "role": "authenticated"}';

do $$
declare
  v_id uuid := current_setting('rls.classroom_id')::uuid;
  n integer;
begin
  if public.join_classroom(current_setting('rls.code')) <> v_id then
    raise exception 'FAIL 4a: join_classroom returned the wrong classroom';
  end if;

  -- Joining again (lowercase, with a dash) is a no-op.
  if public.join_classroom(lower(left(current_setting('rls.code'), 4) || '-' || right(current_setting('rls.code'), 4))) <> v_id then
    raise exception 'FAIL 4b: re-joining is not a no-op';
  end if;

  select count(*) into n from public.classroom_members where classroom_id = v_id;
  if n <> 2 then raise exception 'FAIL 4c: member should see 2 members, saw %', n; end if;

  select count(*) into n from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a';
  if n <> 1 then raise exception 'FAIL 4d: member cannot read a classmate''s profile'; end if;

  select count(*) into n from public.classroom_invites where classroom_id = v_id;
  if n <> 0 then raise exception 'FAIL 4e: member can read invites'; end if;

  update public.classroom_members set role = 'admin'
  where classroom_id = v_id and user_id = 'b0000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4f: member can promote themselves'; end if;

  update public.classroom_members set role = 'member'
  where classroom_id = v_id and user_id = 'a0000000-0000-4000-8000-00000000000a';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4g: member can demote the admin'; end if;

  delete from public.classroom_members
  where classroom_id = v_id and user_id = 'a0000000-0000-4000-8000-00000000000a';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4h: member can remove the admin'; end if;

  update public.classrooms set name = 'Renamed by member' where id = v_id;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4i: member can change classroom settings'; end if;

  begin
    update public.classroom_members set user_id = 'c0000000-0000-4000-8000-00000000000c'
    where classroom_id = v_id and user_id = 'b0000000-0000-4000-8000-00000000000b';
    raise exception 'FAIL 4j: membership user_id is writable';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 5. Admin manages roles; last-admin rule -----------------------------------
set local request.jwt.claims to '{"sub": "a0000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

do $$
declare
  v_id uuid := current_setting('rls.classroom_id')::uuid;
  n integer;
begin
  select use_count into n from public.classroom_invites where code = current_setting('rls.code');
  if n <> 1 then raise exception 'FAIL 5a: use_count should be 1 after a join + no-op, got %', n; end if;

  update public.classroom_members set role = 'moderator'
  where classroom_id = v_id and user_id = 'b0000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 5b: admin cannot promote a member to moderator'; end if;

  begin
    update public.classroom_members set role = 'member'
    where classroom_id = v_id and user_id = 'a0000000-0000-4000-8000-00000000000a';
    raise exception 'FAIL 5c: the last admin was demoted';
  exception when raise_exception then
    if sqlerrm not like '%at least one admin%' then raise; end if;
  end;

  begin
    delete from public.classroom_members
    where classroom_id = v_id and user_id = 'a0000000-0000-4000-8000-00000000000a';
    raise exception 'FAIL 5d: the last admin left';
  exception when raise_exception then
    if sqlerrm not like '%at least one admin%' then raise; end if;
  end;

  -- Hand over: make B admin, then A can step down.
  update public.classroom_members set role = 'admin'
  where classroom_id = v_id and user_id = 'b0000000-0000-4000-8000-00000000000b';
  update public.classroom_members set role = 'member'
  where classroom_id = v_id and user_id = 'a0000000-0000-4000-8000-00000000000a';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 5e: admin could not step down once another admin existed'; end if;
end $$;

-- 6. Former admin (now member) can't remove the last admin -----------------
do $$
declare
  v_id uuid := current_setting('rls.classroom_id')::uuid;
  n integer;
begin
  delete from public.classroom_members
  where classroom_id = v_id and user_id = 'b0000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 6a: a member removed the last admin'; end if;
end $$;

-- 7. New admin (B): can't leave as last admin; revoking invalidates the old code
set local request.jwt.claims to '{"sub": "b0000000-0000-4000-8000-00000000000b", "role": "authenticated"}';

do $$
declare
  v_id uuid := current_setting('rls.classroom_id')::uuid;
  v_new public.classroom_invites;
  n integer;
begin
  begin
    delete from public.classroom_members
    where classroom_id = v_id and user_id = 'b0000000-0000-4000-8000-00000000000b';
    raise exception 'FAIL 7a: the last admin left';
  exception when raise_exception then
    if sqlerrm not like '%at least one admin%' then raise; end if;
  end;

  v_new := public.regenerate_invite(v_id, now() + interval '7 days', 1);
  perform set_config('rls.new_code', v_new.code, true);

  select count(*) into n from public.preview_invite(current_setting('rls.code'));
  if n <> 0 then raise exception 'FAIL 7b: a revoked code still previews'; end if;

  select count(*) into n from public.classroom_invites where classroom_id = v_id and not revoked;
  if n <> 1 then raise exception 'FAIL 7c: expected exactly one active invite, got %', n; end if;
end $$;

-- 8. Outsider: revoked code fails, new code works once ----------------------
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-00000000000c", "role": "authenticated"}';

do $$
declare
  v_id uuid := current_setting('rls.classroom_id')::uuid;
  n integer;
begin
  begin
    perform public.join_classroom(current_setting('rls.code'));
    raise exception 'FAIL 8a: joined with a revoked code';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  if public.join_classroom(current_setting('rls.new_code')) <> v_id then
    raise exception 'FAIL 8b: could not join with the new code';
  end if;

  select count(*) into n from public.preview_invite(current_setting('rls.new_code'));
  if n <> 0 then raise exception 'FAIL 8c: a used-up code (max_uses = 1) still previews'; end if;
end $$;

-- 9. Member can leave (not an admin) ---------------------------------------
do $$
declare
  n integer;
begin
  delete from public.classroom_members
  where classroom_id = current_setting('rls.classroom_id')::uuid
    and user_id = 'c0000000-0000-4000-8000-00000000000c';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 9a: a member could not leave'; end if;
end $$;

reset role;
rollback;

select 'All Phase 0 RLS checks passed (changes rolled back)' as result;
