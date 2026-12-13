export type AbilityId =
  | "thunder-shield"
  | "fire-dash"
  | "air-boost"
  | "wind-control"
  | "phase-through"
  | "dragon-surge";

export interface AbilityDefinition {
  id: AbilityId;
  name: string;
  duration: number;
  cooldown: number;
  description: string;
  icon: string;
  colorHex: string;
  colorInt: number;
}

export const ABILITIES: Record<AbilityId, AbilityDefinition> = {
  "thunder-shield": {
    id: "thunder-shield",
    name: "Thunder Shield",
    duration: 3,
    cooldown: 12,
    description: "Survives one collision with an electric barrier.",
    icon: "⚡",
    colorHex: "#facc15",
    colorInt: 0xfacc15,
  },
  "fire-dash": {
    id: "fire-dash",
    name: "Fire Dash",
    duration: 3,
    cooldown: 15,
    description: "Burns through one obstacle on contact.",
    icon: "🔥",
    colorHex: "#fb923c",
    colorInt: 0xfb923c,
  },
  "air-boost": {
    id: "air-boost",
    name: "Air Boost",
    duration: 4,
    cooldown: 14,
    description: "Slows oncoming obstacles with a slipstream.",
    icon: "💨",
    colorHex: "#38bdf8",
    colorInt: 0x38bdf8,
  },
  "wind-control": {
    id: "wind-control",
    name: "Wind Control",
    duration: 3,
    cooldown: 10,
    description: "Boosts upward flap power for sharp climbs.",
    icon: "🌪️",
    colorHex: "#34d399",
    colorInt: 0x34d399,
  },
  "phase-through": {
    id: "phase-through",
    name: "Phase Through",
    duration: 2,
    cooldown: 16,
    description: "Become intangible and pass through obstacles.",
    icon: "👻",
    colorHex: "#c084fc",
    colorInt: 0xc084fc,
  },
  "dragon-surge": {
    id: "dragon-surge",
    name: "Dragon Surge",
    duration: 3,
    cooldown: 25,
    description: "Full invincibility with a blazing dragon aura.",
    icon: "🐉",
    colorHex: "#10b981",
    colorInt: 0x10b981,
  },
};

export const ABILITY_LIST: AbilityDefinition[] = Object.values(ABILITIES);
