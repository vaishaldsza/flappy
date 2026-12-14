import { describe, expect, it } from "vitest";
import { runEconomyV2Simulation } from "../scripts/economy-sim-v2";
import { ACTIVE_SEASON } from "../src/data/economy";
import {
  applyBuyAccessory,
  applyClaimDailyLogin,
  applyClaimExtendedMission,
  applyClaimMonthlyLogin,
  applyClaimPassReward,
  applyEquipAccessory,
  applyRecordExtendedMission,
  applyTestCoinPurchase,
  applyUnequipAccessory,
  getPassLevel,
} from "../src/state/economyReducer";
import { mergeSaveData } from "../src/state/mergeSaveData";
import { createDefaultSaveData, migrateSaveData } from "../src/state/StorageAdapter";

describe("Phase 1–2: Daily & Monthly Login Rewards", () => {
  it("prevents claiming the same daily reward twice and rejects backdated clocks", () => {
    let s = createDefaultSaveData();
    s = applyClaimDailyLogin(s, "2026-12-10");
    expect(s.coins).toBe(100);
    expect(s.economy.dailyLogin.streak).toBe(1);
    expect(s.economy.dailyLogin.currentDay).toBe(1);

    // Duplicate same-day claim is ignored
    const sameDay = applyClaimDailyLogin(s, "2026-12-10");
    expect(sameDay.coins).toBe(100);

    // Backdated clock is ignored
    const backdated = applyClaimDailyLogin(s, "2026-12-09");
    expect(backdated.coins).toBe(100);

    // Consecutive day advances streak & day
    const day2 = applyClaimDailyLogin(s, "2026-12-11");
    expect(day2.coins).toBe(250);
    expect(day2.economy.dailyLogin.streak).toBe(2);
    expect(day2.economy.dailyLogin.currentDay).toBe(2);
    expect(day2.economy.dailyLogin.brokenStreakNotice).toBe(false);

    // Skipped day breaks streak & flags notice
    const broken = applyClaimDailyLogin(day2, "2026-12-15");
    expect(broken.economy.dailyLogin.streak).toBe(1);
    expect(broken.economy.dailyLogin.currentDay).toBe(1);
    expect(broken.economy.dailyLogin.brokenStreakNotice).toBe(true);
  });

  it("tracks monthly login calendar separately and prevents duplicate claims", () => {
    let s = createDefaultSaveData();
    s = applyClaimMonthlyLogin(s, "2026-12-01", 1);
    expect(s.economy.monthlyLogin.claimedDays).toEqual([1]);
    const coinsAfter1 = s.coins;

    // Duplicate claim ignored
    const dup = applyClaimMonthlyLogin(s, "2026-12-01", 1);
    expect(dup.coins).toBe(coinsAfter1);
    expect(dup.economy.monthlyLogin.claimedDays).toEqual([1]);

    // Daily login is still claimable independently
    const withDaily = applyClaimDailyLogin(s, "2026-12-01");
    expect(withDaily.coins).toBe(coinsAfter1 + 100);
  });
});

describe("Phase 3: Cosmetic Shop & Inventory", () => {
  it("deducts PokéCoins, prevents buying owned items, and equips/unequips cleanly", () => {
    let s = createDefaultSaveData();
    s.coins = 500;

    s = applyBuyAccessory(s, "classic-red-cap");
    expect(s.coins).toBe(350);
    expect(s.economy.ownedAccessories).toContain("classic-red-cap");
    expect(s.economy.transactions.at(-1)?.amount).toBe(-150);

    // Buying already owned item is a no-op
    const again = applyBuyAccessory(s, "classic-red-cap");
    expect(again.coins).toBe(350);

    // Equip & unequip
    s = applyEquipAccessory(s, "classic-red-cap");
    expect(s.economy.equippedAccessories.head).toBe("classic-red-cap");
    s = applyUnequipAccessory(s, "head");
    expect(s.economy.equippedAccessories.head).toBeUndefined();
  });
});

