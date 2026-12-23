-- Class period length for the routine's week view: its time lines fall this many
-- minutes apart, so they meet the classroom's real periods (AUST: 50 min).
-- Touches a Phase 0 table (classrooms): adds one column with a default and lets admins
-- update it through the existing "Admins can update classroom settings" policy.
-- No existing column, policy or RPC changes.

alter table public.classrooms
  add column routine_period smallint not null default 60
    constraint classrooms_routine_period_range check (routine_period between 10 and 240);

comment on column public.classrooms.routine_period is
  'Minutes between the week view''s time lines, counted from the routine''s earliest class.';

grant update (routine_period) on table public.classrooms to authenticated;
