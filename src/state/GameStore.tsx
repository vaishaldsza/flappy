import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { MigrationChoice } from "../components/MigrationModal";
import { DAILY_MISSIONS, DailyMissionType } from "../data/missions";
import { getPokemonById } from "../data/pokemon";
import { getWorldById, WORLDS } from "../data/worlds";
import { BoosterId } from "../data/boosters";
import { EquipSlot, ExtendedMissionObjective } from "../data/economy";
import { PokeBallId } from "../data/pokeBalls";
import { ClassicDifficulty, GameModeId } from "../game/config";
import { LanguageCode } from "../i18n/translations";
import { calculateRewards } from "../services/RewardService";
import {
  applyActivateBooster,
  applyBuyBooster,
  applyBuyPokeBall,
  applyCaptureAttempt,
  applyPerformSummon,
  applyStartNextEncounter,
} from "./gachaReducer";
import {
  applyBuyAccessory,
  applyClaimDailyLogin,
  applyClaimExtendedMission,
  applyClaimMonthlyLogin,
  applyClaimPassReward,
  applyEquipAccessory,
  applyRecordExtendedMission,
  applyTestCoinPurchase,
  applyUnequipAccessory,
  appendWalletTransaction,
} from "./economyReducer";
import {
  computeStreak,
  getLocalDateKey,
  getStreakBonusMultiplier,
  pickDailyMissions,
} from "../game/missions/DailyMissionService";
import { authService, AuthUser } from "../services/AuthService";
import {
  LeaderboardService,
  LocalLeaderboardService,
  SupabaseLeaderboardService,
} from "../services/LeaderboardService";
import { supabase } from "../services/supabase";
import {
  clearGuestBackup,
  hasGuestProgress,
  mergeSaveData,
  saveGuestBackup,
} from "./mergeSaveData";
import {
  DailyMissionsState,
  DEFAULT_DISPLAY_SETTINGS,
  defaultStorageAdapter,
  DisplaySettings,
  PlayerSaveData,
  PokemonMissionStats,
  StarterPokemonId,
  StorageAdapter,
  TrainerAvatar,
  validateTrainerName,
} from "./StorageAdapter";
import { SupabaseStorageAdapter, SyncStatus } from "./SupabaseStorageAdapter";

export interface StoreState extends PlayerSaveData {
  challengeIndex: number;
  appliedRunIds: string[];
}

export interface RunRewardPayload {
  runId: string;
  mode: GameModeId;
  pokemonId: string;
  score: number;
  coinsEarned: number;
  ballsEarned: number;
  bossesDefeated?: number;
  abilityUses?: number;
  completedChallengeId?: string;
}

export interface CompleteIntroPayload {
  name: string;
  avatar: TrainerAvatar;
  starterPokemonId: StarterPokemonId;
  isReplay?: boolean;
}

export type StoreAction =
  | { type: "HYDRATE_DATA"; data: PlayerSaveData }
  | { type: "SET_PROFILE_NAME"; name: string }
  | { type: "SET_TRAINER_AVATAR"; avatar: TrainerAvatar }
  | { type: "COMPLETE_INTRO"; payload: CompleteIntroPayload }
  | { type: "SET_STORY_PROGRESS"; step: number }
  | { type: "SET_CLASSIC_DIFFICULTY"; difficulty: ClassicDifficulty }
  | { type: "SET_MODE"; mode: GameModeId }
  | { type: "SET_CHALLENGE_INDEX"; index: number }
  | { type: "SET_WORLD"; worldId: string }
  | { type: "UNLOCK_WORLD"; worldId: string; useCoins: boolean }
  | { type: "SELECT_POKEMON"; pokemonId: string }
  | { type: "BUY_POKEMON"; pokemonId: string }
  | { type: "EVOLVE_POKEMON"; pokemonId: string }
  | { type: "APPLY_RUN_REWARDS"; payload: RunRewardPayload }
  | { type: "REFRESH_DAILY_MISSIONS"; dateKey: string }
  | {
      type: "RECORD_DAILY_EVENT";
      eventType: DailyMissionType;
      amount: number;
      modeId?: string;
      isAbsolute?: boolean;
    }
  | { type: "CLAIM_DAILY_MISSION"; missionId: string }
  | { type: "SET_MUTED"; muted: boolean }
  | { type: "SET_SFX_VOLUME"; volume: number }
  | { type: "SET_SCREEN_SHAKE"; screenShake: boolean }
  | { type: "SET_LANGUAGE"; language: LanguageCode }
  | { type: "SET_DISPLAY_SETTINGS"; display: Partial<DisplaySettings> }
  | { type: "RESET_DISPLAY_SETTINGS" }
  | { type: "CLAIM_DAILY_LOGIN"; dateKey: string }
  | { type: "CLAIM_MONTHLY_LOGIN"; dateKey: string; dayNumber: number }
  | { type: "BUY_ACCESSORY"; accessoryId: string }
  | { type: "EQUIP_ACCESSORY"; accessoryId: string }
  | { type: "UNEQUIP_ACCESSORY"; slot: EquipSlot }
  | {
      type: "RECORD_EXTENDED_MISSION";
      objective: ExtendedMissionObjective;
      amount: number;
      isAbsolute?: boolean;
    }
  | { type: "CLAIM_EXTENDED_MISSION"; missionId: string }
  | { type: "CLAIM_PASS_REWARD"; level: number; track: "free" | "premium" }
  | { type: "UNLOCK_PREMIUM_PASS" }
  | { type: "GRANT_TEST_COIN_PACKAGE"; orderId: string; packageId: string }
  | { type: "BUY_BOOSTER"; boosterId: BoosterId }
  | { type: "ACTIVATE_BOOSTER"; boosterId: BoosterId }
  | { type: "BUY_POKE_BALL"; ballId: PokeBallId; qty?: number }
  | { type: "PERFORM_SUMMON"; bannerId: string; count: 1 | 10; txPrefix?: string }
  | { type: "ATTEMPT_CAPTURE"; ballId: PokeBallId; txId: string }
  | { type: "NEXT_ENCOUNTER" }
  | { type: "RESET_PROGRESS"; defaults: PlayerSaveData };

