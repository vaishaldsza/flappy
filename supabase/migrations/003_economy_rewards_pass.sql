-- PokéFly – Sky Adventure: Economy, Rewards, Accessories, Pass & Payment Tables
-- All tables enforce Row Level Security (RLS). Currency grants & payment verification
-- MUST happen server-side (Supabase Edge Functions / RPC), never from unverified clients.

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  reason text not null,
  balance_after integer not null check (balance_after >= 0),
  idempotency_key text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.login_rewards (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_day integer not null default 1 check (current_day between 1 and 7),
  streak integer not null default 0 check (streak >= 0),
  last_claim_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.monthly_login_rewards (
  user_id uuid not null references auth.users(id) on delete cascade,
  month_key text not null,
  claimed_days integer[] not null default '{}',
  last_claim_date date,
  updated_at timestamptz not null default now(),
  primary key (user_id, month_key)
);

create table if not exists public.owned_accessories (
  user_id uuid not null references auth.users(id) on delete cascade,
  accessory_id text not null,
  acquired_at timestamptz not null default now(),
  primary key (user_id, accessory_id)
);

create table if not exists public.equipped_accessories (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot text not null,
  accessory_id text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);

create table if not exists public.pokemon_passes (
  id text primary key,
  name text not null,
  theme text not null,
  start_date timestamptz not null,
  end_date timestamptz not null,
  xp_per_level integer not null default 200,
  max_level integer not null default 50
);

create table if not exists public.pokemon_pass_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  season_id text not null references public.pokemon_passes(id),
  xp integer not null default 0 check (xp >= 0),
  is_premium boolean not null default false,
  claimed_free_levels integer[] not null default '{}',
  claimed_premium_levels integer[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, season_id)
);

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'stripe')),
  provider_order_id text unique not null,
  package_id text not null,
  currency text not null,
  amount_minor integer not null check (amount_minor > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.payment_orders(id) on delete cascade,
  provider_payment_id text unique not null,
  coins_granted integer not null check (coins_granted >= 0),
  verified_at timestamptz not null default now()
);

create table if not exists public.reward_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  claim_key text not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, claim_key)
);

-- Enable Row Level Security (RLS)
alter table public.wallet_transactions enable row level security;
alter table public.login_rewards enable row level security;
alter table public.monthly_login_rewards enable row level security;
alter table public.owned_accessories enable row level security;
alter table public.equipped_accessories enable row level security;
alter table public.pokemon_passes enable row level security;
alter table public.pokemon_pass_progress enable row level security;
alter table public.payment_orders enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.reward_claims enable row level security;

-- Read-only policies for users on sensitive ledger/payment tables (writes via service_role Edge Functions)
create policy "wallet_tx_own_select" on public.wallet_transactions for select using (auth.uid() = user_id);
create policy "payment_orders_own_select" on public.payment_orders for select using (auth.uid() = user_id);
create policy "payment_tx_own_select" on public.payment_transactions
  for select using (exists (select 1 from public.payment_orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "passes_public_read" on public.pokemon_passes for select using (true);

-- User-scoped policies
create policy "login_rewards_own_all" on public.login_rewards for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "monthly_login_own_all" on public.monthly_login_rewards for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owned_acc_own_all" on public.owned_accessories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "equipped_acc_own_all" on public.equipped_accessories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "pass_progress_own_select" on public.pokemon_pass_progress for select using (auth.uid() = user_id);
create policy "reward_claims_own_select" on public.reward_claims for select using (auth.uid() = user_id);
