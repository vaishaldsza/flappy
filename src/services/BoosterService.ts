import { BOOSTER_BY_ID, BoosterId } from "../data/boosters";

export interface ActiveBoosterEntry {
  boosterId: BoosterId;
  activatedAtMs: number;
  expiresAtMs: number;
  source: "inventory" | "event" | "admin";
}

export function isBoosterActive(
  activeBoosters: ActiveBoosterEntry[],
  boosterId: BoosterId,
  nowMs = Date.now()
): boolean {
  return activeBoosters.some((b) => b.boosterId === boosterId && b.expiresAtMs > nowMs);
}

export function getActiveBoosterRemainingMs(
  activeBoosters: ActiveBoosterEntry[],
  boosterId: BoosterId,
  nowMs = Date.now()
): number {
  const entry = activeBoosters.find((b) => b.boosterId === boosterId && b.expiresAtMs > nowMs);
  return entry ? Math.max(0, entry.expiresAtMs - nowMs) : 0;
}

export function pruneExpiredBoosters(
  activeBoosters: ActiveBoosterEntry[],
  nowMs = Date.now()
): ActiveBoosterEntry[] {
  return activeBoosters.filter((b) => b.expiresAtMs > nowMs);
}

/**
 * Activates a booster or EXTENDS an already active identical booster up to its max stack duration.
 * Identical boosters never multiply together.
 */
export function activateOrExtendBooster(
  activeBoosters: ActiveBoosterEntry[],
  boosterId: BoosterId,
  nowMs = Date.now(),
  source: ActiveBoosterEntry["source"] = "inventory"
): ActiveBoosterEntry[] {
  const def = BOOSTER_BY_ID[boosterId];
  const alive = pruneExpiredBoosters(activeBoosters, nowMs);
  const existing = alive.find((b) => b.boosterId === boosterId);

  if (existing) {
    const nextExpires = Math.min(
      nowMs + def.maxStackDurationMs,
      existing.expiresAtMs + def.durationMs
    );
    return alive.map((b) =>
      b.boosterId === boosterId ? { ...b, expiresAtMs: nextExpires } : b
    );
  }

  return [
    ...alive,
    {
      boosterId,
      activatedAtMs: nowMs,
      expiresAtMs: nowMs + def.durationMs,
      source,
    },
  ];
}

export function formatRemainingDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
