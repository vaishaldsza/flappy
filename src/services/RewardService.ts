import { BOOSTER_BY_ID } from "../data/boosters";
import { ActiveBoosterEntry, isBoosterActive } from "./BoosterService";

export interface CalculateRewardsInput {
  baseExp: number;
  baseCoins: number;
  baseScoreReward?: number;
  activeBoosters: ActiveBoosterEntry[];
  nowMs?: number;
}

export interface CalculateRewardsOutput {
  exp: number;
  coins: number;
  scoreReward: number;
  appliedExpMultiplier: number;
  appliedCoinMultiplier: number;
  appliedScoreMultiplier: number;
}

/**
 * Centralized RewardService:
 * Applies each active booster multiplier ONCE to its own reward category.
 * Identical boosters never multiply together.
 */
export function calculateRewards(input: CalculateRewardsInput): CalculateRewardsOutput {
  const nowMs = input.nowMs ?? Date.now();
  const baseExp = Math.max(0, Math.floor(input.baseExp));
  const baseCoins = Math.max(0, Math.floor(input.baseCoins));
  const baseScoreReward = Math.max(0, Math.floor(input.baseScoreReward ?? 0));

  const appliedExpMultiplier = isBoosterActive(input.activeBoosters, "exp_booster", nowMs)
    ? BOOSTER_BY_ID.exp_booster.multiplier ?? 2
    : 1;
  const appliedCoinMultiplier = isBoosterActive(input.activeBoosters, "coin_booster", nowMs)
    ? BOOSTER_BY_ID.coin_booster.multiplier ?? 2
    : 1;
  const appliedScoreMultiplier = isBoosterActive(input.activeBoosters, "score_booster", nowMs)
    ? BOOSTER_BY_ID.score_booster.multiplier ?? 2
    : 1;

  return {
    exp: Math.round(baseExp * appliedExpMultiplier),
    coins: Math.round(baseCoins * appliedCoinMultiplier),
    scoreReward: Math.round(baseScoreReward * appliedScoreMultiplier),
    appliedExpMultiplier,
    appliedCoinMultiplier,
    appliedScoreMultiplier,
  };
}