export function canEvolvePokemon(state: PlayerSaveData, pokemonId: string): boolean {
  if (!state.ownedPokemonIds.includes(pokemonId)) return false;
  if (state.evolvedPokemonIds.includes(pokemonId)) return false;
  const pokemon = getPokemonById(pokemonId);
  const evo = pokemon.evolutions[0];
  if (state.pokeBalls < evo.ballCost) return false;
  const stats = state.pokemonStats[pokemonId] ?? {
    bestScore: 0,
    abilityUses: 0,
    bossesDefeated: 0,
  };
  return evo.missions.every((m) => stats[m.stat] >= m.target);
}

export function rollDailyMissionsIfNeeded(
  dm: DailyMissionsState,
  dateKey: string
): DailyMissionsState {
  if (dm.dateKey === dateKey) return dm;
  const picked = pickDailyMissions(dateKey, 3);
  const nextStreak = computeStreak(dm.lastActiveDate, dateKey, dm.streak);
  return {
    dateKey,
    missionIds: picked.map((m) => m.id),
    progress: {},
    claimedIds: [],
    streak: nextStreak,
    lastActiveDate: dateKey,
  };
}

export function createInitialStoreState(data: PlayerSaveData): StoreState {
  const rolled = rollDailyMissionsIfNeeded(data.dailyMissions, getLocalDateKey());
  return {
    ...data,
    dailyMissions: rolled,
    challengeIndex: 0,
    appliedRunIds: [],
  };
}

