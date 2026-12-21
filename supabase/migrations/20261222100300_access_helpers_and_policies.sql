-- Security-definer helpers read classroom_members without going through its own RLS,
-- which keeps policies short and avoids policy recursion.

create function public.is_member(p_classroom_id uuid)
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
  );
$$;

create function public.has_role(p_classroom_id uuid, p_roles public.classroom_role[])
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
      and m.role = any (p_roles)
  );
$$;

create function public.shares_classroom_with(p_user_id uuid)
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
      and theirs.user_id = p_user_id
  );
$$;

revoke execute on function public.is_member(uuid) from public, anon;
revoke execute on function public.has_role(uuid, public.classroom_role[]) from public, anon;
revoke execute on function public.shares_classroom_with(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.has_role(uuid, public.classroom_role[]) to authenticated;
grant execute on function public.shares_classroom_with(uuid) to authenticated;

-- profiles ------------------------------------------------------------------

create policy "Classmates can read each other's profiles"
  on public.profiles for select to authenticated
  using (public.shares_classroom_with(id));

-- classrooms ----------------------------------------------------------------
-- No insert grant: classrooms are created only through create_classroom().

grant select, delete on table public.classrooms to authenticated;
grant update (name, description) on table public.classrooms to authenticated;

create policy "Members can read their classrooms"
  on public.classrooms for select to authenticated
  using (public.is_member(id));

create policy "Admins can update classroom settings"
  on public.classrooms for update to authenticated
  using (public.has_role(id, '{admin}'))
  with check (public.has_role(id, '{admin}'));

create policy "Admins can delete classrooms"
  on public.classrooms for delete to authenticated
  using (public.has_role(id, '{admin}'));

-- classroom_members ---------------------------------------------------------
-- No insert grant: memberships come only from create_classroom() and join_classroom().
-- Only the role column is updatable. The last-admin rule is a trigger (next migration).

grant select, delete on table public.classroom_members to authenticated;
grant update (role) on table public.classroom_members to authenticated;

create policy "Members can read the member list"
  on public.classroom_members for select to authenticated
  using (public.is_member(classroom_id));

create policy "Admins can change roles"
  on public.classroom_members for update to authenticated
  using (public.has_role(classroom_id, '{admin}'))
  with check (public.has_role(classroom_id, '{admin}'));

create policy "Admins can remove members and anyone can leave"
  on public.classroom_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or public.has_role(classroom_id, '{admin}')
  );

-- classroom_invites ---------------------------------------------------------
-- Created only through regenerate_invite(). Admins can read and revoke.

grant select, delete on table public.classroom_invites to authenticated;
grant update (revoked) on table public.classroom_invites to authenticated;

create policy "Admins can read invites"
  on public.classroom_invites for select to authenticated
  using (public.has_role(classroom_id, '{admin}'));

create policy "Admins can revoke invites"
  on public.classroom_invites for update to authenticated
  using (public.has_role(classroom_id, '{admin}'))
  with check (public.has_role(classroom_id, '{admin}'));

create policy "Admins can delete invites"
  on public.classroom_invites for delete to authenticated
  using (public.has_role(classroom_id, '{admin}'));
