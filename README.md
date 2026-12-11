# Flappy Bird (HTML5 Canvas)

A feature-rich, single-page Flappy Bird clone built with HTML5 Canvas, CSS, and vanilla JavaScript — no frameworks or external assets required.

## How to Run

Simply open `index.html` directly in any modern desktop or mobile web browser.

## Controls

- **Flap / Start**: `Space`, Left Click, or Tap
- **Mode Select**: Arrow Keys + `Space`/`Enter`, or Click/Tap a mode card
- **Super Wings Flight**: `Up`/`Down` (`W`/`S`), pointer/touch drag, or tap-to-rise
- **Pause / Resume**: `P`, `Esc`, or the Pause button (`⏸`)
- **Mute / Unmute Sound**: `M` key or the speaker button (`🔊`)
- **Restart (Game Over)**: `Space`, `Enter`, or click **Restart**

## Game Modes

Each mode saves its own best score in `localStorage`:

- **Classic**: Original Flappy Bird rules (no power-ups, no dynamic difficulty).
- **Time Trial**: 60-second countdown — score as many points as possible before time runs out.
- **Hardcore**: Faster pipes, tighter gaps, and no power-ups.
- **Survival**: Escalating waves with `"Wave N"` banners and brief breathers between waves.
- **Challenge**: Progressive missions (e.g., score without touching the ceiling, collect power-ups, pass moving/hazard obstacles).
- **Endless**: Continuous play with all obstacle types, power-ups, coins, and day/night cycle.

## Obstacles & Power-Ups

- **Obstacles**: Standard pipes, vertically moving pipes, horizontally oscillating pipes, wooden barriers, rotating hazard bars, and disappearing pipes (solid only when opacity > 0.5).
- **Power-Ups**:
  - **Shield** (`🛡`): Absorbs one collision and grants brief invincibility.
  - **Score Magnet** (`🧲`, 8s): Pulls nearby bonus coins toward the bird.
  - **Slow Motion** (`⏱`, 5s): Slows obstacles to 50% speed.
  - **Super Wings** (`🪽`, 3s): Gravity-free flight with a safe landing when it ends.
- **Day/Night Cycle**: Sky, clouds, twinkling stars, pipes, and ground smoothly transition through Day, Sunset, Night, and Sunrise.

## Tuning

All physics, difficulty curves, obstacle parameters, power-up durations, and mode definitions live in the `CONFIG`, `MODES`, and `CHALLENGES` objects at the top of `game.js`.
