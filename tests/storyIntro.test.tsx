// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoryIntroFlow } from "../src/components/intro/StoryIntroFlow";
import { MODES } from "../src/game/config";
import { POKEDEX_ENTRIES } from "../src/data/pokedex";
import { POKEMON_ROSTER } from "../src/data/pokemon";
import { REGIONS } from "../src/data/regions";
import { computeDifficulty } from "../src/game/utils/math";
import { ModeSelectScreen } from "../src/screens/ModeSelectScreen";
import {
  createDefaultSaveData,
  LocalStorageAdapter,
  migrateSaveData,
  PlayerSaveData,
  validateTrainerName,
} from "../src/state/StorageAdapter";
import { GameStoreProvider, storeReducer, createInitialStoreState } from "../src/state/GameStore";
import { mergeSaveData } from "../src/state/mergeSaveData";

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

beforeEach(() => {
  installMemoryLocalStorage();
});

afterEach(() => {
  cleanup();
});

function createMemoryAdapter(initial: PlayerSaveData) {
  let saved: PlayerSaveData = structuredClone(initial);
  return {
    getSaved: () => saved,
    adapter: {
      load: () => structuredClone(saved),
      save: (data: PlayerSaveData) => {
        saved = structuredClone(data);
      },
      reset: () => {
        saved = createDefaultSaveData();
        return structuredClone(saved);
      },
    },
  };
}

describe("Classic Mode Difficulty Selector", () => {
  it("scales speed, gap, and spawnInterval for Easy, Intermediate, and Hard", () => {
    const easy = computeDifficulty(MODES.classic, 0, 1, "easy");
    const inter = computeDifficulty(MODES.classic, 0, 1, "intermediate");
    const hard = computeDifficulty(MODES.classic, 0, 1, "hard");

    expect(easy.speed).toBeLessThan(inter.speed);
    expect(inter.speed).toBeLessThan(hard.speed);

    expect(easy.gap).toBeGreaterThan(inter.gap);
    expect(inter.gap).toBeGreaterThan(hard.gap);

    expect(easy.spawnInterval).toBeGreaterThan(inter.spawnInterval);
    expect(inter.spawnInterval).toBeGreaterThan(hard.spawnInterval);
  });

  it("renders Easy, Intermediate, Hard options in Classic mode and persists selection", () => {
    const mem = createMemoryAdapter(createDefaultSaveData());
    render(
      <GameStoreProvider adapter={mem.adapter}>
        <ModeSelectScreen onBack={() => {}} onNext={() => {}} />
      </GameStoreProvider>
    );

    expect(screen.getByRole("radiogroup", { name: /Classic difficulty/i })).toBeInTheDocument();
    const hardBtn = screen.getByRole("radio", { name: /Hard/i });
    fireEvent.click(hardBtn);
    expect(hardBtn).toHaveAttribute("aria-checked", "true");
    expect(mem.getSaved().classicDifficulty).toBe("hard");

    const easyBtn = screen.getByRole("radio", { name: /Easy/i });
    fireEvent.click(easyBtn);
    expect(easyBtn).toHaveAttribute("aria-checked", "true");
    expect(mem.getSaved().classicDifficulty).toBe("easy");
  });
});

describe("Trainer Name Validation", () => {
  it("rejects empty, whitespace-only, overly long, and invalid names", () => {
    expect(validateTrainerName("").valid).toBe(false);
    expect(validateTrainerName("    ").valid).toBe(false);
    expect(validateTrainerName("SuperLongTrainerName").valid).toBe(false);
    expect(validateTrainerName("Ash@#!").valid).toBe(false);
  });

  it("accepts valid names and trims extra whitespace", () => {
    const res = validateTrainerName("  Red   K  ");
    expect(res.valid).toBe(true);
    expect(res.trimmed).toBe("Red K");
  });
});

