import { BOOSTER_BY_ID } from "../data/boosters";
import { POKE_BALL_BY_ID, PokeBallId } from "../data/pokeBalls";
import { BASE_CATCH_RATES, SummonRarity } from "../data/summonRates";
import { PokedexEntry } from "../data/pokemonCategories";

export interface CaptureEncounter {
  encounterId: string;
  summonTxId: string;
  pokemonId: string;
  pokemonName: string;
  nationalId: number;
  rarity: SummonRarity;
  primaryType: string;
  secondaryType?: string;
  isNight: boolean;
  attemptsUsed: number;
  maxAttempts: number;
  status: "active" | "caught" | "escaped";
  lastMessage: string | null;
}

export function getBallEffectiveMultiplier(
  ballId: PokeBallId,
  encounter: Pick<CaptureEncounter, "primaryType" | "secondaryType" | "isNight" | "attemptsUsed">
): number {
  const ball = POKE_BALL_BY_ID[ballId];
  if (!ball) return 1;
  if (ball.specialCondition === "bug_or_water") {
    const matches =
      encounter.primaryType === "bug" ||
      encounter.primaryType === "water" ||
      encounter.secondaryType === "bug" ||
      encounter.secondaryType === "water";
    return matches ? (ball.specialMultiplier ?? 2.0) : ball.baseMultiplier;
  }
  if (ball.specialCondition === "night") {
    return encounter.isNight ? (ball.specialMultiplier ?? 2.0) : ball.baseMultiplier;
  }
  if (ball.specialCondition === "first_attempt") {
    return encounter.attemptsUsed === 0 ? (ball.specialMultiplier ?? 3.0) : ball.baseMultiplier;
  }
  return ball.baseMultiplier;
}

/**
 * Centralized transparent catch rate formula:
 * effectiveCatchRate = clamp(0, 100, baseCatchRate * ballMultiplier + catchBoosterBonus)
 * Master Ball always returns 100%.
 */
export function calculateEffectiveCatchRate(params: {
  rarity: SummonRarity;
  ballId: PokeBallId;
  encounter: Pick<CaptureEncounter, "primaryType" | "secondaryType" | "isNight" | "attemptsUsed">;
  hasCatchBooster: boolean;
}): number {
  const ball = POKE_BALL_BY_ID[params.ballId];
  if (ball?.guaranteed) return 100;

  const base = BASE_CATCH_RATES[params.rarity];
  const mult = getBallEffectiveMultiplier(params.ballId, params.encounter);
  const boosterBonus = params.hasCatchBooster ? (BOOSTER_BY_ID.catch_booster.bonusPoints ?? 15) : 0;
  return Math.max(0, Math.min(100, Math.round(base * mult + boosterBonus)));
}

export function createEncounterFromSummon(
  entry: PokedexEntry,
  rarity: SummonRarity,
  summonTxId: string,
  maxAttempts = 5
): CaptureEncounter {
  const hour = new Date().getHours();
  const isNight = hour >= 19 || hour < 6;
  return {
    encounterId: `enc_${summonTxId}`,
    summonTxId,
    pokemonId: entry.id,
    pokemonName: entry.name,
    nationalId: entry.nationalId,
    rarity,
    primaryType: entry.primaryType,
    secondaryType: entry.secondaryType,
    isNight,
    attemptsUsed: 0,
    maxAttempts,
    status: "active",
    lastMessage: `A wild ${entry.name} appeared! Choose a Poké Ball to try catching it!`,
  };
}
