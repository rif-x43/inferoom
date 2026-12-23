-- Calendar RLS and calendar_range checks.
--
-- Paste into the Supabase SQL editor and run. Same approach as rls_phase0.sql:
-- impersonates users with `set local role` + `request.jwt.claims`, stops at the first
-- failure with a "FAIL n: ..." error, and rolls everything back (nothing is saved).
-- If every check passes, the last result row says so.
--
-- Expected errors are caught by SQLSTATE. A check that should have failed raises
-- errcode TF000, which none of those handlers catch, so it always surfaces.
--
-- Users: A = admin, D = moderator, M = member in lab group A1, N = member in B,
--        O = outsider (admin of an unrelated classroom).
-- Dates: semester 2027-01-01 .. 2027-04-30 (moved in section 10). 2027-01-03 is a Sunday. Asia/Dhaka is UTC+6.

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a1000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cal-admin@example.test', '{"full_name": "Cal Admin"}', '{}', now(), now()),
  ('d1000000-0000-4000-8000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cal-mod@example.test', '{"full_name": "Cal Mod"}', '{}', now(), now()),
  ('e1000000-0000-4000-8000-00000000000e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cal-member-a1@example.test', '{"full_name": "Cal Member A1"}', '{}', now(), now()),
  ('f1000000-0000-4000-8000-00000000000f', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cal-member-b@example.test', '{"full_name": "Cal Member B"}', '{}', now(), now()),
  ('c1000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cal-outsider@example.test', '{"full_name": "Cal Outsider"}', '{}', now(), now());

set local role authenticated;

-- 0. Setup: classroom, members, a moderator, and an unrelated classroom -----
set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
begin
  v_room := public.create_classroom('Calendar Test Batch', 'temporary');
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('cal.room', v_room::text, true);
  perform set_config('cal.code', v_code, true);
end $$;

set local request.jwt.claims to '{"sub": "d1000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
select public.join_classroom(current_setting('cal.code'));
set local request.jwt.claims to '{"sub": "e1000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('cal.code'));
set local request.jwt.claims to '{"sub": "f1000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
select public.join_classroom(current_setting('cal.code'));

set local request.jwt.claims to '{"sub": "c1000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  v_other uuid;
  v_id uuid;
begin
  v_other := public.create_classroom('Unrelated Room', 'temporary');
  perform set_config('cal.other_room', v_other::text, true);
  insert into public.sections (classroom_id, name) values (v_other, 'X') returning id into v_id;
  perform set_config('cal.other_section', v_id::text, true);
  insert into public.courses (classroom_id, code, title) values (v_other, 'OTH101', 'Other course') returning id into v_id;
  perform set_config('cal.other_course', v_id::text, true);
end $$;

set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set role = 'moderator'
  where classroom_id = current_setting('cal.room')::uuid and user_id = 'd1000000-0000-4000-8000-00000000000d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 0: admin could not promote the moderator'; end if;
end $$;

-- 1. Classroom calendar settings --------------------------------------------
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  r record;
begin
  select timezone, week_start, working_days, semester_start, semester_end into r
  from public.classrooms where id = v_room;
  if r.timezone <> 'Asia/Dhaka' or r.week_start <> 0 or r.working_days <> '{0,1,2,3,4}'::smallint[]
    or r.semester_start is not null or r.semester_end is not null
  then
    raise exception 'FAIL 1a: defaults are not Asia/Dhaka / Sunday / Sun-Thu / no semester';
  end if;

  begin
    update public.classrooms set timezone = 'Mars/Olympus' where id = v_room;
    raise exception using errcode = 'TF000', message = 'FAIL 1b: an invalid time zone was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.classrooms set week_start = 7 where id = v_room;
    raise exception using errcode = 'TF000', message = 'FAIL 1c: week_start 7 was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.classrooms set working_days = '{}' where id = v_room;
    raise exception using errcode = 'TF000', message = 'FAIL 1e: empty working days were accepted';
  exception when check_violation then null;
  end;

  begin
    update public.classrooms set working_days = '{0,7}' where id = v_room;
    raise exception using errcode = 'TF000', message = 'FAIL 1f: working day 7 was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.classrooms set working_days = '{1,1}' where id = v_room;
    raise exception using errcode = 'TF000', message = 'FAIL 1g: a repeated working day was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.classrooms set semester_start = '2027-01-01' where id = v_room;
    raise exception using errcode = 'TF000', message = 'FAIL 1h: a semester start without an end was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.classrooms set semester_start = '2027-04-30', semester_end = '2027-01-01' where id = v_room;
    raise exception using errcode = 'TF000', message = 'FAIL 1i: a semester ending before it starts was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.classrooms set semester_start = '2027-01-01', semester_end = '2028-03-01' where id = v_room;
    raise exception using errcode = 'TF000', message = 'FAIL 1j: a semester over 400 days was accepted';
  exception when check_violation then null;
  end;

  update public.classrooms
  set working_days = '{0,1,2,3,4,6}', semester_start = '2027-01-01', semester_end = '2027-04-30'
  where id = v_room;
  select working_days, semester_start into r from public.classrooms where id = v_room;
  if r.working_days <> '{0,1,2,3,4,6}'::smallint[] or r.semester_start <> '2027-01-01' then
    raise exception 'FAIL 1k: admin could not set working days and semester dates';
  end if;
  update public.classrooms set working_days = '{0,1,2,3,4}' where id = v_room;
end $$;

set local request.jwt.claims to '{"sub": "e1000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classrooms set timezone = 'UTC' where id = current_setting('cal.room')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 1d: a member changed the classroom time zone'; end if;
end $$;

-- Only admins change the semester and working days: not a moderator, member or outsider.
do $$
declare
  v_user text;
  n integer;
begin
  foreach v_user in array array[
    'd1000000-0000-4000-8000-00000000000d', 'e1000000-0000-4000-8000-00000000000e',
    'c1000000-0000-4000-8000-00000000000c'
  ] loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);
    update public.classrooms set semester_start = '2027-02-01', semester_end = '2027-05-30'
    where id = current_setting('cal.room')::uuid;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL 1l: % changed the semester dates', v_user; end if;
    update public.classrooms set working_days = '{5,6}' where id = current_setting('cal.room')::uuid;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL 1m: % changed the working days', v_user; end if;
  end loop;