describe("Save Migration, Persistence & Cloud Merge", () => {
  it("marks new saves as introCompleted = false so new players see the intro", () => {
    const defaults = createDefaultSaveData();
    expect(defaults.trainerIntro.introCompleted).toBe(false);
    expect(defaults.trainerIntro.avatar).toBeNull();
    expect(defaults.trainerIntro.starterPokemonId).toBeNull();
  });

  it("marks legacy saves with progress as introCompleted = true and preserves all progress", () => {
    const migrated = migrateSaveData({
      saveVersion: 2,
      coins: 450,
      pokeBalls: 7,
      ownedPokemonIds: ["pikachu", "charizard"],
      evolvedPokemonIds: ["pikachu"],
      unlockedWorldIds: ["sky", "ocean"],
      bestScores: {
        classic: 22,
        time_trial: 0,
        hardcore: 0,
        survival: 0,
        challenge: 0,
        endless: 0,
      },
    });
    expect(migrated.trainerIntro.introCompleted).toBe(true);
    expect(migrated.coins).toBe(450);
    expect(migrated.pokeBalls).toBe(7);
    expect(migrated.ownedPokemonIds).toContain("charizard");
    expect(migrated.evolvedPokemonIds).toContain("pikachu");
    expect(migrated.unlockedWorldIds).toContain("ocean");
    expect(migrated.bestScores.classic).toBe(22);
  });

  it("persists intro completion across reloads and preserves progress on replay", () => {
    const initial = createDefaultSaveData();
    initial.coins = 300;
    initial.pokeBalls = 5;
    initial.bestScores.classic = 18;
    initial.ownedPokemonIds = ["pikachu", "pidgeot"];
    initial.evolvedPokemonIds = ["pikachu"];

    let state = createInitialStoreState(initial);
    state = storeReducer(state, {
      type: "COMPLETE_INTRO",
      payload: { name: "Skye", avatar: "girl", starterPokemonId: "rowlet", isReplay: false },
    });

    expect(state.trainerIntro.introCompleted).toBe(true);
    expect(state.trainerIntro.avatar).toBe("girl");
    expect(state.trainerIntro.starterPokemonId).toBe("rowlet");
    expect(state.profile.name).toBe("Skye");
    expect(state.coins).toBe(300);
    expect(state.pokeBalls).toBe(5);
    expect(state.bestScores.classic).toBe(18);
    expect(state.ownedPokemonIds).toEqual(["pikachu", "pidgeot"]);
    expect(state.evolvedPokemonIds).toEqual(["pikachu"]);

    // Replay must increment replay count without resetting any progress
    state = storeReducer(state, {
      type: "COMPLETE_INTRO",
      payload: { name: "Skye", avatar: "boy", starterPokemonId: "pidgey", isReplay: true },
    });
    expect(state.trainerIntro.introReplayCount).toBe(1);
    expect(state.trainerIntro.avatar).toBe("boy");
    expect(state.trainerIntro.starterPokemonId).toBe("pidgey");
    expect(state.coins).toBe(300);
    expect(state.bestScores.classic).toBe(18);
    expect(state.ownedPokemonIds).toEqual(["pikachu", "pidgeot"]);
    expect(state.evolvedPokemonIds).toEqual(["pikachu"]);
  });

  it("preserves trainer profile fields when merging local guest and cloud saves", () => {
    const local = createDefaultSaveData();
    local.profile = {
      id: "guest",
      name: "Aurora",
      avatar: "girl",
      starterPokemonId: "rowlet",
      introCompleted: true,
    };
    local.trainerIntro = {
      avatar: "girl",
      starterPokemonId: "rowlet",
      introCompleted: true,
      introReplayCount: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      storyProgress: 1,
    };

    const cloud = createDefaultSaveData();
    cloud.profile = { id: "user-123", name: "Trainer" };
    cloud.coins = 500;

    const merged = mergeSaveData(local, cloud, false);
    expect(merged.coins).toBe(500);
    expect(merged.profile.id).toBe("user-123");
    expect(merged.profile.name).toBe("Aurora");
    expect(merged.trainerIntro.introCompleted).toBe(true);
    expect(merged.trainerIntro.avatar).toBe("girl");
    expect(merged.trainerIntro.starterPokemonId).toBe("rowlet");
    expect(merged.trainerIntro.introReplayCount).toBe(1);
  });

  it("unlocks only the chosen starter for a new player and leaves others locked", () => {
    let state = createInitialStoreState(createDefaultSaveData());
    state = storeReducer(state, {
      type: "COMPLETE_INTRO",
      payload: { name: "Leaf", avatar: "girl", starterPokemonId: "rowlet", isReplay: false },
    });

    expect(state.ownedPokemonIds).toEqual(["rowlet"]);
    expect(state.selectedPokemonId).toBe("rowlet");
    expect(state.ownedPokemonIds).not.toContain("pikachu");
    expect(state.ownedPokemonIds).not.toContain("pidgey");

    const rosterIds = POKEMON_ROSTER.map((p) => p.id);
    expect(rosterIds).toContain("pikachu");
    expect(rosterIds).toContain("pidgey");
    expect(rosterIds).toContain("rowlet");
    expect(rosterIds).toContain("butterfree");
    expect(rosterIds).toContain("articuno");
    expect(rosterIds).toContain("zapdos");
    expect(rosterIds).toContain("moltres");
    expect(rosterIds).toContain("lugia");
    expect(rosterIds).toContain("ho-oh");
    expect(POKEMON_ROSTER.length).toBe(POKEDEX_ENTRIES.length);

    // Every single Pokédex entry (all 116 requested + Pikachu) is playable
    for (const entry of POKEDEX_ENTRIES) {
      expect(entry.playableId).toBe(entry.id);
      expect(rosterIds).toContain(entry.id);
    }

    // Every one of the 9 regions has at least one playable Pokémon
    for (const region of REGIONS) {
      const playableInRegion = POKEDEX_ENTRIES.filter(
        (entry) => entry.region === region.id && entry.playableId && rosterIds.includes(entry.playableId)
      );
      expect(playableInRegion.length).toBeGreaterThan(0);
    }

    // Choosing Pidgey or Pikachu locks the other two starters
    for (const chosen of ["pikachu", "pidgey", "rowlet"] as const) {
      const s = storeReducer(createInitialStoreState(createDefaultSaveData()), {
        type: "COMPLETE_INTRO",
        payload: { name: "Red", avatar: "boy", starterPokemonId: chosen, isReplay: false },
      });
      expect(s.ownedPokemonIds).toEqual([chosen]);
      expect(s.selectedPokemonId).toBe(chosen);
    }
  });

  it("works offline with LocalStorageAdapter", () => {
    const adapter = new LocalStorageAdapter("pokefly_test_intro_key");
    const saved = createDefaultSaveData();
    saved.trainerIntro.introCompleted = true;
    saved.trainerIntro.avatar = "boy";
    saved.trainerIntro.starterPokemonId = "pidgey";
    saved.profile.name = "Ash";
    adapter.save(saved);

    const loaded = adapter.load();
    expect(loaded.trainerIntro.introCompleted).toBe(true);
    expect(loaded.trainerIntro.avatar).toBe("boy");
    expect(loaded.trainerIntro.starterPokemonId).toBe("pidgey");
    expect(loaded.profile.name).toBe("Ash");
  });
});

