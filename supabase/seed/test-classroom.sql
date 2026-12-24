-- Resets the "Test" classroom to a realistic week of demo data, for screenshots and click tests.
-- Not a migration: run it whenever the Test classroom needs a clean slate.
--
--   npm run seed:test        (supabase db query --remote -f supabase/seed/test-classroom.sql)
--
-- What it does, in one transaction (any error rolls all of it back):
-- * Deletes the classroom's courses, sections, routine, changes and calendar events, then
--   writes a CSE 2.2 semester: sections A and B, lab groups A1/A2/B1/B2, a full Sun–Thu routine,
--   this week's cancellations, room changes and late notices, 3 CTs, 2 quizzes, 2 assignments
--   and 1 holiday. Two courses have Bangla titles.
-- * Dates are relative to the day it runs (Asia/Dhaka): "this week" is the current Sun–Thu,
--   or the coming one when run on a Friday or Saturday. The semester started five weeks earlier.
-- * Upserts four demo members (fixed ids, 5eed…) with roles and sections. They are auth users
--   on an unreachable .invalid domain and banned, so nobody can sign in as them.
-- * Real members keep their membership and role; their section is restored by name.
--
-- Change c_classroom if the Test classroom is ever recreated. The name check stops it from
-- touching any other classroom.

do $$
declare
  c_classroom constant uuid := '7f8b0b46-ec22-4544-8186-5b9ebe2f2a65';
  v_tz text;
  v_today date;
  v_week date; -- Sunday of the seeded week
  v_sem_start date;
  v_sem_end date;
  v_admin uuid;
  v_cr_a constant uuid := '5eed0000-0000-4000-8000-000000000001';
  v_cr_b constant uuid := '5eed0000-0000-4000-8000-000000000004';
  v_sections jsonb;
  v_count int;
