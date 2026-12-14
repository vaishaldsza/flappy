import {
  ACTIVE_SEASON,
  EquipSlot,
  getIsoWeekKey,
  getLocalMonthKey,
} from "../data/economy";
import { ClassicDifficulty, GameModeId } from "../game/config";
import { getLocalDateKey, pickDailyMissions } from "../game/missions/DailyMissionService";
import { LanguageCode } from "../i18n/translations";
import { createDefaultGachaState, GachaState } from "./gachaReducer";

export interface WalletTransaction {
  id: string;
  amount: number; // positive = earned, negative = spent
  reason: string;
  timestamp: string;
  balanceAfter: number;
}

export interface DailyLoginState {
  currentDay: number; // 1..7
  streak: number;
  lastClaimDate: string | null;
  brokenStreakNotice: boolean;
}

export interface MonthlyLoginState {
  monthKey: string;
  claimedDays: number[]; // 1..30
  lastClaimDate: string | null;
}

export interface PassProgressState {
  seasonId: string;
  xp: number;
  isPremium: boolean;
  claimedFreeLevels: number[];
  claimedPremiumLevels: number[];
}

export interface ExtendedMissionsState {
  weekKey: string;
  monthKey: string;
  dailyProgress: Record<string, number>;
  dailyClaimedIds: string[];
  weeklyProgress: Record<string, number>;
  weeklyClaimedIds: string[];
  monthlyProgress: Record<string, number>;
  monthlyClaimedIds: string[];
}

export interface PlayerEconomyState {
  ownedAccessories: string[];
  equippedAccessories: Partial<Record<EquipSlot, string>>;
  dailyLogin: DailyLoginState;
  monthlyLogin: MonthlyLoginState;
  pass: PassProgressState;
  extendedMissions: ExtendedMissionsState;
  transactions: WalletTransaction[];
  processedOrderIds: string[];
}

export function createDefaultEconomyState(now = new Date()): PlayerEconomyState {
  return {
    ownedAccessories: [],
    equippedAccessories: {},
    dailyLogin: {
      currentDay: 1,
      streak: 0,
      lastClaimDate: null,
      brokenStreakNotice: false,
    },
    monthlyLogin: {
      monthKey: getLocalMonthKey(now),
      claimedDays: [],
      lastClaimDate: null,
    },
    pass: {
      seasonId: ACTIVE_SEASON.id,
      xp: 0,
      isPremium: false,
      claimedFreeLevels: [],
      claimedPremiumLevels: [],
    },
    extendedMissions: {
      weekKey: getIsoWeekKey(now),
      monthKey: getLocalMonthKey(now),
      dailyProgress: {},
      dailyClaimedIds: [],
      weeklyProgress: {},
      weeklyClaimedIds: [],
      monthlyProgress: {},
      monthlyClaimedIds: [],
    },
    transactions: [],
    processedOrderIds: [],
  };
}

export type TrainerAvatar = "boy" | "girl";
export type StarterPokemonId = "pikachu" | "pidgey" | "rowlet";

export interface TrainerIntroState {
  avatar: TrainerAvatar | null;
  starterPokemonId: StarterPokemonId | null;
  introCompleted: boolean;
  introReplayCount: number;
  createdAt: string | null;
  storyProgress: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatar?: TrainerAvatar | null;
  starterPokemonId?: StarterPokemonId | null;
  introCompleted?: boolean;
  introReplayCount?: number;
  createdAt?: string | null;
  storyProgress?: number;
}

export const DEFAULT_TRAINER_INTRO: TrainerIntroState = {
  avatar: null,
  starterPokemonId: null,
  introCompleted: false,
  introReplayCount: 0,
  createdAt: null,
  storyProgress: 0,
};

export function validateTrainerName(raw: string): {
  valid: boolean;
  trimmed: string;
  error: string | null;
} {
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (trimmed.length === 0) {
    return { valid: false, trimmed, error: "Please enter a trainer name." };
  }
  if (trimmed.length > 12) {
    return { valid: false, trimmed, error: "Name must be 12 characters or fewer." };
  }
  if (!/^[A-Za-z0-9\s'’\-_.]+$/.test(trimmed)) {
    return {
      valid: false,
      trimmed,
      error: "Use letters, numbers, spaces, hyphens, or apostrophes.",
    };
  }
  return { valid: true, trimmed, error: null };
}

export type DisplayMode = "auto" | "fullscreen" | "windowed";
export type AspectRatioPref = "auto" | "16:9" | "16:10" | "4:3" | "21:9" | "9:16";
export type ScreenFitMode = "fit" | "fill" | "maintain_aspect";
export type OrientationPref = "auto" | "landscape" | "portrait";

export interface DisplaySettings {
  displayMode: DisplayMode;
  aspectRatio: AspectRatioPref;
  uiScale: number;
  screenFit: ScreenFitMode;
  orientation: OrientationPref;
}

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  displayMode: "auto",
  aspectRatio: "auto",
  uiScale: 1,
  screenFit: "fit",
  orientation: "auto",
};