describe("StoryIntroFlow Interactive Sequence", () => {
  it("walks through opening, professor, avatar, name, starter, confirmation, story, and welcome", () => {
    const onComplete = vi.fn();
    render(
      <StoryIntroFlow
        initialName="Trainer"
        initialAvatar={null}
        initialStarter={null}
        onComplete={onComplete}
      />
    );

    // 1. Opening cinematic
    expect(screen.getByTestId("intro-cinematic")).toBeInTheDocument();
    expect(screen.getByText("POKÉFLY")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Press to Begin/i }));

    const advanceLine = () => {
      const btn = screen.getByTestId("dialogue-continue-btn");
      if (/Skip/i.test(btn.textContent ?? "")) {
        fireEvent.click(btn);
      }
      fireEvent.click(screen.getByTestId("dialogue-continue-btn"));
    };

    // 2. Professor intro dialogue (7 lines)
    expect(screen.getByTestId("professor-intro")).toBeInTheDocument();
    for (let i = 0; i < 7; i++) {
      advanceLine();
    }

    // 3. Avatar selection
    expect(screen.getByTestId("trainer-selection")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Boy Trainer/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    // 4. Name input validation & entry
    expect(screen.getByTestId("trainer-name-input")).toBeInTheDocument();
    const input = screen.getByLabelText(/Trainer Name/i);
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: /Confirm Name/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/enter a trainer name/i);

    fireEvent.change(input, { target: { value: "Aero" } });
    expect(screen.getByTestId("name-char-count")).toHaveTextContent("4/12");
    fireEvent.click(screen.getByRole("button", { name: /Confirm Name/i }));

    // Greeting line
    expect(screen.getByTestId("name-greeting")).toBeInTheDocument();
    advanceLine();

    // 5. Starter selection (Pikachu, Pidgey, Rowlet)
    expect(screen.getByTestId("starter-selection")).toBeInTheDocument();
    expect(screen.getByTestId("starter-card-pikachu")).toBeInTheDocument();
    expect(screen.getByTestId("starter-card-pidgey")).toBeInTheDocument();
    expect(screen.getByTestId("starter-card-rowlet")).toBeInTheDocument();

    // Select Rowlet -> Cancel -> Select Pikachu -> Confirm
    fireEvent.click(screen.getByTestId("starter-card-rowlet"));
    expect(screen.getByTestId("starter-confirmation")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Let me choose another/i }));

    fireEvent.click(screen.getByTestId("starter-card-pikachu"));
    fireEvent.click(screen.getByRole("button", { name: /Yes, this is my partner!/i }));
    expect(screen.getByTestId("starter-confirmed-dialogue")).toBeInTheDocument();
    advanceLine();

    // 6. Story introduction (9 lines)
    expect(screen.getByTestId("story-introduction")).toBeInTheDocument();
    for (let i = 0; i < 9; i++) {
      advanceLine();
    }

    // 7. Welcome screen
    expect(screen.getByTestId("intro-welcome")).toBeInTheDocument();
    expect(screen.getByText("Welcome, Aero!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /START ADVENTURE/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith({
      name: "Aero",
      avatar: "boy",
      starterPokemonId: "pikachu",
    });
  });
});
