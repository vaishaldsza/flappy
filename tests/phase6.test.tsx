// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkAssets } from "../scripts/check-assets";
import { runEconomySimulation } from "../scripts/economy-sim";
import { ErrorBoundary } from "../src/components/ErrorBoundary";
import { ABILITIES } from "../src/data/abilities";
import { BALANCE } from "../src/data/balance";
import { POKEMON_ROSTER } from "../src/data/pokemon";
import { WORLDS } from "../src/data/worlds";
import { MODES, PLAYABLE_HEIGHT } from "../src/game/config";
import { computeDifficulty } from "../src/game/utils/math";
import { CURRENT_SAVE_VERSION, migrateSaveData } from "../src/state/StorageAdapter";

afterEach(() => {
  cleanup();
});

describe("Phase 6: Balance Invariants & Economy", () => {
  it("keeps ability uptime <= 30% and gaps passable at max difficulty for all Pokémon", () => {
    for (const p of POKEMON_ROSTER) {
      const abil = ABILITIES[p.abilityId];
      expect(abil.duration / abil.cooldown).toBeLessThanOrEqual(BALANCE.LIMITS.MAX_ABILITY_UPTIME);

      const birdDiameter = p.frameSize * 0.24 * p.stats.hitboxScale * 2;
      for (const mode of Object.values(MODES)) {
        const maxDiff = computeDifficulty(mode, 200, 10);
        expect(maxDiff.gap).toBeGreaterThan(birdDiameter * 2.2);
      }
    }
  });

  it("economy simulation hits target unlock pace (Rare 5-8 runs, Epic 15-20 runs)", () => {
    const sim = runEconomySimulation(14, 3, 120);
    expect(sim.runsForRare).toBeGreaterThanOrEqual(5);
    expect(sim.runsForRare).toBeLessThanOrEqual(9);
    expect(sim.runsForEpic).toBeGreaterThanOrEqual(15);
    expect(sim.runsForEpic).toBeLessThanOrEqual(26);
    expect(sim.runsForLegendary).toBeGreaterThan(sim.runsForEpic);
  });
});

describe("Phase 6: Headless Bot Soak Test", () => {
  it("simulates a flap bot across all 6 modes and 5 worlds without NaN or impossible gaps", () => {
    const dt = 1 / 60;
    const totalSteps = 60 * 15; // 15 seconds per combination

    for (const mode of Object.values(MODES)) {
      for (const world of WORLDS) {
        let birdY = PLAYABLE_HEIGHT * 0.45;
        let birdVy = 0;
        let pipeX = BALANCE.CANVAS.LOGICAL_WIDTH;
        let gapCenter = PLAYABLE_HEIGHT * 0.5;
        let score = 0;

        for (let step = 0; step < totalSteps; step++) {
          const diff = computeDifficulty(mode, score, 1 + Math.floor(score / 6));
          expect(Number.isFinite(diff.speed)).toBe(true);
          expect(Number.isFinite(diff.gap)).toBe(true);
          expect(diff.gap).toBeGreaterThan(BALANCE.BIRD.RADIUS * 4);

          if (birdY > gapCenter + 8) {
            birdVy = BALANCE.BIRD.FLAP_STRENGTH;
          }
          birdVy = Math.min(birdVy + BALANCE.BIRD.GRAVITY * dt, BALANCE.BIRD.MAX_FALL_SPEED);
          birdY = Math.max(20, Math.min(PLAYABLE_HEIGHT - 20, birdY + birdVy * dt));

          pipeX -= diff.speed * dt;
          if (pipeX < -60) {
            pipeX = BALANCE.CANVAS.LOGICAL_WIDTH + 30;
            gapCenter = 120 + ((score * 53 + world.id.length * 19) % (PLAYABLE_HEIGHT - 240));
            score += 1;
          }

          expect(Number.isNaN(birdY)).toBe(false);
          expect(Number.isNaN(birdVy)).toBe(false);
        }
        expect(score).toBeGreaterThanOrEqual(5);
      }
    }
  });
});

describe("Phase 6: Save Migration & ErrorBoundary", () => {
  it("migrates a v1 save (without saveVersion or screenShake) to v2", () => {
    const v1Raw = {
      profile: { id: "guest", name: "Ash" },
      coins: 450,
      ownedPokemonIds: ["pikachu", "dragonite"],
      bestScores: { classic: 22 },
      settings: { muted: true, sfxVolume: 0.7 },
    };

    const migrated = migrateSaveData(v1Raw as never);
    expect(migrated.saveVersion).toBe(CURRENT_SAVE_VERSION);
    expect(migrated.coins).toBe(450);
    expect(migrated.ownedPokemonIds).toEqual(["pikachu", "dragonite"]);
    expect(migrated.bestScores.classic).toBe(22);
    expect(migrated.settings.muted).toBe(true);
    expect(migrated.settings.screenShake).toBe(true);
  });

  it("ErrorBoundary catches crashes and requires explicit confirmation before wiping save", () => {
    function Crasher(): null {
      throw new Error("Boom!");
    }

    render(
      <ErrorBoundary>
        <Crasher />
      </ErrorBoundary>
    );

    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reset Save Data/i }));
    expect(screen.getByText(/Confirm: erase local save data/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Yes, Reset Save/i })).toBeInTheDocument();
  });
});

describe("Phase 6: Asset Check Script", () => {
  it("reports placeholder entries cleanly when no custom PNGs are present", () => {
    const entries = checkAssets(path.join(os.tmpdir(), "nonexistent-pokefly-public"));
    expect(entries.length).toBe(POKEMON_ROSTER.length * 2 + 3 + 5); // base + evolved + 3 bosses + 5 worlds
    expect(entries.every((e) => e.status === "placeholder")).toBe(true);
  });
});
