import { POKEDEX_ENTRIES } from "./pokedex";
import { POKEMON_BY_ID } from "./pokemon";
import { PokedexEntry } from "./pokemonCategories";
import { StarterPokemonId } from "../state/StorageAdapter";

export interface StarterMeta {
  id: StarterPokemonId;
  pokedex: PokedexEntry;
  displayTypes: string[];
  personality: string;
  introDescription: string;
  accentColor: string;
  cardBg: string;
  isDirectlyPlayable: boolean;
}

const STARTER_EXTRAS: Record<
  StarterPokemonId,
  {
    displayTypes: string[];
    personality: string;
    introDescription: string;
    accentColor: string;
    cardBg: string;
  }
> = {
  pikachu: {
    displayTypes: ["Electric"],
    personality: "Cheerful, energetic and loyal.",
    introDescription:
      "A lively Pokémon that can release powerful electrical energy. It can use its electricity to protect itself while navigating dangerous skies.",
    accentColor: "#facc15",
    cardBg: "linear-gradient(155deg, rgba(254, 240, 138, 0.28), rgba(250, 204, 21, 0.1))",
  },
  pidgey: {
    displayTypes: ["Normal", "Flying"],
    personality: "Friendly, curious and determined.",
    introDescription:
      "A small bird Pokémon known for its agility. It is an excellent companion for beginners learning to fly.",
    accentColor: "#38bdf8",
    cardBg: "linear-gradient(155deg, rgba(186, 230, 253, 0.28), rgba(56, 189, 248, 0.1))",
  },
  rowlet: {
    displayTypes: ["Grass", "Flying"],
    personality: "Calm, clever and observant.",
    introDescription:
      "A quiet owl Pokémon that glides silently through the air and can attack with remarkable precision.",
    accentColor: "#4ade80",
    cardBg: "linear-gradient(155deg, rgba(187, 247, 208, 0.28), rgba(74, 222, 128, 0.1))",
  },
};

export const STARTER_IDS: StarterPokemonId[] = ["pikachu", "pidgey", "rowlet"];

export const STARTER_LIST: StarterMeta[] = STARTER_IDS.map((id) => {
  const pokedex = POKEDEX_ENTRIES.find((entry) => entry.id === id);
  if (!pokedex) {
    throw new Error(`Missing existing Pokédex entry for starter: ${id}`);
  }
  const extra = STARTER_EXTRAS[id];
  return {
    id,
    pokedex,
    displayTypes: extra.displayTypes,
    personality: extra.personality,
    introDescription: extra.introDescription,
    accentColor: extra.accentColor,
    cardBg: extra.cardBg,
    isDirectlyPlayable: Boolean(POKEMON_BY_ID[id]),
  };
});

export function getStarterMeta(id: StarterPokemonId | null | undefined): StarterMeta {
  return STARTER_LIST.find((s) => s.id === id) ?? STARTER_LIST[0]!;
}
