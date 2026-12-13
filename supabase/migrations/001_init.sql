-- PokéFly – Sky Adventure: Initial Supabase Schema & RLS Policies
-- Run this in the Supabase SQL Editor or via Supabase CLI migrations.

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Trainer'
    check (char_length(trim(display_name)) between 3 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Currencies
create table if not exists public.currencies (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coins integer not null default 0 check (coins >= 0),
  poke_balls integer not null default 0 check (poke_balls >= 0),
  updated_at timestamptz not null default now()
);

-- 3. Owned Pokémon
create table if not exists public.owned_pokemon (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pokemon_id text not null,
  evolved boolean not null default false,
  evolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, pokemon_id)
);

-- 4. Per-Pokémon Mission Progress
create table if not exists public.pokemon_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pokemon_id text not null,
  ability_uses integer not null default 0 check (ability_uses >= 0),
  best_score integer not null default 0 check (best_score >= 0),
  bosses_defeated integer not null default 0 check (bosses_defeated >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, pokemon_id)
);

-- 5. Unlocked Worlds
create table if not exists public.unlocked_worlds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  world_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, world_id)
);

-- 6. Daily Mission Progress
create table if not exists public.mission_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mission_id text not null,
  date date not null,
  progress integer not null default 0 check (progress >= 0),
  claimed boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, mission_id, date)
);

-- 7. Daily Streak State
create table if not exists public.daily_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  streak integer not null default 1 check (streak >= 1),
  last_claim_date date,
  updated_at timestamptz not null default now()
);

-- 8. Settings
create table if not exists public.settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  muted boolean not null default false,
  sfx_volume numeric(3, 2) not null default 1.0 check (sfx_volume >= 0 and sfx_volume <= 1),
  updated_at timestamptz not null default now()
);

-- 9. Scores
create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null,
  world_id text not null default 'sky',
  pokemon_id text not null default 'pikachu',
  score integer not null check (score >= 0 and score <= 100000),
  created_at timestamptz not null default now()
);

create index if not exists idx_scores_mode_score_desc
  on public.scores (mode, score desc, created_at asc);

create index if not exists idx_scores_user_created
  on public.scores (user_id, created_at desc);

-- Basic anti-cheat rate limit: max 1 score insert per 5 seconds per user
create or replace function public.enforce_score_rate_limit()
returns trigger
language plpgsql
security definer
as $$
declare
  last_ts timestamptz;
begin
  select max(created_at) into last_ts
  from public.scores
  where user_id = new.user_id;

  if last_ts is not null and (now() - last_ts) < interval '5 seconds' then
    raise exception 'Rate limit exceeded: please wait 5 seconds between score submissions';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_scores_rate_limit on public.scores;
create trigger trg_scores_rate_limit
  before insert on public.scores
  for each row execute function public.enforce_score_rate_limit();

-- Public Leaderboard View (exposes only display_name, mode, world_id, score, rank — no emails or ids)
create or replace view public.leaderboard as
with best_per_user as (
  select distinct on (s.mode, s.user_id)
    coalesce(p.display_name, 'Trainer') as display_name,
    s.mode,
    s.world_id,
    s.score,
    s.created_at
  from public.scores s
  left join public.profiles p on p.id = s.user_id
  order by s.mode, s.user_id, s.score desc, s.created_at asc
)
select
  display_name,
  mode,
  world_id,
  score,
  row_number() over (partition by mode order by score desc, created_at asc) as rank
from best_per_user;

grant select on public.leaderboard to anon, authenticated;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.currencies enable row level security;
alter table public.owned_pokemon enable row level security;
alter table public.pokemon_progress enable row level security;
alter table public.unlocked_worlds enable row level security;
alter table public.mission_progress enable row level security;
alter table public.daily_state enable row level security;
alter table public.settings enable row level security;
alter table public.scores enable row level security;

-- Profiles (id = auth.uid())
create policy "profiles_own_all" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- User-owned tables
create policy "currencies_own_all" on public.currencies
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owned_pokemon_own_all" on public.owned_pokemon
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "pokemon_progress_own_all" on public.pokemon_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "unlocked_worlds_own_all" on public.unlocked_worlds
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "mission_progress_own_all" on public.mission_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "daily_state_own_all" on public.daily_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "settings_own_all" on public.settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Scores: owner can select/insert/delete own rows
create policy "scores_own_select" on public.scores
  for select using (auth.uid() = user_id);

create policy "scores_own_insert" on public.scores
  for insert with check (auth.uid() = user_id);

create policy "scores_own_delete" on public.scores
  for delete using (auth.uid() = user_id);