export function storeReducer(state: StoreState, action: StoreAction): StoreState {
  switch (action.type) {
    case "HYDRATE_DATA":
      return {
        ...createInitialStoreState(action.data),
        challengeIndex: state.challengeIndex,
        appliedRunIds: state.appliedRunIds,
      };

    case "SET_PROFILE_NAME":
      return {
        ...state,
        profile: { ...state.profile, name: action.name },
      };

    case "SET_TRAINER_AVATAR":
      return {
        ...state,
        profile: { ...state.profile, avatar: action.avatar },
        trainerIntro: { ...state.trainerIntro, avatar: action.avatar },
      };

    case "COMPLETE_INTRO": {
      const { name, avatar, starterPokemonId, isReplay = false } = action.payload;
      const check = validateTrainerName(name);
      const finalName = check.valid ? check.trimmed : state.profile.name || "Trainer";
      const createdAt = state.trainerIntro.createdAt ?? new Date().toISOString();
      const nextReplayCount = isReplay
        ? state.trainerIntro.introReplayCount + 1
        : state.trainerIntro.introReplayCount;
      const nextStoryProgress = Math.max(state.trainerIntro.storyProgress, 1);

      const nextOwnedPokemonIds =
        !isReplay && state.ownedPokemonIds.length <= 1
          ? [starterPokemonId]
          : state.ownedPokemonIds;
      const nextSelectedPokemonId =
        !isReplay && state.ownedPokemonIds.length <= 1
          ? starterPokemonId
          : state.selectedPokemonId;

      return {
        ...state,
        ownedPokemonIds: nextOwnedPokemonIds,
        selectedPokemonId: nextSelectedPokemonId,
        profile: {
          ...state.profile,
          name: finalName,
          avatar,
          starterPokemonId,
          introCompleted: true,
          introReplayCount: nextReplayCount,
          createdAt,
          storyProgress: nextStoryProgress,
        },
        trainerIntro: {
          avatar,
          starterPokemonId,
          introCompleted: true,
          introReplayCount: nextReplayCount,
          createdAt,
          storyProgress: nextStoryProgress,
        },
      };
    }

    case "SET_STORY_PROGRESS":
      return {
        ...state,
        profile: { ...state.profile, storyProgress: Math.max(0, action.step) },
        trainerIntro: { ...state.trainerIntro, storyProgress: Math.max(0, action.step) },
      };

    case "SET_CLASSIC_DIFFICULTY":
      return { ...state, classicDifficulty: action.difficulty };

    case "SET_MODE":
      return { ...state, selectedMode: action.mode };

    case "SET_CHALLENGE_INDEX":
      return { ...state, challengeIndex: Math.max(0, action.index) };

    case "SET_WORLD":
      if (!state.unlockedWorldIds.includes(action.worldId)) return state;
      return { ...state, selectedWorldId: action.worldId };

    case "UNLOCK_WORLD": {
      if (state.unlockedWorldIds.includes(action.worldId)) return state;
      const world = getWorldById(action.worldId);
      if (world.id !== action.worldId) return state;

      if (action.useCoins) {
        const cost = world.unlock.coins ?? Infinity;
        if (state.coins < cost) return state;
        return {
          ...state,
          coins: state.coins - cost,
          unlockedWorldIds: [...state.unlockedWorldIds, world.id],
        };
      } else {
        const maxBest = Math.max(0, ...Object.values(state.bestScores));
        if (world.unlock.bestScore === undefined || maxBest < world.unlock.bestScore) {
          return state;
        }
        return {
          ...state,
          unlockedWorldIds: [...state.unlockedWorldIds, world.id],
        };
      }
    }

    case "SELECT_POKEMON":
      if (!state.ownedPokemonIds.includes(action.pokemonId)) return state;
      return { ...state, selectedPokemonId: action.pokemonId };

    case "BUY_POKEMON": {
      if (state.ownedPokemonIds.includes(action.pokemonId)) return state;
      const pokemon = getPokemonById(action.pokemonId);
      if (pokemon.id !== action.pokemonId || state.coins < pokemon.unlockCost) return state;
      return {
        ...state,
        coins: state.coins - pokemon.unlockCost,
        ownedPokemonIds: [...state.ownedPokemonIds, pokemon.id],
      };
    }

    case "EVOLVE_POKEMON": {
      if (!canEvolvePokemon(state, action.pokemonId)) return state;
      const pokemon = getPokemonById(action.pokemonId);
      const cost = pokemon.evolutions[0].ballCost;
      return {
        ...state,
        pokeBalls: state.pokeBalls - cost,
        evolvedPokemonIds: [...state.evolvedPokemonIds, pokemon.id],
      };
    }

    case "APPLY_RUN_REWARDS": {
      const {
        runId,
        mode,
        pokemonId,
        score,
        coinsEarned,
        ballsEarned,
        bossesDefeated = 0,
        abilityUses = 0,
        completedChallengeId,
      } = action.payload;
      if (state.appliedRunIds.includes(runId)) return state;

      const prevBest = state.bestScores[mode] ?? 0;
      const nextBestScores = { ...state.bestScores, [mode]: Math.max(prevBest, score) };
      const maxBest = Math.max(0, ...Object.values(nextBestScores));

      const nextUnlockedWorlds = [...state.unlockedWorldIds];
      for (const w of WORLDS) {
        if (
          !nextUnlockedWorlds.includes(w.id) &&
          w.unlock.bestScore !== undefined &&
          maxBest >= w.unlock.bestScore
        ) {
          nextUnlockedWorlds.push(w.id);
        }
      }

      const prevPokeStats: PokemonMissionStats = state.pokemonStats[pokemonId] ?? {
        bestScore: 0,
        abilityUses: 0,
        bossesDefeated: 0,
      };
      const nextPokeStats: PokemonMissionStats = {
        bestScore: Math.max(prevPokeStats.bestScore, score),
        abilityUses: prevPokeStats.abilityUses + abilityUses,
        bossesDefeated: prevPokeStats.bossesDefeated + bossesDefeated,
      };

      const nextCompleted =
        completedChallengeId && !state.completedChallenges.includes(completedChallengeId)
          ? [...state.completedChallenges, completedChallengeId]
          : state.completedChallenges;

      const baseRunXp = Math.max(15, Math.min(120, Math.round(20 + score * 2)));
      const computed = calculateRewards({
        baseExp: baseRunXp,
        baseCoins: Math.max(0, coinsEarned),
        activeBoosters: state.gacha.activeBoosters,
      });
      const earnedCoins = computed.coins;
      const nextCoins = state.coins + earnedCoins;
      const runXp = computed.exp;

      let nextState: StoreState = {
        ...state,
        coins: nextCoins,
        pokeBalls: state.pokeBalls + Math.max(0, ballsEarned),
        bestScores: nextBestScores,
        unlockedWorldIds: nextUnlockedWorlds,
        pokemonStats: { ...state.pokemonStats, [pokemonId]: nextPokeStats },
        completedChallenges: nextCompleted,
        appliedRunIds: [...state.appliedRunIds.slice(-19), runId],
        economy: {
          ...state.economy,
          pass: {
            ...state.economy.pass,
            xp: state.economy.pass.xp + runXp,
          },
          transactions:
            earnedCoins > 0
              ? appendWalletTransaction(
                  state,
                  earnedCoins,
                  `Run reward (${mode}, score ${score})`,
                  nextCoins
                )
              : state.economy.transactions,
        },
      };

      nextState = applyRecordExtendedMission(nextState, "games_played", 1);
      nextState = applyRecordExtendedMission(nextState, "score_total", score);
      nextState = applyRecordExtendedMission(nextState, "score_single", score, true);
      if (earnedCoins > 0) {
        nextState = applyRecordExtendedMission(nextState, "coins_collected", earnedCoins);
      }
      if (ballsEarned > 0) {
        nextState = applyRecordExtendedMission(nextState, "balls_collected", ballsEarned);
      }
      if (bossesDefeated > 0) {
        nextState = applyRecordExtendedMission(nextState, "bosses_defeated", bossesDefeated);
      }
      if (mode === "hardcore") {
        nextState = applyRecordExtendedMission(nextState, "hardcore_runs", 1);
      }
      return nextState;
    }

    case "REFRESH_DAILY_MISSIONS": {
      const next = rollDailyMissionsIfNeeded(state.dailyMissions, action.dateKey);
      if (next === state.dailyMissions) return state;
      return { ...state, dailyMissions: next };
    }

    case "RECORD_DAILY_EVENT": {
      const dm = state.dailyMissions;
      const nextProgress = { ...dm.progress };
      let changed = false;

      for (const mId of dm.missionIds) {
        const def = DAILY_MISSIONS.find((m) => m.id === mId);
        if (!def || def.type !== action.eventType) continue;
        if (def.modeFilter && def.modeFilter !== action.modeId) continue;

        const prev = nextProgress[mId] ?? 0;
        const nextVal = action.isAbsolute
          ? Math.max(prev, action.amount)
          : prev + action.amount;
        const clamped = Math.min(def.target, nextVal);
        if (clamped !== prev) {
          nextProgress[mId] = clamped;
          changed = true;
        }
      }

      if (!changed) return state;
      return { ...state, dailyMissions: { ...dm, progress: nextProgress } };
    }

    case "CLAIM_DAILY_MISSION": {
      const dm = state.dailyMissions;
      if (!dm.missionIds.includes(action.missionId)) return state;
      if (dm.claimedIds.includes(action.missionId)) return state;
      const def = DAILY_MISSIONS.find((m) => m.id === action.missionId);
      if (!def) return state;
      if ((dm.progress[action.missionId] ?? 0) < def.target) return state;

      const mult = getStreakBonusMultiplier(dm.streak);
      const bonusCoins = Math.round((def.reward.coins ?? 0) * mult);
      const bonusBalls = def.reward.balls ?? 0;
      const nextCoins = state.coins + bonusCoins;

      const claimedState: StoreState = {
        ...state,
        coins: nextCoins,
        pokeBalls: state.pokeBalls + bonusBalls,
        dailyMissions: {
          ...dm,
          claimedIds: [...dm.claimedIds, action.missionId],
        },
        economy: {
          ...state.economy,
          pass: { ...state.economy.pass, xp: state.economy.pass.xp + 75 },
          transactions:
            bonusCoins > 0
              ? appendWalletTransaction(state, bonusCoins, `Daily Mission: ${def.text}`, nextCoins)
              : state.economy.transactions,
        },
      };
      return applyRecordExtendedMission(claimedState, "daily_claimed", 1);
    }

    case "SET_MUTED":
      return { ...state, settings: { ...state.settings, muted: action.muted } };

    case "SET_SFX_VOLUME":
      return {
        ...state,
        settings: { ...state.settings, sfxVolume: Math.max(0, Math.min(1, action.volume)) },
      };

    case "SET_SCREEN_SHAKE":
      return {
        ...state,
        settings: { ...state.settings, screenShake: action.screenShake },
      };

    case "SET_LANGUAGE":
      return {
        ...state,
        settings: { ...state.settings, language: action.language },
      };

    case "SET_DISPLAY_SETTINGS": {
      const next = { ...state.settings.display, ...action.display };
      next.uiScale = Math.max(0.75, Math.min(1.5, Math.round(next.uiScale * 100) / 100));
      return {
        ...state,
        settings: { ...state.settings, display: next },
      };
    }

    case "RESET_DISPLAY_SETTINGS":
      return {
        ...state,
        settings: { ...state.settings, display: { ...DEFAULT_DISPLAY_SETTINGS } },
      };

    case "CLAIM_DAILY_LOGIN":
      return applyClaimDailyLogin(state, action.dateKey);

    case "CLAIM_MONTHLY_LOGIN":
      return applyClaimMonthlyLogin(state, action.dateKey, action.dayNumber);

    case "BUY_ACCESSORY":
      return applyBuyAccessory(state, action.accessoryId);

    case "EQUIP_ACCESSORY":
      return applyEquipAccessory(state, action.accessoryId);

    case "UNEQUIP_ACCESSORY":
      return applyUnequipAccessory(state, action.slot);

    case "RECORD_EXTENDED_MISSION":
      return applyRecordExtendedMission(state, action.objective, action.amount, action.isAbsolute);

    case "CLAIM_EXTENDED_MISSION":
      return applyClaimExtendedMission(state, action.missionId);

    case "CLAIM_PASS_REWARD":
      return applyClaimPassReward(state, action.level, action.track);

    case "UNLOCK_PREMIUM_PASS":
      return {
        ...state,
        economy: {
          ...state.economy,
          pass: { ...state.economy.pass, isPremium: true },
        },
      };

    case "GRANT_TEST_COIN_PACKAGE":
      return applyTestCoinPurchase(state, action.orderId, action.packageId);

    case "BUY_BOOSTER":
      return applyBuyBooster(state, action.boosterId);

    case "ACTIVATE_BOOSTER":
      return applyActivateBooster(state, action.boosterId);

    case "BUY_POKE_BALL":
      return applyBuyPokeBall(state, action.ballId, action.qty ?? 1);

    case "PERFORM_SUMMON":
      return applyPerformSummon(state, action.bannerId, action.count, action.txPrefix);

    case "ATTEMPT_CAPTURE":
      return applyCaptureAttempt(state, action.ballId, action.txId);

    case "NEXT_ENCOUNTER":
      return applyStartNextEncounter(state);

    case "RESET_PROGRESS":
      return createInitialStoreState(action.defaults);

    default:
      return state;
  }
}

