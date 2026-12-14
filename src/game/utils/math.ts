import { CLASSIC_DIFFICULTIES, ClassicDifficulty, CONFIG, GameModeConfig } from "../config";

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpColorInt(colorA: number, colorB: number, t: number): number {
  const r1 = (colorA >> 16) & 0xff;
  const g1 = (colorA >> 8) & 0xff;
  const b1 = colorA & 0xff;

  const r2 = (colorB >> 16) & 0xff;
  const g2 = (colorB >> 8) & 0xff;
  const b2 = colorB & 0xff;

  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));

  return (r << 16) | (g << 8) | b;
}

/**
 * Circle vs Axis-Aligned Bounding Box (AABB) collision check.
 */
export function circleIntersectsRect(
  cx: number,
  cy: number,
  radius: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  if (rw <= 0 || rh <= 0) return false;
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

/**
 * Circle vs Oriented Rectangle (rotated around its center) collision check.
 */
export function circleIntersectsOrientedRect(
  cx: number,
  cy: number,
  radius: number,
  rectCx: number,
  rectCy: number,
  rw: number,
  rh: number,
  angle: number
): boolean {
  const dx = cx - rectCx;
  const dy = cy - rectCy;
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const localX = dx * cos - dy * sin;
  const localY = dx * sin + dy * cos;
  return circleIntersectsRect(localX, localY, radius, -rw / 2, -rh / 2, rw, rh);
}

export interface DifficultyValues {
  speed: number;
  gap: number;
  spawnInterval: number;
}

export function computeDifficulty(
  mode: GameModeConfig,
  score: number,
  wave: number,
  classicDifficulty: ClassicDifficulty = "intermediate"
): DifficultyValues {
  const D = CONFIG.DIFFICULTY;
  const effectiveScore = mode.waveSize ? score + (wave - 1) * 4 : score;

  let speed: number = D.BASE_PIPE_SPEED;
  let gap: number = D.BASE_PIPE_GAP;
  let spawnInterval: number = D.BASE_SPAWN_INTERVAL;

  if (mode.dynamicDifficulty) {
    speed = Math.min(D.MAX_PIPE_SPEED, D.BASE_PIPE_SPEED + effectiveScore * D.SPEED_PER_POINT);
    gap = Math.max(D.MIN_PIPE_GAP, D.BASE_PIPE_GAP - effectiveScore * D.GAP_REDUCTION_PER_POINT);
    spawnInterval = Math.max(
      D.MIN_SPAWN_INTERVAL,
      D.BASE_SPAWN_INTERVAL - effectiveScore * D.SPAWN_REDUCTION_PER_POINT
    );
  }

  speed *= mode.speedMultiplier;
  gap = Math.max(88, gap * mode.gapMultiplier);

  if (mode.id === "classic") {
    const diff = CLASSIC_DIFFICULTIES[classicDifficulty] ?? CLASSIC_DIFFICULTIES.intermediate;
    speed *= diff.speedMultiplier;
    gap = Math.max(88, gap * diff.gapMultiplier);
    spawnInterval *= diff.spawnIntervalMultiplier;
  }

  return { speed, gap, spawnInterval };
}
