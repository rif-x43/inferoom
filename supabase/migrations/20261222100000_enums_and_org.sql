-- Roles are per classroom.
create type public.classroom_role as enum ('admin', 'moderator', 'member');

-- Shared trigger: keep updated_at honest.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- institution -> department -> classroom, for later. Read-only from the client for now;
-- rows are added by hand (SQL editor) until multi-institution features exist.
create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  short_name text check (char_length(short_name) <= 20),
  created_at timestamptz not null default now()
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  short_name text check (char_length(short_name) <= 20),
  created_at timestamptz not null default now()
);

create index departments_institution_id_idx on public.departments (institution_id);

alter table public.institutions enable row level security;
alter table public.departments enable row level security;

revoke all on table public.institutions, public.departments from anon, authenticated;
grant select on table public.institutions, public.departments to authenticated;

create policy "Signed-in users can read institutions"
  on public.institutions for select to authenticated
  using (true);

create policy "Signed-in users can read departments"
  on public.departments for select to authenticated
  using (true);
