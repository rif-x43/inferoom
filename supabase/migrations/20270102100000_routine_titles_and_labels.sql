-- Classes that aren't one of the courses (a bootcamp, a workshop), and a short label on any
-- class ("Extra class").
--
-- title: the class's own name when it has no course. With a course, the course's title is used.
-- label: shown beside the class everywhere it's listed.
--
-- Safe for the released app: it reads neither column, calendar_range keeps its signature and
-- columns, and a class without a course already falls back to its title there.

alter table public.routine_slots
  alter column course_id drop not null,
  add column title text
    constraint routine_slots_title_length check (char_length(btrim(title)) between 1 and 120),
  add column label text
    constraint routine_slots_label_length check (char_length(btrim(label)) between 1 and 30),
  add constraint routine_slots_named check (course_id is not null or title is not null);

comment on column public.routine_slots.title is
  'Name of a class without a course. Ignored when course_id is set.';
comment on column public.routine_slots.label is
  'Short label such as "Extra class". calendar_range returns it as the class''s notes.';

grant insert (title, label) on table public.routine_slots to authenticated;
grant update (title, label) on table public.routine_slots to authenticated;

-- calendar_range, unchanged from 20261225100000 except that classes may have no course (left
-- joins, and their own title) and return their label as notes.
create or replace function public.calendar_range(
  p_classroom_ids uuid[],
  p_from date,
  p_to date,
  -- 'mine' (the caller's section in each classroom), 'all', or a section id
  p_section_filter text default 'mine'
)
returns table (
  -- Stable per occurrence: '<slot_id>:<date>', '<slot_id>:<date>:rescheduled' or '<event_id>'.
  occurrence_key text,
  item_type public.calendar_item_type,
  classroom_id uuid,
  timezone text,
  local_date date,
  kind public.calendar_event_kind,
  status public.calendar_occurrence_status,
  title text,
  notes text,
  course_id uuid,
  course_code text,
  course_title text,
  course_color public.course_color,
  starts_at timestamptz,
  ends_at timestamptz,
  all_day boolean,
  room text,
  -- Set when a room change applies: the room it was moved from.
  original_room text,
  teacher text,
  section_id uuid,
  section_name text,
  slot_id uuid,
  event_id uuid,
  exception_id uuid,
  exception_kind public.routine_exception_kind,
  late_minutes smallint,
  exception_note text,
  moved_to_starts_at timestamptz,
  moved_to_ends_at timestamptz,
  moved_from_starts_at timestamptz,
  holiday_event_id uuid,
  holiday_title text
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_filter_section uuid;
begin
  if p_classroom_ids is null or p_from is null or p_to is null then
    raise exception 'Classrooms and both dates are required.' using errcode = '22023';
  end if;
  if cardinality(p_classroom_ids) > 50 then
    raise exception 'Ask for at most 50 classrooms at a time.' using errcode = '22023';
  end if;
  if p_to < p_from then
    raise exception 'The range ends before it starts.' using errcode = '22023';
  end if;
  if p_to - p_from > 61 then
    raise exception 'Ask for at most 62 days at a time.' using errcode = '22023';
  end if;
  if p_section_filter is null or p_section_filter not in ('mine', 'all') then
    begin
      v_filter_section := p_section_filter::uuid;
    exception when invalid_text_representation then
      raise exception 'Section filter must be mine, all or a section id.' using errcode = '22023';
    end;
    if v_filter_section is null then
      raise exception 'Section filter must be mine, all or a section id.' using errcode = '22023';
    end if;
  end if;

  return query
  with rooms as (
    -- RLS on classrooms drops any classroom the caller isn't a member of.
    -- scope null = no section filter ('all').
    select
      c.id as room_id,
      c.timezone as tz,
      c.week_start,
      (p_from::timestamp at time zone c.timezone) as range_start,
      ((p_to + 1)::timestamp at time zone c.timezone) as range_end,
      case
        when p_section_filter = 'all' then null::uuid[]
        when p_section_filter = 'mine' then public.section_scope(me.section_id)
        else public.section_scope(v_filter_section)
      end as scope
    from public.classrooms c
    left join public.classroom_members me
      on me.classroom_id = c.id and me.user_id = (select auth.uid())
    where c.id = any (p_classroom_ids)
  ),
  days as (
    select d::date as day
    from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as d
  ),
  holidays as (
    -- All-day holidays that touch the range. Section scope is applied per slot below.
    select
      h.id as holiday_id,
      h.classroom_id as holiday_room_id,
      h.title as holiday_name,
      h.section_id as holiday_section_id,
      (h.starts_at at time zone r.tz)::date as first_day,
      (coalesce(h.ends_at, h.starts_at) at time zone r.tz)::date as last_day
    from public.calendar_events h
    join rooms r on r.room_id = h.classroom_id
    where h.kind = 'holiday'
      and h.all_day
      and h.status <> 'cancelled'
      -- events span at most 62 days (table check), which bounds this index scan
      and h.starts_at >= r.range_start - interval '62 days'
      and h.starts_at < r.range_end
  ),
  slot_days as (
    select s.*, r.tz, d.day
    from public.routine_slots s
    join rooms r on r.room_id = s.classroom_id
    join days d
      on extract(dow from d.day)::smallint = s.weekday
      and d.day between s.effective_from and s.effective_to
    where (r.scope is null or public.in_section_scope(s.section_id, r.scope))
      and public.routine_runs_on(d.day, s.effective_from, r.week_start, s.repeat_weeks, s.week_offset)
  ),
  items as (
    -- 1. Routine occurrences at their original time.
    select
      sd.id::text || ':' || sd.day::text as occurrence_key,
      'routine'::public.calendar_item_type as item_type,
      sd.classroom_id,
      sd.tz as timezone,
      sd.day as local_date,
      'class'::public.calendar_event_kind as kind,
      (case
        when x.kind = 'rescheduled' then 'moved'
        when x.kind = 'cancelled' or hol.holiday_id is not null then 'cancelled'
        else 'scheduled'
      end)::public.calendar_occurrence_status as status,
      coalesce(co.title, sd.title) as title,
      sd.label as notes,
      co.id as course_id,
      co.code as course_code,
      co.title as course_title,
      co.color as course_color,
      ((sd.day + sd.start_time) at time zone sd.tz) as starts_at,
      ((sd.day + sd.end_time) at time zone sd.tz) as ends_at,
      false as all_day,
      case when x.kind = 'room_changed' then x.new_room else sd.room end as room,
      case when x.kind = 'room_changed' then sd.room end as original_room,
      coalesce(sd.teacher, co.teacher) as teacher,
      sd.section_id,
      se.name as section_name,
      sd.id as slot_id,
      null::uuid as event_id,
      x.id as exception_id,
      x.kind as exception_kind,
      x.late_minutes,
      x.note as exception_note,
      case when x.kind = 'rescheduled' then ((x.new_date + x.new_start) at time zone sd.tz) end
        as moved_to_starts_at,
      case when x.kind = 'rescheduled' then ((x.new_date + x.new_end) at time zone sd.tz) end
        as moved_to_ends_at,
      null::timestamptz as moved_from_starts_at,
      hol.holiday_id as holiday_event_id,
      hol.holiday_name as holiday_title
    from slot_days sd
    left join public.courses co on co.id = sd.course_id
    left join public.sections se on se.id = sd.section_id
    left join public.routine_exceptions x on x.slot_id = sd.id and x.date = sd.day
    left join lateral (
      -- A holiday cancels a slot when the slot falls inside the holiday's section scope:
      -- whole-batch holidays cancel everything; an A holiday cancels A, A1 and A2 slots.
      select h.holiday_id, h.holiday_name
      from holidays h
      where h.holiday_room_id = sd.classroom_id
        and sd.day between h.first_day and h.last_day
        and public.in_section_scope(h.holiday_section_id, public.section_scope(sd.section_id))
      order by h.holiday_section_id nulls last, h.holiday_id
      limit 1
    ) hol on true

    union all

    -- 2. Rescheduled classes at their new time. Shown even when the original date is
    --    outside the range; a holiday on the new date doesn't cancel them.
    select
      s.id::text || ':' || x.date::text || ':rescheduled',
      'routine'::public.calendar_item_type,
      s.classroom_id,
      r.tz,
      x.new_date,
      'class'::public.calendar_event_kind,
      'rescheduled'::public.calendar_occurrence_status,
      coalesce(co.title, s.title),
      s.label,
      co.id,
      co.code,
      co.title,
      co.color,
      ((x.new_date + x.new_start) at time zone r.tz),
      ((x.new_date + x.new_end) at time zone r.tz),
      false,
      coalesce(x.new_room, s.room),
      case when x.new_room is not null then s.room end,
      coalesce(s.teacher, co.teacher),
      s.section_id,
      se.name,
      s.id,
      null::uuid,
      x.id,
      x.kind,
      x.late_minutes,
      x.note,
      null::timestamptz,
      null::timestamptz,
      ((x.date + s.start_time) at time zone r.tz),
      null::uuid,
      null::text
    from public.routine_exceptions x
    join rooms r on r.room_id = x.classroom_id
    join public.routine_slots s on s.id = x.slot_id
    left join public.courses co on co.id = s.course_id
    left join public.sections se on se.id = s.section_id
    where x.kind = 'rescheduled'
      and x.new_date between p_from and p_to
      and (r.scope is null or public.in_section_scope(s.section_id, r.scope))

    union all

    -- 3. Standalone events that overlap the range.
    select
      e.id::text,
      'event'::public.calendar_item_type,
      e.classroom_id,
      r.tz,
      (e.starts_at at time zone r.tz)::date,
      e.kind,
      e.status::text::public.calendar_occurrence_status,
      e.title,
      e.notes,
      co.id,
      co.code,
      co.title,
      co.color,
      e.starts_at,
      e.ends_at,
      e.all_day,
      e.location,
      null::text,
      co.teacher,
      e.section_id,
      se.name,
      null::uuid,
      e.id,
      null::uuid,
      null::public.routine_exception_kind,
      null::smallint,
      null::text,
      null::timestamptz,
      null::timestamptz,
      null::timestamptz,
      null::uuid,
      null::text
    from public.calendar_events e
    join rooms r on r.room_id = e.classroom_id
    left join public.courses co on co.id = e.course_id
    left join public.sections se on se.id = e.section_id
    where e.starts_at >= r.range_start - interval '62 days'
      and e.starts_at < r.range_end
      and (
        e.starts_at >= r.range_start
        -- all-day ends_at is the start of the last day, so >= keeps that day
        or (e.all_day and e.ends_at >= r.range_start)
        or (not e.all_day and e.ends_at > r.range_start)
      )
      and (r.scope is null or public.in_section_scope(e.section_id, r.scope))

    -- Extension point: exams and assignments get their own tables later. Add them here
    -- as another UNION ALL branch with the same columns (add 'exam' / 'assignment' to
    -- calendar_item_type), instead of copying them into calendar_events.
  )
  select i.*
  from items i
  order by i.starts_at, i.occurrence_key;
end;
$$;

revoke execute on function public.calendar_range(uuid[], date, date, text) from public, anon;
grant execute on function public.calendar_range(uuid[], date, date, text) to authenticated;
