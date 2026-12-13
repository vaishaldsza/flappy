import { GameModeId } from "../game/config";
import { PlayerSaveData, PokemonMissionStats } from "./StorageAdapter";

export const GUEST_BACKUP_KEY = "pokefly_guest_backup_v1";

export function hasGuestProgress(data: PlayerSaveData): boolean {
  const hasCoins = data.coins > 0 || data.pokeBalls > 0;
  const hasPokemon = data.ownedPokemonIds.length > 1 || data.evolvedPokemonIds.length > 0;
  const hasWorlds = data.unlockedWorldIds.length > 1;
  const hasScores = Object.values(data.bestScores).some((s) => s > 0);
  return hasCoins || hasPokemon || hasWorlds || hasScores;
}

/**
 * Conflict-resolution merge between local guest/cached data and cloud data:
 * - currencies: cloud wins unless `hasUnsyncedLocal` is true
 * - ownedPokemonIds / evolvedPokemonIds / unlockedWorldIds / completedChallenges: union
 * - bestScores / pokemonStats: max
 * - dailyMissions: claimed wins (union), progress = max on matching date, streak = higher lastActiveDate wins
 * Idempotent: merge(merge(local, cloud), cloud) === merge(local, cloud).
 */
export function mergeSaveData(
  local: PlayerSaveData,
  cloud: PlayerSaveData,
  hasUnsyncedLocal = false
): PlayerSaveData {
  const union = (a: string[], b: string[]): string[] => Array.from(new Set([...a, ...b]));

  const ownedPokemonIds = union(cloud.ownedPokemonIds, local.ownedPokemonIds);
  const evolvedPokemonIds = union(cloud.evolvedPokemonIds, local.evolvedPokemonIds);
  const unlockedWorldIds = union(cloud.unlockedWorldIds, local.unlockedWorldIds);
  const completedChallenges = union(cloud.completedChallenges, local.completedChallenges);

  const bestScores = { ...cloud.bestScores };
  for (const mode of Object.keys(local.bestScores) as GameModeId[]) {
    bestScores[mode] = Math.max(cloud.bestScores[mode] ?? 0, local.bestScores[mode] ?? 0);
  }

  const pokemonStats: Record<string, PokemonMissionStats> = { ...cloud.pokemonStats };
  for (const [pid, lStats] of Object.entries(local.pokemonStats)) {
    const cStats = pokemonStats[pid] ?? { bestScore: 0, abilityUses: 0, bossesDefeated: 0 };
    pokemonStats[pid] = {
      bestScore: Math.max(cStats.bestScore, lStats.bestScore),
      abilityUses: Math.max(cStats.abilityUses, lStats.abilityUses),
      bossesDefeated: Math.max(cStats.bossesDefeated, lStats.bossesDefeated),
    };
  }

  // Daily missions merge
  const sameDate = local.dailyMissions.dateKey === cloud.dailyMissions.dateKey;
  const localLast = local.dailyMissions.lastActiveDate ?? "";
  const cloudLast = cloud.dailyMissions.lastActiveDate ?? "";
  const localNewerStreak = localLast > cloudLast;

  const dailyProgress: Record<string, number> = { ...cloud.dailyMissions.progress };
  if (sameDate) {
    for (const [mId, val] of Object.entries(local.dailyMissions.progress)) {
      dailyProgress[mId] = Math.max(dailyProgress[mId] ?? 0, val);
    }
  }

  const dailyClaimed = sameDate
    ? union(cloud.dailyMissions.claimedIds, local.dailyMissions.claimedIds)
    : cloud.dailyMissions.claimedIds;

  return {
    saveVersion: cloud.saveVersion,
    profile: cloud.profile.id !== "guest" ? cloud.profile : local.profile,
    coins: hasUnsyncedLocal ? Math.max(local.coins, cloud.coins) : cloud.coins,
    pokeBalls: hasUnsyncedLocal ? Math.max(local.pokeBalls, cloud.pokeBalls) : cloud.pokeBalls,
    ownedPokemonIds,
    evolvedPokemonIds,
    unlockedWorldIds,
    selectedPokemonId: ownedPokemonIds.includes(cloud.selectedPokemonId)
      ? cloud.selectedPokemonId
      : local.selectedPokemonId,
    selectedMode: cloud.selectedMode,
    selectedWorldId: unlockedWorldIds.includes(cloud.selectedWorldId)
      ? cloud.selectedWorldId
      : local.selectedWorldId,
    bestScores,
    completedChallenges,
    pokemonStats,
    dailyMissions: {
      dateKey: cloud.dailyMissions.dateKey,
      missionIds: cloud.dailyMissions.missionIds,
      progress: dailyProgress,
      claimedIds: dailyClaimed,
      streak: localNewerStreak ? local.dailyMissions.streak : cloud.dailyMissions.streak,
      lastActiveDate: localNewerStreak
        ? local.dailyMissions.lastActiveDate
        : cloud.dailyMissions.lastActiveDate,
    },
    settings: cloud.settings,
  };
}

export function saveGuestBackup(data: PlayerSaveData): void {
  try {
    localStorage.setItem(GUEST_BACKUP_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export function clearGuestBackup(): void {
  try {
    localStorage.removeItem(GUEST_BACKUP_KEY);
  } catch {
    // Ignore storage errors
  }
}
