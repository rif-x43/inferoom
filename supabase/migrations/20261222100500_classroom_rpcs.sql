-- Normalise user-typed codes: "abcd-2345 " -> "ABCD2345".
create function public.normalize_invite_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g');
$$;

revoke execute on function public.normalize_invite_code(text) from public, anon, authenticated;

-- Insert a fresh invite, retrying on the (astronomically rare) code collision.
create function public.insert_invite(
  p_classroom_id uuid,
  p_expires_at timestamptz,
  p_max_uses integer
)
returns public.classroom_invites
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.classroom_invites;
begin
  for attempt in 1..5 loop
    begin
      insert into public.classroom_invites (classroom_id, code, created_by, expires_at, max_uses)
      values (p_classroom_id, public.generate_invite_code(), auth.uid(), p_expires_at, p_max_uses)
      returning * into v_invite;
      return v_invite;
    exception when unique_violation then
      if attempt = 5 then
        raise;
      end if;
    end;
  end loop;
  return v_invite;
end;
$$;

revoke execute on function public.insert_invite(uuid, timestamptz, integer)
  from public, anon, authenticated;

-- create_classroom: classroom + caller as admin + a default invite, in one transaction.
create function public.create_classroom(p_name text, p_description text default null)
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
  values (v_id, v_uid, 'admin');

  perform public.insert_invite(v_id, null, null);

  return v_id;
end;
$$;

-- join_classroom: validate the code, add the caller as a member, count the use.
-- Already a member: no-op that still returns the classroom id.
create function public.join_classroom(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.classroom_invites;
begin
  if v_uid is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;

  -- Row lock so concurrent joins can't overshoot max_uses.
  select * into v_invite
  from public.classroom_invites i
  where i.code = public.normalize_invite_code(p_code)
  for update;

  if not found then
    raise exception 'That invite code is not valid.' using errcode = 'P0001', hint = 'invite_invalid';
  end if;

  if exists (
    select 1 from public.classroom_members m
    where m.classroom_id = v_invite.classroom_id and m.user_id = v_uid
  ) then
    return v_invite.classroom_id;
  end if;

  if v_invite.revoked or (v_invite.expires_at is not null and v_invite.expires_at <= now()) then
    raise exception 'This invite has expired. Ask your CR for a new one.'
      using errcode = 'P0001', hint = 'invite_expired';
  end if;

  if v_invite.max_uses is not null and v_invite.use_count >= v_invite.max_uses then
    raise exception 'This invite has been used up. Ask your CR for a new one.'
      using errcode = 'P0001', hint = 'invite_used_up';
  end if;

  insert into public.classroom_members (classroom_id, user_id, role)
  values (v_invite.classroom_id, v_uid, 'member');

  update public.classroom_invites
  set use_count = use_count + 1
  where id = v_invite.id;

  return v_invite.classroom_id;
end;
$$;

-- preview_invite: what the join page shows before login. Name and member count only;
-- an invalid, expired, revoked or used-up code returns no rows.
create function public.preview_invite(p_code text)
returns table (name text, member_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.name,
    (select count(*)::integer from public.classroom_members m where m.classroom_id = c.id)
  from public.classroom_invites i
  join public.classrooms c on c.id = i.classroom_id
  where i.code = public.normalize_invite_code(p_code)
    and not i.revoked
    and (i.expires_at is null or i.expires_at > now())
    and (i.max_uses is null or i.use_count < i.max_uses);
$$;

-- regenerate_invite: revoke the active invite(s) and issue a new one, atomically.
create function public.regenerate_invite(
  p_classroom_id uuid,
  p_expires_at timestamptz default null,
  p_max_uses integer default null
)
returns public.classroom_invites
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role(p_classroom_id, '{admin}') then
    raise exception 'Only admins can manage invites.' using errcode = '42501';
  end if;

  if p_expires_at is not null and p_expires_at <= now() then
    raise exception 'Expiry must be in the future.' using errcode = '22023';
  end if;

  if p_max_uses is not null and p_max_uses < 1 then
    raise exception 'Max uses must be at least 1.' using errcode = '22023';
  end if;

  update public.classroom_invites
  set revoked = true
  where classroom_id = p_classroom_id and not revoked;

  return public.insert_invite(p_classroom_id, p_expires_at, p_max_uses);
end;
$$;

-- my_classrooms: the dashboard in one round trip. Security invoker, so RLS applies.
create function public.my_classrooms()
returns table (
  id uuid,
  name text,
  description text,
  role public.classroom_role,
  member_count integer,
  joined_at timestamptz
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
    me.joined_at
  from public.classroom_members me
  join public.classrooms c on c.id = me.classroom_id
  where me.user_id = (select auth.uid())
  order by me.joined_at desc;
$$;

revoke execute on function public.create_classroom(text, text) from public, anon;
revoke execute on function public.join_classroom(text) from public, anon;
revoke execute on function public.preview_invite(text) from public;
revoke execute on function public.regenerate_invite(uuid, timestamptz, integer) from public, anon;
revoke execute on function public.my_classrooms() from public, anon;

grant execute on function public.create_classroom(text, text) to authenticated;
grant execute on function public.join_classroom(text) to authenticated;
grant execute on function public.preview_invite(text) to anon, authenticated;
grant execute on function public.regenerate_invite(uuid, timestamptz, integer) to authenticated;
grant execute on function public.my_classrooms() to authenticated;
