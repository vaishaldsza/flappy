import { AbilityId } from "./abilities";
import { POKEDEX_ENTRIES } from "./pokedex";
import { PokedexEntry, PokemonElementType } from "./pokemonCategories";
import { RARITIES, RarityId } from "./rarity";

export type PokemonType =
  | "electric"
  | "fire"
  | "dragon"
  | "flying"
  | "ghost"
  | "grass"
  | "bug"
  | "ice"
  | "psychic";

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
  grass: { hex: "#4ade80", int: 0x4ade80 },
  bug: { hex: "#bef264", int: 0xbef264 },
  ice: { hex: "#7dd3fc", int: 0x7dd3fc },
  psychic: { hex: "#f472b6", int: 0xf472b6 },
};

const CORE_POKEMON_ROSTER: Pokemon[] = [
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
    id: "pidgey",
    name: "Pidgey",
    type: "flying",
    rarity: "common",
    abilityId: "wind-control",
    unlockCost: RARITIES.common.unlockCost,
    sprite: "pidgey",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 0.96, gravityScale: 0.88, hitboxScale: 0.88 },
    trailEffect: { colorHex: "#bae6fd", colorInt: 0xbae6fd },
    flapSfx: { startFreq: 520, endFreq: 780, wave: "sine" },
    evolutions: [
      {
        id: "pidgeotto",
        name: "Pidgeotto",
        requirement: "Complete 3 Pidgey missions + 3 Poké Balls",
        ballCost: 3,
        missions: [
          { id: "pidgey_score", label: "Score 15 with Pidgey", stat: "bestScore", target: 15 },
          { id: "pidgey_abil", label: "Use Wind Control 5 times", stat: "abilityUses", target: 5 },
          { id: "pidgey_boss", label: "Defeat 1 Boss with Pidgey", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "rowlet",
    name: "Rowlet",
    type: "grass",
    rarity: "common",
    abilityId: "air-boost",
    unlockCost: RARITIES.common.unlockCost,
    sprite: "rowlet",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 0.98, gravityScale: 0.85, hitboxScale: 0.9 },
    trailEffect: { colorHex: "#4ade80", colorInt: 0x4ade80 },
    flapSfx: { startFreq: 380, endFreq: 620, wave: "triangle" },
    evolutions: [
      {
        id: "dartrix",
        name: "Dartrix",
        requirement: "Complete 3 Rowlet missions + 3 Poké Balls",
        ballCost: 3,
        missions: [
          { id: "rowlet_score", label: "Score 15 with Rowlet", stat: "bestScore", target: 15 },
          { id: "rowlet_abil", label: "Use Air Boost 5 times", stat: "abilityUses", target: 5 },
          { id: "rowlet_boss", label: "Defeat 1 Boss with Rowlet", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "butterfree",
    name: "Butterfree",
    type: "bug",
    rarity: "common",
    abilityId: "wind-control",
    unlockCost: 250,
    sprite: "butterfree",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 0.93, gravityScale: 0.78, hitboxScale: 0.86 },
    trailEffect: { colorHex: "#d9f99d", colorInt: 0xd9f99d },
    flapSfx: { startFreq: 560, endFreq: 860, wave: "sine" },
    evolutions: [
      {
        id: "gmax-butterfree",
        name: "G-Max Butterfree",
        requirement: "Complete 3 Butterfree missions + 3 Poké Balls",
        ballCost: 3,
        missions: [
          { id: "bf_score", label: "Score 15 with Butterfree", stat: "bestScore", target: 15 },
          { id: "bf_abil", label: "Use Wind Control 5 times", stat: "abilityUses", target: 5 },
          { id: "bf_boss", label: "Defeat 1 Boss with Butterfree", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "articuno",
    name: "Articuno",
    type: "ice",
    rarity: "legendary",
    abilityId: "thunder-shield",
    unlockCost: RARITIES.legendary.unlockCost,
    sprite: "articuno",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.04, gravityScale: 0.88, hitboxScale: 0.94 },
    trailEffect: { colorHex: "#7dd3fc", colorInt: 0x7dd3fc },
    flapSfx: { startFreq: 460, endFreq: 740, wave: "sine" },
    evolutions: [
      {
        id: "galarian-articuno",
        name: "Galarian Articuno",
        requirement: "Complete 3 Articuno missions + 6 Poké Balls",
        ballCost: 6,
        missions: [
          { id: "art_score", label: "Score 25 with Articuno", stat: "bestScore", target: 25 },
          { id: "art_abil", label: "Use Thunder Shield 6 times", stat: "abilityUses", target: 6 },
          { id: "art_boss", label: "Defeat 2 Bosses with Articuno", stat: "bossesDefeated", target: 2 },
        ],
      },
    ],
  },
  {
    id: "zapdos",
    name: "Zapdos",
    type: "electric",
    rarity: "legendary",
    abilityId: "thunder-shield",
    unlockCost: RARITIES.legendary.unlockCost,
    sprite: "zapdos",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.08, gravityScale: 0.96, hitboxScale: 0.95 },
    trailEffect: { colorHex: "#fef08a", colorInt: 0xfef08a },
    flapSfx: { startFreq: 390, endFreq: 720, wave: "sawtooth" },
    evolutions: [
      {
        id: "galarian-zapdos",
        name: "Galarian Zapdos",
        requirement: "Complete 3 Zapdos missions + 6 Poké Balls",
        ballCost: 6,
        missions: [
          { id: "zap_score", label: "Score 25 with Zapdos", stat: "bestScore", target: 25 },
          { id: "zap_abil", label: "Use Thunder Shield 6 times", stat: "abilityUses", target: 6 },
          { id: "zap_boss", label: "Defeat 2 Bosses with Zapdos", stat: "bossesDefeated", target: 2 },
        ],
      },
    ],
  },
  {
    id: "moltres",
    name: "Moltres",
    type: "fire",
    rarity: "legendary",
    abilityId: "fire-dash",
    unlockCost: RARITIES.legendary.unlockCost,
    sprite: "moltres",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.07, gravityScale: 0.98, hitboxScale: 0.96 },
    trailEffect: { colorHex: "#fdba74", colorInt: 0xfdba74 },
    flapSfx: { startFreq: 250, endFreq: 540, wave: "triangle" },
    evolutions: [
      {
        id: "galarian-moltres",
        name: "Galarian Moltres",
        requirement: "Complete 3 Moltres missions + 6 Poké Balls",
        ballCost: 6,
        missions: [
          { id: "mol_score", label: "Score 25 with Moltres", stat: "bestScore", target: 25 },
          { id: "mol_abil", label: "Use Fire Dash 6 times", stat: "abilityUses", target: 6 },
          { id: "mol_boss", label: "Defeat 2 Bosses with Moltres", stat: "bossesDefeated", target: 2 },
        ],
      },
    ],
  },
  {
    id: "lugia",
    name: "Lugia",
    type: "psychic",
    rarity: "legendary",
    abilityId: "phase-through",
    unlockCost: RARITIES.legendary.unlockCost,
    sprite: "lugia",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.1, gravityScale: 0.94, hitboxScale: 0.98 },
    trailEffect: { colorHex: "#f9a8d4", colorInt: 0xf9a8d4 },
    flapSfx: { startFreq: 220, endFreq: 500, wave: "sine" },
    evolutions: [
      {
        id: "shadow-lugia",
        name: "Shadow Lugia",
        requirement: "Complete 3 Lugia missions + 8 Poké Balls",
        ballCost: 8,
        missions: [
          { id: "lug_score", label: "Score 30 with Lugia", stat: "bestScore", target: 30 },
          { id: "lug_abil", label: "Use Phase Through 6 times", stat: "abilityUses", target: 6 },
          { id: "lug_boss", label: "Defeat 2 Bosses with Lugia", stat: "bossesDefeated", target: 2 },
        ],
      },
    ],
  },
  {
    id: "ho-oh",
    name: "Ho-Oh",
    type: "fire",
    rarity: "legendary",
    abilityId: "dragon-surge",
    unlockCost: RARITIES.legendary.unlockCost,
    sprite: "ho-oh",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.09, gravityScale: 0.92, hitboxScale: 0.97 },
    trailEffect: { colorHex: "#fde047", colorInt: 0xfde047 },
    flapSfx: { startFreq: 300, endFreq: 660, wave: "triangle" },
    evolutions: [
      {
        id: "rainbow-ho-oh",
        name: "Rainbow Ho-Oh",
        requirement: "Complete 3 Ho-Oh missions + 8 Poké Balls",
        ballCost: 8,
        missions: [
          { id: "ho_score", label: "Score 30 with Ho-Oh", stat: "bestScore", target: 30 },
          { id: "ho_abil", label: "Use Dragon Surge 6 times", stat: "abilityUses", target: 6 },
          { id: "ho_boss", label: "Defeat 2 Bosses with Ho-Oh", stat: "bossesDefeated", target: 2 },
        ],
      },
    ],
  },
  {
    id: "staraptor",
    name: "Staraptor",
    type: "flying",
    rarity: "rare",
    abilityId: "air-boost",
    unlockCost: RARITIES.rare.unlockCost,
    sprite: "staraptor",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.06, gravityScale: 0.96, hitboxScale: 0.94 },
    trailEffect: { colorHex: "#94a3b8", colorInt: 0x94a3b8 },
    flapSfx: { startFreq: 340, endFreq: 640, wave: "triangle" },
    evolutions: [
      {
        id: "staraptor-ace",
        name: "Sky Staraptor",
        requirement: "Complete 3 Staraptor missions + 4 Poké Balls",
        ballCost: 4,
        missions: [
          { id: "star_score", label: "Score 20 with Staraptor", stat: "bestScore", target: 20 },
          { id: "star_abil", label: "Use Air Boost 6 times", stat: "abilityUses", target: 6 },
          { id: "star_boss", label: "Defeat 1 Boss with Staraptor", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "togekiss",
    name: "Togekiss",
    type: "psychic",
    rarity: "epic",
    abilityId: "wind-control",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "togekiss",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.02, gravityScale: 0.84, hitboxScale: 0.92 },
    trailEffect: { colorHex: "#fbcfe8", colorInt: 0xfbcfe8 },
    flapSfx: { startFreq: 480, endFreq: 760, wave: "sine" },
    evolutions: [
      {
        id: "togekiss-crown",
        name: "Jubilee Togekiss",
        requirement: "Complete 3 Togekiss missions + 5 Poké Balls",
        ballCost: 5,
        missions: [
          { id: "toge_score", label: "Score 22 with Togekiss", stat: "bestScore", target: 22 },
          { id: "toge_abil", label: "Use Wind Control 6 times", stat: "abilityUses", target: 6 },
          { id: "toge_boss", label: "Defeat 1 Boss with Togekiss", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "braviary",
    name: "Braviary",
    type: "flying",
    rarity: "epic",
    abilityId: "fire-dash",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "braviary",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.08, gravityScale: 0.98, hitboxScale: 0.96 },
    trailEffect: { colorHex: "#f87171", colorInt: 0xf87171 },
    flapSfx: { startFreq: 280, endFreq: 560, wave: "triangle" },
    evolutions: [
      {
        id: "hisuian-braviary",
        name: "Hisuian Braviary",
        requirement: "Complete 3 Braviary missions + 5 Poké Balls",
        ballCost: 5,
        missions: [
          { id: "brav_score", label: "Score 22 with Braviary", stat: "bestScore", target: 22 },
          { id: "brav_abil", label: "Use Fire Dash 6 times", stat: "abilityUses", target: 6 },
          { id: "brav_boss", label: "Defeat 1 Boss with Braviary", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "volcarona",
    name: "Volcarona",
    type: "fire",
    rarity: "epic",
    abilityId: "fire-dash",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "volcarona",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.05, gravityScale: 0.88, hitboxScale: 0.95 },
    trailEffect: { colorHex: "#fb923c", colorInt: 0xfb923c },
    flapSfx: { startFreq: 320, endFreq: 680, wave: "sawtooth" },
    evolutions: [
      {
        id: "slither-wing",
        name: "Sunfire Volcarona",
        requirement: "Complete 3 Volcarona missions + 5 Poké Balls",
        ballCost: 5,
        missions: [
          { id: "volc_score", label: "Score 22 with Volcarona", stat: "bestScore", target: 22 },
          { id: "volc_abil", label: "Use Fire Dash 7 times", stat: "abilityUses", target: 7 },
          { id: "volc_boss", label: "Defeat 1 Boss with Volcarona", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "talonflame",
    name: "Talonflame",
    type: "fire",
    rarity: "epic",
    abilityId: "fire-dash",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "talonflame",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.1, gravityScale: 0.94, hitboxScale: 0.9 },
    trailEffect: { colorHex: "#ef4444", colorInt: 0xef4444 },
    flapSfx: { startFreq: 360, endFreq: 720, wave: "triangle" },
    evolutions: [
      {
        id: "talonflame-blaze",
        name: "Gale Talonflame",
        requirement: "Complete 3 Talonflame missions + 5 Poké Balls",
        ballCost: 5,
        missions: [
          { id: "talon_score", label: "Score 24 with Talonflame", stat: "bestScore", target: 24 },
          { id: "talon_abil", label: "Use Fire Dash 7 times", stat: "abilityUses", target: 7 },
          { id: "talon_boss", label: "Defeat 1 Boss with Talonflame", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "noivern",
    name: "Noivern",
    type: "dragon",
    rarity: "epic",
    abilityId: "phase-through",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "noivern",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.04, gravityScale: 0.9, hitboxScale: 0.92 },
    trailEffect: { colorHex: "#2dd4bf", colorInt: 0x2dd4bf },
    flapSfx: { startFreq: 290, endFreq: 610, wave: "sine" },
    evolutions: [
      {
        id: "noivern-sonic",
        name: "Sonic Noivern",
        requirement: "Complete 3 Noivern missions + 5 Poké Balls",
        ballCost: 5,
        missions: [
          { id: "noiv_score", label: "Score 24 with Noivern", stat: "bestScore", target: 24 },
          { id: "noiv_abil", label: "Use Phase Through 6 times", stat: "abilityUses", target: 6 },
          { id: "noiv_boss", label: "Defeat 1 Boss with Noivern", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "yveltal",
    name: "Yveltal",
    type: "ghost",
    rarity: "legendary",
    abilityId: "dragon-surge",
    unlockCost: RARITIES.legendary.unlockCost,
    sprite: "yveltal",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.1, gravityScale: 0.96, hitboxScale: 0.96 },
    trailEffect: { colorHex: "#e11d48", colorInt: 0xe11d48 },
    flapSfx: { startFreq: 210, endFreq: 480, wave: "sawtooth" },
    evolutions: [
      {
        id: "yveltal-apex",
        name: "Oblivion Yveltal",
        requirement: "Complete 3 Yveltal missions + 8 Poké Balls",
        ballCost: 8,
        missions: [
          { id: "yv_score", label: "Score 30 with Yveltal", stat: "bestScore", target: 30 },
          { id: "yv_abil", label: "Use Dragon Surge 6 times", stat: "abilityUses", target: 6 },
          { id: "yv_boss", label: "Defeat 2 Bosses with Yveltal", stat: "bossesDefeated", target: 2 },
        ],
      },
    ],
  },
  {
    id: "corviknight",
    name: "Corviknight",
    type: "flying",
    rarity: "epic",
    abilityId: "thunder-shield",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "corviknight",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.07, gravityScale: 1.02, hitboxScale: 0.95 },
    trailEffect: { colorHex: "#64748b", colorInt: 0x64748b },
    flapSfx: { startFreq: 240, endFreq: 470, wave: "triangle" },
    evolutions: [
      {
        id: "gmax-corviknight",
        name: "G-Max Corviknight",
        requirement: "Complete 3 Corviknight missions + 5 Poké Balls",
        ballCost: 5,
        missions: [
          { id: "corv_score", label: "Score 24 with Corviknight", stat: "bestScore", target: 24 },
          { id: "corv_abil", label: "Use Thunder Shield 6 times", stat: "abilityUses", target: 6 },
          { id: "corv_boss", label: "Defeat 1 Boss with Corviknight", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "kilowattrel",
    name: "Kilowattrel",
    type: "electric",
    rarity: "rare",
    abilityId: "thunder-shield",
    unlockCost: RARITIES.rare.unlockCost,
    sprite: "kilowattrel",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.03, gravityScale: 0.87, hitboxScale: 0.9 },
    trailEffect: { colorHex: "#fde047", colorInt: 0xfde047 },
    flapSfx: { startFreq: 430, endFreq: 750, wave: "sine" },
    evolutions: [
      {
        id: "kilowattrel-storm",
        name: "Storm Kilowattrel",
        requirement: "Complete 3 Kilowattrel missions + 4 Poké Balls",
        ballCost: 4,
        missions: [
          { id: "kilo_score", label: "Score 20 with Kilowattrel", stat: "bestScore", target: 20 },
          { id: "kilo_abil", label: "Use Thunder Shield 6 times", stat: "abilityUses", target: 6 },
          { id: "kilo_boss", label: "Defeat 1 Boss with Kilowattrel", stat: "bossesDefeated", target: 1 },
        ],
      },
    ],
  },
  {
    id: "iron-jugulis",
    name: "Iron Jugulis",
    type: "dragon",
    rarity: "epic",
    abilityId: "dragon-surge",
    unlockCost: RARITIES.epic.unlockCost,
    sprite: "iron-jugulis",
    frames: 4,
    frameSize: 64,
    stats: { flapPower: 1.08, gravityScale: 0.96, hitboxScale: 0.94 },
    trailEffect: { colorHex: "#818cf8", colorInt: 0x818cf8 },
    flapSfx: { startFreq: 260, endFreq: 640, wave: "sawtooth" },
    evolutions: [
      {
        id: "iron-jugulis-prime",
        name: "Overdrive Jugulis",
        requirement: "Complete 3 Iron Jugulis missions + 6 Poké Balls",
        ballCost: 6,
        missions: [
          { id: "ij_score", label: "Score 26 with Iron Jugulis", stat: "bestScore", target: 26 },
          { id: "ij_abil", label: "Use Dragon Surge 6 times", stat: "abilityUses", target: 6 },
          { id: "ij_boss", label: "Defeat 2 Bosses with Iron Jugulis", stat: "bossesDefeated", target: 2 },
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

function mapElementToPokemonType(t1: PokemonElementType, t2?: PokemonElementType): PokemonType {
  const candidates = [t1, t2].filter((t): t is PokemonElementType => Boolean(t));
  for (const t of candidates) {
    if (
      t === "electric" ||
      t === "fire" ||
      t === "dragon" ||
      t === "ghost" ||
      t === "grass" ||
      t === "bug" ||
      t === "ice" ||
      t === "psychic"
    ) {
      return t;
    }
  }
  return "flying";
}

function mapTypeToAbility(type: PokemonType, rarity: RarityId): AbilityId {
  if (rarity === "legendary") return "dragon-surge";
  switch (type) {
    case "electric":
      return "thunder-shield";
    case "fire":
      return "fire-dash";
    case "ghost":
      return "phase-through";
    case "dragon":
      return rarity === "epic" ? "dragon-surge" : "air-boost";
    case "ice":
    case "psychic":
      return "thunder-shield";
    case "grass":
      return "air-boost";
    case "bug":
    case "flying":
    default:
      return "wind-control";
  }
}

function mapTypeToWave(type: PokemonType): OscillatorType {
  if (type === "fire" || type === "dragon") return "triangle";
  if (type === "electric") return "sawtooth";
  return "sine";
}

function createPokemonFromPokedex(entry: PokedexEntry): Pokemon {
  const type = mapElementToPokemonType(entry.primaryType, entry.secondaryType);
  const abilityId = mapTypeToAbility(type, entry.rarity);
  const color = TYPE_COLORS[type];
  const seed = entry.nationalId % 11;
  const rarityBoost =
    entry.rarity === "legendary"
      ? 0.06
      : entry.rarity === "epic"
        ? 0.04
        : entry.rarity === "rare"
          ? 0.02
          : 0;
  const flapPower = Number((0.94 + rarityBoost + (seed % 5) * 0.015).toFixed(2));
  const gravityScale = Number((0.84 + (seed % 6) * 0.04).toFixed(2));
  const hitboxScale = Number((0.88 + (seed % 4) * 0.025).toFixed(2));
  const chainIdx = entry.evolutionChain.findIndex(
    (n) => n.toLowerCase() === entry.name.toLowerCase()
  );
  const nextEvoName =
    chainIdx >= 0 && chainIdx + 1 < entry.evolutionChain.length
      ? entry.evolutionChain[chainIdx + 1]!
      : `Sky ${entry.name}`;
  const ballCost =
    entry.rarity === "legendary"
      ? 6
      : entry.rarity === "epic"
        ? 5
        : entry.rarity === "rare"
          ? 4
          : 3;
  const scoreTarget = entry.rarity === "legendary" ? 25 : entry.rarity === "epic" ? 20 : 15;
  const baseFreq = 260 + (entry.nationalId % 14) * 18;

  return {
    id: entry.id,
    name: entry.name,
    type,
    rarity: entry.rarity,
    abilityId,
    unlockCost: RARITIES[entry.rarity].unlockCost,
    sprite: entry.id,
    frames: 4,
    frameSize: 64,
    stats: { flapPower, gravityScale, hitboxScale },
    trailEffect: { colorHex: color.hex, colorInt: color.int },
    flapSfx: {
      startFreq: baseFreq,
      endFreq: baseFreq + 220,
      wave: mapTypeToWave(type),
    },
    evolutions: [
      {
        id: `${entry.id}-evo`,
        name: nextEvoName,
        requirement: `Complete 3 ${entry.name} missions + ${ballCost} Poké Balls`,
        ballCost,
        missions: [
          {
            id: `${entry.id}_score`,
            label: `Score ${scoreTarget} with ${entry.name}`,
            stat: "bestScore",
            target: scoreTarget,
          },
          {
            id: `${entry.id}_abil`,
            label: `Use ability 5 times with ${entry.name}`,
            stat: "abilityUses",
            target: 5,
          },
          {
            id: `${entry.id}_boss`,
            label: `Defeat 1 Boss with ${entry.name}`,
            stat: "bossesDefeated",
            target: 1,
          },
        ],
      },
    ],
  };
}

const CORE_IDS = new Set(CORE_POKEMON_ROSTER.map((p) => p.id));
export const POKEMON_ROSTER: Pokemon[] = [
  ...CORE_POKEMON_ROSTER,
  ...POKEDEX_ENTRIES.filter((entry) => !CORE_IDS.has(entry.id)).map(createPokemonFromPokedex),
];

export const POKEMON_BY_ID: Record<string, Pokemon> = Object.fromEntries(
  POKEMON_ROSTER.map((p) => [p.id, p])
);

export function getPokemonById(id: string): Pokemon {
  return POKEMON_BY_ID[id] ?? POKEMON_ROSTER[0]!;
}
