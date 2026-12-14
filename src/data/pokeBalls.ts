import { RarityId } from "./rarity";

export type PokeBallId =
  | "poke_ball"
  | "great_ball"
  | "ultra_ball"
  | "master_ball"
  | "net_ball"
  | "dusk_ball"
  | "quick_ball";

export interface PokeBallDef {
  id: PokeBallId;
  name: string;
  icon: string;
  colorHex: string;
  rarity: RarityId;
  description: string;
  price: number;
  baseMultiplier: number;
  guaranteed?: boolean;
  purchasable: boolean;
  specialCondition?: "bug_or_water" | "night" | "first_attempt";
  specialMultiplier?: number;
}

export const POKE_BALL_CATALOG: PokeBallDef[] = [
  {
    id: "poke_ball",
    name: "Poké Ball",
    icon: "🔴",
    colorHex: "#ef4444",
    rarity: "common",
    description: "A reliable standard Poké Ball for wild sky encounters.",
    price: 60,
    baseMultiplier: 1.0,
    purchasable: true,
  },
  {
    id: "great_ball",
    name: "Great Ball",
    icon: "🔵",
    colorHex: "#3b82f6",
    rarity: "rare",
    description: "Improved capture rate (1.5×) compared to a standard Poké Ball.",
    price: 140,
    baseMultiplier: 1.5,
    purchasable: true,
  },
  {
    id: "ultra_ball",
    name: "Ultra Ball",
    icon: "🟡",
    colorHex: "#eab308",
    rarity: "epic",
    description: "High-performance ball with a 2.0× catch multiplier.",
    price: 280,
    baseMultiplier: 2.0,
    purchasable: true,
  },
  {
    id: "net_ball",
    name: "Net Ball",
    icon: "🕸️",
    colorHex: "#06b6d4",
    rarity: "rare",
    description: "2.0× catch multiplier on Bug or Water Pokémon (1.0× otherwise).",
    price: 180,
    baseMultiplier: 1.0,
    purchasable: true,
    specialCondition: "bug_or_water",
    specialMultiplier: 2.0,
  },
  {
    id: "dusk_ball",
    name: "Dusk Ball",
    icon: "🌑",
    colorHex: "#6d28d9",
    rarity: "rare",
    description: "2.0× catch multiplier during night encounters (1.0× otherwise).",
    price: 180,
    baseMultiplier: 1.0,
    purchasable: true,
    specialCondition: "night",
    specialMultiplier: 2.0,
  },
  {
    id: "quick_ball",
    name: "Quick Ball",
    icon: "⚡",
    colorHex: "#facc15",
    rarity: "epic",
    description: "3.0× catch multiplier on your very first capture attempt (1.0× after).",
    price: 260,
    baseMultiplier: 1.0,
    purchasable: true,
    specialCondition: "first_attempt",
    specialMultiplier: 3.0,
  },
  {
    id: "master_ball",
    name: "Master Ball",
    icon: "🟣",
    colorHex: "#a855f7",
    rarity: "legendary",
    description: "Guarantees capture without fail. Earned only through rare milestones.",
    price: 0,
    baseMultiplier: 100,
    guaranteed: true,
    purchasable: false,
  },
];

export const POKE_BALL_BY_ID: Record<PokeBallId, PokeBallDef> = Object.fromEntries(
  POKE_BALL_CATALOG.map((b) => [b.id, b])
) as Record<PokeBallId, PokeBallDef>;
