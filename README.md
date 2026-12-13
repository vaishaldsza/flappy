# PokéFly – Sky Adventure

> **Personal Fan Project Notice:** This is a personal fan project referencing third-party IP. Keep deployments **private** (e.g., Vercel Password Protection or a private repository) and **do not** monetize or publicly distribute it.

A Flappy Bird-inspired sky adventure built with **Vite**, **React 19**, **TypeScript (strict)**, **GSAP**, **Phaser 3**, and optional **Supabase** cloud sync & global leaderboards.

## Setup & Scripts

```bash
npm install
npm run dev            # Start Vite dev server
npm run typecheck      # Strict TypeScript check
npm test               # Run Vitest unit, soak & component tests
npm run lint           # Run ESLint
npm run build          # Production build (dist/)
npm run preview        # Preview production build
npm run sim:economy    # Run economy & unlock-pace simulation
npm run check:assets   # Audit custom sprites vs procedural placeholders
```

## Features

- **6 Game Modes:** Classic, Time Trial (60s), Hardcore, Survival (waves), Challenge (5 missions), Endless.
- **6 Pokémon & Abilities:** Pikachu (Thunder Shield), Charizard (Fire Dash), Dragonite (Air Boost), Pidgeot (Wind Control), Gengar (Phase Through), Rayquaza (Dragon Surge), each with distinct flap/gravity/hitbox tuning and Stage 2 Evolutions.
- **5 Worlds & Hazards:** Sky (Wind Gusts), Forest (Swaying Vines), Volcano (Falling Embers), Ocean (Ocean Current), Space (Low-G Zones), plus Day/Night cycle.
- **Boss Battles:** Data-driven bosses every 25 pipes (telegraphed lane sweeps, coin + Poké Ball rewards).
- **Daily Missions & Streak:** 3 seeded daily missions resetting at local midnight with up to +50% streak bonus.
- **Optional Supabase Cloud Sync:** Guest Mode (`localStorage`) out of the box; optional Email/Google Auth, cloud saves, offline sync queue, guest migration, and Top 50 Global Leaderboard.

## Controls

- **Flap / Start**: `Space`, Left Click, or Tap
- **Activate Ability**: `Shift`, `E`, or the on-screen Ability button
- **Super Wings Flight**: `Up`/`Down` (`W`/`S`) or pointer/touch drag
- **Pause / Resume**: `P`, `Esc`, or Pause button (`⏸`)
- **Mute / Unmute**: `M` or Speaker button (`🔊`)

## Balancing & Custom Assets

- All tunables live in `src/data/balance.ts` (`RARITY_COSTS`, `DIFFICULTY`, `POWERUPS`, `BOSS`, `EVOLUTION`).
- Drop custom PNGs into `public/assets/pokemon/<id>.png` (4x 64×64 horizontal strip), `public/assets/pokemon/<id>-evolved.png`, `public/assets/bosses/<id>.png`, and `public/assets/worlds/<id>/bg.png`. Run `npm run check:assets` to verify dimensions.

## Vercel Deployment

1. Connect your private GitHub repository to **Vercel**.
2. Set **Framework Preset**: `Vite`, **Build Command**: `npm run build`, **Output Directory**: `dist`.
3. (Optional) Add Environment Variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. In Supabase **Authentication → URL Configuration**, add your Vercel deployment URL to **Redirect URLs**.
5. Enable **Vercel Password Protection** (or keep the project private) per the fan-project notice above.
