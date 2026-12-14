import { describe, expect, it } from "vitest";
import { SUMMON_BANNERS } from "../src/data/summonBanners";
import {
  BASE_SUMMON_RATES,
  LUCKY_SUMMON_RATES,
  PITY_RULES,
  SUMMON_RARITY_ORDER,
} from "../src/data/summonRates";
import {
  activateOrExtendBooster,
  getActiveBoosterRemainingMs,
  isBoosterActive,
} from "../src/services/BoosterService";
import { calculateEffectiveCatchRate } from "../src/services/CaptureService";
import { calculateRewards } from "../src/services/RewardService";
import { generateSummonBatch, getNormalizedRates } from "../src/services/SummonService";
import {
  applyActivateBooster,
  applyBuyBooster,
  applyCaptureAttempt,
  applyPerformSummon,
} from "../src/state/gachaReducer";
import { mergeSaveData } from "../src/state/mergeSaveData";
import { createDefaultSaveData, migrateSaveData } from "../src/state/StorageAdapter";

describe("Phase 1: Booster System & RewardService", () => {
  it("activates boosters, doubles EXP and Coins independently, and extends identical boosters without multiplying", () => {
    const now = 1_000_000;
    let active = activateOrExtendBooster([], "exp_booster", now);
    active = activateOrExtendBooster(active, "coin_booster", now);
    expect(isBoosterActive(active, "exp_booster", now)).toBe(true);
    expect(isBoosterActive(active, "coin_booster", now)).toBe(true);

    // Extending exp_booster adds duration instead of multiplying to 4×
    active = activateOrExtendBooster(active, "exp_booster", now);
    expect(getActiveBoosterRemainingMs(active, "exp_booster", now)).toBe(2 * 60 * 60 * 1000);

    const rewards = calculateRewards({
      baseExp: 100,
      baseCoins: 100,
      activeBoosters: active,
      nowMs: now,
    });
    expect(rewards.exp).toBe(200);
    expect(rewards.coins).toBe(200);
    expect(rewards.appliedExpMultiplier).toBe(2);
    expect(rewards.appliedCoinMultiplier).toBe(2);

    // Expired boosters stop applying
    const expired = calculateRewards({
      baseExp: 100,
      baseCoins: 100,
      activeBoosters: active,
      nowMs: now + 3 * 60 * 60 * 1000,
    });
    expect(expired.exp).toBe(100);
    expect(expired.coins).toBe(100);
  });

  it("buys, activates, and persists booster inventory", () => {
    let s = createDefaultSaveData();
    s.coins = 500;
    s = applyBuyBooster(s, "exp_booster");
    expect(s.coins).toBe(100);
    expect(s.gacha.boosterInventory.exp_booster).toBe(2);

    s = applyActivateBooster(s, "exp_booster", 10_000);
    expect(s.gacha.boosterInventory.exp_booster).toBe(1);
    expect(s.gacha.activeBoosters.length).toBe(1);
  });
});

describe("Phase 2: Summoning Rates, Banners & Pity", () => {
  it("base and lucky summon rates total exactly 100%", () => {
    const baseSum = SUMMON_RARITY_ORDER.reduce((acc, r) => acc + BASE_SUMMON_RATES[r], 0);
    const luckySum = SUMMON_RARITY_ORDER.reduce((acc, r) => acc + LUCKY_SUMMON_RATES[r], 0);
    expect(baseSum).toBe(100);
    expect(luckySum).toBe(100);

    const soft = getNormalizedRates(true, PITY_RULES.softPityAt);
    const softSum = SUMMON_RARITY_ORDER.reduce((acc, r) => acc + soft[r], 0);
    expect(Math.round(softSum * 100) / 100).toBe(100);
  });

  it("enforces banner pool restrictions, pity guarantee, duplicate compensation, and no auto-add", () => {
    const banner = SUMMON_BANNERS.find((b) => b.id === "starter_pokemon")!;
    const batch = generateSummonBatch({
      bannerId: banner.id,
      count: 10,
      currentPity: 0,
      ownedPokemonIds: ["pikachu"],
      useLuckyBooster: false,
      rng: () => 0.1,
    });
    expect(batch.results.length).toBe(10);
    for (const r of batch.results) {
      expect(banner.poolIds).toContain(r.pokemonId);
    }

    // Hard pity guarantees Epic+
    const pityBatch = generateSummonBatch({
      bannerId: "sky_adventure",
      count: 1,
      currentPity: PITY_RULES.hardPityAt - 1,
      ownedPokemonIds: [],
      useLuckyBooster: false,
      rng: () => 0.5,
    });
    expect(["epic", "legendary", "mythical"]).toContain(pityBatch.results[0]!.rarity);
    expect(pityBatch.results[0]!.wasPityGuaranteed).toBe(true);
    expect(pityBatch.nextPity).toBe(0);

    // Summoned new Pokémon MUST NOT automatically enter ownedPokemonIds
    let s = createDefaultSaveData();
    const initialOwned = [...s.ownedPokemonIds];
    s = applyPerformSummon(s, "starter_pokemon", 1, "tx_sum_1", Date.now(), () => 0.05);
    expect(s.gacha.summonTickets).toBe(11);
    // If not a duplicate, it waits in activeEncounter instead of ownedPokemonIds
    if (!s.gacha.summonHistory[0]!.isDuplicate) {
      expect(s.ownedPokemonIds).toEqual(initialOwned);
      expect(s.gacha.activeEncounter?.status).toBe("active");
    }

    // Duplicate txId is rejected
    const dup = applyPerformSummon(s, "starter_pokemon", 1, "tx_sum_1", Date.now(), () => 0.05);
    expect(dup.gacha.summonTickets).toBe(11);
  });
});

