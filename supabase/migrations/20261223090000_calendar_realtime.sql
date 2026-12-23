-- Live calendar updates over Realtime Broadcast.
--
-- A write to the routine or the calendar sends a tiny "changed" message to the private
-- topic calendar:<classroom_id>; open calendars refetch their range. Rows are never
-- streamed, so nothing bypasses table RLS, deletes are covered (postgres_changes can't
-- filter them), and each message is a few bytes.

create function public.notify_calendar_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_classroom_id uuid;
begin
  if tg_op = 'DELETE' then
    v_classroom_id := old.classroom_id;
  else
    v_classroom_id := new.classroom_id;
  end if;

  begin
    perform realtime.send(
      jsonb_build_object('table', tg_table_name, 'op', lower(tg_op)),
      'changed',
      'calendar:' || v_classroom_id::text,
      true
    );
  exception when others then
    -- Live updates are best effort; never block the write itself.
    raise warning 'calendar realtime notify failed: %', sqlerrm;
  end;

  return null;
end;
$$;

revoke execute on function public.notify_calendar_change() from public, anon, authenticated;

create trigger routine_slots_notify_calendar
  after insert or update or delete on public.routine_slots
  for each row execute function public.notify_calendar_change();

create trigger routine_exceptions_notify_calendar
  after insert or update or delete on public.routine_exceptions
  for each row execute function public.notify_calendar_change();

create trigger calendar_events_notify_calendar
  after insert or update or delete on public.calendar_events
  for each row execute function public.notify_calendar_change();

-- Who may join a calendar:<classroom_id> topic: that classroom's members.
create function public.can_receive_calendar_topic(p_topic text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classroom_members m
    where m.user_id = (select auth.uid())
      and p_topic = 'calendar:' || m.classroom_id::text
  );
$$;

revoke execute on function public.can_receive_calendar_topic(text) from public, anon;
grant execute on function public.can_receive_calendar_topic(text) to authenticated;

-- Receive only. With no insert policy, clients can't broadcast on these topics.
create policy "Members receive their classroom calendar changes"
  on realtime.messages
  for select
  to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and public.can_receive_calendar_topic((select realtime.topic()))
  );
