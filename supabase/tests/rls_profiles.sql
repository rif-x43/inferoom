-- Profile details RLS checks: bio, avatar_path, student IDs and the avatars bucket.
--
-- Paste into the Supabase SQL editor and run after 20261223120000_profile_details.sql.
-- Same approach as rls_calendar.sql: impersonates users with `set local role` +
-- `request.jwt.claims`, stops at the first "FAIL n: ..." error, and rolls everything back.
--
-- Users: A = admin, D = moderator, M = member, O = outsider (no shared classroom).

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a2000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'prof-admin@example.test', '{"full_name": "Prof Admin"}', '{}', now(), now()),
  ('d2000000-0000-4000-8000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'prof-mod@example.test', '{"full_name": "Prof Mod"}', '{}', now(), now()),
  ('e2000000-0000-4000-8000-00000000000e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'prof-member@example.test', '{"full_name": "Prof Member"}', '{}', now(), now()),
  ('c2000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'prof-outsider@example.test', '{"full_name": "Prof Outsider"}', '{}', now(), now());

set local role authenticated;

-- 0. Setup: one classroom with A (admin), D (moderator) and M (member) ------
set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
begin
  v_room := public.create_classroom('Profile Test Batch', 'temporary');
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('prof.room', v_room::text, true);
  perform set_config('prof.code', v_code, true);
end $$;

set local request.jwt.claims to '{"sub": "d2000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
select public.join_classroom(current_setting('prof.code'));
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('prof.code'));

set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set role = 'moderator'
  where classroom_id = current_setting('prof.room')::uuid and user_id = 'd2000000-0000-4000-8000-00000000000d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 0: admin could not promote the moderator'; end if;
end $$;

-- 1. Own profile: bio and avatar path ---------------------------------------
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  n integer;
  me uuid := 'e2000000-0000-4000-8000-00000000000e';
begin
  update public.profiles
  set full_name = 'Member Renamed', bio = 'CSE 54, likes graphs',
      avatar_path = me::text || '/avatar.webp'
  where id = me;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 1a: a user could not update their own profile'; end if;

  begin
    update public.profiles set bio = repeat('x', 81) where id = me;
    raise exception using errcode = 'TF000', message = 'FAIL 1b: an 81-character bio was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.profiles set avatar_path = 'a2000000-0000-4000-8000-00000000000a/avatar.webp' where id = me;
    raise exception using errcode = 'TF000', message = 'FAIL 1c: avatar_path pointed at someone else''s file';
  exception when check_violation then null;
  end;
end $$;

-- 2. Someone else's profile can't be edited ----------------------------------
do $$
declare
  n integer;
begin
  update public.profiles set full_name = 'Hacked', bio = 'hacked'
  where id = 'a2000000-0000-4000-8000-00000000000a';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2a: a member edited the admin''s profile'; end if;
end $$;

set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.profiles set bio = 'hacked' where id = 'e2000000-0000-4000-8000-00000000000e';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2b: an outsider edited a profile'; end if;
  if exists (select 1 from public.profiles where id = 'e2000000-0000-4000-8000-00000000000e') then
    raise exception 'FAIL 2c: an outsider can read a profile';
  end if;
end $$;

-- 3. Student IDs: owner writes; owner, admin and moderator read; nobody else -
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
begin
  insert into public.profile_private (user_id, student_id)
  values ('e2000000-0000-4000-8000-00000000000e', '22-01-04-054');

  begin
    insert into public.profile_private (user_id, student_id)
    values ('a2000000-0000-4000-8000-00000000000a', 'forged');
    raise exception using errcode = 'TF000', message = 'FAIL 3a: a user set someone else''s student ID';
  exception when insufficient_privilege then null;
  end;

  if (select student_id from public.profile_private
      where user_id = 'e2000000-0000-4000-8000-00000000000e') is distinct from '22-01-04-054' then
    raise exception 'FAIL 3b: a user cannot read their own student ID';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
begin
  if not exists (select 1 from public.profile_private where user_id = 'e2000000-0000-4000-8000-00000000000e') then
    raise exception 'FAIL 3c: the admin cannot read a member''s student ID';
  end if;
  insert into public.profile_private (user_id, student_id)
  values ('a2000000-0000-4000-8000-00000000000a', '22-01-04-001');
end $$;

set local request.jwt.claims to '{"sub": "d2000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  if not exists (select 1 from public.profile_private where user_id = 'e2000000-0000-4000-8000-00000000000e') then
    raise exception 'FAIL 3d: a moderator cannot read a member''s student ID';
  end if;
  update public.profile_private set student_id = 'changed'
  where user_id = 'e2000000-0000-4000-8000-00000000000e';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3e: a moderator changed a member''s student ID'; end if;
end $$;

set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
begin
  if exists (select 1 from public.profile_private where user_id = 'a2000000-0000-4000-8000-00000000000a') then
    raise exception 'FAIL 3f: a plain member can read the admin''s student ID';
  end if;
end $$;

set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  if exists (select 1 from public.profile_private) then
    raise exception 'FAIL 3g: an outsider can read student IDs';
  end if;
  delete from public.profile_private where user_id = 'e2000000-0000-4000-8000-00000000000e';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3h: an outsider deleted a student ID'; end if;
end $$;

-- 4. Avatars bucket: own folder only ----------------------------------------
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
begin
  insert into storage.objects (bucket_id, name, owner, metadata)
  values ('avatars', 'e2000000-0000-4000-8000-00000000000e/avatar.webp',
          'e2000000-0000-4000-8000-00000000000e', '{"mimetype": "image/webp", "size": 24000}');

  begin
    insert into storage.objects (bucket_id, name, owner, metadata)
    values ('avatars', 'a2000000-0000-4000-8000-00000000000a/avatar.webp',
            'e2000000-0000-4000-8000-00000000000e', '{"mimetype": "image/webp", "size": 24000}');
    raise exception using errcode = 'TF000', message = 'FAIL 4a: a user wrote into someone else''s avatar folder';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into storage.objects (bucket_id, name, owner, metadata)
    values ('avatars', 'e2000000-0000-4000-8000-00000000000e/other.webp',
            'e2000000-0000-4000-8000-00000000000e', '{"mimetype": "image/webp", "size": 24000}');
    raise exception using errcode = 'TF000', message = 'FAIL 4b: a file other than avatar.webp was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Storage blocks direct DELETEs by default; allow them so RLS is what's tested.
set local storage.allow_delete_query to 'true';
set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  if not exists (select 1 from storage.objects
                 where bucket_id = 'avatars' and name = 'e2000000-0000-4000-8000-00000000000e/avatar.webp') then
    raise exception 'FAIL 4c: a signed-in user cannot read avatars';
  end if;
  delete from storage.objects
  where bucket_id = 'avatars' and name = 'e2000000-0000-4000-8000-00000000000e/avatar.webp';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4d: a user deleted someone else''s avatar'; end if;
end $$;

reset role;
set local role anon;
do $$
begin
  if exists (select 1 from storage.objects where bucket_id = 'avatars') then
    raise exception 'FAIL 4e: signed-out visitors can read avatars';
  end if;
end $$;

rollback;

select 'All profile RLS checks passed (changes rolled back)' as result;
