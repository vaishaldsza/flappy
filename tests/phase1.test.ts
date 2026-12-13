import { describe, expect, it } from "vitest";
import { CONFIG, MODES } from "../src/game/config";
import {
  circleIntersectsOrientedRect,
  circleIntersectsRect,
  computeDifficulty,
} from "../src/game/utils/math";

describe("Phase 1: Difficulty & Collision Math", () => {
  it("keeps Classic mode difficulty constant", () => {
    const d0 = computeDifficulty(MODES.classic, 0, 1);
    const d50 = computeDifficulty(MODES.classic, 50, 1);
    expect(d0.speed).toBe(CONFIG.DIFFICULTY.BASE_PIPE_SPEED);
    expect(d50.speed).toBe(CONFIG.DIFFICULTY.BASE_PIPE_SPEED);
    expect(d50.gap).toBe(CONFIG.DIFFICULTY.BASE_PIPE_GAP);
  });

  it("scales Endless difficulty and clamps to min/max limits", () => {
    const d0 = computeDifficulty(MODES.endless, 0, 1);
    const d200 = computeDifficulty(MODES.endless, 200, 1);
    expect(d200.speed).toBeGreaterThan(d0.speed);
    expect(d200.speed).toBeLessThanOrEqual(CONFIG.DIFFICULTY.MAX_PIPE_SPEED);
    expect(d200.gap).toBeGreaterThanOrEqual(CONFIG.DIFFICULTY.MIN_PIPE_GAP);
    expect(d200.spawnInterval).toBeGreaterThanOrEqual(CONFIG.DIFFICULTY.MIN_SPAWN_INTERVAL);
  });

  it("ignores zero or negative rectangle dimensions in circleIntersectsRect", () => {
    expect(circleIntersectsRect(10, 10, 15, 10, 10, 0, 50)).toBe(false);
    expect(circleIntersectsRect(10, 10, 15, 10, 10, 50, -5)).toBe(false);
  });

  it("detects rotated rectangle collisions accurately", () => {
    // Bar centered at (100, 100), width 100, height 20, rotated 90 deg (vertical)
    expect(circleIntersectsOrientedRect(100, 140, 10, 100, 100, 100, 20, Math.PI / 2)).toBe(true);
    // Point at (140, 100) is far from the vertical bar
    expect(circleIntersectsOrientedRect(140, 100, 10, 100, 100, 100, 20, Math.PI / 2)).toBe(false);
  });
});
