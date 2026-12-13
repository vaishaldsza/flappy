import { BALANCE } from "./balance";

export type RarityId = "common" | "rare" | "epic" | "legendary";

export interface RarityConfig {
  id: RarityId;
  label: string;
  unlockCost: number;
  colorHex: string;
  colorInt: number;
  statBonus: number;
}

export const RARITIES: Record<RarityId, RarityConfig> = {
  common: {
    id: "common",
    label: "Common",
    unlockCost: BALANCE.RARITY_COSTS.common,
    colorHex: "#9ca3af",
    colorInt: 0x9ca3af,
    statBonus: 1.0,
  },
  rare: {
    id: "rare",
    label: "Rare",
    unlockCost: BALANCE.RARITY_COSTS.rare,
    colorHex: "#3b82f6",
    colorInt: 0x3b82f6,
    statBonus: 1.04,
  },
  epic: {
    id: "epic",
    label: "Epic",
    unlockCost: BALANCE.RARITY_COSTS.epic,
    colorHex: "#a855f7",
    colorInt: 0xa855f7,
    statBonus: 1.08,
  },
  legendary: {
    id: "legendary",
    label: "Legendary",
    unlockCost: BALANCE.RARITY_COSTS.legendary,
    colorHex: "#f59e0b",
    colorInt: 0xf59e0b,
    statBonus: 1.14,
  },
};
