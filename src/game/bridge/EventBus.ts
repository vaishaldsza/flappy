import { AbilitySnapshot } from "../abilities/AbilityController";
import { BossStateSnapshot } from "../boss/BossController";
import { ClassicDifficulty, GameModeId, GameState, PowerUpType } from "../config";

export interface ActivePowerUpHudItem {
  type: PowerUpType;
  pct: number;
  text: string;
}

export interface HudUpdatePayload {
  modeId: GameModeId;
  score: number;
  bestScore: number;
  modeInfoText: string | null;
  activePowerUps: ActivePowerUpHudItem[];
}

export interface StartGamePayload {
  pokemonId: string;
  worldId: string;
  mode: GameModeId;
  classicDifficulty?: ClassicDifficulty;
  challengeIndex?: number;
  isEvolved?: boolean;
}

export interface GameOverPayload {
  runId: string;
  mode: GameModeId;
  pokemonId: string;
  title: string;
  subText: string;
  score: number;
  bestScore: number;
  coinsEarned: number;
  ballsEarned: number;
  bossesDefeated: number;
  abilityUses: number;
  isNewBest: boolean;
  completedChallengeId?: string;
}

export interface GameEvents {
  // React -> Phaser
  startGame: StartGamePayload;
  pause: undefined;
  resume: undefined;
  restart: undefined;
  setMute: boolean;
  setVolume: number;
  setScreenShake: boolean;
  "return-to-menu": undefined;
  "trigger-ability": undefined;

  // Phaser -> React
  score: number;
  coins: number;
  balls: number;
  pipesPassed: number;
  abilityUsed: string;
  bossDefeated: string;
  abilityState: AbilitySnapshot;
  bossState: BossStateSnapshot;
  hazardState: string | null;
  missionProgress: { label: string };
  evolved: string;
  gameOver: GameOverPayload;
  "state-changed": GameState;
  "hud-updated": HudUpdatePayload;
  "banner-show": { text: string; durationMs: number };
  "mute-changed": boolean;
}

type Listener<T> = (payload: T) => void;

export class TypedEventBus {
  private listeners = new Map<keyof GameEvents, Set<Listener<unknown>>>();

  on<K extends keyof GameEvents>(event: K, fn: Listener<GameEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener<unknown>);
    return () => {
      set?.delete(fn as Listener<unknown>);
    };
  }

  emit<K extends keyof GameEvents>(
    event: K,
    ...args: GameEvents[K] extends undefined ? [] : [GameEvents[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    const payload = args[0] as GameEvents[K];
    for (const fn of set) {
      (fn as Listener<GameEvents[K]>)(payload);
    }
  }

  listenerCount(event: keyof GameEvents): number {
    return this.listeners.get(event)?.size ?? 0;
  }
}

export const EventBus = new TypedEventBus();
