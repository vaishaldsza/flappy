import { POKEDEX_ENTRIES } from "../data/pokedex";
import { PokedexEntry } from "../data/pokemonCategories";
import { SUMMON_BANNER_BY_ID } from "../data/summonBanners";
import {
  BASE_SUMMON_RATES,
  LUCKY_SUMMON_RATES,
  PITY_RULES,
  SUMMON_RARITY_ORDER,
  SummonRarity,
} from "../data/summonRates";

export interface SummonResultItem {
  txId: string;
  bannerId: string;
  pokemonId: string;
  pokemonName: string;
  rarity: SummonRarity;
  isDuplicate: boolean;
  wasPityGuaranteed: boolean;
  timestamp: string;
}

export function getEntrySummonRarity(entry: PokedexEntry): SummonRarity {
  if (entry.isMythical || entry.isUltraBeast || entry.isParadox) return "mythical";
  if (entry.isLegendary) return "legendary";
  if (entry.rarity === "epic") return "epic";
  if (entry.rarity === "rare") return "rare";
  return "common";
}

export function getNormalizedRates(
  useLuckyBooster: boolean,
  pityCounter: number
): Record<SummonRarity, number> {
  const base = { ...(useLuckyBooster ? LUCKY_SUMMON_RATES : BASE_SUMMON_RATES) };
  if (pityCounter >= PITY_RULES.softPityAt && pityCounter < PITY_RULES.hardPityAt) {
    // Soft pity gently shifts 10% from common to epic/legendary
    const shift = Math.min(base.common, 10);
    base.common -= shift;
    base.epic += shift * 0.7;
    base.legendary += shift * 0.3;
  }
  const sum = SUMMON_RARITY_ORDER.reduce((acc, r) => acc + base[r], 0);
  if (sum <= 0) return { ...BASE_SUMMON_RATES };
  return {
    common: (base.common / sum) * 100,
    rare: (base.rare / sum) * 100,
    epic: (base.epic / sum) * 100,
    legendary: (base.legendary / sum) * 100,
    mythical: (base.mythical / sum) * 100,
  };
}

export function rollSummonRarity(
  rates: Record<SummonRarity, number>,
  pityCounter: number,
  rng: () => number = Math.random
): { rarity: SummonRarity; wasPityGuaranteed: boolean } {
  if (pityCounter + 1 >= PITY_RULES.hardPityAt) {
    // Guaranteed Epic or higher on hard pity!
    const epicPool = rates.epic + rates.legendary + rates.mythical;
    const roll = rng() * epicPool;
    if (roll < rates.mythical) return { rarity: "mythical", wasPityGuaranteed: true };
    if (roll < rates.mythical + rates.legendary)
      return { rarity: "legendary", wasPityGuaranteed: true };
    return { rarity: "epic", wasPityGuaranteed: true };
  }

  const roll = rng() * 100;
  let acc = 0;
  for (const r of SUMMON_RARITY_ORDER) {
    acc += rates[r];
    if (roll < acc) return { rarity: r, wasPityGuaranteed: false };
  }
  return { rarity: "common", wasPityGuaranteed: false };
}

export function pickPokemonFromBanner(
  bannerId: string,
  targetRarity: SummonRarity,
  rng: () => number = Math.random
): PokedexEntry {
  const banner = SUMMON_BANNER_BY_ID[bannerId];
  const poolSet = new Set(banner?.poolIds ?? POKEDEX_ENTRIES.map((e) => e.id));
  const poolEntries = POKEDEX_ENTRIES.filter((e) => poolSet.has(e.id));
  const exactMatches = poolEntries.filter((e) => getEntrySummonRarity(e) === targetRarity);
  const candidates = exactMatches.length > 0 ? exactMatches : poolEntries;
  const idx = Math.floor(rng() * candidates.length) % Math.max(1, candidates.length);
  return candidates[idx] ?? POKEDEX_ENTRIES[0]!;
}

export function generateSummonBatch(params: {
  bannerId: string;
  count: 1 | 10;
  currentPity: number;
  ownedPokemonIds: string[];
  useLuckyBooster: boolean;
  txPrefix?: string;
  rng?: () => number;
}): { results: SummonResultItem[]; nextPity: number } {
  const rng = params.rng ?? Math.random;
  const results: SummonResultItem[] = [];
  let pity = params.currentPity;
  const nowIso = new Date().toISOString();
  const txBase = params.txPrefix ?? `sum_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  for (let i = 0; i < params.count; i++) {
    const rates = getNormalizedRates(params.useLuckyBooster, pity);
    const { rarity, wasPityGuaranteed } = rollSummonRarity(rates, pity, rng);
    const entry = pickPokemonFromBanner(params.bannerId, rarity, rng);
    const isEpicPlus = rarity === "epic" || rarity === "legendary" || rarity === "mythical";

    results.push({
      txId: `${txBase}_${i + 1}`,
      bannerId: params.bannerId,
      pokemonId: entry.id,
      pokemonName: entry.name,
      rarity,
      isDuplicate: params.ownedPokemonIds.includes(entry.id),
      wasPityGuaranteed,
      timestamp: nowIso,
    });

    pity = isEpicPlus ? 0 : pity + 1;
  }

  return { results, nextPity: pity };
}
