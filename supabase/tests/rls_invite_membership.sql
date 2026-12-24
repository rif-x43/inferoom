-- invite_membership checks (20261230100000_invite_membership).
--
-- Paste into the Supabase SQL editor and run. Same approach as the other rls_*.sql files:
-- impersonates users with `set local role` + `request.jwt.claims`, stops at the first
-- failure with a "FAIL n: ..." error, and rolls everything back (nothing is saved).
-- If every check passes, the last result row says so.
--
-- Users: C = creator (made the classroom), M = member (joined), O = outsider.

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
select v.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  v.email, jsonb_build_object('full_name', v.name), '{}', now(), now()
from (values
  ('c4000000-0000-4000-8000-00000000000c', 'im-creator@example.test', 'Im Creator'),
  ('e4000000-0000-4000-8000-00000000000e', 'im-member@example.test', 'Im Member'),
  ('04000000-0000-4000-8000-000000000000', 'im-outsider@example.test', 'Im Outsider')
) v(id, email, name);

set local role authenticated;

-- 0. The creator makes the classroom; M joins ---------------------------------
set local request.jwt.claims to '{"sub": "c4000000-0000-4000-8000-00000000000c", "role": "authenticated"}';
do $$
declare
  v_room uuid;
  v_code text;
begin
  v_room := public.create_classroom('Invite Membership Test', null);
  select code into strict v_code from public.classroom_invites where classroom_id = v_room and not revoked;
  perform set_config('im.room', v_room::text, true);
  perform set_config('im.code', v_code, true);

  -- 1. The creator is already in: the code gives back the classroom.
  if public.invite_membership(v_code) is distinct from v_room then
    raise exception 'FAIL 1: invite_membership is not the classroom for its creator';
  end if;
  -- Codes are matched however they're typed.
  if public.invite_membership(lower(v_code)) is distinct from v_room then
    raise exception 'FAIL 1b: invite_membership does not normalise the code';
  end if;
end $$;

-- 2. An outsider gets nothing, so a classroom's id stays private ----------------
set local request.jwt.claims to '{"sub": "04000000-0000-4000-8000-000000000000", "role": "authenticated"}';
do $$
begin
  if public.invite_membership(current_setting('im.code')) is not null then
    raise exception 'FAIL 2: an outsider learned the classroom id from its invite';
  end if;
  if public.invite_membership('NOPE-NOPE') is not null then
    raise exception 'FAIL 2b: an unknown code returned a classroom';
  end if;
end $$;

-- 3. After joining, the member gets the classroom -----------------------------
set local request.jwt.claims to '{"sub": "e4000000-0000-4000-8000-00000000000e", "role": "authenticated"}';
do $$
begin
  if public.invite_membership(current_setting('im.code')) is not null then
    raise exception 'FAIL 3a: a not-yet member got the classroom id';
  end if;
  perform public.join_classroom(current_setting('im.code'));
  if public.invite_membership(current_setting('im.code')) is distinct from current_setting('im.room')::uuid then
    raise exception 'FAIL 3b: a member did not get their classroom back';
  end if;
end $$;

-- 4. anon can't call it at all ------------------------------------------------
reset role;
do $$
begin
  if has_function_privilege('anon', 'public.invite_membership(text)', 'execute') then
    raise exception 'FAIL 4: anon can execute invite_membership';
  end if;
end $$;

select 'All invite membership checks passed' as result;

rollback;
