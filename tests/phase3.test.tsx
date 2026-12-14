// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TypedEventBus } from "../src/game/bridge/EventBus";
import { PokemonSelectScreen } from "../src/screens/PokemonSelectScreen";
import { ResultsScreen } from "../src/screens/ResultsScreen";
import { ShopScreen } from "../src/screens/ShopScreen";
import {
  createInitialStoreState,
  GameStoreProvider,
  storeReducer,
} from "../src/state/GameStore";
import {
  createDefaultSaveData,
  LocalStorageAdapter,
  PlayerSaveData,
  StorageAdapter,
} from "../src/state/StorageAdapter";

class MemoryStorageAdapter implements StorageAdapter {
  private data: PlayerSaveData;
  constructor(initial?: Partial<PlayerSaveData>) {
    this.data = { ...createDefaultSaveData(), ...initial };
  }
  load(): PlayerSaveData {
    return this.data;
  }
  save(data: PlayerSaveData): void {
    this.data = data;
  }
  reset(): PlayerSaveData {
    this.data = createDefaultSaveData();
    return this.data;
  }
}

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

describe("Phase 3: StorageAdapter", () => {
  it("returns default profile for new storage, round-trips saves, and resets cleanly", () => {
    const adapter = new LocalStorageAdapter("test_save_key");
    const initial = adapter.load();
    expect(initial.ownedPokemonIds).toEqual(["pikachu"]);
    expect(initial.coins).toBe(0);

    const modified: PlayerSaveData = {
      ...initial,
      coins: 750,
      pokeBalls: 3,
      ownedPokemonIds: ["pikachu", "dragonite"],
      settings: { ...initial.settings, muted: true, sfxVolume: 0.5, screenShake: true },
    };
    adapter.save(modified);

    const reloaded = adapter.load();
    expect(reloaded.coins).toBe(750);
    expect(reloaded.pokeBalls).toBe(3);
    expect(reloaded.ownedPokemonIds).toEqual(["pikachu", "dragonite"]);
    expect(reloaded.settings.muted).toBe(true);

    const afterReset = adapter.reset();
    expect(afterReset.coins).toBe(0);
    expect(afterReset.ownedPokemonIds).toEqual(["pikachu"]);
  });
});

describe("Phase 3: Store Reducer", () => {
  it("handles purchase success, insufficient funds, duplicate buy, locked select, and run reward deduplication", () => {
    let state = createInitialStoreState({ ...createDefaultSaveData(), coins: 600 });

    // Cannot select locked Pokémon
    state = storeReducer(state, { type: "SELECT_POKEMON", pokemonId: "dragonite" });
    expect(state.selectedPokemonId).toBe("pikachu");

    // Cannot buy Charizard (1500 coins) with 600 coins
    state = storeReducer(state, { type: "BUY_POKEMON", pokemonId: "charizard" });
    expect(state.ownedPokemonIds).not.toContain("charizard");
    expect(state.coins).toBe(600);

    // Buy Dragonite (500 coins)
    state = storeReducer(state, { type: "BUY_POKEMON", pokemonId: "dragonite" });
    expect(state.ownedPokemonIds).toContain("dragonite");
    expect(state.coins).toBe(100);

    // Cannot buy Dragonite twice
    state = storeReducer(state, { type: "BUY_POKEMON", pokemonId: "dragonite" });
    expect(state.coins).toBe(100);

    // Can now select Dragonite
    state = storeReducer(state, { type: "SELECT_POKEMON", pokemonId: "dragonite" });
    expect(state.selectedPokemonId).toBe("dragonite");

    // Run rewards apply once per runId
    const reward = {
      runId: "run-1",
      mode: "classic" as const,
      pokemonId: "pikachu",
      score: 12,
      coinsEarned: 12,
      ballsEarned: 1,
    };
    state = storeReducer(state, { type: "APPLY_RUN_REWARDS", payload: reward });
    state = storeReducer(state, { type: "APPLY_RUN_REWARDS", payload: reward });
    expect(state.coins).toBe(112);
    expect(state.pokeBalls).toBe(1);
    expect(state.bestScores.classic).toBe(12);
  });
});

describe("Phase 3: Components & Bridge", () => {
  it("PokemonSelectScreen disables Select for locked Pokémon and offers Go to Shop", () => {
    const adapter = new MemoryStorageAdapter({ coins: 0, ownedPokemonIds: ["pikachu"] });
    const onGoShop = vi.fn();

    render(
      <GameStoreProvider adapter={adapter}>
        <PokemonSelectScreen onBack={vi.fn()} onNext={vi.fn()} onGoShop={onGoShop} />
      </GameStoreProvider>
    );

    // Pikachu is unlocked
    expect(screen.getByRole("button", { name: /Select Pikachu/i })).toBeEnabled();

    // Navigate to Charizard (locked)
    fireEvent.click(screen.getByRole("button", { name: /Next Pokémon/i }));
    expect(screen.getByRole("button", { name: /^Locked$/i })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Go to Shop/i }));
    expect(onGoShop).toHaveBeenCalledTimes(1);
  });

  it("ShopScreen buys an affordable Pokémon after confirmation and updates coins", () => {
    const adapter = new MemoryStorageAdapter({ coins: 600, ownedPokemonIds: ["pikachu"] });

    render(
      <GameStoreProvider adapter={adapter}>
        <ShopScreen onBack={vi.fn()} />
      </GameStoreProvider>
    );

    const buyButtons = screen.getAllByRole("button", { name: /Buy 500/i });
    fireEvent.click(buyButtons[0]!);
    fireEvent.click(screen.getByRole("button", { name: /Confirm/i }));

    expect(screen.getByTestId("top-coins")).toHaveTextContent("100");
    expect(screen.getAllByText("Owned").length).toBeGreaterThanOrEqual(2);
  });

  it("ResultsScreen displays score, best, coins earned, and Poké Balls earned", () => {
    const adapter = new MemoryStorageAdapter({ coins: 50, pokeBalls: 2 });

    render(
      <GameStoreProvider adapter={adapter}>
        <ResultsScreen
          result={{
            runId: "r-1",
            mode: "endless",
            pokemonId: "pikachu",
            title: "Game Over",
            subText: "",
            score: 14,
            bestScore: 14,
            coinsEarned: 16,
            ballsEarned: 1,
            bossesDefeated: 0,
            abilityUses: 0,
            isNewBest: true,
          }}
          bestScore={14}
          isNewBest={true}
          onRetry={vi.fn()}
          onChangePokemon={vi.fn()}
          onMainMenu={vi.fn()}
        />
      </GameStoreProvider>
    );

    expect(screen.getByTestId("result-score")).toHaveTextContent("14");
    expect(screen.getByTestId("result-best")).toHaveTextContent("14");
    expect(screen.getByTestId("result-coins")).toHaveTextContent("+16");
    expect(screen.getByTestId("result-balls")).toHaveTextContent("+1");
  });

  it("EventBus removes listeners cleanly on unsubscribe", () => {
    const bus = new TypedEventBus();
    const unsub = bus.on("score", vi.fn());
    expect(bus.listenerCount("score")).toBe(1);
    unsub();
    expect(bus.listenerCount("score")).toBe(0);
  });
});
