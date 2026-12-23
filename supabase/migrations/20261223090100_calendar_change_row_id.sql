-- Calendar change messages also name the changed row: {table, op, id}.
--
-- Only members of the classroom can receive these messages (see
-- can_receive_calendar_topic), and they can already read those rows, so the id adds
-- nothing they couldn't see. It lets a client drop a deleted event at once instead of
-- waiting for the refetch. Still no other row data.
--
-- This also brings the hosted function back in line with the repository: it had been
-- defined outside 20261223090000_calendar_realtime.sql, which isn't edited once applied.

create or replace function public.notify_calendar_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_classroom_id uuid;
  v_id uuid;
begin
  if tg_op = 'DELETE' then
    v_classroom_id := old.classroom_id;
    v_id := old.id;
  else
    v_classroom_id := new.classroom_id;
    v_id := new.id;
  end if;

  begin
    perform realtime.send(
      jsonb_build_object('table', tg_table_name, 'op', lower(tg_op), 'id', v_id),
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
