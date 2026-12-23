-- Every-other-week classes (20261225100000_routine_alternate_weeks).
--
-- Paste into the Supabase SQL editor after pushing the migration, and run. Same approach as
-- rls_calendar.sql: impersonates users with `set local role` + `request.jwt.claims`, stops at
-- the first "FAIL n: ..." error, and rolls everything back (nothing is saved).
--
-- Users: A = admin, D = moderator, M = member in lab group A1, N = member in A2,
--        O = outsider (signed in, not a member).
-- Dates: semester 2027-01-03 (a Sunday) .. 2027-02-27. Week starts Sunday.
-- The A1 lab runs weeks 1, 3, 5 (offset 0) and the A2 lab weeks 2, 4, 6 (offset 1).

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a2000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'alt-admin@example.test', '{"full_name": "Alt Admin"}', '{}', now(), now()),
  ('d2000000-0000-4000-8000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'alt-mod@example.test', '{"full_name": "Alt Mod"}', '{}', now(), now()),
  ('e2000000-0000-4000-8000-00000000000e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'alt-a1@example.test', '{"full_name": "Alt A1"}', '{}', now(), now()),
  ('f2000000-0000-4000-8000-00000000000f', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'alt-a2@example.test', '{"full_name": "Alt A2"}', '{}', now(), now()),
  ('c2000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'alt-outsider@example.test', '{"full_name": "Alt Outsider"}', '{}', now(), now());

set local role authenticated;

-- 0. Setup ----------------------------------------------------------------------
set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
  v_a uuid;
  v_id uuid;
begin
  v_room := public.create_classroom('Alternate Weeks Test', 'temporary');
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('alt.room', v_room::text, true);
  perform set_config('alt.code', v_code, true);
  perform public.set_semester(v_room, '2027-01-03', '2027-02-27');
  insert into public.sections (classroom_id, name) values (v_room, 'A') returning id into v_a;
  insert into public.sections (classroom_id, name, parent_id) values (v_room, 'A1', v_a) returning id into v_id;
  perform set_config('alt.a1', v_id::text, true);
  insert into public.sections (classroom_id, name, parent_id) values (v_room, 'A2', v_a) returning id into v_id;
  perform set_config('alt.a2', v_id::text, true);
  insert into public.courses (classroom_id, code, title) values (v_room, 'CSE 2202', 'Numerical Methods Lab')
    returning id into v_id;
  perform set_config('alt.course', v_id::text, true);
end $$;

set local request.jwt.claims to '{"sub": "d2000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
select public.join_classroom(current_setting('alt.code'));
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('alt.code'));
select public.set_my_section(current_setting('alt.room')::uuid, current_setting('alt.a1')::uuid);
set local request.jwt.claims to '{"sub": "f2000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
select public.join_classroom(current_setting('alt.code'));
select public.set_my_section(current_setting('alt.room')::uuid, current_setting('alt.a2')::uuid);

set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  update public.classroom_members set role = 'moderator'
  where classroom_id = current_setting('alt.room')::uuid and user_id = 'd2000000-0000-4000-8000-00000000000d';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL 0: admin could not promote the moderator'; end if;
end $$;

-- 1. Defaults and constraints (as the moderator) --------------------------------
set local request.jwt.claims to '{"sub": "d2000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
declare
  v_room uuid := current_setting('alt.room')::uuid;
  v_course uuid := current_setting('alt.course')::uuid;
  v_a1 uuid := current_setting('alt.a1')::uuid;
  v_id uuid;
  v_repeat smallint;
  v_offset smallint;
begin
  insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, effective_from, effective_to)
  values (v_room, v_course, v_a1, 1, '08:00', '08:50', '2027-01-03', '2027-02-27')
  returning id, repeat_weeks, week_offset into v_id, v_repeat, v_offset;
  if v_repeat <> 1 or v_offset <> 0 then
    raise exception 'FAIL 1a: a new class does not default to every week';
  end if;
  delete from public.routine_slots where id = v_id;

  begin
    insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, effective_from, effective_to, repeat_weeks)
    values (v_room, v_course, v_a1, 0, '13:00', '15:30', '2027-01-03', '2027-02-27', 3);
    raise exception using errcode = 'TF000', message = 'FAIL 1b: repeat_weeks 3 was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, effective_from, effective_to, week_offset)
    values (v_room, v_course, v_a1, 0, '13:00', '15:30', '2027-01-03', '2027-02-27', 1);
    raise exception using errcode = 'TF000', message = 'FAIL 1c: an offset on a weekly class was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, effective_from, effective_to, repeat_weeks, week_offset)
    values (v_room, v_course, v_a1, 0, '13:00', '15:30', '2027-01-03', '2027-02-27', 2, 2);
    raise exception using errcode = 'TF000', message = 'FAIL 1d: week_offset 2 of a 2-week cycle was accepted';
  exception when check_violation then null;
  end;
end $$;

-- 2. Moderator adds the alternating pair; a member can't ----------------------------
do $$
declare
  v_id uuid;
begin
  insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, effective_from, effective_to, repeat_weeks, week_offset)
  values (current_setting('alt.room')::uuid, current_setting('alt.course')::uuid, current_setting('alt.a1')::uuid,
    0, '13:00', '15:30', '2027-01-03', '2027-02-27', 2, 0)
  returning id into v_id;
  perform set_config('alt.slot_a1', v_id::text, true);
  insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, effective_from, effective_to, repeat_weeks, week_offset)
  values (current_setting('alt.room')::uuid, current_setting('alt.course')::uuid, current_setting('alt.a2')::uuid,
    0, '13:00', '15:30', '2027-01-03', '2027-02-27', 2, 1)
  returning id into v_id;
  perform set_config('alt.slot_a2', v_id::text, true);