export interface PlayerSettings {
  muted: boolean;
  sfxVolume: number;
  screenShake: boolean;
  language: LanguageCode;
  display: DisplaySettings;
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

export const CURRENT_SAVE_VERSION = 3;

export interface PlayerSaveData {
  saveVersion: number;
  profile: PlayerProfile;
  trainerIntro: TrainerIntroState;
  classicDifficulty: ClassicDifficulty;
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
  economy: PlayerEconomyState;
  gacha: GachaState;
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
    trainerIntro: { ...DEFAULT_TRAINER_INTRO },
    classicDifficulty: "intermediate",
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
    economy: createDefaultEconomyState(),
    gacha: createDefaultGachaState(),
    settings: {
      muted: false,
      sfxVolume: 1,
      screenShake: true,
      language: "en",
      display: { ...DEFAULT_DISPLAY_SETTINGS },
    },
  };
}

function isExistingPlayerProgress(
  parsed: Partial<PlayerSaveData> & { saveVersion?: number },
  owned: string[],
  unlockedWorlds: string[],
  bestScores: Record<GameModeId, number>
): boolean {
  const hasCoins = typeof parsed.coins === "number" && parsed.coins > 0;
  const hasBalls = typeof parsed.pokeBalls === "number" && parsed.pokeBalls > 0;
  const hasPokemon = owned.length > 1 || (parsed.evolvedPokemonIds?.length ?? 0) > 0;
  const hasWorlds = unlockedWorlds.length > 1;
  const hasScores = Object.values(bestScores).some((s) => s > 0);
  const hasCustomName =
    typeof parsed.profile?.name === "string" &&
    parsed.profile.name.trim().length > 0 &&
    parsed.profile.name.trim() !== "Trainer";
  return hasCoins || hasBalls || hasPokemon || hasWorlds || hasScores || hasCustomName;
}

function normalizeClassicDifficulty(value: unknown): ClassicDifficulty {
  if (value === "easy" || value === "intermediate" || value === "hard") return value;
  return "intermediate";
}

function normalizeAvatar(value: unknown): TrainerAvatar | null {
  if (value === "boy" || value === "girl") return value;
  return null;
}

function normalizeStarter(value: unknown): StarterPokemonId | null {
  if (value === "pikachu" || value === "pidgey" || value === "rowlet") return value;
  return null;
}

function normalizeDisplaySettings(raw: Partial<DisplaySettings> | undefined): DisplaySettings {
  const dm: DisplayMode =
    raw?.displayMode === "fullscreen" || raw?.displayMode === "windowed" || raw?.displayMode === "auto"
      ? raw.displayMode
      : DEFAULT_DISPLAY_SETTINGS.displayMode;
  const ar: AspectRatioPref =
    raw?.aspectRatio === "16:9" ||
    raw?.aspectRatio === "16:10" ||
    raw?.aspectRatio === "4:3" ||
    raw?.aspectRatio === "21:9" ||
    raw?.aspectRatio === "9:16" ||
    raw?.aspectRatio === "auto"
      ? raw.aspectRatio
      : DEFAULT_DISPLAY_SETTINGS.aspectRatio;
  const sf: ScreenFitMode =
    raw?.screenFit === "fill" || raw?.screenFit === "maintain_aspect" || raw?.screenFit === "fit"
      ? raw.screenFit
      : DEFAULT_DISPLAY_SETTINGS.screenFit;
  const ori: OrientationPref =
    raw?.orientation === "landscape" || raw?.orientation === "portrait" || raw?.orientation === "auto"
      ? raw.orientation
      : DEFAULT_DISPLAY_SETTINGS.orientation;
  const uiScale =
    typeof raw?.uiScale === "number" && Number.isFinite(raw.uiScale)
      ? Math.max(0.75, Math.min(1.5, Math.round(raw.uiScale * 100) / 100))
      : DEFAULT_DISPLAY_SETTINGS.uiScale;
  return {
    displayMode: dm,
    aspectRatio: ar,
    uiScale,
    screenFit: sf,
    orientation: ori,
  };
}

