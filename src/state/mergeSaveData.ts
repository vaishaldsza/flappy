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

  const localIntro = local.trainerIntro;
  const cloudIntro = cloud.trainerIntro;
  const useLocalStarterOnly =
    localIntro.introCompleted &&
    !cloudIntro.introCompleted &&
    cloud.ownedPokemonIds.length <= 1 &&
    local.ownedPokemonIds.length === 1;
  const useCloudStarterOnly =
    cloudIntro.introCompleted &&
    !localIntro.introCompleted &&
    local.ownedPokemonIds.length <= 1 &&
    cloud.ownedPokemonIds.length === 1;
  const ownedPokemonIds = useLocalStarterOnly
    ? [...local.ownedPokemonIds]
    : useCloudStarterOnly
      ? [...cloud.ownedPokemonIds]
      : union(cloud.ownedPokemonIds, local.ownedPokemonIds);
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

  const mergedIntroCompleted = Boolean(cloudIntro.introCompleted || localIntro.introCompleted);
  const mergedAvatar = cloudIntro.avatar ?? localIntro.avatar ?? null;
  const mergedStarter = cloudIntro.starterPokemonId ?? localIntro.starterPokemonId ?? null;
  const mergedReplayCount = Math.max(cloudIntro.introReplayCount, localIntro.introReplayCount);
  const mergedCreatedAt = cloudIntro.createdAt ?? localIntro.createdAt ?? null;
  const mergedStoryProgress = Math.max(cloudIntro.storyProgress, localIntro.storyProgress);
  const mergedProfile =
    cloud.profile.id !== "guest"
      ? {
          ...cloud.profile,
          name:
            cloud.profile.name && cloud.profile.name !== "Trainer"
              ? cloud.profile.name
              : local.profile.name,
          avatar: mergedAvatar,
          starterPokemonId: mergedStarter,
          introCompleted: mergedIntroCompleted,
          introReplayCount: mergedReplayCount,
          createdAt: mergedCreatedAt,
          storyProgress: mergedStoryProgress,
        }
      : {
          ...local.profile,
          avatar: mergedAvatar,
          starterPokemonId: mergedStarter,
          introCompleted: mergedIntroCompleted,
          introReplayCount: mergedReplayCount,
          createdAt: mergedCreatedAt,
          storyProgress: mergedStoryProgress,
        };

  return {
    saveVersion: cloud.saveVersion,
    profile: mergedProfile,
    trainerIntro: {
      avatar: mergedAvatar,
      starterPokemonId: mergedStarter,
      introCompleted: mergedIntroCompleted,
      introReplayCount: mergedReplayCount,
      createdAt: mergedCreatedAt,
      storyProgress: mergedStoryProgress,
    },
    classicDifficulty: local.classicDifficulty ?? cloud.classicDifficulty,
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
    economy: {
      ...cloud.economy,
      ownedAccessories: union(cloud.economy.ownedAccessories, local.economy.ownedAccessories),
      equippedAccessories: {
        ...local.economy.equippedAccessories,
        ...cloud.economy.equippedAccessories,
      },
      pass: {
        ...cloud.economy.pass,
        xp: Math.max(cloud.economy.pass.xp, local.economy.pass.xp),
        isPremium: Boolean(cloud.economy.pass.isPremium || local.economy.pass.isPremium),
        claimedFreeLevels: Array.from(
          new Set([
            ...cloud.economy.pass.claimedFreeLevels,
            ...local.economy.pass.claimedFreeLevels,
          ])
        ),
        claimedPremiumLevels: Array.from(
          new Set([
            ...cloud.economy.pass.claimedPremiumLevels,
            ...local.economy.pass.claimedPremiumLevels,
          ])
        ),
      },
      processedOrderIds: union(
        cloud.economy.processedOrderIds,
        local.economy.processedOrderIds
      ),
      transactions:
        cloud.economy.transactions.length >= local.economy.transactions.length
          ? cloud.economy.transactions
          : local.economy.transactions,
    },
    gacha: {
      ...cloud.gacha,
      boosterInventory: {
        ...local.gacha.boosterInventory,
        ...cloud.gacha.boosterInventory,
      },
      ballInventory: {
        ...local.gacha.ballInventory,
        ...cloud.gacha.ballInventory,
      },
      pityByBanner: {
        ...local.gacha.pityByBanner,
        ...cloud.gacha.pityByBanner,
      },
      processedGachaTxIds: union(
        cloud.gacha.processedGachaTxIds,
        local.gacha.processedGachaTxIds
      ),
      activeEncounter: local.gacha.activeEncounter ?? cloud.gacha.activeEncounter,
    },
    settings: {
      ...cloud.settings,
      display: local.settings.display ?? cloud.settings.display,
    },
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
