import { AbilityId } from "./abilities";
import { RARITIES, RarityId } from "./rarity";

export type PokemonType = "electric" | "fire" | "dragon" | "flying" | "ghost";

export interface CharacterMissionDef {
  id: string;
  label: string;
  stat: "bestScore" | "abilityUses" | "bossesDefeated";
  target: number;
}

export interface PokemonEvolution {
  id: string;
  name: string;
  requirement: string;
  ballCost: number;
  missions: [CharacterMissionDef, CharacterMissionDef, CharacterMissionDef];
}

export interface PokemonStats {
  flapPower: number;
  gravityScale: number;
  hitboxScale: number;
}

export interface Pokemon {
  id: string;
  name: string;
  type: PokemonType;
  rarity: RarityId;
  abilityId: AbilityId;
  unlockCost: number;
  sprite: string;
  frames: number;
  frameSize: number;
  stats: PokemonStats;
  trailEffect: {
    colorHex: string;
    colorInt: number;
  };
  flapSfx: {
    startFreq: number;
    endFreq: number;
    wave: OscillatorType;
  };
  evolutions: [PokemonEvolution];
}

export const TYPE_COLORS: Record<PokemonType, { hex: string; int: number }> = {
  electric: { hex: "#facc15", int: 0xfacc15 },
  fire: { hex: "#fb923c", int: 0xfb923c },
  dragon: { hex: "#38bdf8", int: 0x38bdf8 },
  flying: { hex: "#a3e635", int: 0xa3e635 },
  ghost: { hex: "#a855f7", int: 0xa855f7 },
};

export const POKEMON_ROSTER: Pokemon[] = [
  {
    id: "pikachu",
    name: "Pikachu",
    type: "electric",
    rarity: "common",
    abilityId: "thunder-shield",
    unlockCost: RARITIES.common.unlockCost,
    sprite: "pikachu",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.0, gravityScale: 1.0, hitboxScale: 0.95 },
    trailEffect: { colorHex: "#fde047", colorInt: 0xfde047 },
    flapSfx: { startFreq: 420, endFreq: 680, wave: "sine" },
    evolutions: [
      {
        id: "raichu",
        name: "Raichu",
        requirement: "Complete 3 Pikachu missions + 3 Poké Balls",
        ballCost: 3,
        missions: [
          { id: "pika_score", label: "Score 15 with Pikachu", stat: "bestScore", target: 15 },
          { id: "pika_abil", label: "Use Thunder Shield 5 times", stat: "abilityUses", target: 5 },
          { id: "pika_boss", label: "Defeat 1 Boss with Pikachu", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "charizard",
    name: "Charizard",
    type: "fire",
    rarity: "epic",
    abilityId: "fire-dash",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "charizard",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.08, gravityScale: 1.08, hitboxScale: 1.02 },
    trailEffect: { colorHex: "#fb923c", colorInt: 0xfb923c },
    flapSfx: { startFreq: 260, endFreq: 460, wave: "triangle" },
    evolutions: [
      {
        id: "mega-charizard",
        name: "Mega Charizard",
        requirement: "Complete 3 Charizard missions + 5 Poké Balls",
        ballCost: 5,
        missions: [
          { id: "char_score", label: "Score 20 with Charizard", stat: "bestScore", target: 20 },
          { id: "char_abil", label: "Use Fire Dash 8 times", stat: "abilityUses", target: 8 },
          { id: "char_boss", label: "Defeat 1 Boss with Charizard", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "dragonite",
    name: "Dragonite",
    type: "dragon",
    rarity: "rare",
    abilityId: "air-boost",
    unlockCost: RARITIES.rare.unlockCost,
    sprite: "dragonite",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.12, gravityScale: 1.16, hitboxScale: 1.0 },
    trailEffect: { colorHex: "#38bdf8", colorInt: 0x38bdf8 },
    flapSfx: { startFreq: 230, endFreq: 410, wave: "triangle" },
    evolutions: [
      {
        id: "dragonite-sky",
        name: "Sky Dragonite",
        requirement: "Complete 3 Dragonite missions + 4 Poké Balls",
        ballCost: 4,
        missions: [
          { id: "drag_score", label: "Score 20 with Dragonite", stat: "bestScore", target: 20 },
          { id: "drag_abil", label: "Use Air Boost 6 times", stat: "abilityUses", target: 6 },
          { id: "drag_boss", label: "Defeat 1 Boss with Dragonite", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "pidgeot",
    name: "Pidgeot",
    type: "flying",
    rarity: "rare",
    abilityId: "wind-control",
    unlockCost: RARITIES.rare.unlockCost,
    sprite: "pidgeot",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 0.94, gravityScale: 0.8, hitboxScale: 0.92 },
    trailEffect: { colorHex: "#bef264", colorInt: 0xbef264 },
    flapSfx: { startFreq: 480, endFreq: 760, wave: "sine" },
    evolutions: [
      {
        id: "mega-pidgeot",
        name: "Mega Pidgeot",
        requirement: "Complete 3 Pidgeot missions + 4 Poké Balls",
        ballCost: 4,
        missions: [
          { id: "pidg_score", label: "Score 20 with Pidgeot", stat: "bestScore", target: 20 },
          { id: "pidg_abil", label: "Use Wind Control 6 times", stat: "abilityUses", target: 6 },
          { id: "pidg_boss", label: "Defeat 1 Boss with Pidgeot", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "gengar",
    name: "Gengar",
    type: "ghost",
    rarity: "epic",
    abilityId: "phase-through",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "gengar",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 0.98, gravityScale: 0.92, hitboxScale: 0.8 },
    trailEffect: { colorHex: "#c084fc", colorInt: 0xc084fc },
    flapSfx: { startFreq: 310, endFreq: 520, wave: "sine" },
    evolutions: [
      {
        id: "mega-gengar",
        name: "Mega Gengar",
        requirement: "Complete 3 Gengar missions + 5 Poké Balls",
        ballCost: 5,
        missions: [
          { id: "geng_score", label: "Score 20 with Gengar", stat: "bestScore", target: 20 },
          { id: "geng_abil", label: "Use Phase Through 6 times", stat: "abilityUses", target: 6 },
          { id: "geng_boss", label: "Defeat 1 Boss with Gengar", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "rayquaza",
    name: "Rayquaza",
    type: "dragon",
    rarity: "legendary",
    abilityId: "dragon-surge",
    unlockCost: RARITIES.legendary.unlockCost,
    sprite: "rayquaza",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.06, gravityScale: 0.95, hitboxScale: 0.96 },
    trailEffect: { colorHex: "#34d399", colorInt: 0x34d399 },
    flapSfx: { startFreq: 280, endFreq: 620, wave: "sawtooth" },
    evolutions: [
      {
        id: "mega-rayquaza",
        name: "Mega Rayquaza",
        requirement: "Complete 3 Rayquaza missions + 8 Poké Balls",
        ballCost: 8,
        missions: [
          { id: "ray_score", label: "Score 30 with Rayquaza", stat: "bestScore", target: 30 },
          { id: "ray_abil", label: "Use Dragon Surge 6 times", stat: "abilityUses", target: 6 },
          { id: "ray_boss", label: "Defeat 2 Bosses with Rayquaza", stat: "bossesDefeated", target: 2 },
        ],
      },
    ],
  },
];

export const POKEMON_BY_ID: Record<string, Pokemon> = Object.fromEntries(
  POKEMON_ROSTER.map((p) => [p.id, p])
);

export function getPokemonById(id: string): Pokemon {
  return POKEMON_BY_ID[id] ?? POKEMON_ROSTER[0]!;
}