end $$;

set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  begin
    insert into public.routine_slots (classroom_id, course_id, section_id, weekday, start_time, end_time, effective_from, effective_to, repeat_weeks)
    values (current_setting('alt.room')::uuid, current_setting('alt.course')::uuid, current_setting('alt.a1')::uuid,
      2, '13:00', '15:30', '2027-01-03', '2027-02-27', 2);
    raise exception using errcode = 'TF000', message = 'FAIL 2a: a member added a class';
  exception when insufficient_privilege then null;
  end;
  update public.routine_slots set week_offset = 1 where id = current_setting('alt.slot_a1')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL 2b: a member changed which week a class runs'; end if;
end $$;

-- 3. calendar_range shows each lab group only its own weeks ----------------------
-- M (A1): weeks 1 and 3 = 3 and 17 Jan. N (A2): weeks 2 and 4 = 10 and 24 Jan.
do $$
declare
  v_days text;
begin
  select string_agg(local_date::text, ',' order by local_date) into v_days
  from public.calendar_range(array[current_setting('alt.room')::uuid], '2027-01-03', '2027-01-30')
  where item_type = 'routine';
  if v_days is distinct from '2027-01-03,2027-01-17' then
    raise exception 'FAIL 3a: A1 member saw the lab on % (expected 3 and 17 Jan)', v_days;
  end if;
end $$;

set local request.jwt.claims to '{"sub": "f2000000-0000-4000-8000-00000000000f", "role": "authenticated"}';
do $$
declare
  v_days text;
begin
  select string_agg(local_date::text, ',' order by local_date) into v_days
  from public.calendar_range(array[current_setting('alt.room')::uuid], '2027-01-03', '2027-01-30')
  where item_type = 'routine';
  if v_days is distinct from '2027-01-10,2027-01-24' then
    raise exception 'FAIL 3b: A2 member saw the lab on % (expected 10 and 24 Jan)', v_days;
  end if;
end $$;

set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_days text;
begin
  select string_agg(local_date::text || ':' || section_name, ',' order by local_date) into v_days
  from public.calendar_range(array[current_setting('alt.room')::uuid], '2027-01-03', '2027-01-30', 'all')
  where item_type = 'routine';
  if v_days is distinct from '2027-01-03:A1,2027-01-10:A2,2027-01-17:A1,2027-01-24:A2' then
    raise exception 'FAIL 3c: all sections showed % (expected A1 and A2 taking turns)', v_days;
  end if;
end $$;

-- 4. Changes only on weeks the class runs ------------------------------------------
set local request.jwt.claims to '{"sub": "d2000000-0000-4000-8000-00000000000d", "role": "authenticated"}';
do $$
begin
  begin
    insert into public.routine_exceptions (classroom_id, slot_id, date, kind)
    values (current_setting('alt.room')::uuid, current_setting('alt.slot_a1')::uuid, '2027-01-10', 'cancelled');
    raise exception using errcode = 'TF000', message = 'FAIL 4a: A1 lab cancelled on a week it does not run';
  exception when raise_exception then null;
  end;
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind)
  values (current_setting('alt.room')::uuid, current_setting('alt.slot_a1')::uuid, '2027-01-17', 'cancelled');
  delete from public.routine_exceptions where slot_id = current_setting('alt.slot_a1')::uuid;
end $$;

-- 5. Moving the semester keeps the pair in step ---------------------------------------
-- Start moves to 10 Jan: A1 now runs 10 and 24 Jan, A2 17 and 31 Jan.
set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
select public.set_semester(current_setting('alt.room')::uuid, '2027-01-10', '2027-02-27');
do $$
declare
  v_days text;
begin
  select string_agg(local_date::text || ':' || section_name, ',' order by local_date) into v_days
  from public.calendar_range(array[current_setting('alt.room')::uuid], '2027-01-03', '2027-02-06', 'all')
  where item_type = 'routine';
  if v_days is distinct from '2027-01-10:A1,2027-01-17:A2,2027-01-24:A1,2027-01-31:A2' then
    raise exception 'FAIL 5a: after moving the semester the labs ran on %', v_days;
  end if;
end $$;

-- 6. Outsider and anonymous -------------------------------------------------------------
set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  n integer;
begin
  select count(*) into n
  from public.calendar_range(array[current_setting('alt.room')::uuid], '2027-01-03', '2027-02-27', 'all');
  if n <> 0 then raise exception 'FAIL 6a: an outsider saw % calendar rows', n; end if;
  select count(*) into n from public.routine_slots where classroom_id = current_setting('alt.room')::uuid;
  if n <> 0 then raise exception 'FAIL 6b: an outsider saw % classes', n; end if;
end $$;

reset role;
do $$
begin
  if has_function_privilege('anon', 'public.routine_runs_on(date, date, smallint, smallint, smallint)', 'execute') then
    raise exception 'FAIL 6c: anon can execute routine_runs_on';
  end if;
  if not has_function_privilege('authenticated', 'public.routine_runs_on(date, date, smallint, smallint, smallint)', 'execute') then
    raise exception 'FAIL 6d: authenticated cannot execute routine_runs_on';
  end if;
end $$;

select 'PASS: every-other-week classes (all checks)' as result;

rollback;
