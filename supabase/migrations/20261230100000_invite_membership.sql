-- invite_membership: when the signed-in user already belongs to the classroom an invite
-- code points at, return that classroom's id, so the join page can say "You're already in"
-- and open it instead of offering to join. Anyone else gets null: the id of a classroom
-- you're not in stays private, as preview_invite keeps it.
-- Works for revoked or expired codes too; a member learns nothing new from them.

create function public.invite_membership(p_code text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select i.classroom_id
  from public.classroom_invites i
  join public.classroom_members m
    on m.classroom_id = i.classroom_id
   and m.user_id = (select auth.uid())
  where i.code = public.normalize_invite_code(p_code)
  limit 1;
$$;

revoke execute on function public.invite_membership(text) from public, anon;
grant execute on function public.invite_membership(text) to authenticated;
