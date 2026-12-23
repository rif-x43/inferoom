-- Announcements (the "Notices" page). Moderators and admins post to the whole class or to
-- one section or lab group; members read the posts meant for them.
--
-- Seen tracking and nudges come later in their own table (announcement_reads); nothing
-- here has to change for them.

create type public.announcement_category as enum ('general', 'class', 'exam', 'urgent');

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  -- null = the whole class. A post for section A reaches A, A1 and A2; one for A1 only A1.
  section_id uuid,
  category public.announcement_category not null default 'general',
  title text not null check (char_length(btrim(title)) between 1 and 120),
  -- Plain text; links in it are made clickable by the app.
  body text check (body is null or char_length(btrim(body)) between 1 and 5000),
  -- Pinned posts sort first, the most recently pinned on top.
  pinned_at timestamptz,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- CASCADE: a post for a section that no longer exists has no one left to read it.
  foreign key (classroom_id, section_id) references public.sections (classroom_id, id)
    on delete cascade
);

create index announcements_classroom_created_idx
  on public.announcements (classroom_id, created_at desc);
create index announcements_classroom_pinned_idx
  on public.announcements (classroom_id, pinned_at desc) where pinned_at is not null;
create index announcements_section_idx on public.announcements (classroom_id, section_id);
create index announcements_author_idx on public.announcements (author_id);

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

-- The sections a post can target and still reach me in this classroom: my section and
-- its parent (see section_scope). Empty when I haven't picked one: whole-class posts only.
create function public.my_section_scope(p_classroom_id uuid)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select public.section_scope(m.section_id)
      from public.classroom_members m
      where m.classroom_id = p_classroom_id
        and m.user_id = (select auth.uid())
    ),
    '{}'::uuid[]
  );
$$;

revoke execute on function public.my_section_scope(uuid) from public, anon;
grant execute on function public.my_section_scope(uuid) to authenticated;

-- Grants ----------------------------------------------------------------------
-- classroom_id is fixed after insert; author_id always comes from the default.

revoke all on table public.announcements from anon, authenticated;
grant select, delete on table public.announcements to authenticated;
grant insert (classroom_id, section_id, category, title, body, pinned_at)
  on table public.announcements to authenticated;
grant update (section_id, category, title, body, pinned_at)
  on table public.announcements to authenticated;

-- Policies: moderators and admins see and manage every post; members read theirs -----

alter table public.announcements enable row level security;

create policy "Members read the announcements meant for them"
  on public.announcements for select to authenticated
  using (
    public.has_role(classroom_id, '{admin,moderator}')
    or (
      public.is_member(classroom_id)
      and public.in_section_scope(section_id, public.my_section_scope(classroom_id))
    )
  );
create policy "Moderators can post announcements"
  on public.announcements for insert to authenticated
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can edit announcements"
  on public.announcements for update to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'))
  with check (public.has_role(classroom_id, '{admin,moderator}'));
create policy "Moderators can delete announcements"
  on public.announcements for delete to authenticated
  using (public.has_role(classroom_id, '{admin,moderator}'));