describe("Phase 3: Capture Probability, Master Ball & Encounters", () => {
  it("calculates catch probability accurately, clamps 0–100%, applies Catch Booster, and Master Ball guarantees 100%", () => {
    const enc = { primaryType: "fire", isNight: false, attemptsUsed: 0 };

    expect(
      calculateEffectiveCatchRate({
        rarity: "epic",
        ballId: "great_ball",
        encounter: enc,
        hasCatchBooster: false,
      })
    ).toBe(45);

    expect(
      calculateEffectiveCatchRate({
        rarity: "epic",
        ballId: "ultra_ball",
        encounter: enc,
        hasCatchBooster: true,
      })
    ).toBe(75);

    expect(
      calculateEffectiveCatchRate({
        rarity: "mythical",
        ballId: "master_ball",
        encounter: enc,
        hasCatchBooster: false,
      })
    ).toBe(100);

    expect(
      calculateEffectiveCatchRate({
        rarity: "common",
        ballId: "quick_ball",
        encounter: enc,
        hasCatchBooster: true,
      })
    ).toBe(100);
  });

  it("consumes balls on failure, adds Pokémon on success, and rejects duplicate capture txIds", () => {
    let s = createDefaultSaveData();
    s.gacha.activeEncounter = {
      encounterId: "enc_test",
      summonTxId: "sum_test",
      pokemonId: "dragonite",
      pokemonName: "Dragonite",
      nationalId: 149,
      rarity: "epic",
      primaryType: "dragon",
      isNight: false,
      attemptsUsed: 0,
      maxAttempts: 5,
      status: "active",
      lastMessage: null,
    };

    // Fail once with poke_ball (rng=0.99)
    const beforeBalls = s.gacha.ballInventory.poke_ball;
    s = applyCaptureAttempt(s, "poke_ball", "cap_1", Date.now(), () => 0.99);
    expect(s.gacha.ballInventory.poke_ball).toBe(beforeBalls - 1);
    expect(s.gacha.activeEncounter?.attemptsUsed).toBe(1);
    expect(s.ownedPokemonIds).not.toContain("dragonite");

    // Duplicate txId ignored
    const dup = applyCaptureAttempt(s, "poke_ball", "cap_1", Date.now(), () => 0.0);
    expect(dup.gacha.ballInventory.poke_ball).toBe(beforeBalls - 1);
    expect(dup.ownedPokemonIds).not.toContain("dragonite");

    // Guaranteed capture with Master Ball
    s = applyCaptureAttempt(s, "master_ball", "cap_2", Date.now(), () => 0.99);
    expect(s.gacha.activeEncounter?.status).toBe("caught");
    expect(s.ownedPokemonIds).toContain("dragonite");
  });

  it("migrates legacy saves and merges gacha inventory cleanly", () => {
    const legacy = migrateSaveData({ coins: 300 });
    expect(legacy.coins).toBe(300);
    expect(legacy.gacha.ballInventory.poke_ball).toBe(10);

    const cloud = createDefaultSaveData();
    cloud.gacha.processedGachaTxIds = ["tx_a"];
    legacy.gacha.processedGachaTxIds = ["tx_b"];
    const merged = mergeSaveData(legacy, cloud, false);
    expect(merged.gacha.processedGachaTxIds).toEqual(expect.arrayContaining(["tx_a", "tx_b"]));
  });
});
