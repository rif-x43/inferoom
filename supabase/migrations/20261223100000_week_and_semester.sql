-- AUST weeks start on Sunday and classes run Sunday to Thursday. Classrooms also get
-- stored semester dates that new routine classes default to.
-- Touches a Phase 0 table (classrooms): changes one default, adds three columns, and
-- lets admins update them through the existing "Admins can update classroom settings"
-- policy. No existing column, policy or RPC changes.

alter table public.classrooms alter column week_start set default 0;
update public.classrooms set week_start = 0;

-- A non-empty set of weekdays (0 = Sunday ... 6 = Saturday) with no repeats.
create function public.is_weekday_set(p_days smallint[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_days is not null
    and cardinality(p_days) between 1 and 7
    and p_days <@ '{0,1,2,3,4,5,6}'::smallint[]
    and cardinality(p_days) = (select count(distinct d) from unnest(p_days) as d);
$$;

-- CHECK constraints run as the writing user, so authenticated needs execute.
revoke execute on function public.is_weekday_set(smallint[]) from public, anon;
grant execute on function public.is_weekday_set(smallint[]) to authenticated;

alter table public.classrooms
  add column working_days smallint[] not null default '{0,1,2,3,4}'
    constraint classrooms_working_days_valid check (public.is_weekday_set(working_days)),
  add column semester_start date,
  add column semester_end date,
  -- Both or neither, in order, and no longer than a routine slot may run.
  add constraint classrooms_semester_valid check (
    (semester_start is null and semester_end is null)
    or (
      semester_start is not null and semester_end is not null
      and semester_end >= semester_start and semester_end - semester_start <= 400
    )
  );

comment on column public.classrooms.working_days is
  'Days classes normally run (0 = Sunday ... 6 = Saturday). Views hide the others unless something is on.';
comment on column public.classrooms.semester_start is
  'First day of the semester. New routine classes default to it; set_semester() moves the classes that use it.';
comment on column public.classrooms.semester_end is
  'Last day of the semester. See semester_start.';

grant update (working_days, semester_start, semester_end) on table public.classrooms to authenticated;

-- Existing routines: the semester is the span of their classes, as the app showed it.
update public.classrooms c
set semester_start = r.first_day, semester_end = r.last_day
from (
  select classroom_id, min(effective_from) as first_day, max(effective_to) as last_day
  from public.routine_slots
  group by classroom_id
) r
where r.classroom_id = c.id and r.last_day - r.first_day <= 400;

-- Changes the semester and moves every class that ran to the old first or last day.
-- Classes with their own dates keep them. Runs as the caller, so the classrooms policy
-- limits it to admins, and it all happens in one transaction.
create function public.set_semester(p_classroom_id uuid, p_start date, p_end date)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old_start date;
  v_old_end date;
begin
  -- FOR UPDATE also applies the update policy, so only admins find the row.
  select semester_start, semester_end into v_old_start, v_old_end
  from public.classrooms
  where id = p_classroom_id
  for update;
  if not found then
    raise exception 'Only admins can change the semester dates.' using errcode = '42501';
  end if;

  update public.classrooms
  set semester_start = p_start, semester_end = p_end
  where id = p_classroom_id;

  if v_old_start is not null and p_start is not null then
    -- One statement, so each row is checked once with both dates already moved.
    update public.routine_slots s
    set effective_from = case when s.effective_from = v_old_start then p_start else s.effective_from end,
        effective_to = case when s.effective_to = v_old_end then p_end else s.effective_to end
    where s.classroom_id = p_classroom_id
      and (s.effective_from = v_old_start or s.effective_to = v_old_end);
  end if;
end;
$$;

revoke execute on function public.set_semester(uuid, date, date) from public, anon;
grant execute on function public.set_semester(uuid, date, date) to authenticated;
