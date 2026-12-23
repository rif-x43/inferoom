-- Classroom avatars: an abstract icon or an uploaded photo instead of initials.
--
-- * avatar_icon is a key the app maps to an icon (unknown keys fall back to initials, so the
--   set can grow without a migration). avatar_path points at an upload, which wins over the icon.
-- * Uploads are 256 px WebP files in a private bucket at '<classroom id>/avatar.webp'.
--   Members read them (through signed URLs); only the classroom's admins write.
-- * my_classrooms() returns both, so the sidebar, switcher and list need no extra request.

-- classrooms ------------------------------------------------------------------

alter table public.classrooms
  add column avatar_icon text,
  add column avatar_path text;

alter table public.classrooms
  add constraint classrooms_avatar_icon_key
  check (avatar_icon is null or avatar_icon ~ '^[a-z][a-z0-9-]{0,31}$');

-- An avatar path can only ever point at the classroom's own file.
alter table public.classrooms
  add constraint classrooms_avatar_path_own_folder
  check (avatar_path is null or avatar_path = id::text || '/avatar.webp');

-- The existing update policy already limits this to admins.
grant update (avatar_icon, avatar_path) on table public.classrooms to authenticated;

-- my_classrooms ---------------------------------------------------------------
-- The return type changes, so drop and recreate (same body plus the two columns).

drop function public.my_classrooms();

create function public.my_classrooms()
returns table (
  id uuid,
  name text,
  description text,
  role public.classroom_role,
  member_count integer,
  joined_at timestamptz,
  avatar_icon text,
  avatar_path text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.id,
    c.name,
    c.description,
    me.role,
    (select count(*)::integer from public.classroom_members m where m.classroom_id = c.id),
    me.joined_at,
    c.avatar_icon,
    c.avatar_path
  from public.classroom_members me
  join public.classrooms c on c.id = me.classroom_id
  where me.user_id = (select auth.uid())
  order by me.joined_at desc;
$$;

revoke execute on function public.my_classrooms() from public, anon;
grant execute on function public.my_classrooms() to authenticated;

-- Avatar storage --------------------------------------------------------------

-- The classroom an object name belongs to, or null for any other name. A plain cast would
-- raise on a malformed name instead of denying it.
create function public.classroom_avatar_owner(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/avatar\.webp$'
      then split_part(p_name, '/', 1)::uuid
  end;
$$;

revoke execute on function public.classroom_avatar_owner(text) from public, anon;
grant execute on function public.classroom_avatar_owner(text) to authenticated;

-- 100 KB cap: the client uploads ~20-30 KB, so this only stops abuse.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('classroom-avatars', 'classroom-avatars', false, 102400, array['image/webp']);

create policy "Members can read their classroom avatars"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'classroom-avatars'
    and public.is_member(public.classroom_avatar_owner(name))
  );

create policy "Admins can upload their classroom avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'classroom-avatars'
    and public.has_role(public.classroom_avatar_owner(name), '{admin}')
  );

create policy "Admins can replace their classroom avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'classroom-avatars'
    and public.has_role(public.classroom_avatar_owner(name), '{admin}')
  )
  with check (
    bucket_id = 'classroom-avatars'
    and public.has_role(public.classroom_avatar_owner(name), '{admin}')
  );

create policy "Admins can delete their classroom avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'classroom-avatars'
    and public.has_role(public.classroom_avatar_owner(name), '{admin}')
  );