function normalizeGachaState(raw: Partial<GachaState> | undefined): GachaState {
  const def = createDefaultGachaState();
  if (!raw) return def;
  const nowMs = Date.now();
  return {
    boosterInventory: { ...def.boosterInventory, ...(raw.boosterInventory ?? {}) },
    activeBoosters: Array.isArray(raw.activeBoosters)
      ? raw.activeBoosters.filter((b) => typeof b?.expiresAtMs === "number" && b.expiresAtMs > nowMs)
      : [],
    ballInventory: { ...def.ballInventory, ...(raw.ballInventory ?? {}) },
    summonTickets:
      typeof raw.summonTickets === "number" && raw.summonTickets >= 0
        ? raw.summonTickets
        : def.summonTickets,
    pityByBanner: raw.pityByBanner ?? {},
    summonHistory: Array.isArray(raw.summonHistory) ? raw.summonHistory.slice(0, 50) : [],
    activeEncounter: raw.activeEncounter ?? null,
    pendingEncounters: Array.isArray(raw.pendingEncounters) ? raw.pendingEncounters : [],
    processedGachaTxIds: Array.isArray(raw.processedGachaTxIds)
      ? raw.processedGachaTxIds.slice(-100)
      : [],
  };
}

function normalizeEconomyState(raw: Partial<PlayerEconomyState> | undefined): PlayerEconomyState {
  const def = createDefaultEconomyState();
  if (!raw) return def;
  const nowMonth = def.monthlyLogin.monthKey;
  const nowWeek = def.extendedMissions.weekKey;
  const sameMonth = raw.monthlyLogin?.monthKey === nowMonth;
  const sameWeek = raw.extendedMissions?.weekKey === nowWeek;
  const sameExtMonth = raw.extendedMissions?.monthKey === nowMonth;
  const sameSeason = raw.pass?.seasonId === ACTIVE_SEASON.id;

  return {
    ownedAccessories: Array.isArray(raw.ownedAccessories)
      ? Array.from(new Set(raw.ownedAccessories.filter((x): x is string => typeof x === "string")))
      : [],
    equippedAccessories: raw.equippedAccessories ?? {},
    dailyLogin: {
      currentDay:
        typeof raw.dailyLogin?.currentDay === "number" &&
        raw.dailyLogin.currentDay >= 1 &&
        raw.dailyLogin.currentDay <= 7
          ? raw.dailyLogin.currentDay
          : 1,
      streak:
        typeof raw.dailyLogin?.streak === "number" && raw.dailyLogin.streak >= 0
          ? raw.dailyLogin.streak
          : 0,
      lastClaimDate:
        typeof raw.dailyLogin?.lastClaimDate === "string" ? raw.dailyLogin.lastClaimDate : null,
      brokenStreakNotice: Boolean(raw.dailyLogin?.brokenStreakNotice ?? false),
    },
    monthlyLogin: sameMonth
      ? {
          monthKey: nowMonth,
          claimedDays: Array.isArray(raw.monthlyLogin?.claimedDays)
            ? raw.monthlyLogin.claimedDays.filter((n): n is number => typeof n === "number")
            : [],
          lastClaimDate:
            typeof raw.monthlyLogin?.lastClaimDate === "string"
              ? raw.monthlyLogin.lastClaimDate
              : null,
        }
      : def.monthlyLogin,
    pass: sameSeason
      ? {
          seasonId: ACTIVE_SEASON.id,
          xp: typeof raw.pass?.xp === "number" && raw.pass.xp >= 0 ? raw.pass.xp : 0,
          isPremium: Boolean(raw.pass?.isPremium ?? false),
          claimedFreeLevels: Array.isArray(raw.pass?.claimedFreeLevels)
            ? raw.pass.claimedFreeLevels.filter((n): n is number => typeof n === "number")
            : [],
          claimedPremiumLevels: Array.isArray(raw.pass?.claimedPremiumLevels)
            ? raw.pass.claimedPremiumLevels.filter((n): n is number => typeof n === "number")
            : [],
        }
      : def.pass,
    extendedMissions: {
      weekKey: nowWeek,
      monthKey: nowMonth,
      dailyProgress: raw.extendedMissions?.dailyProgress ?? {},
      dailyClaimedIds: Array.isArray(raw.extendedMissions?.dailyClaimedIds)
        ? raw.extendedMissions.dailyClaimedIds
        : [],
      weeklyProgress: sameWeek ? (raw.extendedMissions?.weeklyProgress ?? {}) : {},
      weeklyClaimedIds: sameWeek && Array.isArray(raw.extendedMissions?.weeklyClaimedIds)
        ? raw.extendedMissions.weeklyClaimedIds
        : [],
      monthlyProgress: sameExtMonth ? (raw.extendedMissions?.monthlyProgress ?? {}) : {},
      monthlyClaimedIds: sameExtMonth && Array.isArray(raw.extendedMissions?.monthlyClaimedIds)
        ? raw.extendedMissions.monthlyClaimedIds
        : [],
    },
    transactions: Array.isArray(raw.transactions) ? raw.transactions.slice(-50) : [],
    processedOrderIds: Array.isArray(raw.processedOrderIds)
      ? raw.processedOrderIds.slice(-100)
      : [],
  };
}

