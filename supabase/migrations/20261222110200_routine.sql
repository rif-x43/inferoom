-- Weekly routine: slots repeat on a weekday between semester bounds; exceptions change
-- one occurrence. Occurrences are expanded on read by calendar_range(), never stored.

create table public.routine_slots (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  course_id uuid not null,
  -- null = whole batch
  section_id uuid,
  -- 0 = Sunday ... 6 = Saturday, same as extract(dow)
  weekday smallint not null check (weekday between 0 and 6),
  -- Local times in the classroom's time zone.
  start_time time not null,
  end_time time not null,
  room text check (room is null or char_length(btrim(room)) between 1 and 40),
  -- Overrides the course's default teacher.
  teacher text check (teacher is null or char_length(btrim(teacher)) between 1 and 80),
  effective_from date not null,
  effective_to date not null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (classroom_id, id),
  check (end_time > start_time),
  check (effective_to >= effective_from and effective_to - effective_from <= 400),
  -- NO ACTION (checked at statement end): a course/section in use can't be deleted on its
  -- own, but deleting the whole classroom still cascades cleanly.
  foreign key (classroom_id, course_id) references public.courses (classroom_id, id),
  foreign key (classroom_id, section_id) references public.sections (classroom_id, id)
);

-- Overlaps are allowed on purpose (A1 and A2 labs run in parallel).
create index routine_slots_classroom_weekday_idx on public.routine_slots (classroom_id, weekday);
create index routine_slots_course_idx on public.routine_slots (classroom_id, course_id);
create index routine_slots_section_idx on public.routine_slots (classroom_id, section_id);

create trigger routine_slots_set_updated_at
  before update on public.routine_slots
  for each row execute function public.set_updated_at();

create type public.routine_exception_kind as enum ('cancelled', 'room_changed', 'late', 'rescheduled');

-- One exception per occurrence. Deleting the row undoes it.
create table public.routine_exceptions (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  slot_id uuid not null,
  -- The original occurrence's local date.
  date date not null,
  kind public.routine_exception_kind not null,
  new_room text check (new_room is null or char_length(btrim(new_room)) between 1 and 40),
  late_minutes smallint check (late_minutes between 1 and 180),
  new_date date,
  new_start time,
  new_end time,
  note text check (char_length(note) <= 500),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (slot_id, date),
  foreign key (classroom_id, slot_id) references public.routine_slots (classroom_id, id)
    on delete cascade,
  constraint routine_exceptions_fields_match_kind check (
    case kind
      when 'cancelled' then
        new_room is null and late_minutes is null
        and new_date is null and new_start is null and new_end is null
      when 'room_changed' then
        new_room is not null and late_minutes is null
        and new_date is null and new_start is null and new_end is null
      when 'late' then
        late_minutes is not null and new_room is null
        and new_date is null and new_start is null and new_end is null
      when 'rescheduled' then
        -- new_room is optional: a make-up class may also be in another room.
        late_minutes is null
        and new_date is not null and new_start is not null and new_end is not null
        and new_end > new_start
    end
  )
);

create index routine_exceptions_classroom_date_idx on public.routine_exceptions (classroom_id, date);
create index routine_exceptions_rescheduled_idx on public.routine_exceptions (classroom_id, new_date)
  where kind = 'rescheduled';

create trigger routine_exceptions_set_updated_at
  before update on public.routine_exceptions
  for each row execute function public.set_updated_at();

-- An exception must point at a real occurrence: right weekday, inside the slot's dates.
create function public.check_routine_exception_date()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_slot public.routine_slots;
begin
  select * into v_slot from public.routine_slots s where s.id = new.slot_id;
  if not found then
    return new; -- the foreign key reports this
  end if;
  if extract(dow from new.date)::smallint <> v_slot.weekday
    or new.date not between v_slot.effective_from and v_slot.effective_to
  then
    raise exception 'That class doesn''t run on %.', new.date using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_routine_exception_date() from public, anon, authenticated;

create trigger routine_exceptions_check_date
  before insert or update of slot_id, date on public.routine_exceptions
  for each row execute function public.check_routine_exception_date();
