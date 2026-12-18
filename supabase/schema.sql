-- HabitXP Schema & Strict Single-Account RLS

create table if not exists public.allowed_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  is_active boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists public.habit_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  streak_days int not null default 0,
  temperature int not null default 100,
  shields int not null default 3,
  xp_balance int not null default 100,
  state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.habit_profiles
  alter column temperature set default 100,
  alter column xp_balance set default 100;

alter table public.habit_profiles
  add column if not exists state_json jsonb not null default '{}'::jsonb;

alter table public.allowed_users enable row level security;
alter table public.habit_profiles enable row level security;

drop policy if exists "Authenticated users can read own allowed status" on public.allowed_users;
create policy "Authenticated users can read own allowed status"
  on public.allowed_users
  for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "Users can read own habit profile" on public.habit_profiles;
create policy "Users can read own habit profile"
  on public.habit_profiles
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own habit profile" on public.habit_profiles;
create policy "Users can insert own habit profile"
  on public.habit_profiles
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own habit profile" on public.habit_profiles;
create policy "Users can update own habit profile"
  on public.habit_profiles
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

insert into public.allowed_users (email, is_active)
values ('avtobagaturia21@gmail.com', true)
on conflict (email) do update set is_active = true;