end $$;

-- 2. Sections, courses and slots (admin) ------------------------------------
set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  v_a uuid;
  v_b uuid;
  v_a1 uuid;
  v_a2 uuid;
  v_db uuid;
  v_lab uuid;
  v_algo uuid;
  v_id uuid;
begin
  insert into public.sections (classroom_id, name) values (v_room, 'A') returning id into v_a;
  insert into public.sections (classroom_id, name) values (v_room, 'B') returning id into v_b;
  insert into public.sections (classroom_id, name, parent_id) values (v_room, 'A1', v_a) returning id into v_a1;
  insert into public.sections (classroom_id, name, parent_id) values (v_room, 'A2', v_a) returning id into v_a2;

  begin
    insert into public.sections (classroom_id, name, parent_id) values (v_room, 'A1x', v_a1);
    raise exception using errcode = 'TF000', message = 'FAIL 2a: a section nested two levels deep';
  exception when raise_exception then null;
  end;

  begin
    update public.sections set parent_id = v_b where id = v_a;
    raise exception using errcode = 'TF000', message = 'FAIL 2b: a section with sub-sections became a sub-section';
  exception when raise_exception then null;
  end;

  begin
    insert into public.sections (classroom_id, name) values (v_room, ' a ');
    raise exception using errcode = 'TF000', message = 'FAIL 2c: a duplicate section name was accepted';
  exception when unique_violation then null;
  end;

  begin
    insert into public.sections (classroom_id, name, parent_id)
    values (v_room, 'Z1', current_setting('cal.other_section')::uuid);
    raise exception using errcode = 'TF000', message = 'FAIL 2d: a sub-section was put under another classroom''s section';
  exception when foreign_key_violation then null;
  end;

  insert into public.courses (classroom_id, code, title, teacher, color)
  values (v_room, 'CSE2201', 'Database', 'Dr. Rahman', 'teal') returning id into v_db;
  insert into public.courses (classroom_id, code, title, color)
  values (v_room, 'CSE2202', 'ডেটাবেস ল্যাব', 'sky') returning id into v_lab;
  insert into public.courses (classroom_id, code, title, color)
  values (v_room, 'CSE2203', 'Algorithms', 'amber') returning id into v_algo;

  begin
    insert into public.courses (classroom_id, code, title) values (v_room, ' cse2201', 'Dup');
    raise exception using errcode = 'TF000', message = 'FAIL 2e: a duplicate course code was accepted';
  exception when unique_violation then null;
  end;

  if (select title from public.courses where id = v_lab) <> 'ডেটাবেস ল্যাব' then
    raise exception 'FAIL 2f: Bangla course title did not round-trip';
  end if;

  insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, room, effective_from, effective_to)
  values (v_room, v_algo, null, 0, '08:00', '09:15', '7A01', '2027-01-01', '2027-04-30') returning id into v_id;
  perform set_config('cal.s_batch', v_id::text, true);
  insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, room, effective_from, effective_to)
  values (v_room, v_db, v_a, 0, '09:30', '10:45', '7A02', '2027-01-01', '2027-04-30') returning id into v_id;
  perform set_config('cal.s_a', v_id::text, true);
  insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, room, teacher, effective_from, effective_to)
  values (v_room, v_db, v_b, 0, '09:30', '10:45', '7B02', 'Ms. Akter', '2027-01-01', '2027-04-30') returning id into v_id;
  perform set_config('cal.s_b', v_id::text, true);
  -- A1 and A2 labs run in parallel: overlaps are allowed.
  insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, room, effective_from, effective_to)
  values (v_room, v_lab, v_a1, 0, '11:00', '13:30', 'Lab 1', '2027-01-01', '2027-04-30') returning id into v_id;
  perform set_config('cal.s_a1', v_id::text, true);
  insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, room, effective_from, effective_to)
  values (v_room, v_lab, v_a2, 0, '11:00', '13:30', 'Lab 2', '2027-01-01', '2027-04-30') returning id into v_id;
  perform set_config('cal.s_a2', v_id::text, true);

  begin
    insert into public.routine_slots (classroom_id, course_id, weekday, start_time, end_time, effective_from, effective_to)
    values (v_room, current_setting('cal.other_course')::uuid, 1, '08:00', '09:00', '2027-01-01', '2027-04-30');
    raise exception using errcode = 'TF000', message = 'FAIL 2g: a slot used another classroom''s course';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, effective_from, effective_to)
    values (v_room, v_db, current_setting('cal.other_section')::uuid, 1, '08:00', '09:00', '2027-01-01', '2027-04-30');
    raise exception using errcode = 'TF000', message = 'FAIL 2h: a slot used another classroom''s section';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.routine_slots (classroom_id, course_id, weekday, start_time, end_time, effective_from, effective_to)
    values (v_room, v_db, 1, '10:00', '09:00', '2027-01-01', '2027-04-30');
    raise exception using errcode = 'TF000', message = 'FAIL 2i: a slot ending before it starts was accepted';
  exception when check_violation then null;
  end;

  perform set_config('cal.sec_a', v_a::text, true);
  perform set_config('cal.sec_b', v_b::text, true);
  perform set_config('cal.sec_a1', v_a1::text, true);
  perform set_config('cal.course_db', v_db::text, true);
