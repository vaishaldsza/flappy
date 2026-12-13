import { describe, expect, it } from "vitest";
import { BOSSES } from "../src/data/bosses";
import { DAILY_MISSIONS, DailyMissionType } from "../src/data/missions";
import { WORLDS } from "../src/data/worlds";
import { AbilityController } from "../src/game/abilities/AbilityController";
import { BossController } from "../src/game/boss/BossController";
import { CONFIG } from "../src/game/config";
import { HazardBirdTarget } from "../src/game/hazards/Hazard";
import { hazardRegistry } from "../src/game/hazards/HazardRegistry";
import {
  computeStreak,
  getLocalDateKey,
  getStreakBonusMultiplier,
  pickDailyMissions,
} from "../src/game/missions/DailyMissionService";
import {
  canEvolvePokemon,
  createInitialStoreState,
  storeReducer,
} from "../src/state/GameStore";
import { createDefaultSaveData } from "../src/state/StorageAdapter";

describe("Phase 4: Data Validation", () => {
  it("validates every world references a registered hazard, every boss pattern is valid, and mission types are valid", () => {
    for (const w of WORLDS) {
      expect(hazardRegistry.has(w.hazardId)).toBe(true);
    }

    for (const b of BOSSES) {
      expect(b.patternsToSurvive).toBeGreaterThan(0);
      expect(b.patterns.length).toBeGreaterThan(0);
      for (const pat of b.patterns) {
        expect(pat.lanes.length).toBeGreaterThan(0);
        expect(pat.telegraphMs).toBeGreaterThan(0);
        expect(pat.sweepSpeed).toBeGreaterThan(0);
      }
    }

    const validTypes: DailyMissionType[] = [
      "score",
      "pipes",
      "collect-balls",
      "use-ability",
      "defeat-boss",
      "play-mode",
    ];
    for (const m of DAILY_MISSIONS) {
      expect(validTypes).toContain(m.type);
      expect(m.target).toBeGreaterThan(0);
    }
  });
});

describe("Phase 4: BossController State Machine", () => {
  it("transitions entering -> telegraph -> attack -> cooldown -> defeated and resets cleanly", () => {
    const boss = new BossController();
    expect(boss.getPhase()).toBe("idle");

    boss.startEncounter(0);
    expect(boss.getPhase()).toBe("entering");

    // Advance past entering
    boss.update(CONFIG.BOSS.ENTER_DURATION + 0.05);
    expect(boss.getPhase()).toBe("telegraph");

    // Advance past telegraph (0.8s)
    boss.update(0.85);
    expect(boss.getPhase()).toBe("attack");

    // Survive 3 patterns
    for (let p = 0; p < 3; p++) {
      let guard = 0;
      while (boss.getPhase() === "attack" && guard < 40) {
        boss.update(0.1);
        guard += 1;
      }
      if (p < 2) {
        expect(boss.getPhase()).toBe("cooldown");
        boss.update(CONFIG.BOSS.COOLDOWN_DURATION + 0.05);
        expect(boss.getPhase()).toBe("telegraph");
        boss.update(0.85);
        expect(boss.getPhase()).toBe("attack");
      }
    }

    expect(boss.getPhase()).toBe("defeated");

    boss.reset();
    expect(boss.getPhase()).toBe("idle");
    expect(boss.isActive()).toBe(false);
  });
});

