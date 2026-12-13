import { BALANCE } from "../src/data/balance";

export interface EconomySimResult {
  avgCoinsPerRun: number;
  dailyMissionBonusPerDay: number;
  runsForRare: number;
  runsForEpic: number;
  runsForLegendary: number;
  runsForFirstEvolution: number;
}

export function runEconomySimulation(
  avgPipesPerRun = 14,
  avgRunsPerDay = 3,
  avgDailyRewardCoins = 120
): EconomySimResult {
  const coinsFromPipes = avgPipesPerRun; // 1 coin per pipe
  const coinsFromBonusOrbs = Math.round(avgPipesPerRun * BALANCE.POWERUPS.COIN_SPAWN_CHANCE);
  const avgCoinsPerRun = coinsFromPipes + coinsFromBonusOrbs;
  const dailyPerRun = avgDailyRewardCoins / avgRunsPerDay;
  const effectiveCoinsPerRun = avgCoinsPerRun + dailyPerRun;

  const ballsPerRun = avgPipesPerRun * BALANCE.POWERUPS.POKEBALL_SPAWN_CHANCE;

  return {
    avgCoinsPerRun,
    dailyMissionBonusPerDay: avgDailyRewardCoins,
    runsForRare: Math.ceil(BALANCE.RARITY_COSTS.rare / effectiveCoinsPerRun),
    runsForEpic: Math.ceil(BALANCE.RARITY_COSTS.epic / effectiveCoinsPerRun),
    runsForLegendary: Math.ceil(BALANCE.RARITY_COSTS.legendary / effectiveCoinsPerRun),
    runsForFirstEvolution: Math.ceil(3 / Math.max(0.5, ballsPerRun)),
  };
}

// Execute when run directly via tsx/node
const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].includes("economy-sim");

if (isMain) {
  const res = runEconomySimulation();
  console.log("PokéFly Economy Simulation (avg 14 pipes/run, 3 runs/day + daily missions):");
  console.table(res);
}
