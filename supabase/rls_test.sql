-- Manual / pgTAP-style RLS Verification Script for PokéFly
-- Run inside a rolled-back transaction in Supabase SQL Editor to verify RLS isolation.

begin;

-- Simulate User A
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

insert into public.profiles (id, display_name) values ('11111111-1111-1111-1111-111111111111', 'AshKetchum');
insert into public.currencies (user_id, coins, poke_balls) values ('11111111-1111-1111-1111-111111111111', 250, 3);
insert into public.scores (user_id, mode, world_id, pokemon_id, score)
  values ('11111111-1111-1111-1111-111111111111', 'endless', 'sky', 'pikachu', 42);

-- Simulate User B trying to read/modify User A's rows
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

-- Expect 0 rows returned for User A's currencies
select count(*) as user_a_currencies_visible_to_b from public.currencies
  where user_id = '11111111-1111-1111-1111-111111111111';

-- Expect public.leaderboard view to expose AshKetchum's score without email or user_id
select display_name, mode, score, rank from public.leaderboard where mode = 'endless';

-- Expect INSERT into User A's scores as User B to fail with RLS violation:
-- insert into public.scores (user_id, mode, world_id, pokemon_id, score)
--   values ('11111111-1111-1111-1111-111111111111', 'endless', 'sky', 'pikachu', 999);

rollback;
