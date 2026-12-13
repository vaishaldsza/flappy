import { DAILY_MISSIONS, DailyMissionDef } from "../../data/missions";

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y ?? 2026, (m ?? 1) - 1, (d ?? 1) - 1);
  return getLocalDateKey(dt);
}

/** Deterministic seeded PRNG (Mulberry32) from YYYY-MM-DD */
function seededRng(dateKey: string): () => number {
  let seed = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    seed ^= dateKey.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickDailyMissions(dateKey: string, count = 3): DailyMissionDef[] {
  const pool = [...DAILY_MISSIONS];
  const rand = seededRng(dateKey);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function computeStreak(
  lastActiveDate: string | null,
  todayKey: string,
  prevStreak: number
): number {
  if (!lastActiveDate) return 1;
  if (lastActiveDate === todayKey) return Math.max(1, prevStreak);
  if (lastActiveDate === getPreviousDateKey(todayKey)) {
    return prevStreak + 1;
  }
  return 1;
}

export function getStreakBonusMultiplier(streak: number): number {
  // +10% per consecutive day, capped at +50%
  return 1 + Math.min(0.5, Math.max(0, streak - 1) * 0.1);
}

export function getMsUntilLocalMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}
