// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthModal } from "../src/components/AuthModal";
import { MigrationModal } from "../src/components/MigrationModal";
import { LeaderboardScreen } from "../src/screens/LeaderboardScreen";
import { AuthService } from "../src/services/AuthService";
import {
  LocalLeaderboardService,
  SupabaseLeaderboardService,
} from "../src/services/LeaderboardService";
import { isCloudEnabled, supabase } from "../src/services/supabase";
import { GameStoreProvider } from "../src/state/GameStore";
import { mergeSaveData } from "../src/state/mergeSaveData";
import { createDefaultSaveData, LocalStorageAdapter } from "../src/state/StorageAdapter";
import { SupabaseStorageAdapter } from "../src/state/SupabaseStorageAdapter";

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

describe("Phase 5: Guest Mode Fallback", () => {
  it("disables cloud when env vars are missing and renders not-configured state without throwing", () => {
    expect(isCloudEnabled).toBe(false);
    expect(supabase).toBeNull();

    const auth = new AuthService(null);
    expect(auth.isConfigured()).toBe(false);

    render(
      <AuthModal
        auth={auth}
        user={null}
        onClose={vi.fn()}
        onDisplayNameUpdated={vi.fn()}
        onSignedOut={vi.fn()}
      />
    );
    expect(screen.getByText(/Cloud save not configured/i)).toBeInTheDocument();
  });
});

describe("Phase 5: Merge Logic & Idempotency", () => {
  it("merges union of Pokémon/worlds, max bestScores, claimed wins, and is idempotent", () => {
    const local = {
      ...createDefaultSaveData(),
      coins: 300,
      pokeBalls: 4,
      ownedPokemonIds: ["pikachu", "dragonite"],
      unlockedWorldIds: ["sky", "forest"],
      bestScores: { ...createDefaultSaveData().bestScores, classic: 18, endless: 5 },
      dailyMissions: {
        dateKey: "2026-12-12",
        missionIds: ["dm_score_15"],
        progress: { dm_score_15: 15 },
        claimedIds: ["dm_score_15"],
        streak: 4,
        lastActiveDate: "2026-12-12",
      },
    };

    const cloud = {
      ...createDefaultSaveData(),
      profile: { id: "u-1", name: "Red" },
      coins: 120,
      pokeBalls: 2,
      ownedPokemonIds: ["pikachu", "charizard"],
      unlockedWorldIds: ["sky", "volcano"],
      bestScores: { ...createDefaultSaveData().bestScores, classic: 10, endless: 25 },
      dailyMissions: {
        dateKey: "2026-12-12",
        missionIds: ["dm_score_15"],
        progress: { dm_score_15: 7 },
        claimedIds: [],
        streak: 2,
        lastActiveDate: "2026-12-10",
      },
    };

    const mergedOnce = mergeSaveData(local, cloud, false);
    expect(mergedOnce.coins).toBe(120); // cloud wins when no unsynced local run
    expect(mergedOnce.ownedPokemonIds).toEqual(["pikachu", "charizard", "dragonite"]);
    expect(mergedOnce.unlockedWorldIds).toEqual(["sky", "volcano", "forest"]);
    expect(mergedOnce.bestScores.classic).toBe(18);
    expect(mergedOnce.bestScores.endless).toBe(25);
    expect(mergedOnce.dailyMissions.claimedIds).toContain("dm_score_15");
    expect(mergedOnce.dailyMissions.streak).toBe(4);

    // Unsynced local run wins for currencies
    const mergedUnsynced = mergeSaveData(local, cloud, true);
    expect(mergedUnsynced.coins).toBe(300);

    // Idempotent
    const mergedTwice = mergeSaveData(mergedOnce, cloud, false);
    expect(mergedTwice).toEqual(mergedOnce);
  });
});