end $$;

-- 3. Section assignment ------------------------------------------------------
set local request.jwt.claims to '{"sub": "e1000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  n integer;
begin
  perform public.set_my_section(v_room, current_setting('cal.sec_a1')::uuid);
  if (select section_id from public.classroom_members
      where classroom_id = v_room and user_id = 'e1000000-0000-4000-8000-00000000000e')
     is distinct from current_setting('cal.sec_a1')::uuid then
    raise exception 'FAIL 3a: set_my_section did not set the member''s section';
  end if;

  begin
    perform public.set_my_section(v_room, current_setting('cal.other_section')::uuid);
    raise exception using errcode = 'TF000', message = 'FAIL 3b: picked a section from another classroom';
  exception when invalid_parameter_value then null;
  end;

  begin
    perform public.set_my_section(current_setting('cal.other_room')::uuid, null);
    raise exception using errcode = 'TF000', message = 'FAIL 3c: set a section in a classroom the caller isn''t in';
  exception when insufficient_privilege then null;
  end;

  update public.classroom_members set section_id = current_setting('cal.sec_b')::uuid
  where classroom_id = v_room and user_id = 'f1000000-0000-4000-8000-00000000000f';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3d: a member set someone else''s section'; end if;

  -- Members go through set_my_section; a direct update is the admin path only.
  update public.classroom_members set section_id = current_setting('cal.sec_b')::uuid
  where classroom_id = v_room and user_id = 'e1000000-0000-4000-8000-00000000000e';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 3e: a member updated classroom_members directly'; end if;
end $$;

set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set section_id = current_setting('cal.sec_b')::uuid
  where classroom_id = current_setting('cal.room')::uuid and user_id = 'f1000000-0000-4000-8000-00000000000f';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 3f: admin could not set a member''s section'; end if;
end $$;

-- 4. Moderator: routine changes and events ---------------------------------
set local request.jwt.claims to '{"sub": "d1000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  v_id uuid;
  n integer;
