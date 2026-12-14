-- PokéFly – Sky Adventure: Boosters, Summoning Banners, Pity & Capture Encounter Tables
-- All authoritative RNG rolls, pity updates, ball consumption, and reward grants MUST run
-- inside server-side Supabase Edge Functions with SUPABASE_SERVICE_ROLE_KEY.

create table if not exists public.booster_inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  booster_id text not null,
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, booster_id)
);

create table if not exists public.active_boosters (
  user_id uuid not null references auth.users(id) on delete cascade,
  booster_id text not null,
  activated_at timestamptz not null default now(),
  expires_at timestamptz not null,
  source text not null default 'inventory',
  primary key (user_id, booster_id)
);

create table if not exists public.poke_ball_inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  ball_id text not null,
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, ball_id)
);

create table if not exists public.summon_pity (
  user_id uuid not null references auth.users(id) on delete cascade,
  banner_id text not null,
  pity_count integer not null default 0 check (pity_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, banner_id)
);

create table if not exists public.summon_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tx_id text unique not null,
  banner_id text not null,
  pokemon_id text not null,
  rarity text not null,
  is_duplicate boolean not null default false,
  was_pity_guaranteed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.capture_encounters (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  summon_tx_id text unique not null,
  pokemon_id text not null,
  rarity text not null,
  attempts_used integer not null default 0 check (attempts_used >= 0),
  max_attempts integer not null default 5,
  status text not null default 'active' check (status in ('active', 'caught', 'escaped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable RLS
alter table public.booster_inventory enable row level security;
alter table public.active_boosters enable row level security;
alter table public.poke_ball_inventory enable row level security;
alter table public.summon_pity enable row level security;
alter table public.summon_history enable row level security;
alter table public.capture_encounters enable row level security;

-- Read-only policies for users; authoritative mutations happen via service_role Edge Functions
create policy "booster_inv_own_select" on public.booster_inventory for select using (auth.uid() = user_id);
create policy "active_boosters_own_select" on public.active_boosters for select using (auth.uid() = user_id);
create policy "ball_inv_own_select" on public.poke_ball_inventory for select using (auth.uid() = user_id);
create policy "summon_pity_own_select" on public.summon_pity for select using (auth.uid() = user_id);
create policy "summon_hist_own_select" on public.summon_history for select using (auth.uid() = user_id);
create policy "capture_enc_own_select" on public.capture_encounters for select using (auth.uid() = user_id);
