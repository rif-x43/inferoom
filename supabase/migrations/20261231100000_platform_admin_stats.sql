-- Platform admins and the /admin stats page.
--
-- * Roles everywhere else are per classroom. platform_admins is the one app-wide role:
--   people who can see totals across every classroom. Nothing else; they can't read or
--   change any classroom's content through this.
-- * Rows are added and removed only from the Supabase dashboard (no client can write the
--   table). A signed-in user can see only their own row, which is how the app knows to show
--   the Admin link.
-- * Three read-only RPCs feed the page. Each checks platform_admins first and raises 42501
--   for anyone else. They return counts, classroom names and creators' display names; never
--   emails or anything a classroom posted.
-- * "Users" means real accounts: not deleted, not banned, not anonymous. The banned seed
--   members of the Test classroom (5eed…) are left out, and so are their memberships.
-- * Days are Asia/Dhaka days.

create table public.platform_admins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;

revoke all on table public.platform_admins from anon, authenticated;
grant select on table public.platform_admins to authenticated;

create policy "Platform admins can see their own row"
  on public.platform_admins for select to authenticated
  using (user_id = (select auth.uid()));

-- Internal helpers ---------------------------------------------------------------------

create function public.require_platform_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.platform_admins a where a.user_id = (select auth.uid())
  ) then
    raise exception 'Only Inferoom admins can see this.' using errcode = '42501';
  end if;
end;
$$;

-- The accounts the stats count.
create function public.counted_users()
returns table (id uuid, created_at timestamptz, last_sign_in_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.created_at, u.last_sign_in_at
  from auth.users u
  where u.deleted_at is null
    and (u.banned_until is null or u.banned_until <= now())
    and not coalesce(u.is_anonymous, false);
$$;

revoke execute on function public.require_platform_admin() from public, anon, authenticated;
revoke execute on function public.counted_users() from public, anon, authenticated;

-- admin_overview: every headline number in one row ------------------------------------
-- Active = signed in, or used the app (a session refreshed its token), in the window.

create function public.admin_overview()
returns table (
  users integer,
  users_new_7d integer,
  users_active_7d integer,
  users_active_30d integer,
  users_google integer,
  users_without_classroom integer,
  classrooms integer,
  classrooms_new_7d integer,
  classrooms_in_use integer,
  memberships integer,
  announcements integer,
  announcements_7d integer,
  calendar_events integer,
  calendar_events_7d integer,
  status_updates integer,
  status_updates_7d integer,
  routine_classes integer,
  database_bytes bigint,
  storage_bytes bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_week timestamptz := now() - interval '7 days';
begin
  perform public.require_platform_admin();

  return query
  with
    cu as (select * from public.counted_users()),
    last_seen as (
      select cu.id, greatest(
        cu.last_sign_in_at,
        (
          select max(greatest(s.updated_at, s.refreshed_at::timestamptz))
          from auth.sessions s
          where s.user_id = cu.id
        )
      ) as seen_at
      from cu
    ),
    members as (
      select m.classroom_id, m.user_id
      from public.classroom_members m
      join cu on cu.id = m.user_id
    ),
    room_sizes as (
      select c.id, c.created_at, count(m.user_id) as n
      from public.classrooms c
      left join members m on m.classroom_id = c.id
      group by c.id
    )
  select
    (select count(*)::integer from cu),
    (select count(*)::integer from cu where cu.created_at >= v_week),
    (select count(*)::integer from last_seen l where l.seen_at >= v_week),
    (select count(*)::integer from last_seen l where l.seen_at >= now() - interval '30 days'),
    (
      select count(*)::integer from cu
      where exists (
        select 1 from auth.identities i where i.user_id = cu.id and i.provider = 'google'
      )
    ),
    (
      select count(*)::integer from cu
      where not exists (select 1 from members m where m.user_id = cu.id)
    ),
    (select count(*)::integer from room_sizes),
    (select count(*)::integer from room_sizes r where r.created_at >= v_week),
    (select count(*)::integer from room_sizes r where r.n >= 2),
    (select count(*)::integer from members),
    (select count(*)::integer from public.announcements),
    (select count(*)::integer from public.announcements a where a.created_at >= v_week),
    (select count(*)::integer from public.calendar_events),
    (select count(*)::integer from public.calendar_events e where e.created_at >= v_week),
    (select count(*)::integer from public.routine_exceptions),
    (select count(*)::integer from public.routine_exceptions x where x.created_at >= v_week),
    (select count(*)::integer from public.routine_slots),
    pg_database_size(current_database()),
    (
      select coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint
      from storage.objects o
    );
end;
$$;

-- admin_daily: the last 30 days, oldest first ------------------------------------------
-- activity = announcements, calendar events and routine status updates created that day.

create function public.admin_daily()
returns table (day date, signups integer, activity integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_tz constant text := 'Asia/Dhaka';
  v_today date := (now() at time zone v_tz)::date;
  v_from timestamptz := (v_today - 29)::timestamp at time zone v_tz;
begin
  perform public.require_platform_admin();

  return query
  with
    days as (
      select v_today - g as day
      from generate_series(29, 0, -1) g
    ),
    signups as (
      select (cu.created_at at time zone v_tz)::date as day, count(*)::integer as n
      from public.counted_users() cu
      where cu.created_at >= v_from
      group by 1
    ),
    activity as (
      select (t.created_at at time zone v_tz)::date as day, count(*)::integer as n
      from (
        select a.created_at from public.announcements a where a.created_at >= v_from
        union all
        select e.created_at from public.calendar_events e where e.created_at >= v_from
        union all
        select x.created_at from public.routine_exceptions x where x.created_at >= v_from
      ) t
      group by 1
    )
  select d.day, coalesce(s.n, 0), coalesce(a.n, 0)
  from days d
  left join signups s on s.day = d.day
  left join activity a on a.day = d.day
  order by d.day;
end;
$$;

-- admin_classrooms: the 100 biggest classrooms -----------------------------------------
-- last_activity_at = the newest post, event, status update or join, else its creation.

create function public.admin_classrooms()
returns table (
  id uuid,
  name text,
  creator_name text,
  members integer,
  created_at timestamptz,
  last_activity_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform public.require_platform_admin();

  return query
  with
    members as (
      select m.classroom_id, count(*)::integer as n
      from public.classroom_members m
      join public.counted_users() cu on cu.id = m.user_id
      group by m.classroom_id
    )
  select
    c.id,
    c.name,
    p.full_name,
    coalesce(n.n, 0),
    c.created_at,
    greatest(
      c.created_at,
      (select max(m.joined_at) from public.classroom_members m where m.classroom_id = c.id),
      (select max(a.created_at) from public.announcements a where a.classroom_id = c.id),
      (select max(e.created_at) from public.calendar_events e where e.classroom_id = c.id),
      (select max(x.created_at) from public.routine_exceptions x where x.classroom_id = c.id)
    )
  from public.classrooms c
  left join public.profiles p on p.id = c.created_by
  left join members n on n.classroom_id = c.id
  order by 4 desc, c.created_at desc
  limit 100;
end;
$$;

revoke execute on function public.admin_overview() from public, anon;
revoke execute on function public.admin_daily() from public, anon;
revoke execute on function public.admin_classrooms() from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_daily() to authenticated;
grant execute on function public.admin_classrooms() to authenticated;