describe("Phase 5: Sync Queue & Offline Resilience", () => {
  it("queues failed cloud writes, preserves local cache, and clears queue on retry", async () => {
    let shouldFail = true;
    const mockClient = {
      from: () => ({
        upsert: async () => (shouldFail ? { error: { message: "Network down" } } : { error: null }),
      }),
    } as unknown as SupabaseClient;

    const adapter = new SupabaseStorageAdapter(mockClient, "u-1", new LocalStorageAdapter("q_test"));
    const data = { ...createDefaultSaveData(), coins: 222 };
    adapter.save(data);

    const flushedFail = await adapter.flushPending();
    expect(flushedFail).toBe(false);
    expect(adapter.getSyncStatus()).toBe("offline");
    expect(adapter.hasPendingSync()).toBe(true);
    expect(adapter.load().coins).toBe(222);

    shouldFail = false;
    const flushedOk = await adapter.flushPending();
    expect(flushedOk).toBe(true);
    expect(adapter.getSyncStatus()).toBe("synced");
    expect(adapter.hasPendingSync()).toBe(false);
    adapter.dispose();
  });
});

describe("Phase 5: Leaderboard Services & UI", () => {
  it("LocalLeaderboardService returns local best score", async () => {
    const data = {
      ...createDefaultSaveData(),
      bestScores: { ...createDefaultSaveData().bestScores, endless: 42 },
    };
    const lb = new LocalLeaderboardService(() => data);
    const top = await lb.fetchTop({ mode: "endless", limit: 50 });
    expect(top).toHaveLength(1);
    expect(top[0]?.score).toBe(42);
  });

  it("SupabaseLeaderboardService submits, fetches top/myRank, and queues on error", async () => {
    let failInsert = true;
    const mockClient = {
      from: (table: string) => {
        if (table === "scores") {
          return {
            insert: async () => (failInsert ? { error: { message: "5s rate limit" } } : { error: null }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: async () => ({
                  data: [{ display_name: "Ash", mode: "classic", world_id: "sky", score: 30, rank: 1 }],
                  error: null,
                }),
              }),
              eq: () => ({
                maybeSingle: async () => ({
                  data: { display_name: "Ash", mode: "classic", world_id: "sky", score: 30, rank: 1 },
                  error: null,
                }),
              }),
            }),
          }),
        };
      },
    } as unknown as SupabaseClient;

    const svc = new SupabaseLeaderboardService(mockClient, "u-1", "Ash");
    const res1 = await svc.submitScore({ mode: "classic", worldId: "sky", pokemonId: "pikachu", score: 30 });
    expect(res1.queued).toBe(true);

    failInsert = false;
    const res2 = await svc.submitScore({ mode: "classic", worldId: "sky", pokemonId: "pikachu", score: 31 });
    expect(res2.queued).toBe(false);

    const top = await svc.fetchTop({ mode: "classic", limit: 50 });
    expect(top[0]?.displayName).toBe("Ash");

    const myRank = await svc.fetchMyRank("classic");
    expect(myRank?.rank).toBe(1);
  });

  it("MigrationModal invokes selected choice and LeaderboardScreen shows guest prompt", async () => {
    const onChoose = vi.fn();
    render(<MigrationModal localData={createDefaultSaveData()} onChoose={onChoose} />);
    fireEvent.click(screen.getByRole("button", { name: /Merge/i }));
    expect(onChoose).toHaveBeenCalledWith("merge");

    cleanup();
    render(
      <GameStoreProvider adapter={new LocalStorageAdapter("lb_ui_test")}>
        <LeaderboardScreen onBack={vi.fn()} onOpenAuth={vi.fn()} />
      </GameStoreProvider>
    );
    expect(await screen.findByText(/Sign in to join the global board/i)).toBeInTheDocument();
  });

  it("AuthModal validates email/password when configured", () => {
    const mockSupabase = {
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      },
    } as unknown as SupabaseClient;
    const auth = new AuthService(mockSupabase);
    // Force isConfigured true for validation test
    vi.spyOn(auth, "isConfigured").mockReturnValue(true);

    render(
      <AuthModal
        auth={auth}
        user={null}
        onClose={vi.fn()}
        onDisplayNameUpdated={vi.fn()}
        onSignedOut={vi.fn()}
      />
    );

    // Second Sign In button is the form submit button
    const buttons = screen.getAllByRole("button", { name: /Sign In/i });
    fireEvent.click(buttons[buttons.length - 1]!);
    expect(screen.getByText(/valid email and a password/i)).toBeInTheDocument();
  });
});
