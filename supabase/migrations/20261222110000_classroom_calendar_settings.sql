-- Calendar settings on classrooms. Touches a Phase 0 table: adds two columns with
-- defaults and lets admins update them (existing "Admins can update classroom
-- settings" policy). No existing column, policy or RPC changes.

create function public.is_valid_timezone(p_timezone text)
returns boolean
language plpgsql
-- Declared immutable so it can back a CHECK; IANA names don't change under a running DB.
immutable
set search_path = ''
as $$
begin
  perform now() at time zone p_timezone;
  return true;
exception when invalid_parameter_value then
  return false;
end;
$$;

-- CHECK constraints run as the writing user, so authenticated needs execute.
revoke execute on function public.is_valid_timezone(text) from public, anon;
grant execute on function public.is_valid_timezone(text) to authenticated;

alter table public.classrooms
  add column timezone text not null default 'Asia/Dhaka'
    constraint classrooms_timezone_valid check (public.is_valid_timezone(timezone)),
  add column week_start smallint not null default 6
    constraint classrooms_week_start_range check (week_start between 0 and 6);

comment on column public.classrooms.timezone is
  'IANA time zone. Routine times and calendar dates are interpreted in it, not the device''s.';
comment on column public.classrooms.week_start is
  'First day of the week for calendar views: 0 = Sunday ... 6 = Saturday (same as extract(dow)).';

grant update (timezone, week_start) on table public.classrooms to authenticated;
