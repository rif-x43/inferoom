-- Classes without a course, and class labels (20270102100000_routine_titles_and_labels).
--
-- Paste into the Supabase SQL editor after pushing the migration, and run. Same approach as
-- rls_calendar.sql: impersonates users with `set local role` + `request.jwt.claims`, stops at
-- the first "FAIL n: ..." error, and rolls everything back (nothing is saved).
--
-- Users: A = admin, D = moderator, M = member in section A, N = member in section B,
--        O = outsider (signed in, not a member).
-- Dates: 2027-01-03 is a Sunday.

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a3000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'lab-admin@example.test', '{"full_name": "Lab Admin"}', '{}', now(), now()),
  ('d3000000-0000-4000-8000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'lab-mod@example.test', '{"full_name": "Lab Mod"}', '{}', now(), now()),
  ('e3000000-0000-4000-8000-00000000000e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'lab-a@example.test', '{"full_name": "Lab A"}', '{}', now(), now()),
  ('f3000000-0000-4000-8000-00000000000f', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'lab-b@example.test', '{"full_name": "Lab B"}', '{}', now(), now()),
  ('c3000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'lab-outsider@example.test', '{"full_name": "Lab Outsider"}', '{}', now(), now());

set local role authenticated;

-- 0. Setup ----------------------------------------------------------------------
set local request.jwt.claims to '{"sub": "a3000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
  v_id uuid;
begin
  v_room := public.create_classroom('Labels Test', 'temporary');
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('lab.room', v_room::text, true);
  perform set_config('lab.code', v_code, true);
  insert into public.sections (classroom_id, name) values (v_room, 'A') returning id into v_id;
  perform set_config('lab.a', v_id::text, true);
  insert into public.sections (classroom_id, name) values (v_room, 'B') returning id into v_id;
  perform set_config('lab.b', v_id::text, true);
  insert into public.courses (classroom_id, code, title) values (v_room, 'CSE 2201', 'Numerical Methods')
    returning id into v_id;
  perform set_config('lab.course', v_id::text, true);
end $$;

set local request.jwt.claims to '{"sub": "d3000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
select public.join_classroom(current_setting('lab.code'));
set local request.jwt.claims to '{"sub": "e3000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('lab.code'));
select public.set_my_section(current_setting('lab.room')::uuid, current_setting('lab.a')::uuid);
set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
select public.join_classroom(current_setting('lab.code'));
select public.set_my_section(current_setting('lab.room')::uuid, current_setting('lab.b')::uuid);

set local request.jwt.claims to '{"sub": "a3000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set role = 'moderator'
  where classroom_id = current_setting('lab.room')::uuid and user_id = 'd3000000-0000-4000-8000-00000000000d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 0: admin could not promote the moderator'; end if;
end $$;

-- 1. A moderator adds classes; names and labels are checked -------------------------
set local request.jwt.claims to '{"sub": "d3000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('lab.room')::uuid;
  v_course uuid := current_setting('lab.course')::uuid;
  v_id uuid;
begin
  -- As the released app writes it: a course, no title, no label.
  insert into public.routine_slots (classroom_id, course_id, weekday, start_time, end_time, effective_from, effective_to)
  values (v_room, v_course, 1, '08:00', '09:15', '2027-01-03', '2027-02-27');

  insert into public.routine_slots (classroom_id, title, section_id, weekday, start_time, end_time, room, teacher, effective_from, effective_to)
  values (v_room, 'Web Bootcamp', current_setting('lab.a')::uuid, 0, '10:00', '12:00', 'Lab 1', 'Guest', '2027-01-03', '2027-02-27')
  returning id into v_id;
  perform set_config('lab.bootcamp', v_id::text, true);
  insert into public.routine_slots (classroom_id, course_id, label, weekday, start_time, end_time, effective_from, effective_to)
  values (v_room, v_course, 'Extra class', 2, '08:00', '09:15', '2027-01-05', '2027-01-05')
  returning id into v_id;
  perform set_config('lab.extra', v_id::text, true);

  begin
    insert into public.routine_slots (classroom_id, weekday, start_time, end_time, effective_from, effective_to)
    values (v_room, 1, '08:00', '09:00', '2027-01-03', '2027-02-27');
    raise exception using errcode = 'TF000', message = 'FAIL 1a: a class without a course or a title was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.routine_slots (classroom_id, title, weekday, start_time, end_time, effective_from, effective_to)
    values (v_room, '   ', 1, '08:00', '09:00', '2027-01-03', '2027-02-27');
    raise exception using errcode = 'TF000', message = 'FAIL 1b: a blank title was accepted';
  exception when check_violation then null;
  end;
  begin
    update public.routine_slots set label = repeat('x', 31) where id = current_setting('lab.extra')::uuid;
    raise exception using errcode = 'TF000', message = 'FAIL 1c: a 31-letter label was accepted';
  exception when check_violation then null;
  end;
  begin
    update public.routine_slots set title = null where id = current_setting('lab.bootcamp')::uuid;
    raise exception using errcode = 'TF000', message = 'FAIL 1d: a class lost its only name';
  exception when check_violation then null;
  end;

  -- From a class of its own to a course and back.
  update public.routine_slots set course_id = v_course, title = null where id = current_setting('lab.bootcamp')::uuid;
  update public.routine_slots set course_id = null, title = 'Web Bootcamp' where id = current_setting('lab.bootcamp')::uuid;
end $$;

-- 2. calendar_range names and labels them, for the right section ----------------------
set local request.jwt.claims to '{"sub": "e3000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  r record;
  n integer;
begin
  select * into r from public.calendar_range(array[current_setting('lab.room')::uuid], '2027-01-03', '2027-01-03');
  if r.title is distinct from 'Web Bootcamp' or r.course_id is not null or r.course_title is not null
    or r.teacher is distinct from 'Guest' or r.room is distinct from 'Lab 1' or r.notes is not null
    or r.kind::text is distinct from 'class' or r.status::text is distinct from 'scheduled'
  then
    raise exception 'FAIL 2a: a member saw the bootcamp as %', r;
  end if;
  select * into r from public.calendar_range(array[current_setting('lab.room')::uuid], '2027-01-05', '2027-01-05');
  if r.title is distinct from 'Numerical Methods' or r.course_code is distinct from 'CSE 2201' or r.notes is distinct from 'Extra class' then
    raise exception 'FAIL 2b: a member saw the extra class as %', r;
  end if;
  select * into r from public.calendar_range(array[current_setting('lab.room')::uuid], '2027-01-04', '2027-01-04');
  if r.title is distinct from 'Numerical Methods' or r.notes is not null then
    raise exception 'FAIL 2c: an ordinary class changed: %', r;
  end if;

  -- A member can't add or change them.
  begin
    insert into public.routine_slots (classroom_id, title, weekday, start_time, end_time, effective_from, effective_to)
    values (current_setting('lab.room')::uuid, 'Mine', 1, '08:00', '09:00', '2027-01-03', '2027-02-27');
    raise exception using errcode = 'TF000', message = 'FAIL 2d: a member added a class';
  exception when insufficient_privilege then null;
  end;
  update public.routine_slots set title = 'Changed', label = 'Changed' where id = current_setting('lab.bootcamp')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2e: a member renamed a class'; end if;
end $$;

set local request.jwt.claims to '{"sub": "f3000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  select count(*) into n from public.calendar_range(array[current_setting('lab.room')::uuid], '2027-01-03', '2027-01-03');
  if n <> 0 then raise exception 'FAIL 2f: section B saw section A''s bootcamp'; end if;
end $$;

-- 3. Changes and breaks work on a class without a course ------------------------------
set local request.jwt.claims to '{"sub": "d3000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('lab.room')::uuid;
  r record;
begin
  update public.routine_slots set label = 'Day 2' where id = current_setting('lab.bootcamp')::uuid;
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind, new_date, new_start, new_end)
  values (v_room, current_setting('lab.bootcamp')::uuid, '2027-01-10', 'rescheduled', '2027-01-15', '14:00', '16:00');
  select * into r from public.calendar_range(array[v_room], '2027-01-15', '2027-01-15', 'all');
  if r.title is distinct from 'Web Bootcamp' or r.notes is distinct from 'Day 2' or r.status::text is distinct from 'rescheduled' then
    raise exception 'FAIL 3a: the moved bootcamp came back as %', r;
  end if;

  insert into public.calendar_events (classroom_id, kind, title, starts_at, ends_at, all_day)
  values (v_room, 'holiday', 'Mid PL', '2027-01-16 18:00+00', '2027-01-22 18:00+00', true);
  select * into r from public.calendar_range(array[v_room], '2027-01-17', '2027-01-17', 'all') where item_type = 'routine';
  if r.status::text is distinct from 'cancelled' or r.holiday_title is distinct from 'Mid PL' then
    raise exception 'FAIL 3b: a break did not cancel the bootcamp: %', r;
  end if;
end $$;

-- 4. Outsider -----------------------------------------------------------------------
set local request.jwt.claims to '{"sub": "c3000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  select count(*) into n from public.calendar_range(array[current_setting('lab.room')::uuid], '2027-01-03', '2027-02-27', 'all');
  if n <> 0 then raise exception 'FAIL 4a: an outsider saw % calendar rows', n; end if;
  update public.routine_slots set label = 'Hi' where id = current_setting('lab.extra')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 4b: an outsider labelled a class'; end if;
end $$;

reset role;

select 'PASS: class titles and labels (all checks)' as result;

rollback;
