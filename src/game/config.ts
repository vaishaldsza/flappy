import { BALANCE } from "../data/balance";

export type GameModeId =
  | "classic"
  | "time_trial"
  | "hardcore"
  | "survival"
  | "challenge"
  | "endless";

export type ClassicDifficulty = "easy" | "intermediate" | "hard";

export interface ClassicDifficultyConfig {
  id: ClassicDifficulty;
  label: string;
  icon: string;
  desc: string;
  speedMultiplier: number;
  gapMultiplier: number;
  spawnIntervalMultiplier: number;
}

export const CLASSIC_DIFFICULTIES: Record<ClassicDifficulty, ClassicDifficultyConfig> = {
  easy: {
    id: "easy",
    label: "Easy",
    icon: "🌱",
    desc: "Gentle speed & wider gaps",
    speedMultiplier: 0.82,
    gapMultiplier: 1.2,
    spawnIntervalMultiplier: 1.15,
  },
  intermediate: {
    id: "intermediate",
    label: "Intermediate",
    icon: "⚡",
    desc: "Balanced original rules",
    speedMultiplier: 1.0,
    gapMultiplier: 1.0,
    spawnIntervalMultiplier: 1.0,
  },
  hard: {
    id: "hard",
    label: "Hard",
    icon: "🔥",
    desc: "Faster pipes & tighter gaps",
    speedMultiplier: 1.28,
    gapMultiplier: 0.85,
    spawnIntervalMultiplier: 0.88,
  },
};

export type GameState = "mode_select" | "ready" | "playing" | "paused" | "game_over";

export type PowerUpType = "shield" | "magnet" | "slowmo" | "superwings";

export type ObstacleType =
  | "standard"
  | "moving"
  | "horizontal"
  | "wooden"
  | "rotating"
  | "disappearing";

export interface GameModeConfig {
  id: GameModeId;
  name: string;
  icon: string;
  desc: string;
  dynamicDifficulty: boolean;
  powerUpsEnabled: boolean;
  specialObstacles: boolean;
  dayNightEnabled: boolean;
  speedMultiplier: number;
  gapMultiplier: number;
  timeLimit: number | null;
  waveSize: number | null;
  waveBreather?: number;
  bossesEnabled: boolean;
}

export interface ChallengeDef {
  id: string;
  title: string;
  desc: string;
  target: number;
  type: "score_no_ceiling" | "powerups" | "moving_pipes" | "hazards" | "score";
}

export const CONFIG = {
  ...BALANCE,
  RESTART_COOLDOWN_MS: 280,
  STORAGE_BEST_PREFIX: "pokefly_best_v1_",
  STORAGE_CHALLENGE_KEY: "pokefly_challenges_v1",
} as const;

export const PLAYABLE_HEIGHT = CONFIG.CANVAS.LOGICAL_HEIGHT - CONFIG.CANVAS.GROUND_HEIGHT;

export const POWERUP_META: Record<
  PowerUpType,
  { label: string; icon: string; colorHex: string; colorInt: number; duration: number }
> = {
  shield: { label: "Shield", icon: "🛡", colorHex: "#4fc3f7", colorInt: 0x4fc3f7, duration: Infinity },
  magnet: {
    label: "Magnet",
    icon: "🧲",
    colorHex: "#ff7043",
    colorInt: 0xff7043,
    duration: CONFIG.POWERUPS.MAGNET_DURATION,
  },
  slowmo: {
    label: "Slow-Mo",
    icon: "⏱",
    colorHex: "#ab47bc",
    colorInt: 0xab47bc,
    duration: CONFIG.POWERUPS.SLOWMO_DURATION,
  },
  superwings: {
    label: "Wings",
    icon: "🪽",
    colorHex: "#ffd54f",
    colorInt: 0xffd54f,
    duration: CONFIG.POWERUPS.SUPER_WINGS_DURATION,
  },
};