begin
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind, new_room)
  values (v_room, current_setting('cal.s_batch')::uuid, '2027-01-03', 'room_changed', '7C05');
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind, late_minutes)
  values (v_room, current_setting('cal.s_a')::uuid, '2027-01-03', 'late', 10);
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind, note)
  values (v_room, current_setting('cal.s_a1')::uuid, '2027-01-03', 'cancelled', 'ল্যাব instructor away');
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind, new_date, new_start, new_end, new_room)
  values (v_room, current_setting('cal.s_b')::uuid, '2027-01-03', 'rescheduled', '2027-01-05', '14:00', '15:15', '7B09');

  -- One-tap "late" again: the app upserts on (slot_id, date).
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind, late_minutes)
  values (v_room, current_setting('cal.s_a')::uuid, '2027-01-03', 'late', 15)
  on conflict (slot_id, date) do update set kind = excluded.kind, late_minutes = excluded.late_minutes;
  if (select late_minutes from public.routine_exceptions
      where slot_id = current_setting('cal.s_a')::uuid and date = '2027-01-03') <> 15 then
    raise exception 'FAIL 4a: upserting an exception did not update it';
  end if;

  begin
    insert into public.routine_exceptions (classroom_id, slot_id, date, kind)
    values (v_room, current_setting('cal.s_a')::uuid, '2027-01-04', 'cancelled');
    raise exception using errcode = 'TF000', message = 'FAIL 4b: an exception on the wrong weekday was accepted';
  exception when raise_exception then null;
  end;

  begin
    insert into public.routine_exceptions (classroom_id, slot_id, date, kind)
    values (v_room, current_setting('cal.s_a')::uuid, '2026-12-27', 'cancelled');
    raise exception using errcode = 'TF000', message = 'FAIL 4c: an exception outside the slot''s dates was accepted';
  exception when raise_exception then null;
  end;

  begin
    insert into public.routine_exceptions (classroom_id, slot_id, date, kind)
    values (v_room, current_setting('cal.s_a')::uuid, '2027-01-03', 'cancelled');
    raise exception using errcode = 'TF000', message = 'FAIL 4d: a second exception for one occurrence was accepted';
  exception when unique_violation then null;
  end;

  begin
    insert into public.routine_exceptions (classroom_id, slot_id, date, kind)
    values (v_room, current_setting('cal.s_a')::uuid, '2027-01-10', 'late');
    raise exception using errcode = 'TF000', message = 'FAIL 4e: "late" without minutes was accepted';
  exception when check_violation then null;
  end;

  begin
    insert into public.routine_exceptions (classroom_id, slot_id, date, kind, new_date)
    values (v_room, current_setting('cal.s_a')::uuid, '2027-01-10', 'rescheduled', '2027-01-12');
    raise exception using errcode = 'TF000', message = 'FAIL 4f: "rescheduled" without new times was accepted';
  exception when check_violation then null;
  end;

  -- Undo = delete the row.
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind)
  values (v_room, current_setting('cal.s_a2')::uuid, '2027-01-10', 'cancelled') returning id into v_id;
  delete from public.routine_exceptions where id = v_id;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 4g: moderator could not undo an exception'; end if;

  -- Moderators can manage courses too.
  insert into public.courses (classroom_id, code, title) values (v_room, 'CSE2299', 'Temp') returning id into v_id;
  delete from public.courses where id = v_id;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 4h: moderator could not add and remove a course'; end if;

  -- Events for week 2027-01-02 .. 2027-01-08.
  insert into public.calendar_events (classroom_id, kind, title, course_id, section_id, starts_at, ends_at, location)
  values (v_room, 'exam', 'CT 1 (A)', current_setting('cal.course_db')::uuid, current_setting('cal.sec_a')::uuid,
          '2027-01-06 10:00+06', '2027-01-06 10:30+06', '7A02');
  insert into public.calendar_events (classroom_id, kind, title, section_id, starts_at)
  values (v_room, 'deadline', 'Lab report (A1)', current_setting('cal.sec_a1')::uuid, '2027-01-07 23:59+06');
  insert into public.calendar_events (classroom_id, kind, title, starts_at, status)
  values (v_room, 'event', 'Batch iftar', '2027-01-08 18:00+06', 'tentative');
  insert into public.calendar_events (classroom_id, kind, title, section_id, starts_at, ends_at)
  values (v_room, 'exam', 'CT 1 (B)', current_setting('cal.sec_b')::uuid, '2027-01-06 12:00+06', '2027-01-06 12:30+06');

  -- Holidays (all-day: stored as local midnight of the first and last day).
  insert into public.calendar_events (classroom_id, kind, title, section_id, starts_at, ends_at, all_day)
  values (v_room, 'holiday', 'Section A off', current_setting('cal.sec_a')::uuid,
          '2027-01-10 00:00+06', '2027-01-10 00:00+06', true) returning id into v_id;
  perform set_config('cal.h_a', v_id::text, true);
  insert into public.calendar_events (classroom_id, kind, title, starts_at, ends_at, all_day)
  values (v_room, 'holiday', 'Whole batch off', '2027-01-17 00:00+06', '2027-01-17 00:00+06', true);
  insert into public.calendar_events (classroom_id, kind, title, starts_at, ends_at, all_day, status)
  values (v_room, 'holiday', 'Called-off holiday', '2027-01-24 00:00+06', '2027-01-24 00:00+06', true, 'cancelled');
  insert into public.calendar_events (classroom_id, kind, title, starts_at, ends_at, all_day)
  values (v_room, 'holiday', 'Three-day break', '2027-01-30 00:00+06', '2027-02-01 00:00+06', true);
  insert into public.calendar_events (classroom_id, kind, title, section_id, starts_at, ends_at, all_day)
  values (v_room, 'holiday', 'A1 off', current_setting('cal.sec_a1')::uuid, '2027-02-07 00:00+06', '2027-02-07 00:00+06', true);
end $$;

-- 5. Members can read but not write ----------------------------------------
set local request.jwt.claims to '{"sub": "e1000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  n integer;
begin
  select count(*) into n from public.routine_slots where classroom_id = v_room;
  if n <> 5 then raise exception 'FAIL 5a: member sees % slots, expected 5', n; end if;

  begin
    insert into public.courses (classroom_id, code, title) values (v_room, 'HACK', 'x');
    raise exception using errcode = 'TF000', message = 'FAIL 5b: member added a course';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.sections (classroom_id, name) values (v_room, 'H');
    raise exception using errcode = 'TF000', message = 'FAIL 5c: member added a section';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.routine_slots (classroom_id, course_id, weekday, start_time, end_time, effective_from, effective_to)
    values (v_room, current_setting('cal.course_db')::uuid, 1, '08:00', '09:00', '2027-01-01', '2027-04-30');
    raise exception using errcode = 'TF000', message = 'FAIL 5d: member added a slot';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.routine_exceptions (classroom_id, slot_id, date, kind)
    values (v_room, current_setting('cal.s_a')::uuid, '2027-01-10', 'cancelled');
    raise exception using errcode = 'TF000', message = 'FAIL 5e: member cancelled a class';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.calendar_events (classroom_id, title, starts_at) values (v_room, 'Fake exam', now());
    raise exception using errcode = 'TF000', message = 'FAIL 5f: member added an event';
  exception when insufficient_privilege then null;
  end;

  update public.courses set title = 'Hacked' where classroom_id = v_room;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 5g: member edited courses'; end if;

  update public.calendar_events set title = 'Hacked' where classroom_id = v_room;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 5h: member edited events'; end if;

  delete from public.routine_exceptions where classroom_id = v_room;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 5i: member undid routine changes'; end if;

  delete from public.routine_slots where classroom_id = v_room;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 5j: member deleted slots'; end if;

  delete from public.sections where classroom_id = v_room;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 5k: member deleted sections'; end if;
