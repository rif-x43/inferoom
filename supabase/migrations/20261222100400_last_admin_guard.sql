-- Every classroom keeps at least one admin: the last admin can't be demoted,
-- removed, or leave. Enforced in the database so no client path can skip it.
create function public.guard_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role <> 'admin' then
    return coalesce(new, old);
  end if;

  if tg_op = 'UPDATE' and new.role = 'admin' then
    return new;
  end if;

  -- Cascades from deleting the whole classroom or the user's account are fine.
  if tg_op = 'DELETE' and (
    not exists (select 1 from public.classrooms c where c.id = old.classroom_id)
    or not exists (select 1 from public.profiles p where p.id = old.user_id)
  ) then
    return old;
  end if;

  -- Lock this classroom's admin rows so two admins can't demote each other at once.
  perform 1
  from public.classroom_members m
  where m.classroom_id = old.classroom_id
    and m.role = 'admin'
  for update;

  if not exists (
    select 1
    from public.classroom_members m
    where m.classroom_id = old.classroom_id
      and m.role = 'admin'
      and m.user_id <> old.user_id
  ) then
    raise exception 'A classroom needs at least one admin. Make someone else admin first.'
      using errcode = 'P0001', hint = 'last_admin';
  end if;

  return coalesce(new, old);
end;
$$;

revoke execute on function public.guard_last_admin() from public, anon, authenticated;

create trigger classroom_members_guard_last_admin
  before update of role or delete on public.classroom_members
  for each row execute function public.guard_last_admin();
