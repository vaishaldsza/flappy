// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POKEDEX_ENTRIES } from "../src/data/pokedex";
import { POKEMON_ROSTER } from "../src/data/pokemon";
import {
  canFlyEntry,
  DEFAULT_POKEDEX_FILTERS,
  ELEMENT_TYPE_COLORS,
  filterPokedexEntries,
  isFlyingTypeEntry,
} from "../src/data/pokemonCategories";
import { REGIONS, REGIONS_BY_ID } from "../src/data/regions";
import { PokedexScreen } from "../src/screens/PokedexScreen";
import { GameStoreProvider } from "../src/state/GameStore";
import { createDefaultSaveData, LocalStorageAdapter } from "../src/state/StorageAdapter";

const REQUESTED_NAMES = [
  // Kanto
  "Charizard", "Butterfree", "Pidgey", "Pidgeotto", "Pidgeot", "Spearow", "Fearow",
  "Zubat", "Golbat", "Farfetch'd", "Doduo", "Dodrio", "Scyther", "Gyarados",
  "Aerodactyl", "Articuno", "Zapdos", "Moltres", "Dragonite", "Mew", "Mewtwo",
  // Johto
  "Hoothoot", "Noctowl", "Ledyba", "Ledian", "Crobat", "Togetic", "Natu", "Xatu",
  "Hoppip", "Skiploom", "Jumpluff", "Yanma", "Murkrow", "Gligar", "Delibird",
  "Mantine", "Skarmory", "Lugia", "Ho-Oh",
  // Hoenn
  "Beautifly", "Taillow", "Swellow", "Wingull", "Pelipper", "Masquerain", "Ninjask",
  "Swablu", "Altaria", "Tropius", "Salamence", "Rayquaza", "Flygon", "Latias", "Latios",
  // Sinnoh
  "Starly", "Staravia", "Staraptor", "Mothim", "Combee", "Vespiquen", "Drifloon",
  "Drifblim", "Honchkrow", "Chatot", "Mantyke", "Togekiss", "Yanmega", "Gliscor",
  // Unova
  "Pidove", "Tranquill", "Unfezant", "Woobat", "Swoobat", "Sigilyph", "Archen",
  "Archeops", "Ducklett", "Swanna", "Emolga", "Rufflet", "Braviary", "Vullaby",
  "Mandibuzz", "Tornadus", "Thundurus", "Landorus", "Volcarona", "Hydreigon",
  // Kalos
  "Fletchling", "Fletchinder", "Talonflame", "Vivillon", "Hawlucha", "Noibat",
  "Noivern", "Yveltal",
  // Alola
  "Rowlet", "Dartrix", "Pikipek", "Trumbeak", "Toucannon", "Oricorio", "Minior", "Celesteela",
  // Galar
  "Rookidee", "Corvisquire", "Corviknight", "Cramorant", "Enamorus",
  // Paldea
  "Squawkabilly", "Wattrel", "Kilowattrel", "Bombirdier", "Flamigo", "Iron Jugulis",
];

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", createMemoryStorage());
});

afterEach(() => {
  cleanup();
});