begin
  select timezone into v_tz from public.classrooms where id = c_classroom and name = 'Test';
  if not found then
    raise exception 'No classroom named "Test" with id %. Update c_classroom.', c_classroom;
  end if;

  v_today := (now() at time zone v_tz)::date;
  v_week := case
    when extract(dow from v_today) <= 4 then v_today - extract(dow from v_today)::int
    else v_today + (7 - extract(dow from v_today)::int)
  end;
  v_sem_start := v_week - 35;
  v_sem_end := v_sem_start + 125;

  select user_id into v_admin
  from public.classroom_members
  where classroom_id = c_classroom and role in ('creator', 'admin')
  order by role, joined_at
  limit 1;

  -- Demo members ---------------------------------------------------------------------------

  create temp table seed_members (
    id uuid primary key,
    email text not null,
    full_name text not null,
    bio text,
    role public.classroom_role not null,
    section text not null,
    student_id text
  ) on commit drop;

  insert into seed_members values
    (v_cr_a, 'seed-nafisa@inferoom.invalid', 'Nafisa Rahman',
      'CR, Section A. Ping me for routine changes.', 'moderator', 'A1', '20220104011'),
    ('5eed0000-0000-4000-8000-000000000002', 'seed-tanvir@inferoom.invalid', 'Tanvir Ahmed',
      'Mostly found in Lab 3.', 'member', 'A2', '20220104037'),
    ('5eed0000-0000-4000-8000-000000000003', 'seed-sadia@inferoom.invalid', 'সাদিয়া ইসলাম',
      'Banglish e likhi, Bangla te bhabi.', 'member', 'B1', '20220104078'),
    (v_cr_b, 'seed-rakib@inferoom.invalid', 'Rakib Hasan',
      null, 'moderator', 'B2', null);

  -- Token columns must be '' rather than NULL, or GoTrue fails to load these users.
  insert into auth.users (
    instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, banned_until,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  select
    '00000000-0000-0000-0000-000000000000', s.id, 'authenticated', 'authenticated', s.email,
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object('full_name', s.full_name),
    now(), now(), '2999-12-31 00:00:00+00',
    '', '', '', ''
  from seed_members s
  on conflict (id) do nothing;

  -- handle_new_user() made the profiles; this keeps them current on re-runs.
  update public.profiles p
  set full_name = s.full_name, bio = s.bio
  from seed_members s
  where p.id = s.id;

  delete from public.profile_private
  where user_id in (select id from seed_members where student_id is null);
  insert into public.profile_private (user_id, student_id)
  select id, student_id from seed_members where student_id is not null
  on conflict (user_id) do update set student_id = excluded.student_id;

  -- Clear the classroom ------------------------------------------------------------------------

  -- Real members' sections, by name, to restore after the sections are recreated.
  select coalesce(jsonb_object_agg(m.user_id, s.name), '{}'::jsonb) into v_sections
  from public.classroom_members m
  join public.sections s on s.id = m.section_id
  where m.classroom_id = c_classroom
    and m.user_id not in (select id from seed_members);

  delete from public.calendar_events where classroom_id = c_classroom;
  delete from public.routine_slots where classroom_id = c_classroom; -- changes cascade
  delete from public.courses where classroom_id = c_classroom;
  delete from public.sections where classroom_id = c_classroom;

  update public.classrooms
  set week_start = 0,
      working_days = '{0,1,2,3,4}',
      semester_start = v_sem_start,
      semester_end = v_sem_end,
      description = 'Demo classroom (seeded). Reset with npm run seed:test.'
  where id = c_classroom;

  -- Sections and courses -----------------------------------------------------------------------

  insert into public.sections (classroom_id, name) values (c_classroom, 'A'), (c_classroom, 'B');
  insert into public.sections (classroom_id, name, parent_id)
  select c_classroom, v.name, p.id
  from (values ('A1', 'A'), ('A2', 'A'), ('B1', 'B'), ('B2', 'B')) v(name, parent)
  join public.sections p on p.classroom_id = c_classroom and p.name = v.parent;

  -- One colour per hue (see courseSlot in src/features/routine/model.ts).
  insert into public.courses (classroom_id, code, title, teacher, color, created_by) values
    (c_classroom, 'CSE2201', 'Algorithms', 'Dr. Kamrul Hasan', 'indigo', v_admin),
    (c_classroom, 'CSE2202', 'Algorithms Lab', 'Farhana Akter', 'violet', v_admin),
    (c_classroom, 'CSE2205', 'Digital Electronics', 'Dr. Mahbub Alam', 'teal', v_admin),
    (c_classroom, 'CSE2206', 'Digital Electronics Lab', 'Sumaiya Khan', 'emerald', v_admin),
    (c_classroom, 'CSE2207', 'Database Systems', 'Rashed Chowdhury', 'sky', v_admin),
    (c_classroom, 'MATH2201', 'পরিসংখ্যান ও সম্ভাবনা', 'Prof. Abdul Matin', 'orange', v_admin),
    (c_classroom, 'HUM2201', 'বাংলাদেশের ইতিহাস ও সংস্কৃতি', 'নুসরাত জাহান', 'fuchsia', v_admin);

  -- Routine: 50-minute periods from 8:00 (break 10:30–10:50), labs 2.5 h. Weekday 0 = Sunday.
  -- No section, lab room or teacher is double-booked.
  insert into public.routine_slots (
    classroom_id, course_id, section_id, weekday, start_time, end_time, room,
    effective_from, effective_to, created_by
  )
  select c_classroom, co.id, se.id, v.weekday, v.starts::time, v.ends::time, v.room,
    v_sem_start, v_sem_end, v_admin
  from (values
    -- Section A
    ('A', 'CSE2201', 0, '08:00', '08:50', '7A04'),
    ('A', 'CSE2205', 0, '08:50', '09:40', '7A04'),
    ('A', 'MATH2201', 0, '09:40', '10:30', '7A04'),
    ('A', 'CSE2207', 1, '08:00', '08:50', '7A04'),
    ('A', 'CSE2201', 1, '08:50', '09:40', '7A04'),
    ('A', 'HUM2201', 1, '10:50', '11:40', 'Gallery 1'),
    ('A', 'MATH2201', 1, '11:40', '12:30', '7A04'),
    ('A', 'CSE2205', 2, '08:50', '09:40', '7A04'),
    ('A', 'CSE2207', 2, '09:40', '10:30', '7A04'),
    ('A', 'CSE2201', 3, '08:00', '08:50', '7A04'),
    ('A', 'MATH2201', 3, '08:50', '09:40', '7A04'),
    ('A', 'CSE2205', 3, '10:50', '11:40', '7A04'),
    ('A', 'CSE2207', 4, '08:00', '08:50', '7A04'),
    ('A', 'HUM2201', 4, '10:50', '11:40', 'Gallery 1'),
    ('A1', 'CSE2202', 0, '14:00', '16:30', 'Lab 3'),
    ('A2', 'CSE2206', 0, '14:00', '16:30', 'Lab 5'),
    ('A1', 'CSE2206', 2, '14:00', '16:30', 'Lab 5'),
    ('A2', 'CSE2202', 2, '14:00', '16:30', 'Lab 3'),
    -- Section B
    ('B', 'CSE2205', 0, '10:50', '11:40', '7B02'),
    ('B', 'CSE2201', 0, '11:40', '12:30', '7B02'),
    ('B', 'CSE2207', 0, '12:30', '13:20', '7B02'),
    ('B', 'MATH2201', 1, '10:50', '11:40', '7B02'),
    ('B', 'CSE2207', 1, '11:40', '12:30', '7B02'),
    ('B', 'CSE2201', 2, '08:00', '08:50', '7B02'),
    ('B', 'HUM2201', 2, '08:50', '09:40', 'Gallery 1'),
    ('B', 'MATH2201', 2, '09:40', '10:30', '7B02'),
    ('B', 'CSE2205', 2, '10:50', '11:40', '7B02'),
    ('B', 'CSE2201', 3, '10:50', '11:40', '7B02'),
    ('B', 'CSE2205', 3, '11:40', '12:30', '7B02'),
    ('B', 'MATH2201', 4, '08:00', '08:50', '7B02'),
    ('B', 'CSE2207', 4, '08:50', '09:40', '7B02'),
    ('B', 'HUM2201', 4, '09:40', '10:30', 'Gallery 1'),
    ('B1', 'CSE2202', 1, '08:00', '10:30', 'Lab 3'),
    ('B2', 'CSE2206', 1, '08:00', '10:30', 'Lab 5'),
    ('B1', 'CSE2206', 3, '08:00', '10:30', 'Lab 5'),
    ('B2', 'CSE2202', 3, '08:00', '10:30', 'Lab 3')
  ) v(section, code, weekday, starts, ends, room)
  join public.courses co on co.classroom_id = c_classroom and co.code = v.code
  join public.sections se on se.classroom_id = c_classroom and se.name = v.section;
  get diagnostics v_count = row_count;
  if v_count <> 36 then
    raise exception 'Expected 36 routine classes, wrote %.', v_count;
  end if;

  -- This week's changes, posted by each section's CR. Day 0 = Sunday of the seeded week.
  insert into public.routine_exceptions (
    classroom_id, slot_id, date, kind, new_room, late_minutes, note, created_by
  )
  select c_classroom, sl.id, v_week + v.day, v.kind::public.routine_exception_kind,
    v.new_room, v.late, v.note,
    case when v.section like 'A%' then v_cr_a else v_cr_b end
  from (values
    ('A', 'CSE2205', 0, '08:50', 'cancelled', null::text, null::smallint, 'Sir is on leave today.'),
    ('B', 'CSE2207', 1, '11:40', 'room_changed', '7C03', null, 'Projector in 7B02 is broken.'),
    ('A', 'CSE2207', 2, '09:40', 'late', null, 15, 'Sir is stuck in traffic.'),
    ('B', 'CSE2201', 3, '10:50', 'room_changed', 'Gallery 2', null, null),
    ('A', 'MATH2201', 3, '08:50', 'late', null, 10, null),
    ('A', 'HUM2201', 4, '10:50', 'cancelled', null, null, 'ম্যাডাম আজ আসবেন না।')
  ) v(section, code, day, starts, kind, new_room, late, note)
  join public.courses co on co.classroom_id = c_classroom and co.code = v.code
  join public.sections se on se.classroom_id = c_classroom and se.name = v.section
  join public.routine_slots sl
    on sl.classroom_id = c_classroom and sl.course_id = co.id and sl.section_id = se.id
    and sl.weekday = v.day and sl.start_time = v.starts::time;
  get diagnostics v_count = row_count;
  if v_count <> 6 then
    raise exception 'Expected 6 class changes, wrote %.', v_count;
  end if;

  -- Exams sit inside their own course's class period, so they attach to that class.
  -- Deadlines are timed at 23:59; the holiday is all-day (local midnight to local midnight).
  insert into public.calendar_events (
    classroom_id, kind, title, notes, course_id, section_id, starts_at, ends_at, all_day,
    location, created_by
  )
  select c_classroom, v.kind::public.calendar_event_kind, v.title, v.notes, co.id, se.id,
    ((v_week + v.day) + v.starts::time) at time zone v_tz,
    ((v_week + v.day) + v.ends::time) at time zone v_tz,
    v.all_day, v.location, v_admin
  from (values
    ('exam', 'CT 3', 'CSE2207', 'A', 4, '08:00', '08:30', false, '7A04',
      'Syllabus: normalization, 1NF to BCNF.'),
    ('exam', 'CT 2', 'CSE2201', 'B', 7, '11:40', '12:10', false, '7B02',
      'Syllabus: greedy algorithms and Huffman coding.'),
    ('exam', 'CT 2', 'MATH2201', 'A', 10, '08:50', '09:20', false, '7A04',
      'অধ্যায় ৩–৪: probability distributions.'),
    ('exam', 'Quiz 1', 'CSE2205', 'B', 9, '10:50', '11:10', false, '7B02',
      'Logic families, 10 MCQs.'),
    ('exam', 'Lab quiz', 'CSE2202', 'A1', 7, '14:00', '14:30', false, 'Lab 3', null),
    ('deadline', 'Assignment 2', 'CSE2207', null, 8, '23:59', '23:59', false, null,
      'ER diagram for the library system. Submit on Google Classroom.'),
    ('deadline', 'Assignment 1', 'HUM2201', null, 4, '23:59', '23:59', false, null,
      'রচনা: ভাষা আন্দোলন, 800 words. Hand in a printed copy.'),
    ('holiday', 'University holiday', null, null, 11, '00:00', '00:00', true, null,
      'Campus closed. No classes.')
  ) v(kind, title, code, section, day, starts, ends, all_day, location, notes)
  left join public.courses co on co.classroom_id = c_classroom and co.code = v.code
  left join public.sections se on se.classroom_id = c_classroom and se.name = v.section;

  -- Memberships ----------------------------------------------------------------------------------

  insert into public.classroom_members (classroom_id, user_id, role, joined_at, section_id)
  select c_classroom, s.id, s.role, v_sem_start::timestamptz, se.id
  from seed_members s
  join public.sections se on se.classroom_id = c_classroom and se.name = s.section
  on conflict (classroom_id, user_id)
  do update set role = excluded.role, section_id = excluded.section_id;

  update public.classroom_members m
  set section_id = se.id
  from public.sections se
  where m.classroom_id = c_classroom
    and se.classroom_id = c_classroom
    and se.name = v_sections ->> m.user_id::text;

  raise notice 'Seeded Test: week of %, semester % to %.', v_week, v_sem_start, v_sem_end;
end;
$$;