export interface PendingMigration {
  localData: PlayerSaveData;
  cloudData: PlayerSaveData;
  cloudAdapter: SupabaseStorageAdapter;
}

export interface GameStoreContextValue {
  state: StoreState;
  authUser: AuthUser | null;
  syncStatus: SyncStatus;
  leaderboardService: LeaderboardService;
  pendingMigration: PendingMigration | null;
  resolveMigration: (choice: MigrationChoice) => Promise<void>;
  setProfileName: (name: string) => void;
  setTrainerAvatar: (avatar: TrainerAvatar) => void;
  completeIntro: (payload: CompleteIntroPayload) => void;
  setStoryProgress: (step: number) => void;
  setClassicDifficulty: (difficulty: ClassicDifficulty) => void;
  setMode: (mode: GameModeId) => void;
  setChallengeIndex: (index: number) => void;
  setWorld: (worldId: string) => void;
  unlockWorld: (worldId: string, useCoins: boolean) => boolean;
  selectPokemon: (pokemonId: string) => boolean;
  buyPokemon: (pokemonId: string) => boolean;
  evolvePokemon: (pokemonId: string) => boolean;
  applyRunRewards: (payload: RunRewardPayload) => void;
  recordDailyEvent: (
    eventType: DailyMissionType,
    amount: number,
    modeId?: string,
    isAbsolute?: boolean
  ) => void;
  claimDailyMission: (missionId: string) => boolean;
  setMuted: (muted: boolean) => void;
  setSfxVolume: (volume: number) => void;
  setScreenShake: (enabled: boolean) => void;
  setLanguage: (language: LanguageCode) => void;
  setDisplaySettings: (display: Partial<DisplaySettings>) => void;
  resetDisplaySettings: () => void;
  claimDailyLogin: (dateKey?: string) => void;
  claimMonthlyLogin: (dayNumber: number, dateKey?: string) => void;
  buyAccessory: (accessoryId: string) => void;
  equipAccessory: (accessoryId: string) => void;
  unequipAccessory: (slot: EquipSlot) => void;
  claimExtendedMission: (missionId: string) => void;
  claimPassReward: (level: number, track: "free" | "premium") => void;
  unlockPremiumPass: () => void;
  grantTestCoinPackage: (orderId: string, packageId: string) => void;
  buyBooster: (boosterId: BoosterId) => void;
  activateBooster: (boosterId: BoosterId) => void;
  buyPokeBall: (ballId: PokeBallId, qty?: number) => void;
  performSummon: (bannerId: string, count: 1 | 10) => void;
  attemptCapture: (ballId: PokeBallId) => void;
  nextEncounter: () => void;
  resetProgress: () => void;
  handleSignedOut: () => void;
}

