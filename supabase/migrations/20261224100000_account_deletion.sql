-- Account deletion. Deleting the auth user cascades to profiles, memberships, the private
-- student ID and section picks. Two rules, enforced on the profile row so every path
-- (the delete-account Edge Function, the dashboard) obeys them:
--   1. You can't leave a classroom with members behind and no admin. Make someone else
--      admin, or delete the classroom, first.
--   2. Classrooms where you're the only member are deleted with you, not orphaned.

-- Classrooms where p_user is the only admin and someone else is still a member.
create function public.sole_admin_classrooms(p_user uuid)
returns table (classroom_id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name
  from public.classrooms c
  join public.classroom_members me
    on me.classroom_id = c.id and me.user_id = p_user and me.role = 'admin'
  where not exists (
      select 1 from public.classroom_members m
      where m.classroom_id = c.id and m.role = 'admin' and m.user_id <> p_user
    )
    and exists (
      select 1 from public.classroom_members m
      where m.classroom_id = c.id and m.user_id <> p_user
    )
  order by c.name;
$$;

revoke execute on function public.sole_admin_classrooms(uuid) from public, anon, authenticated;

-- What the delete-account screen shows before you confirm: only ever your own blockers.
create function public.account_deletion_blockers()
returns table (classroom_id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select b.classroom_id, b.name from public.sole_admin_classrooms(auth.uid()) b;
$$;

revoke execute on function public.account_deletion_blockers() from public, anon;
grant execute on function public.account_deletion_blockers() to authenticated;

create function public.guard_profile_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.sole_admin_classrooms(old.id)) then
    raise exception 'You''re the only admin of a classroom with other members. Make someone else admin or delete the classroom first.'
      using errcode = 'P0001', hint = 'last_admin_account';
  end if;

  -- Classrooms nobody else is in go too; their members, routine and events cascade.
  delete from public.classrooms c
  where exists (
      select 1 from public.classroom_members m
      where m.classroom_id = c.id and m.user_id = old.id
    )
    and not exists (
      select 1 from public.classroom_members m
      where m.classroom_id = c.id and m.user_id <> old.id
    );

  return old;
end;
$$;

revoke execute on function public.guard_profile_delete() from public, anon, authenticated;

create trigger profiles_guard_delete
  before delete on public.profiles
  for each row execute function public.guard_profile_delete();
