export type BoosterId =
  | "exp_booster"
  | "coin_booster"
  | "catch_booster"
  | "lucky_summon"
  | "score_booster";

export interface BoosterDef {
  id: BoosterId;
  name: string;
  effectLabel: string;
  description: string;
  icon: string;
  accentColor: string;
  durationMs: number;
  maxStackDurationMs: number;
  price: number;
  multiplier?: number;
  bonusPoints?: number;
}

const ONE_HOUR_MS = 60 * 60 * 1000;
const FOUR_HOURS_MS = 4 * ONE_HOUR_MS;

export const BOOSTER_CATALOG: BoosterDef[] = [
  {
    id: "exp_booster",
    name: "EXP Booster",
    effectLabel: "2× Pass EXP",
    description: "Doubles Pass EXP earned from runs and eligible rewards for 1 hour.",
    icon: "⚡",
    accentColor: "#38bdf8",
    durationMs: ONE_HOUR_MS,
    maxStackDurationMs: FOUR_HOURS_MS,
    price: 400,
    multiplier: 2,
  },
  {
    id: "coin_booster",
    name: "PokéCoin Booster",
    effectLabel: "2× PokéCoins",
    description: "Doubles PokéCoins earned from runs and gameplay rewards for 1 hour.",
    icon: "🪙",
    accentColor: "#facc15",
    durationMs: ONE_HOUR_MS,
    maxStackDurationMs: FOUR_HOURS_MS,
    price: 400,
    multiplier: 2,
  },
  {
    id: "catch_booster",
    name: "Catch Rate Booster",
    effectLabel: "+15% Catch Chance",
    description: "Adds +15 percentage points to your effective Poké Ball catch chance for 1 hour.",
    icon: "🎯",
    accentColor: "#4ade80",
    durationMs: ONE_HOUR_MS,
    maxStackDurationMs: FOUR_HOURS_MS,
    price: 500,
    bonusPoints: 15,
  },
  {
    id: "lucky_summon",
    name: "Lucky Summon Booster",
    effectLabel: "Boosted Rarity Rates",
    description: "Raises Epic, Legendary, and Mythical summon chances for 1 hour.",
    icon: "🍀",
    accentColor: "#c084fc",
    durationMs: ONE_HOUR_MS,
    maxStackDurationMs: FOUR_HOURS_MS,
    price: 600,
  },
  {
    id: "score_booster",
    name: "Score Booster",
    effectLabel: "2× Score Rewards",
    description: "Doubles mission-eligible score rewards earned during gameplay for 1 hour.",
    icon: "🏆",
    accentColor: "#fb923c",
    durationMs: ONE_HOUR_MS,
    maxStackDurationMs: FOUR_HOURS_MS,
    price: 350,
    multiplier: 2,
  },
];

export const BOOSTER_BY_ID: Record<BoosterId, BoosterDef> = Object.fromEntries(
  BOOSTER_CATALOG.map((b) => [b.id, b])
) as Record<BoosterId, BoosterDef>;