end $$;

-- 6. Outsider sees nothing ----------------------------------------------------
set local request.jwt.claims to '{"sub": "c1000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  n integer;
begin
  if (select count(*) from public.courses where classroom_id = v_room) <> 0 then
    raise exception 'FAIL 6a: outsider can read courses';
  end if;
  if (select count(*) from public.sections where classroom_id = v_room) <> 0 then
    raise exception 'FAIL 6b: outsider can read sections';
  end if;
  if (select count(*) from public.routine_slots where classroom_id = v_room) <> 0 then
    raise exception 'FAIL 6c: outsider can read the routine';
  end if;
  if (select count(*) from public.routine_exceptions where classroom_id = v_room) <> 0 then
    raise exception 'FAIL 6d: outsider can read routine changes';
  end if;
  if (select count(*) from public.calendar_events where classroom_id = v_room) <> 0 then
    raise exception 'FAIL 6e: outsider can read events';
  end if;

  select count(*) into n from public.calendar_range(array[v_room], '2027-01-02', '2027-01-08', 'all');
  if n <> 0 then raise exception 'FAIL 6f: calendar_range returned % rows to an outsider', n; end if;

  begin
    insert into public.calendar_events (classroom_id, title, starts_at) values (v_room, 'Spam', now());
    raise exception using errcode = 'TF000', message = 'FAIL 6g: outsider added an event';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.set_my_section(v_room, current_setting('cal.sec_a')::uuid);
    raise exception using errcode = 'TF000', message = 'FAIL 6h: outsider set a section in the classroom';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 7. Section scoping and calendar_range output (week 2027-01-02 .. 2027-01-08)
set local request.jwt.claims to '{"sub": "e1000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  v_ids uuid[] := array[current_setting('cal.room')::uuid];
  r record;
  n integer;
begin
  -- M is in A1: whole-batch + A + A1 items. B and A2 items are hidden.
  select count(*) into n from public.calendar_range(v_ids, '2027-01-02', '2027-01-08');
  if n <> 6 then raise exception 'FAIL 7a: A1 member sees % rows (mine), expected 6', n; end if;

  select string_agg(coalesce(section_name, 'batch') || ':' || title, ', ' order by occurrence_key collate "C") into r
  from public.calendar_range(v_ids, '2027-01-02', '2027-01-08')
  where section_name in ('B', 'A2');
  if r.string_agg is not null then raise exception 'FAIL 7b: A1 member sees other sections'' items: %', r.string_agg; end if;

  select * into r from public.calendar_range(v_ids, '2027-01-02', '2027-01-08') limit 1;
  if r.slot_id is distinct from current_setting('cal.s_batch')::uuid
    or r.starts_at <> '2027-01-03 02:00+00'
    or r.ends_at <> '2027-01-03 03:15+00'
    or r.local_date <> '2027-01-03'
    or r.timezone <> 'Asia/Dhaka'
    or r.room <> '7C05' or r.original_room <> '7A01'
    or r.status <> 'scheduled' or r.exception_kind <> 'room_changed'
    or r.occurrence_key <> current_setting('cal.s_batch') || ':2027-01-03'
  then
    raise exception 'FAIL 7c: room-changed whole-batch class came back wrong: %', row_to_json(r);
  end if;

  select * into r from public.calendar_range(v_ids, '2027-01-02', '2027-01-08')
  where slot_id = current_setting('cal.s_a')::uuid;
  if r.late_minutes is distinct from 15::smallint or r.status <> 'scheduled'
    or r.teacher is distinct from 'Dr. Rahman' or r.course_color <> 'teal' or r.section_name <> 'A' then
    raise exception 'FAIL 7d: late section-A class came back wrong: %', row_to_json(r);
  end if;

  select * into r from public.calendar_range(v_ids, '2027-01-02', '2027-01-08')
  where slot_id = current_setting('cal.s_a1')::uuid;
  if r.status <> 'cancelled' or r.title <> 'ডেটাবেস ল্যাব' or r.exception_note <> 'ল্যাব instructor away' then
    raise exception 'FAIL 7e: cancelled A1 lab came back wrong: %', row_to_json(r);
  end if;

  select * into r from public.calendar_range(v_ids, '2027-01-02', '2027-01-08')
  where title = 'Batch iftar';
  if r.status <> 'tentative' or r.item_type <> 'event' or r.kind <> 'event' or r.local_date <> '2027-01-08' then
    raise exception 'FAIL 7f: tentative event came back wrong: %', row_to_json(r);
  end if;

  -- 'all' shows every section, including the moved B class and its new time.
  select count(*) into n from public.calendar_range(v_ids, '2027-01-02', '2027-01-08', 'all');
  if n <> 10 then raise exception 'FAIL 7g: "all" returned % rows, expected 10', n; end if;

  select * into r from public.calendar_range(v_ids, '2027-01-02', '2027-01-08', 'all')
  where occurrence_key = current_setting('cal.s_b') || ':2027-01-03';
  if r.status <> 'moved' or r.moved_to_starts_at <> '2027-01-05 08:00+00' or r.moved_to_ends_at <> '2027-01-05 09:15+00' then
    raise exception 'FAIL 7h: original of the rescheduled class came back wrong: %', row_to_json(r);
  end if;

  select * into r from public.calendar_range(v_ids, '2027-01-02', '2027-01-08', 'all')
  where occurrence_key = current_setting('cal.s_b') || ':2027-01-03:rescheduled';
  if r.status <> 'rescheduled' or r.local_date <> '2027-01-05'
    or r.starts_at <> '2027-01-05 08:00+00' or r.moved_from_starts_at <> '2027-01-03 03:30+00'
    or r.room <> '7B09' or r.original_room <> '7B02' or r.teacher <> 'Ms. Akter' then
    raise exception 'FAIL 7i: rescheduled class at its new time came back wrong: %', row_to_json(r);
  end if;

  -- Filter by section id: A alone, without A1's items.
  select count(*) into n from public.calendar_range(v_ids, '2027-01-02', '2027-01-08', current_setting('cal.sec_a'));
  if n <> 4 then raise exception 'FAIL 7j: filter by section A returned % rows, expected 4', n; end if;

  begin
    perform public.calendar_range(v_ids, '2027-01-02', '2027-01-08', 'banana');
    raise exception using errcode = 'TF000', message = 'FAIL 7k: a bad section filter was accepted';
  exception when invalid_parameter_value then null;
  end;
