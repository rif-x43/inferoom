-- Courses and sections, per classroom. One classroom = a batch; sections live inside it.

-- Fixed palette; the UI maps each token to a colour that works on the dark theme.
create type public.course_color as enum (
  'indigo', 'violet', 'fuchsia', 'rose', 'orange', 'amber', 'lime', 'emerald', 'teal', 'sky'
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  code text not null check (char_length(btrim(code)) between 1 and 20),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  teacher text check (teacher is null or char_length(btrim(teacher)) between 1 and 80),
  color public.course_color not null default 'indigo',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Target for composite FKs, so slots/events can only use courses from their own classroom.
  unique (classroom_id, id)
);

create unique index courses_classroom_code_key on public.courses (classroom_id, upper(btrim(code)));

create trigger courses_set_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

-- "A", or a lab group "A1" under "A". One level deep only (enforced by trigger).
create table public.sections (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 20),
  parent_id uuid,
  created_at timestamptz not null default now(),
  unique (classroom_id, id),
  foreign key (classroom_id, parent_id) references public.sections (classroom_id, id)
    on delete cascade,
  check (parent_id is null or parent_id <> id)
);

create unique index sections_classroom_name_key on public.sections (classroom_id, lower(btrim(name)));
create index sections_parent_idx on public.sections (classroom_id, parent_id);

create function public.check_section_depth()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.parent_id is null then
    return new;
  end if;
  if exists (select 1 from public.sections p where p.id = new.parent_id and p.parent_id is not null) then
    raise exception 'Sub-sections go one level deep only (like A1 under A).' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.sections c where c.parent_id = new.id) then
    raise exception 'A section that has sub-sections can''t become a sub-section.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_section_depth() from public, anon, authenticated;

create trigger sections_check_depth
  before insert or update of parent_id on public.sections
  for each row execute function public.check_section_depth();

-- Touches a Phase 0 table: each member's own section (nullable). Admins change anyone's
-- through the existing admin update policy; members use set_my_section().
-- Deleting a section clears it from members instead of deleting the membership.
alter table public.classroom_members
  add column section_id uuid,
  add constraint classroom_members_section_fkey
    foreign key (classroom_id, section_id) references public.sections (classroom_id, id)
    on delete set null (section_id);

create index classroom_members_section_idx on public.classroom_members (classroom_id, section_id);

grant update (section_id) on table public.classroom_members to authenticated;
