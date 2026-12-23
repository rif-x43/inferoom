-- Calendar Realtime checks: change notifications and who may receive them.
--
-- Paste into the Supabase SQL editor and run. Same approach as rls_calendar.sql:
-- impersonates users, stops at the first "FAIL n: ..." error, and rolls everything back.
--
-- realtime.topic() reads the `realtime.topic` setting, which the Realtime server sets to
-- the channel topic when it checks whether a user may join; the checks below set it the
-- same way.
--
-- Users: A = admin, M = member, O = outsider (admin of an unrelated classroom).

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
values
  ('a2000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rt-admin@example.test', '{"full_name": "RT Admin"}', '{}', now(), now()),
  ('e2000000-0000-4000-8000-00000000000e', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rt-member@example.test', '{"full_name": "RT Member"}', '{}', now(), now()),
  ('c2000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rt-outsider@example.test', '{"full_name": "RT Outsider"}', '{}', now(), now());

-- Realtime stores messages in daily partitions that the Realtime service creates once a
-- client connects. On a project that has never used Realtime they don't exist yet and
-- every message is dropped, so check that first instead of failing confusingly later.
do $$
begin
  begin
    insert into realtime.messages (payload, event, topic, private, extension)
    values ('{}', 'changed', 'calendar:setup-check', true, 'broadcast');
    raise exception using errcode = 'TF001', message = 'undo';
  exception
    when sqlstate 'TF001' then null;
    when sqlstate '23514' then
      raise exception using errcode = 'TF000', message =
        'SETUP: Realtime has no message partition for today yet. Open a calendar in the app '
        '(any Realtime connection works), wait a few seconds, then run this again.';
  end;
end $$;

set local role authenticated;

-- 0. Setup -------------------------------------------------------------------
set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
begin
  v_room := public.create_classroom('Realtime Test Batch', 'temporary');
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('rt.room', v_room::text, true);
  perform set_config('rt.code', v_code, true);
  perform set_config('rt.topic', 'calendar:' || v_room::text, true);
end $$;

set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select public.join_classroom(current_setting('rt.code'));

set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
begin
  perform set_config('rt.other_topic', 'calendar:' || public.create_classroom('Other Room', 'temporary')::text, true);
end $$;

-- 1. Writes to the routine and the calendar send one small message each ---------
set local request.jwt.claims to '{"sub": "a2000000-0000-4000-8000-00000000000a", "role": "authenticated"}';
select set_config('realtime.topic', current_setting('rt.topic'), true);
do $$
declare
  v_room uuid := current_setting('rt.room')::uuid;
  v_course uuid;
  v_slot uuid;
  v_event uuid;
  n integer;
  v_payload jsonb;
begin
  insert into public.courses (classroom_id, code, title) values (v_room, 'RT101', 'Realtime') returning id into v_course;
  insert into public.routine_slots (classroom_id, course_id, weekday, start_time, end_time, effective_from, effective_to)
  values (v_room, v_course, 0, '08:00', '09:00', '2027-01-01', '2027-04-30') returning id into v_slot;
  insert into public.routine_exceptions (classroom_id, slot_id, date, kind, late_minutes)
  values (v_room, v_slot, '2027-01-03', 'late', 10);
  insert into public.calendar_events (classroom_id, kind, title, starts_at)
  values (v_room, 'event', 'Picnic', '2027-01-08 10:00+06') returning id into v_event;
  update public.calendar_events set title = 'Batch picnic' where id = v_event;
  delete from public.calendar_events where id = v_event;

  select count(*) into n from realtime.messages where topic = current_setting('rt.topic');
  if n <> 5 then raise exception 'FAIL 1a: expected 5 change messages, got %', n; end if;

  select payload into v_payload from realtime.messages
  where topic = current_setting('rt.topic') and payload ->> 'table' = 'calendar_events' and payload ->> 'op' = 'delete';
  if v_payload is null then raise exception 'FAIL 1b: deleting an event sent no message'; end if;
  -- {table, op, id} and nothing else: members may learn which row changed, not its contents.
  if v_payload - 'table' - 'op' - 'id' <> '{}'::jsonb then
    raise exception 'FAIL 1c: change messages carry row data: %', v_payload;
  end if;
  if v_payload ->> 'id' is distinct from v_event::text then
    raise exception 'FAIL 1e: the delete message should name the deleted event: %', v_payload;
  end if;
  if exists (select 1 from realtime.messages where topic = current_setting('rt.topic') and (event <> 'changed' or not private)) then
    raise exception 'FAIL 1d: change messages must be private "changed" broadcasts';
  end if;
end $$;

-- 2. Members can receive on their classroom's topic --------------------------
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select set_config('realtime.topic', current_setting('rt.topic'), true);
do $$
begin
  if not exists (select 1 from realtime.messages where topic = current_setting('rt.topic')) then
    raise exception 'FAIL 2a: a member cannot receive their classroom''s calendar changes';
  end if;
end $$;

-- 3. Members can't broadcast on it -------------------------------------------
do $$
begin
  begin
    insert into realtime.messages (topic, extension, event, payload, private)
    values (current_setting('rt.topic'), 'broadcast', 'changed', '{}', true);
    raise exception using errcode = 'TF000', message = 'FAIL 3a: a member could broadcast on the calendar topic';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 4. Outsiders can't receive another classroom's changes ----------------------
set local request.jwt.claims to '{"sub": "c2000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
select set_config('realtime.topic', current_setting('rt.topic'), true);
do $$
begin
  if exists (select 1 from realtime.messages where topic = current_setting('rt.topic')) then
    raise exception 'FAIL 4a: an outsider can receive another classroom''s calendar changes';
  end if;
end $$;

-- 5. Members of one classroom can't join another classroom's topic ------------
set local request.jwt.claims to '{"sub": "e2000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
select set_config('realtime.topic', current_setting('rt.other_topic'), true);
do $$
begin
  if public.can_receive_calendar_topic(current_setting('rt.other_topic')) then
    raise exception 'FAIL 5a: a member may join an unrelated classroom''s topic';
  end if;
  if public.can_receive_calendar_topic('calendar:not-a-uuid') then
    raise exception 'FAIL 5b: a malformed topic was accepted';
  end if;
end $$;

-- 6. Anonymous users get nothing ---------------------------------------------
set local role anon;
set local request.jwt.claims to '{"role": "anon"}';
select set_config('realtime.topic', current_setting('rt.topic'), true);
do $$
begin
  if exists (select 1 from realtime.messages where topic = current_setting('rt.topic')) then
    raise exception 'FAIL 6a: an anonymous user can receive calendar changes';
  end if;
end $$;

rollback;

select 'All calendar Realtime checks passed (changes rolled back)' as result;
