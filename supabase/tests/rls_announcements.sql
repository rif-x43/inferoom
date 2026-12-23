-- Announcements RLS checks.
--
-- Paste into the Supabase SQL editor and run. Same approach as rls_calendar.sql:
-- impersonates users with `set local role` + `request.jwt.claims`, stops at the first
-- failure with a "FAIL n: ..." error, and rolls everything back (nothing is saved).
-- If every check passes, the last result row says so.
--
-- Users: A = admin, D = moderator, M = member in lab group A1, N = member in section B,
--        Q = member with no section, O = outsider (admin of an unrelated classroom).

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a2000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'ann-admin@example.test', '{"full_name": "Ann Admin"}', '{}', now(), now()),
  ('d2000000-0000-4000-8000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'ann-mod@example.test', '{"full_name": "Ann Mod"}', '{}', now(), now()),
  ('e2000000-0000-4000-8000-00000000000e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'ann-member-a1@example.test', '{"full_name": "Ann Member A1"}', '{}', now(), now()),
  ('f2000000-0000-4000-8000-00000000000f', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'ann-member-b@example.test', '{"full_name": "Ann Member B"}', '{}', now(), now()),
  ('b2000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'ann-member-none@example.test', '{"full_name": "Ann Member None"}', '{}', now(), now()),
  ('c2000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'ann-outsider@example.test', '{"full_name": "Ann Outsider"}', '{}', now(), now());

set local role authenticated;

-- 0. Setup: classroom with sections A (A1, A2) and B, members, a moderator ------
set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
  v_a uuid;
  v_id uuid;
begin
  v_room := public.create_classroom('Notices Test Batch', 'temporary');
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('ann.room', v_room::text, true);
  perform set_config('ann.code', v_code, true);
  insert into public.sections (classroom_id, name) values (v_room, 'A') returning id into v_a;
  perform set_config('ann.a', v_a::text, true);
  insert into public.sections (classroom_id, name, parent_id) values (v_room, 'A1', v_a) returning id into v_id;
  perform set_config('ann.a1', v_id::text, true);
  insert into public.sections (classroom_id, name, parent_id) values (v_room, 'A2', v_a) returning id into v_id;
  perform set_config('ann.a2', v_id::text, true);
  insert into public.sections (classroom_id, name) values (v_room, 'B') returning id into v_id;
  perform set_config('ann.b', v_id::text, true);
end $$;

set local request.jwt.claims to '{"sub": "d2000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
select public.join_classroom(current_setting('ann.code'));
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('ann.code'));
select public.set_my_section(current_setting('ann.room')::uuid, current_setting('ann.a1')::uuid);
set local request.jwt.claims to '{"sub": "f2000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
select public.join_classroom(current_setting('ann.code'));
select public.set_my_section(current_setting('ann.room')::uuid, current_setting('ann.b')::uuid);
set local request.jwt.claims to '{"sub": "b2000000-0000-4000-8000-00000000000b", "role": "authenticated"}';
select public.join_classroom(current_setting('ann.code'));

set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  v_other uuid;
  v_id uuid;
begin
  v_other := public.create_classroom('Unrelated Room', 'temporary');
  perform set_config('ann.other_room', v_other::text, true);
  insert into public.sections (classroom_id, name) values (v_other, 'X') returning id into v_id;
  perform set_config('ann.other_section', v_id::text, true);
end $$;

set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set role = 'moderator'
  where classroom_id = current_setting('ann.room')::uuid and user_id = 'd2000000-0000-4000-8000-00000000000d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 0: admin could not promote the moderator'; end if;
end $$;

-- 1. A moderator posts to the class, to A, to A1 and to B --------------------
set local request.jwt.claims to '{"sub": "d2000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('ann.room')::uuid;
  v_author uuid;
begin
  insert into public.announcements (classroom_id, category, title, body)
  values (v_room, 'urgent', 'Whole class', 'Bring your ID card. https://example.com/form');
  insert into public.announcements (classroom_id, section_id, category, title)
  values (v_room, current_setting('ann.a')::uuid, 'class', 'For A');
  insert into public.announcements (classroom_id, section_id, category, title)
  values (v_room, current_setting('ann.a1')::uuid, 'exam', 'For A1');
  insert into public.announcements (classroom_id, section_id, title)
  values (v_room, current_setting('ann.b')::uuid, 'For B');

  select author_id into strict v_author from public.announcements where title = 'Whole class';
  if v_author <> 'd2000000-0000-4000-8000-00000000000d' then
    raise exception 'FAIL 1: author_id is not the poster';
  end if;
end $$;

-- 2. Each member reads exactly the posts meant for them ----------------------
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  v_titles text;
begin
  select string_agg(title, ',' order by title) into v_titles from public.announcements;
  if v_titles is distinct from 'For A,For A1,Whole class' then
    raise exception 'FAIL 2a: A1 member sees %', v_titles;
  end if;
end $$;

set local request.jwt.claims to '{"sub": "f2000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
declare
  v_titles text;
begin
  select string_agg(title, ',' order by title) into v_titles from public.announcements;
  if v_titles is distinct from 'For B,Whole class' then
    raise exception 'FAIL 2b: B member sees %', v_titles;
  end if;
end $$;

set local request.jwt.claims to '{"sub": "b2000000-0000-4000-8000-00000000000b", "role": "authenticated"}';
do $$
declare
  v_titles text;
begin
  select string_agg(title, ',' order by title) into v_titles from public.announcements;
  if v_titles is distinct from 'Whole class' then
    raise exception 'FAIL 2c: member without a section sees %', v_titles;
  end if;
end $$;

set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  select count(*) into n from public.announcements;
  if n <> 4 then raise exception 'FAIL 2d: admin sees % posts, not 4', n; end if;
end $$;

set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  select count(*) into n from public.announcements;
  if n <> 0 then raise exception 'FAIL 2e: outsider sees % posts', n; end if;
end $$;

-- 3. A member can't post, edit or delete ---------------------------------------
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  begin
    insert into public.announcements (classroom_id, title) values (current_setting('ann.room')::uuid, 'Member post');
    raise exception 'FAIL 3a: a member posted an announcement' using errcode = 'TF000';
  exception when insufficient_privilege then null;
  end;

  update public.announcements set title = 'Hacked' where title = 'Whole class';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3b: a member edited an announcement'; end if;

  update public.announcements set pinned_at = now() where title = 'For A1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3c: a member pinned an announcement'; end if;

  delete from public.announcements where title = 'Whole class';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3d: a member deleted an announcement'; end if;
end $$;

-- 4. An outsider can't post into the classroom, or aim at another room's section ----
set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  begin
    insert into public.announcements (classroom_id, title) values (current_setting('ann.room')::uuid, 'Spam');
    raise exception 'FAIL 4a: an outsider posted' using errcode = 'TF000';
  exception when insufficient_privilege then null;
  end;

  delete from public.announcements where classroom_id = current_setting('ann.room')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4b: an outsider deleted posts'; end if;
end $$;

set local request.jwt.claims to '{"sub": "d2000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
begin
  begin
    insert into public.announcements (classroom_id, section_id, title)
    values (current_setting('ann.room')::uuid, current_setting('ann.other_section')::uuid, 'Wrong room');
    raise exception 'FAIL 4c: a post targeted another classroom''s section' using errcode = 'TF000';
  exception when foreign_key_violation then null;
  end;
end $$;

-- 5. Fixed columns: author_id and classroom_id can't be set or moved -------------
do $$
begin
  begin
    insert into public.announcements (classroom_id, title, author_id)
    values (current_setting('ann.room')::uuid, 'Forged', 'e2000000-0000-4000-8000-00000000000e');
    raise exception 'FAIL 5a: author_id was set by the client' using errcode = 'TF000';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.announcements set classroom_id = current_setting('ann.other_room')::uuid where title = 'For B';
    raise exception 'FAIL 5b: a post moved to another classroom' using errcode = 'TF000';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.announcements set author_id = 'e2000000-0000-4000-8000-00000000000e' where title = 'For B';
    raise exception 'FAIL 5c: author_id was changed' using errcode = 'TF000';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 6. The moderator edits and pins; the admin deletes ------------------------------
do $$
declare
  n integer;
begin
  update public.announcements set title = 'Whole class (edited)', pinned_at = now() where title = 'Whole class';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 6a: the moderator could not edit and pin'; end if;
end $$;

set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  delete from public.announcements where title = 'For B';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 6b: the admin could not delete a post'; end if;
end $$;

-- 7. Deleting a section removes its posts; the class-wide ones stay ---------------
do $$
declare
  n integer;
begin
  delete from public.sections where id = current_setting('ann.a1')::uuid;
  select count(*) into n from public.announcements where title = 'For A1';
  if n <> 0 then raise exception 'FAIL 7a: a deleted section''s post is still there'; end if;
  select count(*) into n from public.announcements where title in ('Whole class (edited)', 'For A');
  if n <> 2 then raise exception 'FAIL 7b: other posts went with the section'; end if;
end $$;

-- 8. Signed-out visitors get nothing ------------------------------------------------
set local role anon;
do $$
begin
  begin
    perform 1 from public.announcements;
    raise exception 'FAIL 8: anon can read announcements' using errcode = 'TF000';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'All announcement RLS checks passed' as result;

rollback;
