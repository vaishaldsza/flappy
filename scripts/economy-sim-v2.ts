import {
  ACTIVE_SEASON,
  COSMETIC_CATALOG,
  DAILY_LOGIN_REWARDS,
  MONTHLY_LOGIN_REWARDS,
} from "../src/data/economy";

export function runEconomyV2Simulation() {
  const dailyCycleCoins = DAILY_LOGIN_REWARDS.reduce((s, r) => s + (r.reward.coins ?? 0), 0);
  const avgDailyLoginCoins = Math.round(dailyCycleCoins / 7);
  const monthlyLoginCoins = MONTHLY_LOGIN_REWARDS.reduce((s, r) => s + (r.reward.coins ?? 0), 0);

  const avgDailyGameplayCoins = 120; // ~4 runs/day
  const avgDailyMissionCoins = 150;
  const estCoinsPerDay = avgDailyLoginCoins + avgDailyGameplayCoins + avgDailyMissionCoins;
  const estCoinsPerMonth = estCoinsPerDay * 30;

  const shopItems = COSMETIC_CATALOG.filter((c) => !c.exclusiveToPass && c.price > 0);
  const avgPrice = Math.round(shopItems.reduce((s, c) => s + c.price, 0) / shopItems.length);
  const rareItems = shopItems.filter((c) => c.rarity === "rare");
  const epicItems = shopItems.filter((c) => c.rarity === "epic");
  const avgRarePrice = Math.round(rareItems.reduce((s, c) => s + c.price, 0) / rareItems.length);
  const avgEpicPrice = Math.round(epicItems.reduce((s, c) => s + c.price, 0) / epicItems.length);

  const estDailyPassXp = 350; // runs + daily missions + login
  const totalPassXpNeeded = ACTIVE_SEASON.maxLevel * ACTIVE_SEASON.xpPerLevel;
  const daysToFinishPass = Math.ceil(totalPassXpNeeded / estDailyPassXp);

  return {
    avgDailyLoginCoins,
    monthlyLoginCoins,
    estCoinsPerDay,
    estCoinsPerMonth,
    avgCosmeticPrice: avgPrice,
    daysToAffordRare: Number((avgRarePrice / estCoinsPerDay).toFixed(1)),
    daysToAffordEpic: Number((avgEpicPrice / estCoinsPerDay).toFixed(1)),
    totalPassXpNeeded,
    daysToFinishPass,
  };
}