export function migrateSaveData(parsed: Partial<PlayerSaveData> & { saveVersion?: number }): PlayerSaveData {
  const defaults = createDefaultSaveData();
  const owned = Array.isArray(parsed.ownedPokemonIds)
    ? parsed.ownedPokemonIds.filter((x): x is string => typeof x === "string")
    : defaults.ownedPokemonIds;
  const rawStarterForFallback = normalizeStarter(
    parsed.trainerIntro?.starterPokemonId ?? parsed.profile?.starterPokemonId
  );
  if (owned.length === 0) {
    owned.push(rawStarterForFallback ?? "pikachu");
  }

  const unlockedWorlds = Array.isArray(parsed.unlockedWorldIds)
    ? parsed.unlockedWorldIds.filter((x): x is string => typeof x === "string")
    : ["sky"];
  if (!unlockedWorlds.includes("sky")) unlockedWorlds.unshift("sky");

  const selectedPokemon =
    typeof parsed.selectedPokemonId === "string" && owned.includes(parsed.selectedPokemonId)
      ? parsed.selectedPokemonId
      : owned[0] ?? "pikachu";

  const selectedWorld =
    typeof parsed.selectedWorldId === "string" && unlockedWorlds.includes(parsed.selectedWorldId)
      ? parsed.selectedWorldId
      : "sky";

  const bestScores: Record<GameModeId, number> = {
    ...defaults.bestScores,
    ...(parsed.bestScores ?? {}),
  };

  // Backward-compatible migration for trainerIntro:
  // If an older save (v1/v2) already has progress, mark introCompleted = true so
  // returning players are NOT forced through the intro again.
  const rawIntro = parsed.trainerIntro;
  const legacyHasProgress = isExistingPlayerProgress(parsed, owned, unlockedWorlds, bestScores);
  const introCompleted =
    typeof rawIntro?.introCompleted === "boolean"
      ? rawIntro.introCompleted
      : typeof parsed.profile?.introCompleted === "boolean"
        ? parsed.profile.introCompleted
        : legacyHasProgress;

  const avatar = normalizeAvatar(rawIntro?.avatar ?? parsed.profile?.avatar);
  const starterPokemonId = normalizeStarter(
    rawIntro?.starterPokemonId ?? parsed.profile?.starterPokemonId
  );
  const introReplayCount =
    typeof rawIntro?.introReplayCount === "number" && rawIntro.introReplayCount >= 0
      ? rawIntro.introReplayCount
      : typeof parsed.profile?.introReplayCount === "number" && parsed.profile.introReplayCount >= 0
        ? parsed.profile.introReplayCount
        : 0;
  const createdAt =
    typeof rawIntro?.createdAt === "string"
      ? rawIntro.createdAt
      : typeof parsed.profile?.createdAt === "string"
        ? parsed.profile.createdAt
        : null;
  const storyProgress =
    typeof rawIntro?.storyProgress === "number" && rawIntro.storyProgress >= 0
      ? rawIntro.storyProgress
      : typeof parsed.profile?.storyProgress === "number" && parsed.profile.storyProgress >= 0
        ? parsed.profile.storyProgress
        : introCompleted
          ? 1
          : 0;

  return {
    saveVersion: CURRENT_SAVE_VERSION,
    profile: {
      id: parsed.profile?.id ?? defaults.profile.id,
      name: parsed.profile?.name ?? defaults.profile.name,
      avatar,
      starterPokemonId,
      introCompleted,
      introReplayCount,
      createdAt,
      storyProgress,
    },
    trainerIntro: {
      avatar,
      starterPokemonId,
      introCompleted,
      introReplayCount,
      createdAt,
      storyProgress,
    },
    classicDifficulty: normalizeClassicDifficulty(parsed.classicDifficulty),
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
    bestScores,
    completedChallenges: Array.isArray(parsed.completedChallenges)
      ? parsed.completedChallenges.filter((x): x is string => typeof x === "string")
      : [],
    pokemonStats: parsed.pokemonStats ?? {},
    dailyMissions: parsed.dailyMissions ?? defaults.dailyMissions,
    economy: normalizeEconomyState(parsed.economy),
    gacha: normalizeGachaState(parsed.gacha),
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
      language:
        parsed.settings?.language === "hi" ||
        parsed.settings?.language === "es" ||
        parsed.settings?.language === "ja" ||
        parsed.settings?.language === "en"
          ? parsed.settings.language
          : "en",
      display: normalizeDisplaySettings(parsed.settings?.display),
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