export const MODES: Record<GameModeId, GameModeConfig> = {
  classic: {
    id: "classic",
    name: "Classic",
    icon: "🐤",
    desc: "Original rules. No power-ups or dynamic difficulty.",
    dynamicDifficulty: false,
    powerUpsEnabled: false,
    specialObstacles: false,
    dayNightEnabled: false,
    speedMultiplier: 1,
    gapMultiplier: 1,
    timeLimit: null,
    waveSize: null,
    bossesEnabled: false,
  },
  time_trial: {
    id: "time_trial",
    name: "Time Trial",
    icon: "⏱️",
    desc: "60s countdown. Score as high as you can!",
    dynamicDifficulty: true,
    powerUpsEnabled: true,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1.05,
    gapMultiplier: 1,
    timeLimit: 60,
    waveSize: null,
    bossesEnabled: false,
  },
  hardcore: {
    id: "hardcore",
    name: "Hardcore",
    icon: "🔥",
    desc: "Faster pipes, tighter gaps, no power-ups.",
    dynamicDifficulty: true,
    powerUpsEnabled: false,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1.32,
    gapMultiplier: 0.84,
    timeLimit: null,
    waveSize: null,
    bossesEnabled: true,
  },
  survival: {
    id: "survival",
    name: "Survival",
    icon: "🌊",
    desc: "Waves of escalating difficulty with breathers.",
    dynamicDifficulty: true,
    powerUpsEnabled: true,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1,
    gapMultiplier: 1,
    timeLimit: null,
    waveSize: 6,
    waveBreather: 2.2,
    bossesEnabled: true,
  },
  challenge: {
    id: "challenge",
    name: "Challenge",
    icon: "🎯",
    desc: "Complete progressive missions to unlock next.",
    dynamicDifficulty: true,
    powerUpsEnabled: true,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1,
    gapMultiplier: 1,
    timeLimit: null,
    waveSize: null,
    bossesEnabled: true,
  },
  endless: {
    id: "endless",
    name: "Endless",
    icon: "♾️",
    desc: "All obstacles, power-ups, and day/night cycle.",
    dynamicDifficulty: true,
    powerUpsEnabled: true,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1,
    gapMultiplier: 1,
    timeLimit: null,
    waveSize: null,
    bossesEnabled: true,
  },
};

export const CHALLENGES: ChallengeDef[] = [
  {
    id: "no_ceiling_10",
    title: "Low Flyer",
    desc: "Score 10 without touching the ceiling",
    target: 10,
    type: "score_no_ceiling",
  },
  {
    id: "collect_3_powerups",
    title: "Orb Hunter",
    desc: "Collect 3 power-ups in one run",
    target: 3,
    type: "powerups",
  },
  {
    id: "pass_6_moving",
    title: "Wave Rider",
    desc: "Pass 6 moving pipes in one run",
    target: 6,
    type: "moving_pipes",
  },
  {
    id: "pass_5_hazards",
    title: "Obstacle Ace",
    desc: "Pass 5 wooden or rotating obstacles",
    target: 5,
    type: "hazards",
  },
  {
    id: "score_25",
    title: "Sky Legend",
    desc: "Score 25 points in a single run",
    target: 25,
    type: "score",
  },
];

export const SKY_PHASES = [
  { top: 0x4ec0ca, mid: 0x8be0e6, bottom: 0xc8f2f4, cloud: 0xffffff, starAlpha: 0, night: 0 },
  { top: 0xff7e5f, mid: 0xfeb47b, bottom: 0xffd89b, cloud: 0xffe5d9, starAlpha: 0.2, night: 0.3 },
  { top: 0x0f2027, mid: 0x203a43, bottom: 0x2c5364, cloud: 0x5b7083, starAlpha: 0.95, night: 0.85 },
  { top: 0x3a6186, mid: 0x89253e, bottom: 0xf5af19, cloud: 0xffd6c2, starAlpha: 0.25, night: 0.25 },
] as const;
