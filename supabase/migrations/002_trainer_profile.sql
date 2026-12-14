-- PokéFly – Sky Adventure: Trainer Intro & Profile Columns
-- Safe to run multiple times on existing Supabase projects.

alter table public.profiles
  add column if not exists avatar text
    check (avatar is null or avatar in ('boy', 'girl')),
  add column if not exists starter_pokemon_id text
    check (starter_pokemon_id is null or starter_pokemon_id in ('pikachu', 'pidgey', 'rowlet')),
  add column if not exists intro_completed boolean not null default false,
  add column if not exists intro_replay_count integer not null default 0 check (intro_replay_count >= 0),
  add column if not exists story_progress integer not null default 0 check (story_progress >= 0);
