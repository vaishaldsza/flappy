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
import { GameModeId } from "../game/config";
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
  defaultStorageAdapter,
  PlayerSaveData,
  PokemonMissionStats,
  StorageAdapter,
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

export type StoreAction =
  | { type: "HYDRATE_DATA"; data: PlayerSaveData }
  | { type: "SET_PROFILE_NAME"; name: string }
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

      return {
        ...state,
        coins: state.coins + Math.max(0, coinsEarned),
        pokeBalls: state.pokeBalls + Math.max(0, ballsEarned),
        bestScores: nextBestScores,
        unlockedWorldIds: nextUnlockedWorlds,
        pokemonStats: { ...state.pokemonStats, [pokemonId]: nextPokeStats },
        completedChallenges: nextCompleted,
        appliedRunIds: [...state.appliedRunIds.slice(-19), runId],
      };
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

      return {
        ...state,
        coins: state.coins + bonusCoins,
        pokeBalls: state.pokeBalls + bonusBalls,
        dailyMissions: {
          ...dm,
          claimedIds: [...dm.claimedIds, action.missionId],
        },
      };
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