describe("Phase 4: Extended Missions (Weekly, Monthly & Premium)", () => {
  it("tracks mission progress, blocks non-premium claims, and prevents double-claims", () => {
    let s = createDefaultSaveData();
    s = applyRecordExtendedMission(s, "score_single", 55, true);
    expect(s.economy.extendedMissions.dailyProgress["pd_score_50"]).toBe(50);

    // Non-premium cannot claim premium mission
    const blocked = applyClaimExtendedMission(s, "pd_score_50");
    expect(blocked.coins).toBe(0);
    expect(blocked.economy.extendedMissions.dailyClaimedIds).toEqual([]);

    // Unlock premium and claim once
    s.economy.pass.isPremium = true;
    s = applyClaimExtendedMission(s, "pd_score_50");
    expect(s.coins).toBe(350);
    expect(s.economy.extendedMissions.dailyClaimedIds).toContain("pd_score_50");

    // Duplicate claim blocked
    const dup = applyClaimExtendedMission(s, "pd_score_50");
    expect(dup.coins).toBe(350);
  });
});

describe("Phase 5–6: 50-Level Pokémon Pass, Idempotent Payments & Cloud Merge", () => {
  it("has 50 levels and allows retroactive Premium claims after purchasing Premium", () => {
    expect(ACTIVE_SEASON.levels.length).toBe(50);
    let s = createDefaultSaveData();
    s.economy.pass.xp = 600; // Level 3
    expect(getPassLevel(s.economy.pass.xp)).toBe(3);

    // Free track works without payment
    s = applyClaimPassReward(s, 1, "free");
    expect(s.coins).toBe(100);
    // Premium blocked before unlock
    const blocked = applyClaimPassReward(s, 1, "premium");
    expect(blocked.economy.ownedAccessories).not.toContain("pass-aviator-hat");
    // Future level blocked
    const future = applyClaimPassReward(s, 10, "free");
    expect(future.coins).toBe(100);

    // Unlock Premium retroactively and claim earned Level 1–3 premium rewards
    s.economy.pass.isPremium = true;
    s = applyClaimPassReward(s, 1, "premium");
    s = applyClaimPassReward(s, 2, "premium");
    expect(s.economy.ownedAccessories).toContain("pass-aviator-hat");
    expect(s.coins).toBe(300);
  });

  it("processes test-mode coin orders idempotently (no duplicate webhook credits)", () => {
    let s = createDefaultSaveData();
    s = applyTestCoinPurchase(s, "ord_001", "starter_pack");
    expect(s.coins).toBe(500);

    // Duplicate orderId / webhook replay ignored
    s = applyTestCoinPurchase(s, "ord_001", "starter_pack");
    expect(s.coins).toBe(500);
  });

  it("preserves existing save data on migration and merges without duplicating pass rewards", () => {
    const legacy = migrateSaveData({
      coins: 420,
      pokeBalls: 6,
      ownedPokemonIds: ["pikachu", "charizard"],
    });
    expect(legacy.coins).toBe(420);
    expect(legacy.economy.ownedAccessories).toEqual([]);
    expect(legacy.economy.pass.seasonId).toBe(ACTIVE_SEASON.id);

    const cloud = createDefaultSaveData();
    cloud.coins = 500;
    cloud.economy.pass.isPremium = true;
    cloud.economy.ownedAccessories = ["golden-crown"];
    legacy.economy.ownedAccessories = ["classic-red-cap"];

    const merged = mergeSaveData(legacy, cloud, false);
    expect(merged.coins).toBe(500);
    expect(merged.economy.pass.isPremium).toBe(true);
    expect(merged.economy.ownedAccessories).toEqual(
      expect.arrayContaining(["golden-crown", "classic-red-cap"])
    );
  });

  it("economy simulation reports healthy progression pacing", () => {
    const sim = runEconomyV2Simulation();
    expect(sim.estCoinsPerDay).toBeGreaterThan(200);
    expect(sim.daysToAffordRare).toBeLessThan(5);
    expect(sim.daysToFinishPass).toBeLessThanOrEqual(45);
  });
});
