-- Profile details: a short bio, an uploaded avatar, and a private student ID.
--
-- * bio and avatar_path live on profiles, readable by classmates like the name.
-- * The student ID is in its own table: RLS can't hide one column, and classmates must
--   not see it. Only the owner and admins/moderators of a classroom they share can read it.
-- * Avatars are 256 px WebP files in a private bucket at '<user id>/avatar.webp'. Signed-in
--   users read them (through signed URLs); only the owner writes their own folder.

-- profiles ------------------------------------------------------------------

alter table public.profiles
  add column bio text check (bio is null or char_length(btrim(bio)) between 1 and 80),
  -- null = no upload yet; the Google avatar_url (if any) shows instead.
  add column avatar_path text;

-- An avatar path can only ever point at the owner's own file.
alter table public.profiles
  add constraint profiles_avatar_path_own_folder
  check (avatar_path is null or avatar_path = id::text || '/avatar.webp');

grant update (bio, avatar_path) on table public.profiles to authenticated;

-- Student IDs -----------------------------------------------------------------

create table public.profile_private (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  student_id text not null check (char_length(btrim(student_id)) between 1 and 32),
  updated_at timestamptz not null default now()
);

create trigger profile_private_set_updated_at
  before update on public.profile_private
  for each row execute function public.set_updated_at();

-- True when the caller is an admin or moderator of a classroom that p_user_id is in.
create function public.moderates_member(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classroom_members mine
    join public.classroom_members theirs on theirs.classroom_id = mine.classroom_id
    where mine.user_id = (select auth.uid())
      and mine.role in ('admin', 'moderator')
      and theirs.user_id = p_user_id
  );
$$;

revoke execute on function public.moderates_member(uuid) from public, anon;
grant execute on function public.moderates_member(uuid) to authenticated;

alter table public.profile_private enable row level security;

revoke all on table public.profile_private from anon, authenticated;
grant select, delete on table public.profile_private to authenticated;
grant insert (user_id, student_id) on table public.profile_private to authenticated;
grant update (student_id) on table public.profile_private to authenticated;

create policy "Owners and their moderators can read student IDs"
  on public.profile_private for select to authenticated
  using (user_id = (select auth.uid()) or public.moderates_member(user_id));

create policy "Users can add their own student ID"
  on public.profile_private for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can change their own student ID"
  on public.profile_private for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can remove their own student ID"
  on public.profile_private for delete to authenticated
  using (user_id = (select auth.uid()));

-- Avatar storage --------------------------------------------------------------

-- 100 KB cap: the client uploads ~20-30 KB, so this only stops abuse.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 102400, array['image/webp']);

create policy "Signed-in users can read avatars"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars');

create policy "Users can upload their own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and name = (select auth.uid())::text || '/avatar.webp'
  );

create policy "Users can replace their own avatar"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.webp')
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.webp');

create policy "Users can delete their own avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '/avatar.webp');
