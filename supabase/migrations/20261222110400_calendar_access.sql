-- Section scoping helpers, member section picking, and RLS for the calendar tables.

-- The sections an item can target and still apply to someone in p_section_id:
-- the section itself and its parent. A1 -> {A1, A}; A -> {A}; no section -> {}.
create function public.section_scope(p_section_id uuid)
returns uuid[]
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (select array_remove(array[s.id, s.parent_id], null) from public.sections s where s.id = p_section_id),
    '{}'::uuid[]
  );
$$;

-- The one scoping rule, used for both "what does this viewer see" and "which slots
-- does this holiday cancel": whole-batch items (null) always apply; otherwise the
-- item's section must be in the scope. An A1 member sees whole-batch, A and A1 items.
create function public.in_section_scope(p_item_section_id uuid, p_scope uuid[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_item_section_id is null or p_item_section_id = any (p_scope);
$$;

-- Members pick their own section here. They get no UPDATE policy on classroom_members:
-- column grants are per table, so a self-update policy would also let them change
-- their own role. Admins change anyone's section with a plain update ("Admins can
-- change roles" policy + the section_id column grant).
create function public.set_my_section(p_classroom_id uuid, p_section_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_section_id is not null and not exists (
    select 1 from public.sections s where s.id = p_section_id and s.classroom_id = p_classroom_id
  ) then
    raise exception 'That section isn''t in this classroom.' using errcode = '22023';
  end if;

  update public.classroom_members
  set section_id = p_section_id
  where classroom_id = p_classroom_id
    and user_id = (select auth.uid());

  if not found then
    raise exception 'You are not a member of this classroom.' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.section_scope(uuid) from public, anon;
revoke execute on function public.in_section_scope(uuid, uuid[]) from public, anon;
revoke execute on function public.set_my_section(uuid, uuid) from public, anon;
grant execute on function public.section_scope(uuid) to authenticated;
grant execute on function public.in_section_scope(uuid, uuid[]) to authenticated;
grant execute on function public.set_my_section(uuid, uuid) to authenticated;

-- Grants ----------------------------------------------------------------------
-- classroom_id is fixed after insert; created_by always comes from the default.

revoke all on table
  public.courses, public.sections, public.routine_slots, public.routine_exceptions, public.calendar_events
  from anon, authenticated;

grant select, delete on table
  public.courses, public.sections, public.routine_slots, public.routine_exceptions, public.calendar_events
  to authenticated;

grant insert (classroom_id, code, title, teacher, color) on table public.courses to authenticated;
grant update (code, title, teacher, color) on table public.courses to authenticated;

grant insert (classroom_id, name, parent_id) on table public.sections to authenticated;
grant update (name, parent_id) on table public.sections to authenticated;

grant insert (
  classroom_id, course_id, section_id, weekday, start_time, end_time, room, teacher, effective_from, effective_to
) on table public.routine_slots to authenticated;
grant update (
  course_id, section_id, weekday, start_time, end_time, room, teacher, effective_from, effective_to
) on table public.routine_slots to authenticated;

-- An exception is tied to one occurrence: to move it to another slot or date, delete it and add a new one.
grant insert (
  classroom_id, slot_id, date, kind, new_room, late_minutes, new_date, new_start, new_end, note
) on table public.routine_exceptions to authenticated;
grant update (kind, new_room, late_minutes, new_date, new_start, new_end, note)
  on table public.routine_exceptions to authenticated;

grant insert (
  classroom_id, kind, title, notes, course_id, section_id, starts_at, ends_at, all_day, location, status
) on table public.calendar_events to authenticated;
grant update (kind, title, notes, course_id, section_id, starts_at, ends_at, all_day, location, status)
  on table public.calendar_events to authenticated;

-- Policies: members read, moderators and admins write --------------------------

alter table public.courses enable row level security;
alter table public.sections enable row level security;
alter table public.routine_slots enable row level security;
alter table public.routine_exceptions enable row level security;
alter table public.calendar_events enable row level security;

create policy "Members can read courses"
  on public.courses for select to authenticated
  using (public.is_member(classroom_id));
create policy "Moderators can add courses"
  on public.courses for insert to authenticated
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can edit courses"
  on public.courses for update to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'))
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can delete courses"
  on public.courses for delete to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'));

create policy "Members can read sections"
  on public.sections for select to authenticated
  using (public.is_member(classroom_id));
create policy "Moderators can add sections"
  on public.sections for insert to authenticated
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can edit sections"
  on public.sections for update to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'))
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can delete sections"
  on public.sections for delete to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'));

create policy "Members can read the routine"
  on public.routine_slots for select to authenticated
  using (public.is_member(classroom_id));
create policy "Moderators can add routine slots"
  on public.routine_slots for insert to authenticated
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can edit routine slots"
  on public.routine_slots for update to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'))
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can delete routine slots"
  on public.routine_slots for delete to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'));

create policy "Members can read routine changes"
  on public.routine_exceptions for select to authenticated
  using (public.is_member(classroom_id));
create policy "Moderators can add routine changes"
  on public.routine_exceptions for insert to authenticated
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can edit routine changes"
  on public.routine_exceptions for update to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'))
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can undo routine changes"
  on public.routine_exceptions for delete to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'));

create policy "Members can read calendar events"
  on public.calendar_events for select to authenticated
  using (public.is_member(classroom_id));
create policy "Moderators can add calendar events"
  on public.calendar_events for insert to authenticated
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can edit calendar events"
  on public.calendar_events for update to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'))
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can delete calendar events"
  on public.calendar_events for delete to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'));
