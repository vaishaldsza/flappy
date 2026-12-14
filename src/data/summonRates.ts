export type SummonRarity = "common" | "rare" | "epic" | "legendary" | "mythical";

export const SUMMON_RARITY_ORDER: SummonRarity[] = [
  "common",
  "rare",
  "epic",
  "legendary",
  "mythical",
];

// Must total exactly 100
export const BASE_SUMMON_RATES: Record<SummonRarity, number> = {
  common: 55,
  rare: 25,
  epic: 15,
  legendary: 4,
  mythical: 1,
};

// Lucky Summon Booster adjusted rates (normalized to exactly 100)
export const LUCKY_SUMMON_RATES: Record<SummonRarity, number> = {
  common: 38,
  rare: 28,
  epic: 22,
  legendary: 9,
  mythical: 3,
};

// Base catch probability (%) by rarity
export const BASE_CATCH_RATES: Record<SummonRarity, number> = {
  common: 75,
  rare: 50,
  epic: 30,
  legendary: 12,
  mythical: 5,
};

// Duplicate summon compensation in PokéCoins
export const DUPLICATE_COMPENSATION_COINS: Record<SummonRarity, number> = {
  common: 80,
  rare: 180,
  epic: 400,
  legendary: 900,
  mythical: 1500,
};

export const PITY_RULES = {
  softPityAt: 50, // Increased Epic+ chance starting at 50 summons without Epic+
  hardPityAt: 100, // Guaranteed Epic+ at 100 summons without Epic+
  maxCaptureAttempts: 5,
  escapeConsolationCoins: 25,
} as const;

export const SUMMON_RARITY_META: Record<
  SummonRarity,
  { label: string; colorHex: string }
> = {
  common: { label: "Common", colorHex: "#94a3b8" },
  rare: { label: "Rare", colorHex: "#38bdf8" },
  epic: { label: "Epic", colorHex: "#c084fc" },
  legendary: { label: "Legendary", colorHex: "#facc15" },
  mythical: { label: "Mythical / Special", colorHex: "#f472b6" },
};
