import { GameModeId } from "../game/config";
import { getLocalDateKey, pickDailyMissions } from "../game/missions/DailyMissionService";

export interface PlayerProfile {
  id: string;
  name: string;
}

export interface PlayerSettings {
  muted: boolean;
  sfxVolume: number;
  screenShake: boolean;
}

export interface PokemonMissionStats {
  bestScore: number;
  abilityUses: number;
  bossesDefeated: number;
}

export interface DailyMissionsState {
  dateKey: string;
  missionIds: string[];
  progress: Record<string, number>;
  claimedIds: string[];
  streak: number;
  lastActiveDate: string | null;
}

export const CURRENT_SAVE_VERSION = 2;

export interface PlayerSaveData {
  saveVersion: number;
  profile: PlayerProfile;
  coins: number;
  pokeBalls: number;
  ownedPokemonIds: string[];
  evolvedPokemonIds: string[];
  unlockedWorldIds: string[];
  selectedPokemonId: string;
  selectedMode: GameModeId;
  selectedWorldId: string;
  bestScores: Record<GameModeId, number>;
  completedChallenges: string[];
  pokemonStats: Record<string, PokemonMissionStats>;
  dailyMissions: DailyMissionsState;
  settings: PlayerSettings;
}

export interface StorageAdapter {
  load(): PlayerSaveData;
  save(data: PlayerSaveData): void;
  reset(): PlayerSaveData;
}

export const SAVE_STORAGE_KEY = "pokefly_save_v1";

export function createDefaultDailyMissions(dateKey = getLocalDateKey()): DailyMissionsState {
  const picked = pickDailyMissions(dateKey, 3);
  return {
    dateKey,
    missionIds: picked.map((m) => m.id),
    progress: {},
    claimedIds: [],
    streak: 1,
    lastActiveDate: dateKey,
  };
}

export function createDefaultSaveData(): PlayerSaveData {
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    profile: { id: "guest", name: "Trainer" },
    coins: 0,
    pokeBalls: 0,
    ownedPokemonIds: ["pikachu"],
    evolvedPokemonIds: [],
    unlockedWorldIds: ["sky"],
    selectedPokemonId: "pikachu",
    selectedMode: "classic",
    selectedWorldId: "sky",
    bestScores: {
      classic: 0,
      time_trial: 0,
      hardcore: 0,
      survival: 0,
      challenge: 0,
      endless: 0,
    },
    completedChallenges: [],
    pokemonStats: {},
    dailyMissions: createDefaultDailyMissions(),
    settings: {
      muted: false,
      sfxVolume: 1,
      screenShake: true,
    },
  };
}

export function migrateSaveData(parsed: Partial<PlayerSaveData> & { saveVersion?: number }): PlayerSaveData {
  const defaults = createDefaultSaveData();
  const owned = Array.isArray(parsed.ownedPokemonIds)
    ? parsed.ownedPokemonIds.filter((x): x is string => typeof x === "string")
    : defaults.ownedPokemonIds;
  if (!owned.includes("pikachu")) owned.unshift("pikachu");

  const unlockedWorlds = Array.isArray(parsed.unlockedWorldIds)
    ? parsed.unlockedWorldIds.filter((x): x is string => typeof x === "string")
    : ["sky"];
  if (!unlockedWorlds.includes("sky")) unlockedWorlds.unshift("sky");

  const selectedPokemon =
    typeof parsed.selectedPokemonId === "string" && owned.includes(parsed.selectedPokemonId)
      ? parsed.selectedPokemonId
      : "pikachu";

  const selectedWorld =
    typeof parsed.selectedWorldId === "string" && unlockedWorlds.includes(parsed.selectedWorldId)
      ? parsed.selectedWorldId
      : "sky";

  return {
    saveVersion: CURRENT_SAVE_VERSION,
    profile: {
      id: parsed.profile?.id ?? defaults.profile.id,
      name: parsed.profile?.name ?? defaults.profile.name,
    },
    coins: typeof parsed.coins === "number" && parsed.coins >= 0 ? parsed.coins : 0,
    pokeBalls:
      typeof parsed.pokeBalls === "number" && parsed.pokeBalls >= 0 ? parsed.pokeBalls : 0,
    ownedPokemonIds: owned,
    evolvedPokemonIds: Array.isArray(parsed.evolvedPokemonIds)
      ? parsed.evolvedPokemonIds.filter((x): x is string => typeof x === "string")
      : [],
    unlockedWorldIds: unlockedWorlds,
    selectedPokemonId: selectedPokemon,
    selectedMode: parsed.selectedMode ?? defaults.selectedMode,
    selectedWorldId: selectedWorld,
    bestScores: {
      ...defaults.bestScores,
      ...(parsed.bestScores ?? {}),
    },
    completedChallenges: Array.isArray(parsed.completedChallenges)
      ? parsed.completedChallenges.filter((x): x is string => typeof x === "string")
      : [],
    pokemonStats: parsed.pokemonStats ?? {},
    dailyMissions: parsed.dailyMissions ?? defaults.dailyMissions,
    settings: {
      muted: Boolean(parsed.settings?.muted ?? defaults.settings.muted),
      sfxVolume:
        typeof parsed.settings?.sfxVolume === "number"
          ? Math.max(0, Math.min(1, parsed.settings.sfxVolume))
          : defaults.settings.sfxVolume,
      screenShake:
        typeof parsed.settings?.screenShake === "boolean"
          ? parsed.settings.screenShake
          : defaults.settings.screenShake,
    },
  };
}

export class LocalStorageAdapter implements StorageAdapter {
  private readonly key: string;

  constructor(key = SAVE_STORAGE_KEY) {
    this.key = key;
  }

  load(): PlayerSaveData {
    const defaults = createDefaultSaveData();
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
      return migrateSaveData(parsed);
    } catch {
      return defaults;
    }
  }

  save(data: PlayerSaveData): void {
    try {
      localStorage.setItem(this.key, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }

  reset(): PlayerSaveData {
    const defaults = createDefaultSaveData();
    try {
      localStorage.removeItem(this.key);
    } catch {
      // Ignore storage errors
    }
    this.save(defaults);
    return defaults;
  }
}

export const defaultStorageAdapter = new LocalStorageAdapter();
