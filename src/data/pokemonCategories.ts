import { RarityId } from "./rarity";
import { RegionId } from "./regions";

export type PokemonElementType =
  | "normal"
  | "fire"
  | "water"
  | "electric"
  | "grass"
  | "ice"
  | "fighting"
  | "poison"
  | "ground"
  | "flying"
  | "psychic"
  | "bug"
  | "rock"
  | "ghost"
  | "dragon"
  | "dark"
  | "steel"
  | "fairy";

export const ELEMENT_TYPE_COLORS: Record<PokemonElementType, string> = {
  normal: "#a8a77a",
  fire: "#ee8130",
  water: "#6390f0",
  electric: "#f7d02c",
  grass: "#7ac74c",
  ice: "#96d9d6",
  fighting: "#c22e28",
  poison: "#a33ea1",
  ground: "#e2bf65",
  flying: "#a98ff3",
  psychic: "#f95587",
  bug: "#a6b91a",
  rock: "#b6a136",
  ghost: "#735797",
  dragon: "#6f35fc",
  dark: "#705746",
  steel: "#b7b7ce",
  fairy: "#d685ad",
};

export type FlightClassification =
  | "flying-type"
  | "non-flying-flier"
  | "levitator"
  | "grounded-playable";

export const FLIGHT_CLASS_LABELS: Record<FlightClassification, string> = {
  "flying-type": "Flying-Type Flier",
  "non-flying-flier": "Non-Flying Flier",
  levitator: "Levitator / Aerial",
  "grounded-playable": "Sky Adventure Partner",
};

export interface PokedexEntry {
  nationalId: number;
  id: string;
  name: string;
  region: RegionId;
  generation: number;
  primaryType: PokemonElementType;
  secondaryType?: PokemonElementType;
  flightClass: FlightClassification;
  rarity: RarityId;
  isLegendary: boolean;
  isMythical: boolean;
  isParadox: boolean;
  isRegionalForm: boolean;
  isUltraBeast?: boolean;
  evolutionChain: string[];
  description: string;
  artworkUrl: string;
  playableId?: string;
  unlockCondition: string;
}

export function isFlyingTypeEntry(entry: PokedexEntry): boolean {
  return entry.primaryType === "flying" || entry.secondaryType === "flying";
}

export function canFlyEntry(entry: PokedexEntry): boolean {
  return (
    isFlyingTypeEntry(entry) ||
    entry.flightClass === "non-flying-flier" ||
    entry.flightClass === "levitator"
  );
}

export interface PokedexFilters {
  region: RegionId | "all";
  search: string;
  flyingTypeOnly: boolean;
  canFlyNonFlyingOnly: boolean;
  legendaryOnly: boolean;
  mythicalOnly: boolean;
  paradoxOnly: boolean;
  rarity: RarityId | "all";
  unlockStatus: "all" | "unlocked" | "locked";
  generation: number | "all";
}

export const DEFAULT_POKEDEX_FILTERS: PokedexFilters = {
  region: "all",
  search: "",
  flyingTypeOnly: false,
  canFlyNonFlyingOnly: false,
  legendaryOnly: false,
  mythicalOnly: false,
  paradoxOnly: false,
  rarity: "all",
  unlockStatus: "all",
  generation: "all",
};

export function isEntryUnlocked(entry: PokedexEntry, ownedPokemonIds: string[]): boolean {
  return Boolean(entry.playableId && ownedPokemonIds.includes(entry.playableId));
}

export function filterPokedexEntries(
  entries: PokedexEntry[],
  filters: PokedexFilters,
  ownedPokemonIds: string[]
): PokedexEntry[] {
  const q = filters.search.trim().toLowerCase();

  return entries.filter((entry) => {
    if (filters.region !== "all" && entry.region !== filters.region) return false;
    if (filters.generation !== "all" && entry.generation !== filters.generation) return false;
    if (filters.rarity !== "all" && entry.rarity !== filters.rarity) return false;

    if (filters.flyingTypeOnly && !isFlyingTypeEntry(entry)) return false;
    if (filters.canFlyNonFlyingOnly && (isFlyingTypeEntry(entry) || !canFlyEntry(entry))) {
      return false;
    }
    if (filters.legendaryOnly && !entry.isLegendary) return false;
    if (filters.mythicalOnly && !entry.isMythical) return false;
    if (filters.paradoxOnly && !entry.isParadox) return false;

    const unlocked = isEntryUnlocked(entry, ownedPokemonIds);
    if (filters.unlockStatus === "unlocked" && !unlocked) return false;
    if (filters.unlockStatus === "locked" && unlocked) return false;

    if (q.length > 0) {
      const idStr = String(entry.nationalId);
      const paddedId = `#${idStr.padStart(3, "0")}`;
      const matchesName = entry.name.toLowerCase().includes(q);
      const matchesId = idStr === q.replace(/^#/, "") || paddedId.includes(q);
      const matchesType =
        entry.primaryType.includes(q) || (entry.secondaryType?.includes(q) ?? false);
      const matchesRegion = entry.region.includes(q);
      if (!matchesName && !matchesId && !matchesType && !matchesRegion) return false;
    }

    return true;
  });
}