describe("Pokédex Data Validation", () => {
  it("represents all 9 regions and includes every requested Pokémon + 6 playable Pokémon", () => {
    const regionsPresent = new Set(POKEDEX_ENTRIES.map((e) => e.region));
    expect(regionsPresent.size).toBe(9);
    for (const r of REGIONS) {
      expect(regionsPresent.has(r.id)).toBe(true);
    }

    const entryNames = new Set(POKEDEX_ENTRIES.map((e) => e.name));
    for (const reqName of REQUESTED_NAMES) {
      expect(entryNames.has(reqName)).toBe(true);
    }

    for (const p of POKEMON_ROSTER) {
      expect(POKEDEX_ENTRIES.some((e) => e.playableId === p.id)).toBe(true);
    }
    expect(POKEMON_ROSTER.length).toBeGreaterThanOrEqual(14);
  });

  it("has no duplicate National Pokédex IDs or duplicate names, and valid types/generations", () => {
    const ids = new Set<number>();
    const names = new Set<string>();

    for (const e of POKEDEX_ENTRIES) {
      expect(ids.has(e.nationalId)).toBe(false);
      expect(names.has(e.name)).toBe(false);
      ids.add(e.nationalId);
      names.add(e.name);

      expect(ELEMENT_TYPE_COLORS[e.primaryType]).toBeDefined();
      if (e.secondaryType) {
        expect(ELEMENT_TYPE_COLORS[e.secondaryType]).toBeDefined();
      }
      expect(e.generation).toBe(REGIONS_BY_ID[e.region].generation);
      expect(e.evolutionChain.length).toBeGreaterThan(0);
    }
  });

  it("keeps flight classification independent of Flying type", () => {
    const flygon = POKEDEX_ENTRIES.find((e) => e.name === "Flygon")!;
    expect(isFlyingTypeEntry(flygon)).toBe(false);
    expect(canFlyEntry(flygon)).toBe(true);

    const mew = POKEDEX_ENTRIES.find((e) => e.name === "Mew")!;
    expect(isFlyingTypeEntry(mew)).toBe(false);
    expect(canFlyEntry(mew)).toBe(true);

    const charizard = POKEDEX_ENTRIES.find((e) => e.name === "Charizard")!;
    expect(isFlyingTypeEntry(charizard)).toBe(true);
    expect(canFlyEntry(charizard)).toBe(true);
  });
});

describe("Pokédex Filtering & Search", () => {
  it("filters by region, search (name/#ID/type/region), multiple filters, and unlock status", () => {
    const paldea = filterPokedexEntries(
      POKEDEX_ENTRIES,
      { ...DEFAULT_POKEDEX_FILTERS, region: "paldea" },
      ["pikachu"]
    );
    expect(paldea.length).toBe(6);

    const paradox = filterPokedexEntries(
      POKEDEX_ENTRIES,
      { ...DEFAULT_POKEDEX_FILTERS, paradoxOnly: true },
      ["pikachu"]
    );
    expect(paradox.map((p) => p.name)).toEqual(["Iron Jugulis"]);

    const searchById = filterPokedexEntries(
      POKEDEX_ENTRIES,
      { ...DEFAULT_POKEDEX_FILTERS, search: "#384" },
      ["pikachu"]
    );
    expect(searchById.map((p) => p.name)).toEqual(["Rayquaza"]);

    const combined = filterPokedexEntries(
      POKEDEX_ENTRIES,
      { ...DEFAULT_POKEDEX_FILTERS, region: "unova", legendaryOnly: true },
      ["pikachu"]
    );
    expect(combined.map((p) => p.name).sort()).toEqual(["Landorus", "Thundurus", "Tornadus"]);

    const unlocked = filterPokedexEntries(
      POKEDEX_ENTRIES,
      { ...DEFAULT_POKEDEX_FILTERS, unlockStatus: "unlocked" },
      ["pikachu", "charizard"]
    );
    expect(unlocked.map((p) => p.name).sort()).toEqual(["Charizard", "Pikachu"]);
  });
});

describe("PokedexScreen UI & Save Preservation", () => {
  it("renders region tabs, filters, opens detail modal, and preserves evolution progress", () => {
    const adapter = new LocalStorageAdapter("dex_ui_test");
    adapter.save({
      ...createDefaultSaveData(),
      pokeBalls: 5,
      pokemonStats: {
        pikachu: { bestScore: 20, abilityUses: 6, bossesDefeated: 1 },
      },
    });

    render(
      <GameStoreProvider adapter={adapter}>
        <PokedexScreen onBack={vi.fn()} />
      </GameStoreProvider>
    );

    expect(screen.getByRole("tab", { name: /All \(118\)/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Paldea \(6\)/i })).toBeInTheDocument();

    // Search Pikachu and open modal
    fireEvent.change(screen.getByRole("searchbox", { name: /Search Pokédex/i }), {
      target: { value: "Pikachu" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Pikachu/i }));

    expect(screen.getByRole("dialog", { name: /Pikachu details/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Evolve \(3 🔴\)/i })).toBeEnabled();
  });
});
