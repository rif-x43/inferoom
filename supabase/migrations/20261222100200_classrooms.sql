create extension if not exists pgcrypto with schema extensions;

create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  description text check (char_length(description) <= 500),
  -- Nullable now; filled in once multi-institution support exists.
  institution_id uuid references public.institutions (id) on delete set null,
  department_id uuid references public.departments (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index classrooms_institution_id_idx on public.classrooms (institution_id);
create index classrooms_department_id_idx on public.classrooms (department_id);
create index classrooms_created_by_idx on public.classrooms (created_by);

create trigger classrooms_set_updated_at
  before update on public.classrooms
  for each row execute function public.set_updated_at();

-- user_id references profiles (not auth.users) so PostgREST can embed profiles in member lists.
create table public.classroom_members (
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.classroom_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (classroom_id, user_id)
);

create index classroom_members_user_id_idx on public.classroom_members (user_id);

-- 8 characters from an alphabet without 0/O/1/I, so codes survive being read aloud.
create table public.classroom_invites (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  use_count integer not null default 0 check (use_count >= 0),
  revoked boolean not null default false
);

create index classroom_invites_classroom_id_idx on public.classroom_invites (classroom_id);

create function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  -- 32 symbols, so byte % 32 has no modulo bias.
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea := extensions.gen_random_bytes(8);
  v_code text := '';
begin
  for i in 0..7 loop
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
  end loop;
  return v_code;
end;
$$;

revoke execute on function public.generate_invite_code() from public, anon, authenticated;

-- Deny-all until policies are added with the access helpers.
alter table public.classrooms enable row level security;
alter table public.classroom_members enable row level security;
alter table public.classroom_invites enable row level security;

revoke all on table public.classrooms, public.classroom_members, public.classroom_invites
  from anon, authenticated;