describe("Phase 4: Hazards", () => {
  function makeMockBird(protectedFlag = false): HazardBirdTarget & { hitCount: number; gravMult: number } {
    return {
      x: 105,
      y: 200,
      vy: 0,
      radius: 15,
      hitCount: 0,
      gravMult: 1,
      isProtected: () => protectedFlag,
      setExternalGravityMultiplier(m) {
        this.gravMult = m;
      },
      onHazardHit() {
        this.hitCount += 1;
      },
    };
  }

  it("applies Ocean Current and Wind Gusts only when not paused and not protected", () => {
    const ocean = hazardRegistry.create("ocean-current");
    const bird = makeMockBird(false);
    ocean.update(0.1, { speedScale: 1, pipes: [], isPaused: false });
    ocean.apply(bird, 0.1, { speedScale: 1, pipes: [], isPaused: false });
    expect(bird.vy).not.toBe(0);

    // Paused does not push
    const prevVy = bird.vy;
    ocean.apply(bird, 0.1, { speedScale: 1, pipes: [], isPaused: true });
    expect(bird.vy).toBe(prevVy);

    // Protected bird ignores Ocean Current
    const protectedBird = makeMockBird(true);
    ocean.apply(protectedBird, 0.1, { speedScale: 1, pipes: [], isPaused: false });
    expect(protectedBird.vy).toBe(0);
  });

  it("applies Low Gravity inside zone", () => {
    const space = hazardRegistry.create("low-gravity");
    const bird = makeMockBird(false);
    space.update(0.1, { speedScale: 1, pipes: [], isPaused: false });
    space.apply(bird, 0.1, { speedScale: 1, pipes: [], isPaused: false });
    expect(bird.gravMult).toBeLessThan(1);
  });
});

describe("Phase 4: Daily Missions & Streaks", () => {
  it("picks 3 deterministic missions per date, re-rolls on date change, and caps streak bonus at +50%", () => {
    const d1a = pickDailyMissions("2026-12-11", 3);
    const d1b = pickDailyMissions("2026-12-11", 3);
    const d2 = pickDailyMissions("2026-12-12", 3);

    expect(d1a.map((m) => m.id)).toEqual(d1b.map((m) => m.id));
    expect(new Set(d1a.map((m) => m.id)).size).toBe(3);
    expect(d1a.map((m) => m.id)).not.toEqual(d2.map((m) => m.id));

    expect(computeStreak("2026-12-10", "2026-12-11", 3)).toBe(4);
    expect(computeStreak("2026-12-08", "2026-12-11", 5)).toBe(1);
    expect(getStreakBonusMultiplier(10)).toBe(1.5);
  });

  it("allows claiming a completed daily mission only once", () => {
    const today = getLocalDateKey();
    const dm = {
      dateKey: today,
      missionIds: ["dm_score_15"],
      progress: { dm_score_15: 15 },
      claimedIds: [],
      streak: 2,
      lastActiveDate: today,
    };
    let state = createInitialStoreState({ ...createDefaultSaveData(), dailyMissions: dm });
    state = storeReducer(state, { type: "CLAIM_DAILY_MISSION", missionId: "dm_score_15" });
    const coinsAfterFirst = state.coins;
    expect(coinsAfterFirst).toBeGreaterThan(0);
    expect(state.dailyMissions.claimedIds).toContain("dm_score_15");

    // Second claim is ignored
    state = storeReducer(state, { type: "CLAIM_DAILY_MISSION", missionId: "dm_score_15" });
    expect(state.coins).toBe(coinsAfterFirst);
  });
});

describe("Phase 4: Evolution Requirements & Ability Modifiers", () => {
  it("requires 3 missions + Poké Balls, deducts balls, prevents double evolution, and modifies ability duration/cooldown", () => {
    let state = createInitialStoreState({
      ...createDefaultSaveData(),
      pokeBalls: 5,
      pokemonStats: {
        pikachu: { bestScore: 15, abilityUses: 5, bossesDefeated: 1 },
      },
    });

    expect(canEvolvePokemon(state, "pikachu")).toBe(true);
    state = storeReducer(state, { type: "EVOLVE_POKEMON", pokemonId: "pikachu" });
    expect(state.evolvedPokemonIds).toContain("pikachu");
    expect(state.pokeBalls).toBe(2); // 5 - 3
    expect(canEvolvePokemon(state, "pikachu")).toBe(false);

    // Evolved modifiers (+10% duration, -10% cooldown)
    const ctrl = new AbilityController("thunder-shield");
    ctrl.setModifiers(CONFIG.EVOLUTION.DURATION_MULTIPLIER, CONFIG.EVOLUTION.COOLDOWN_MULTIPLIER);
    const snap = ctrl.getSnapshot();
    expect(snap.duration).toBeCloseTo(3.3);
    expect(snap.cooldown).toBeCloseTo(10.8);
  });
});