end $$;

set local request.jwt.claims to '{"sub": "f1000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
declare
  v_ids uuid[] := array[current_setting('cal.room')::uuid];
  n integer;
begin
  -- N is in B: whole-batch class, the moved B class, its new time, CT 1 (B), the batch event.
  select count(*) into n from public.calendar_range(v_ids, '2027-01-02', '2027-01-08');
  if n <> 5 then raise exception 'FAIL 7l: B member sees % rows, expected 5', n; end if;

  -- The new time shows up even when the original date is outside the range.
  select count(*) into n from public.calendar_range(v_ids, '2027-01-05', '2027-01-05')
  where status = 'rescheduled';
  if n <> 1 then raise exception 'FAIL 7m: rescheduled class missing when only its new date is in range'; end if;
end $$;

set local request.jwt.claims to '{"sub": "d1000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  -- D has no section: only whole-batch items.
  select count(*) into n from public.calendar_range(array[current_setting('cal.room')::uuid], '2027-01-02', '2027-01-08');
  if n <> 2 then raise exception 'FAIL 7n: member with no section sees % rows, expected 2', n; end if;
end $$;

-- Times follow the classroom time zone, not the session's.
set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
set local timezone to 'America/New_York';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  v_start timestamptz;
begin
  select starts_at into v_start from public.calendar_range(array[v_room], '2027-01-03', '2027-01-03', 'all')
  where slot_id = current_setting('cal.s_batch')::uuid;
  if v_start <> '2027-01-03 02:00+00' then
    raise exception 'FAIL 7o: slot time depends on the session time zone (%)', v_start;
  end if;

  update public.classrooms set timezone = 'UTC' where id = v_room;
  select starts_at into v_start from public.calendar_range(array[v_room], '2027-01-03', '2027-01-03', 'all')
  where slot_id = current_setting('cal.s_batch')::uuid;
  if v_start <> '2027-01-03 08:00+00' then
    raise exception 'FAIL 7p: slot time did not follow the classroom time zone (%)', v_start;
  end if;
  update public.classrooms set timezone = 'Asia/Dhaka' where id = v_room;
end $$;
set local timezone to 'UTC';

-- 8. Holidays cancel routine occurrences in their section scope -------------
set local request.jwt.claims to '{"sub": "e1000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  v_ids uuid[] := array[current_setting('cal.room')::uuid];
  v_got text;
  r record;
  n integer;
