-- Classroom avatars (20261226100000_classroom_avatars).
--
-- Paste into the Supabase SQL editor after pushing the migration, and run. Same approach as
-- rls_calendar.sql: impersonates users with `set local role` + `request.jwt.claims`, stops at
-- the first "FAIL n: ..." error, and rolls everything back (nothing is saved, no files).
--
-- Users: A = admin, D = moderator, M = member, O = outsider (signed in, not a member).

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a3000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'av-admin@example.test', '{"full_name": "Av Admin"}', '{}', now(), now()),
  ('d3000000-0000-4000-8000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'av-mod@example.test', '{"full_name": "Av Mod"}', '{}', now(), now()),
  ('e3000000-0000-4000-8000-00000000000e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'av-member@example.test', '{"full_name": "Av Member"}', '{}', now(), now()),
  ('c3000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'av-outsider@example.test', '{"full_name": "Av Outsider"}', '{}', now(), now());

set local role authenticated;

-- 0. Setup ----------------------------------------------------------------------
set local request.jwt.claims to '{"sub": "a3000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
begin
  v_room := public.create_classroom('Avatar Test', 'temporary');
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('av.room', v_room::text, true);
  perform set_config('av.code', v_code, true);
  perform set_config('av.path', v_room::text || '/avatar.webp', true);
end $$;

set local request.jwt.claims to '{"sub": "d3000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
select public.join_classroom(current_setting('av.code'));
set local request.jwt.claims to '{"sub": "e3000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('av.code'));

set local request.jwt.claims to '{"sub": "a3000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set role = 'moderator'
  where classroom_id = current_setting('av.room')::uuid and user_id = 'd3000000-0000-4000-8000-00000000000d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 0: admin could not promote the moderator'; end if;
end $$;

-- 1. Admin: icon, constraints, upload ----------------------------------------------
do $$
declare
  n integer;
  v_icon text;
begin
  update public.classrooms set avatar_icon = 'orbit' where id = current_setting('av.room')::uuid;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 1a: admin could not set an icon'; end if;

  select avatar_icon into v_icon from public.my_classrooms() where id = current_setting('av.room')::uuid;
  if v_icon is distinct from 'orbit' then raise exception 'FAIL 1b: my_classrooms returned icon %', v_icon; end if;

  begin
    update public.classrooms set avatar_icon = 'Not A Key!' where id = current_setting('av.room')::uuid;
    raise exception using errcode = 'TF000', message = 'FAIL 1c: a malformed icon key was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.classrooms set avatar_path = 'someone-else/avatar.webp' where id = current_setting('av.room')::uuid;
    raise exception using errcode = 'TF000', message = 'FAIL 1d: an avatar path outside the classroom folder was accepted';
  exception when check_violation then null;
  end;

  insert into storage.objects (bucket_id, name) values ('classroom-avatars', current_setting('av.path'));
  update public.classrooms set avatar_path = current_setting('av.path') where id = current_setting('av.room')::uuid;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 1e: admin could not set the avatar path'; end if;

  begin
    insert into storage.objects (bucket_id, name) values ('classroom-avatars', current_setting('av.room') || '/other.webp');
    raise exception using errcode = 'TF000', message = 'FAIL 1f: admin uploaded under another file name';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 2. Moderator and member: read, never write ------------------------------------------
set local request.jwt.claims to '{"sub": "d3000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classrooms set avatar_icon = 'spark' where id = current_setting('av.room')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2a: a moderator changed the icon'; end if;

  begin
    insert into storage.objects (bucket_id, name)
    values ('classroom-avatars', current_setting('av.room') || '/avatar.webp');
    raise exception using errcode = 'TF000', message = 'FAIL 2b: a moderator uploaded the avatar';
  exception when insufficient_privilege or unique_violation then null;
  end;

  update storage.objects set metadata = '{}' where bucket_id = 'classroom-avatars' and name = current_setting('av.path');
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2c: a moderator replaced the avatar'; end if;
end $$;

set local request.jwt.claims to '{"sub": "e3000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  n integer;
  v_path text;
begin
  select count(*) into n from storage.objects where bucket_id = 'classroom-avatars' and name = current_setting('av.path');
  if n <> 1 then raise exception 'FAIL 2d: a member could not read the avatar'; end if;

  select avatar_path into v_path from public.my_classrooms() where id = current_setting('av.room')::uuid;
  if v_path is distinct from current_setting('av.path') then raise exception 'FAIL 2e: my_classrooms returned path %', v_path; end if;

  update public.classrooms set avatar_path = null where id = current_setting('av.room')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2f: a member cleared the avatar'; end if;
end $$;

-- 3. Outsider and anonymous ------------------------------------------------------------
set local request.jwt.claims to '{"sub": "c3000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  select count(*) into n from storage.objects where bucket_id = 'classroom-avatars' and name = current_setting('av.path');
  if n <> 0 then raise exception 'FAIL 3a: an outsider could read the avatar'; end if;

  begin
    insert into storage.objects (bucket_id, name) values ('classroom-avatars', 'not-a-uuid/avatar.webp');
    raise exception using errcode = 'TF000', message = 'FAIL 3b: a malformed name was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
do $$
begin
  if has_function_privilege('anon', 'public.my_classrooms()', 'execute') then
    raise exception 'FAIL 3c: anon can execute my_classrooms';
  end if;
  if has_function_privilege('anon', 'public.classroom_avatar_owner(text)', 'execute') then
    raise exception 'FAIL 3d: anon can execute classroom_avatar_owner';
  end if;
  if not has_function_privilege('authenticated', 'public.my_classrooms()', 'execute') then
    raise exception 'FAIL 3e: authenticated cannot execute my_classrooms';
  end if;
end $$;

select 'PASS: classroom avatars (all checks)' as result;

rollback;
