-- Roles: creator > admin > moderator > member.
--
-- * Each classroom has exactly one creator. Nobody can demote or remove them.
-- * The creator can do everything an admin can (has_role treats them as an admin), and is
--   the only one who can make or unmake admins and delete the classroom.
-- * Admins manage moderators and members, and can step down themselves.
-- * When the creator leaves (or deletes their account), the role passes to the earliest
--   admin, else the earliest moderator, else the earliest member. A creator who is the
--   only member can't leave: they delete the classroom instead.
--
-- This replaces the "last admin" rule: there is always a creator to manage the classroom.
-- Touches Phase 0 objects: has_role, create_classroom, the classroom_members and
-- classrooms policies, the last-admin trigger and the account-deletion guard.

-- has_role: the creator passes any check that admits admins ---------------------------

create or replace function public.has_role(p_classroom_id uuid, p_roles public.classroom_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classroom_members m
    where m.classroom_id = p_classroom_id
      and m.user_id = (select auth.uid())
      and (m.role = any (p_roles) or (m.role = 'creator' and 'admin' = any (p_roles)))
  );
$$;

-- Student IDs: the creator reads them like admins and moderators do.
create or replace function public.moderates_member(p_user_id uuid)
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
      and mine.role in ('creator', 'admin', 'moderator')
      and theirs.user_id = p_user_id
  );
$$;

-- The last-admin trigger goes: a creator always remains, and it would block the backfill.
drop trigger classroom_members_guard_last_admin on public.classroom_members;
drop function public.guard_last_admin();

-- Backfill: one creator per classroom -------------------------------------------------
-- Whoever created it, if they're still an admin there; otherwise the earliest admin,
-- then moderator, then member.

update public.classroom_members m
set role = 'creator'
from (
  select distinct on (m.classroom_id) m.classroom_id, m.user_id
  from public.classroom_members m
  join public.classrooms c on c.id = m.classroom_id
  order by m.classroom_id,
    (m.user_id = c.created_by and m.role = 'admin') desc,
    case m.role when 'admin' then 0 when 'moderator' then 1 else 2 end,
    m.joined_at,
    m.user_id
) pick
where m.classroom_id = pick.classroom_id and m.user_id = pick.user_id;

create unique index classroom_members_one_creator_idx
  on public.classroom_members (classroom_id) where role = 'creator';

-- Policies -----------------------------------------------------------------------------

drop policy "Admins can change roles" on public.classroom_members;
create policy "Admins change roles below their own"
  on public.classroom_members for update to authenticated
  using (
    role <> 'creator'
    and public.has_role(classroom_id, '{admin}')
    and (
      role <> 'admin'
      or user_id = (select auth.uid())
      or public.has_role(classroom_id, '{creator}')
    )
  )
  with check (
    role <> 'creator'
    and (role <> 'admin' or public.has_role(classroom_id, '{creator}'))
  );

drop policy "Admins can remove members and anyone can leave" on public.classroom_members;
create policy "Admins remove members below them and anyone can leave"
  on public.classroom_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or (
      role <> 'creator'
      and public.has_role(classroom_id, '{admin}')
      and (role <> 'admin' or public.has_role(classroom_id, '{creator}'))
    )
  );

drop policy "Admins can delete classrooms" on public.classrooms;
create policy "The creator can delete the classroom"
  on public.classrooms for delete to authenticated
  using (public.has_role(id, '{creator}'));

-- The creator leaving --------------------------------------------------------------------

create function public.guard_creator_leave()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Cascades from deleting the whole classroom or the creator's account are fine.
  if not exists (select 1 from public.classrooms c where c.id = old.classroom_id)
    or not exists (select 1 from public.profiles p where p.id = old.user_id) then
    return old;
  end if;

  if not exists (
    select 1 from public.classroom_members m
    where m.classroom_id = old.classroom_id and m.user_id <> old.user_id
  ) then
    raise exception 'You''re the only member. Delete the classroom instead.'
      using errcode = 'P0001', hint = 'creator_alone';
  end if;

  return old;
end;
$$;

-- After the row is gone, so the one-creator index lets the successor in.
create function public.pass_on_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.classrooms c where c.id = old.classroom_id) then
    return null;
  end if;

  update public.classroom_members m
  set role = 'creator'
  where m.classroom_id = old.classroom_id
    and m.user_id = (
      select n.user_id
      from public.classroom_members n
      where n.classroom_id = old.classroom_id
      order by case n.role when 'admin' then 0 when 'moderator' then 1 else 2 end,
        n.joined_at,
        n.user_id
      limit 1
    );

  return null;
end;
$$;

revoke execute on function public.guard_creator_leave() from public, anon, authenticated;
revoke execute on function public.pass_on_creator() from public, anon, authenticated;

create trigger classroom_members_guard_creator_leave
  before delete on public.classroom_members
  for each row when (old.role = 'creator')
  execute function public.guard_creator_leave();

create trigger classroom_members_pass_on_creator
  after delete on public.classroom_members
  for each row when (old.role = 'creator')
  execute function public.pass_on_creator();

-- create_classroom: the caller is the creator ------------------------------------------

create or replace function public.create_classroom(p_name text, p_description text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;

  -- Free-tier guard against runaway creation.
  if (select count(*) from public.classrooms c where c.created_by = v_uid) >= 25 then
    raise exception 'You have reached the limit of 25 classrooms.' using errcode = 'P0001';
  end if;

  insert into public.classrooms (name, description, created_by)
  values (btrim(p_name), nullif(btrim(p_description), ''), v_uid)
  returning id into v_id;

  insert into public.classroom_members (classroom_id, user_id, role)
  values (v_id, v_uid, 'creator');

  perform public.insert_invite(v_id, null, null);

  return v_id;
end;
$$;

-- Account deletion: nothing blocks it any more -------------------------------------------
-- The creator role passes on, and classrooms with nobody else in them go with the account.
-- account_deletion_blockers stays (returning nothing) so the delete-account Edge Function
-- and older app versions keep working unchanged.

create or replace function public.guard_profile_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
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

create or replace function public.account_deletion_blockers()
returns table (classroom_id uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name from public.classrooms c where false;
$$;

drop function public.sole_admin_classrooms(uuid);

-- create or replace keeps existing grants; restated so this file reads on its own.
revoke execute on function public.has_role(uuid, public.classroom_role[]) from public, anon;
revoke execute on function public.moderates_member(uuid) from public, anon;
revoke execute on function public.create_classroom(text, text) from public, anon;
revoke execute on function public.account_deletion_blockers() from public, anon;
revoke execute on function public.guard_profile_delete() from public, anon, authenticated;
grant execute on function public.has_role(uuid, public.classroom_role[]) to authenticated;
grant execute on function public.moderates_member(uuid) to authenticated;
grant execute on function public.create_classroom(text, text) to authenticated;
grant execute on function public.account_deletion_blockers() to authenticated;