begin
  -- Each check: one Sunday, 'all' sections, routine rows as "<section>=<status>".
  select string_agg(coalesce(section_name, 'batch') || '=' || status, ',' order by coalesce(section_name, 'batch') collate "C")
  into v_got from public.calendar_range(v_ids, '2027-01-10', '2027-01-10', 'all') where item_type = 'routine';
  if v_got <> 'A=cancelled,A1=cancelled,A2=cancelled,B=scheduled,batch=scheduled' then
    raise exception 'FAIL 8a: section-A holiday: %', v_got;
  end if;

  select * into r from public.calendar_range(v_ids, '2027-01-10', '2027-01-10', 'all')
  where slot_id = current_setting('cal.s_a2')::uuid;
  if r.holiday_event_id is distinct from current_setting('cal.h_a')::uuid
    or r.holiday_title <> 'Section A off' or r.exception_id is not null then
    raise exception 'FAIL 8b: holiday-cancelled slot does not point at the holiday: %', row_to_json(r);
  end if;

  select string_agg(coalesce(section_name, 'batch') || '=' || status, ',' order by coalesce(section_name, 'batch') collate "C")
  into v_got from public.calendar_range(v_ids, '2027-01-17', '2027-01-17', 'all') where item_type = 'routine';
  if v_got <> 'A=cancelled,A1=cancelled,A2=cancelled,B=cancelled,batch=cancelled' then
    raise exception 'FAIL 8c: whole-batch holiday: %', v_got;
  end if;

  select string_agg(coalesce(section_name, 'batch') || '=' || status, ',' order by coalesce(section_name, 'batch') collate "C")
  into v_got from public.calendar_range(v_ids, '2027-01-24', '2027-01-24', 'all') where item_type = 'routine';
  if v_got <> 'A=scheduled,A1=scheduled,A2=scheduled,B=scheduled,batch=scheduled' then
    raise exception 'FAIL 8d: a called-off holiday still cancels classes: %', v_got;
  end if;

  select string_agg(coalesce(section_name, 'batch') || '=' || status, ',' order by coalesce(section_name, 'batch') collate "C")
  into v_got from public.calendar_range(v_ids, '2027-01-31', '2027-01-31', 'all') where item_type = 'routine';
  if v_got <> 'A=cancelled,A1=cancelled,A2=cancelled,B=cancelled,batch=cancelled' then
    raise exception 'FAIL 8e: middle day of a multi-day holiday: %', v_got;
  end if;

  select string_agg(coalesce(section_name, 'batch') || '=' || status, ',' order by coalesce(section_name, 'batch') collate "C")
  into v_got from public.calendar_range(v_ids, '2027-02-07', '2027-02-07', 'all') where item_type = 'routine';
  if v_got <> 'A=scheduled,A1=cancelled,A2=scheduled,B=scheduled,batch=scheduled' then
    raise exception 'FAIL 8f: lab-group holiday: %', v_got;
  end if;

  -- The multi-day holiday shows once, on its first day, when the range starts mid-way.
  select count(*) into n from public.calendar_range(v_ids, '2027-01-31', '2027-02-01', 'all')
  where title = 'Three-day break';
  if n <> 1 then raise exception 'FAIL 8g: a holiday that started before the range is missing'; end if;
end $$;

set local request.jwt.claims to '{"sub": "f1000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
declare
  v_got text;
begin
  -- N (B) on the section-A holiday: their classes run, and the A holiday isn't shown.
  select string_agg(coalesce(section_name, 'batch') || '=' || status || '/' || item_type, ',' order by coalesce(section_name, 'batch') collate "C")
  into v_got from public.calendar_range(array[current_setting('cal.room')::uuid], '2027-01-10', '2027-01-10');
  if v_got <> 'B=scheduled/routine,batch=scheduled/routine' then
    raise exception 'FAIL 8h: B member on section-A holiday: %', v_got;
  end if;
end $$;

-- 9. Range limits --------------------------------------------------------------
do $$
declare
  v_ids uuid[] := array[current_setting('cal.room')::uuid];
  n integer;
begin
  -- 2027-01-01 .. 2027-03-03 is 62 days.
  select count(*) into n from public.calendar_range(v_ids, '2027-01-01', '2027-03-03', 'all');
  if n = 0 then raise exception 'FAIL 9a: a 62-day range returned nothing'; end if;

  begin
    perform public.calendar_range(v_ids, '2027-01-01', '2027-03-04', 'all');
    raise exception using errcode = 'TF000', message = 'FAIL 9b: a 63-day range was accepted';
  exception when invalid_parameter_value then null;
  end;

  begin
    perform public.calendar_range(v_ids, '2027-01-08', '2027-01-02', 'all');
    raise exception using errcode = 'TF000', message = 'FAIL 9c: a range ending before it starts was accepted';
  exception when invalid_parameter_value then null;
  end;

  begin
    perform public.calendar_range(array_fill(gen_random_uuid(), array[51]), '2027-01-02', '2027-01-08');
    raise exception using errcode = 'TF000', message = 'FAIL 9d: 51 classrooms in one call were accepted';
  exception when invalid_parameter_value then null;
  end;
end $$;