const GameStoreContext = createContext<GameStoreContextValue | null>(null);

export interface GameStoreProviderProps {
  adapter?: StorageAdapter;
  children: React.ReactNode;
}

export function GameStoreProvider({
  adapter = defaultStorageAdapter,
  children,
}: GameStoreProviderProps) {
  const [state, dispatch] = useReducer(storeReducer, undefined, () =>
    createInitialStoreState(adapter.load())
  );
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("synced");
  const [pendingMigration, setPendingMigration] = useState<PendingMigration | null>(null);

  const activeAdapterRef = useRef<StorageAdapter>(adapter);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Auth session restore + listener
  useEffect(() => {
    if (!authService.isConfigured() || !supabase) return;
    let statusUnsub: (() => void) | null = null;

    const activateUser = async (user: AuthUser | null) => {
      if (statusUnsub) {
        statusUnsub();
        statusUnsub = null;
      }
      if (activeAdapterRef.current instanceof SupabaseStorageAdapter) {
        activeAdapterRef.current.dispose();
      }

      if (!user || !supabase) {
        activeAdapterRef.current = adapter;
        setAuthUser(null);
        setSyncStatus("synced");
        return;
      }

      setAuthUser(user);
      const cloudAdapter = new SupabaseStorageAdapter(supabase, user.id);
      statusUnsub = cloudAdapter.onStatusChange((s) => setSyncStatus(s));
      activeAdapterRef.current = cloudAdapter;

      try {
        const cloudData = await cloudAdapter.loadFromCloud();
        const localData = adapter.load();

        if (hasGuestProgress(localData)) {
          setPendingMigration({ localData, cloudData, cloudAdapter });
        } else {
          const merged = mergeSaveData(localData, cloudData, cloudAdapter.hasPendingSync());
          dispatch({ type: "HYDRATE_DATA", data: merged });
        }
      } catch {
        setSyncStatus("offline");
      }
    };

    void authService.getCurrentUser().then((u) => {
      if (u) void activateUser(u);
    });

    const authUnsub = authService.onAuthStateChange((u) => {
      void activateUser(u);
    });

    return () => {
      authUnsub();
      if (statusUnsub) statusUnsub();
      if (activeAdapterRef.current instanceof SupabaseStorageAdapter) {
        activeAdapterRef.current.dispose();
      }
    };
  }, [adapter]);

  useEffect(() => {
    const toSave: PlayerSaveData = {
      saveVersion: state.saveVersion,
      profile: state.profile,
      trainerIntro: state.trainerIntro,
      classicDifficulty: state.classicDifficulty,
      coins: state.coins,
      pokeBalls: state.pokeBalls,
      ownedPokemonIds: state.ownedPokemonIds,
      evolvedPokemonIds: state.evolvedPokemonIds,
      unlockedWorldIds: state.unlockedWorldIds,
      selectedPokemonId: state.selectedPokemonId,
      selectedMode: state.selectedMode,
      selectedWorldId: state.selectedWorldId,
      bestScores: state.bestScores,
      completedChallenges: state.completedChallenges,
      pokemonStats: state.pokemonStats,
      dailyMissions: state.dailyMissions,
      economy: state.economy,
      gacha: state.gacha,
      settings: state.settings,
    };
    activeAdapterRef.current.save(toSave);
  }, [state]);

  const resolveMigration = useCallback(
    async (choice: MigrationChoice) => {
      if (!pendingMigration) return;
      const { localData, cloudData, cloudAdapter } = pendingMigration;
      setPendingMigration(null);

      if (choice === "keep_separate") {
        await authService.signOut();
        activeAdapterRef.current = adapter;
        setAuthUser(null);
        return;
      }

      if (choice === "use_cloud") {
        dispatch({ type: "HYDRATE_DATA", data: cloudData });
        return;
      }

      // Merge (default)
      saveGuestBackup(localData);
      const merged = mergeSaveData(localData, cloudData, true);
      dispatch({ type: "HYDRATE_DATA", data: merged });
      const synced = await cloudAdapter.flushPending();
      if (synced) {
        clearGuestBackup();
      }
    },
    [pendingMigration, adapter]
  );

  const leaderboardService = useMemo<LeaderboardService>(() => {
    if (authUser && supabase) {
      return new SupabaseLeaderboardService(supabase, authUser.id, authUser.displayName);
    }
    return new LocalLeaderboardService(() => stateRef.current);
  }, [authUser]);

  const handleSignedOut = useCallback(() => {
    activeAdapterRef.current = adapter;
    setAuthUser(null);
    setSyncStatus("synced");
  }, [adapter]);

  const setProfileName = useCallback((name: string) => {
    dispatch({ type: "SET_PROFILE_NAME", name });
    setAuthUser((prev) => (prev ? { ...prev, displayName: name } : prev));
  }, []);

  const setTrainerAvatar = useCallback(
    (avatar: TrainerAvatar) => dispatch({ type: "SET_TRAINER_AVATAR", avatar }),
    []
  );

  const completeIntro = useCallback((payload: CompleteIntroPayload) => {
    dispatch({ type: "COMPLETE_INTRO", payload });
    const check = validateTrainerName(payload.name);
    if (check.valid) {
      setAuthUser((prev) => (prev ? { ...prev, displayName: check.trimmed } : prev));
    }
  }, []);

  const setStoryProgress = useCallback(
    (step: number) => dispatch({ type: "SET_STORY_PROGRESS", step }),
    []
  );

  const setClassicDifficulty = useCallback(
    (difficulty: ClassicDifficulty) => dispatch({ type: "SET_CLASSIC_DIFFICULTY", difficulty }),
    []
  );

  const setMode = useCallback((mode: GameModeId) => dispatch({ type: "SET_MODE", mode }), []);
  const setChallengeIndex = useCallback(
    (index: number) => dispatch({ type: "SET_CHALLENGE_INDEX", index }),
    []
  );
  const setWorld = useCallback(
    (worldId: string) => dispatch({ type: "SET_WORLD", worldId }),
    []
  );

  const unlockWorld = useCallback(
    (worldId: string, useCoins: boolean) => {
      const world = getWorldById(worldId);
      if (state.unlockedWorldIds.includes(worldId)) return true;
      if (useCoins && state.coins < (world.unlock.coins ?? Infinity)) return false;
      dispatch({ type: "UNLOCK_WORLD", worldId, useCoins });
      return true;
    },
    [state.unlockedWorldIds, state.coins]
  );

  const selectPokemon = useCallback(
    (pokemonId: string) => {
      if (!state.ownedPokemonIds.includes(pokemonId)) return false;
      dispatch({ type: "SELECT_POKEMON", pokemonId });
      return true;
    },
    [state.ownedPokemonIds]
  );

  const buyPokemon = useCallback(
    (pokemonId: string) => {
      if (state.ownedPokemonIds.includes(pokemonId)) return false;
      const pokemon = getPokemonById(pokemonId);
      if (pokemon.id !== pokemonId || state.coins < pokemon.unlockCost) return false;
      dispatch({ type: "BUY_POKEMON", pokemonId });
      return true;
    },
    [state.ownedPokemonIds, state.coins]
  );

  const evolvePokemon = useCallback(
    (pokemonId: string) => {
      if (!canEvolvePokemon(state, pokemonId)) return false;
      dispatch({ type: "EVOLVE_POKEMON", pokemonId });
      return true;
    },
    [state]
  );

  const applyRunRewards = useCallback((payload: RunRewardPayload) => {
    dispatch({ type: "APPLY_RUN_REWARDS", payload });
  }, []);

  const recordDailyEvent = useCallback(
    (eventType: DailyMissionType, amount: number, modeId?: string, isAbsolute?: boolean) => {
      dispatch({ type: "RECORD_DAILY_EVENT", eventType, amount, modeId, isAbsolute });
    },
    []
  );

  const claimDailyMission = useCallback(
    (missionId: string) => {
      const dm = state.dailyMissions;
      if (dm.claimedIds.includes(missionId)) return false;
      const def = DAILY_MISSIONS.find((m) => m.id === missionId);
      if (!def || (dm.progress[missionId] ?? 0) < def.target) return false;
      dispatch({ type: "CLAIM_DAILY_MISSION", missionId });
      return true;
    },
    [state.dailyMissions]
  );

  const setMuted = useCallback((muted: boolean) => dispatch({ type: "SET_MUTED", muted }), []);
  const setSfxVolume = useCallback(
    (volume: number) => dispatch({ type: "SET_SFX_VOLUME", volume }),
    []
  );
  const setScreenShake = useCallback(
    (screenShake: boolean) => dispatch({ type: "SET_SCREEN_SHAKE", screenShake }),
    []
  );
  const setLanguage = useCallback(
    (language: LanguageCode) => dispatch({ type: "SET_LANGUAGE", language }),
    []
  );
  const setDisplaySettings = useCallback(
    (display: Partial<DisplaySettings>) => dispatch({ type: "SET_DISPLAY_SETTINGS", display }),
    []
  );
  const resetDisplaySettings = useCallback(
    () => dispatch({ type: "RESET_DISPLAY_SETTINGS" }),
    []
  );
  const claimDailyLogin = useCallback(
    (dateKey = getLocalDateKey()) => dispatch({ type: "CLAIM_DAILY_LOGIN", dateKey }),
    []
  );
  const claimMonthlyLogin = useCallback(
    (dayNumber: number, dateKey = getLocalDateKey()) =>
      dispatch({ type: "CLAIM_MONTHLY_LOGIN", dateKey, dayNumber }),
    []
  );
  const buyAccessory = useCallback(
    (accessoryId: string) => dispatch({ type: "BUY_ACCESSORY", accessoryId }),
    []
  );
  const equipAccessory = useCallback(
    (accessoryId: string) => dispatch({ type: "EQUIP_ACCESSORY", accessoryId }),
    []
  );
  const unequipAccessory = useCallback(
    (slot: EquipSlot) => dispatch({ type: "UNEQUIP_ACCESSORY", slot }),
    []
  );
  const claimExtendedMission = useCallback(
    (missionId: string) => dispatch({ type: "CLAIM_EXTENDED_MISSION", missionId }),
    []
  );
  const claimPassReward = useCallback(
    (level: number, track: "free" | "premium") =>
      dispatch({ type: "CLAIM_PASS_REWARD", level, track }),
    []
  );
  const unlockPremiumPass = useCallback(() => dispatch({ type: "UNLOCK_PREMIUM_PASS" }), []);
  const grantTestCoinPackage = useCallback(
    (orderId: string, packageId: string) =>
      dispatch({ type: "GRANT_TEST_COIN_PACKAGE", orderId, packageId }),
    []
  );
  const buyBooster = useCallback(
    (boosterId: BoosterId) => dispatch({ type: "BUY_BOOSTER", boosterId }),
    []
  );
  const activateBooster = useCallback(
    (boosterId: BoosterId) => dispatch({ type: "ACTIVATE_BOOSTER", boosterId }),
    []
  );
  const buyPokeBall = useCallback(
    (ballId: PokeBallId, qty = 1) => dispatch({ type: "BUY_POKE_BALL", ballId, qty }),
    []
  );
  const performSummon = useCallback(
    (bannerId: string, count: 1 | 10) =>
      dispatch({
        type: "PERFORM_SUMMON",
        bannerId,
        count,
        txPrefix: `sum_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      }),
    []
  );
  const attemptCapture = useCallback(
    (ballId: PokeBallId) =>
      dispatch({
        type: "ATTEMPT_CAPTURE",
        ballId,
        txId: `cap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      }),
    []
  );
  const nextEncounter = useCallback(() => dispatch({ type: "NEXT_ENCOUNTER" }), []);
  const resetProgress = useCallback(() => {
    const defaults = activeAdapterRef.current.reset();
    dispatch({ type: "RESET_PROGRESS", defaults });
  }, []);

  return (
    <GameStoreContext.Provider
      value={{
        state,
        authUser,
        syncStatus,
        leaderboardService,
        pendingMigration,
        resolveMigration,
        setProfileName,
        setTrainerAvatar,
        completeIntro,
        setStoryProgress,
        setClassicDifficulty,
        setMode,
        setChallengeIndex,
        setWorld,
        unlockWorld,
        selectPokemon,
        buyPokemon,
        evolvePokemon,
        applyRunRewards,
        recordDailyEvent,
        claimDailyMission,
        setMuted,
        setSfxVolume,
        setScreenShake,
        setLanguage,
        setDisplaySettings,
        resetDisplaySettings,
        claimDailyLogin,
        claimMonthlyLogin,
        buyAccessory,
        equipAccessory,
        unequipAccessory,
        claimExtendedMission,
        claimPassReward,
        unlockPremiumPass,
        grantTestCoinPackage,
        buyBooster,
        activateBooster,
        buyPokeBall,
        performSummon,
        attemptCapture,
        nextEncounter,
        resetProgress,
        handleSignedOut,
      }}
    >
      {children}
    </GameStoreContext.Provider>
  );
}

export function useGameStore(): GameStoreContextValue {
  const ctx = useContext(GameStoreContext);
  if (!ctx) throw new Error("useGameStore must be used inside a GameStoreProvider");
  return ctx;
}
