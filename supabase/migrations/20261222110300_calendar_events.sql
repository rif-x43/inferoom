-- Standalone calendar items. Exams and assignments get their own tables later and are
-- merged in calendar_range(); they are not copied here.

create type public.calendar_event_kind as enum ('class', 'exam', 'deadline', 'event', 'holiday');
create type public.calendar_event_status as enum ('scheduled', 'tentative', 'cancelled');

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  kind public.calendar_event_kind not null default 'event',
  title text not null check (char_length(btrim(title)) between 1 and 120),
  notes text check (char_length(notes) <= 2000),
  course_id uuid,
  -- null = whole batch
  section_id uuid,
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  location text check (location is null or char_length(btrim(location)) between 1 and 120),
  status public.calendar_event_status not null default 'scheduled',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at),
  -- Keeps range queries bounded (see calendar_range).
  check (ends_at is null or ends_at - starts_at <= interval '62 days'),
  foreign key (classroom_id, course_id) references public.courses (classroom_id, id)
    on delete set null (course_id),
  -- NO ACTION: a section-specific event must not silently become whole-batch.
  foreign key (classroom_id, section_id) references public.sections (classroom_id, id)
);

comment on column public.calendar_events.all_day is
  'All-day items cover the local dates (classroom time zone) from starts_at to ends_at, inclusive. '
  'Store starts_at and ends_at as local midnight of the first and last day.';

create index calendar_events_classroom_starts_idx on public.calendar_events (classroom_id, starts_at);
create index calendar_events_holidays_idx on public.calendar_events (classroom_id, starts_at)
  where kind = 'holiday' and all_day and status <> 'cancelled';
create index calendar_events_course_idx on public.calendar_events (classroom_id, course_id);
create index calendar_events_section_idx on public.calendar_events (classroom_id, section_id);

create trigger calendar_events_set_updated_at
  before update on public.calendar_events
  for each row execute function public.set_updated_at();