-- 10. Semester dates move the classes that use them ---------------------------
-- Full-semester slots run 2027-01-01 .. 2027-04-30 (section 2). This adds one slot with
-- its own dates, then moves the semester.
set local request.jwt.claims to '{"sub": "d1000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  v_id uuid;
begin
  insert into public.routine_slots (classroom_id, course_id, weekday, start_time, end_time, effective_from, effective_to)
  values (current_setting('cal.room')::uuid, current_setting('cal.course_db')::uuid, 2, '14:00', '15:00',
          '2027-02-01', '2027-03-15') returning id into v_id;
  perform set_config('cal.s_custom', v_id::text, true);

  begin
    perform public.set_semester(current_setting('cal.room')::uuid, '2027-01-10', '2027-05-15');
    raise exception using errcode = 'TF000', message = 'FAIL 10a: a moderator moved the semester';
  exception when insufficient_privilege then null;
  end;
end $$;

set local request.jwt.claims to '{"sub": "e1000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
begin
  perform public.set_semester(current_setting('cal.room')::uuid, '2027-01-10', '2027-05-15');
  raise exception using errcode = 'TF000', message = 'FAIL 10b: a member moved the semester';
exception when insufficient_privilege then null;
end $$;

set local request.jwt.claims to '{"sub": "c1000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
begin
  perform public.set_semester(current_setting('cal.room')::uuid, '2027-01-10', '2027-05-15');
  raise exception using errcode = 'TF000', message = 'FAIL 10c: an outsider moved the semester';
exception when insufficient_privilege then null;
end $$;

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
do $$
begin
  perform public.set_semester(current_setting('cal.room')::uuid, '2027-01-10', '2027-05-15');
  raise exception using errcode = 'TF000', message = 'FAIL 10d: an anonymous caller moved the semester';
exception when insufficient_privilege then null;
end $$;
set local role authenticated;

set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  r record;
begin
  perform public.set_semester(v_room, '2027-01-10', '2027-05-15');

  select semester_start, semester_end into r from public.classrooms where id = v_room;
  if r.semester_start <> '2027-01-10' or r.semester_end <> '2027-05-15' then
    raise exception 'FAIL 10e: set_semester did not store the new dates';
  end if;

  select effective_from, effective_to into r from public.routine_slots where id = current_setting('cal.s_batch')::uuid;
  if r.effective_from <> '2027-01-10' or r.effective_to <> '2027-05-15' then
    raise exception 'FAIL 10f: a full-semester class did not move with the semester';
  end if;

  select effective_from, effective_to into r from public.routine_slots where id = current_setting('cal.s_custom')::uuid;
  if r.effective_from <> '2027-02-01' or r.effective_to <> '2027-03-15' then
    raise exception 'FAIL 10g: a class with its own dates was moved';
  end if;

  if exists (select 1 from public.routine_slots
             where classroom_id = v_room and id <> current_setting('cal.s_custom')::uuid
               and (effective_from <> '2027-01-10' or effective_to <> '2027-05-15')) then
    raise exception 'FAIL 10h: some full-semester classes were left behind';
  end if;

  begin
    perform public.set_semester(v_room, '2027-05-20', '2027-04-01');
    raise exception using errcode = 'TF000', message = 'FAIL 10i: set_semester accepted an end before the start';
  exception when check_violation then null;
  end;

  if exists (select 1 from public.routine_slots
             where id = current_setting('cal.s_batch')::uuid and effective_from <> '2027-01-10') then
    raise exception 'FAIL 10j: a failed set_semester still moved classes';
  end if;

  -- The outsider is admin of their own classroom, but that doesn't reach this one.
  if (select count(*) from public.classrooms where id = current_setting('cal.other_room')::uuid) <> 0 then
    raise exception 'FAIL 10k: admin of this classroom can see the unrelated classroom';
  end if;
end $$;

-- 11. Deletes: sections in use, member sections, whole classroom -----------
set local request.jwt.claims to '{"sub": "a1000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('cal.room')::uuid;
  v_a1 uuid := current_setting('cal.sec_a1')::uuid;
  n integer;
begin
  begin
    delete from public.sections where id = v_a1;
    raise exception using errcode = 'TF000', message = 'FAIL 11a: deleted a section that slots still use';
  exception when foreign_key_violation then null;
  end;

  delete from public.routine_slots where section_id = v_a1;
  delete from public.calendar_events where section_id = v_a1;
  delete from public.sections where id = v_a1;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 11b: could not delete an unused section'; end if;

  if (select section_id from public.classroom_members
      where classroom_id = v_room and user_id = 'e1000000-0000-4000-8000-00000000000e') is not null then
    raise exception 'FAIL 11c: deleting a section did not clear it from its members';
  end if;

  delete from public.classrooms where id = v_room;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 11d: admin could not delete the classroom'; end if;
end $$;

reset role;
do $$
begin
  if exists (select 1 from public.courses where classroom_id = current_setting('cal.room')::uuid)
    or exists (select 1 from public.sections where classroom_id = current_setting('cal.room')::uuid)
    or exists (select 1 from public.routine_slots where classroom_id = current_setting('cal.room')::uuid)
    or exists (select 1 from public.routine_exceptions where classroom_id = current_setting('cal.room')::uuid)
    or exists (select 1 from public.calendar_events where classroom_id = current_setting('cal.room')::uuid)
  then
    raise exception 'FAIL 11e: deleting the classroom left calendar rows behind';
  end if;
end $$;

rollback;

select 'All calendar RLS checks passed (changes rolled back)' as result;
