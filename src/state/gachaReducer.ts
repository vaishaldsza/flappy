import { BOOSTER_BY_ID, BoosterId } from "../data/boosters";
import { POKEDEX_ENTRIES } from "../data/pokedex";
import { POKE_BALL_BY_ID, PokeBallId } from "../data/pokeBalls";
import { DUPLICATE_COMPENSATION_COINS, PITY_RULES } from "../data/summonRates";
import {
  activateOrExtendBooster,
  ActiveBoosterEntry,
  isBoosterActive,
} from "../services/BoosterService";
import {
  calculateEffectiveCatchRate,
  CaptureEncounter,
  createEncounterFromSummon,
} from "../services/CaptureService";
import { generateSummonBatch, SummonResultItem } from "../services/SummonService";
import { appendWalletTransaction } from "./economyReducer";
import { PlayerSaveData } from "./StorageAdapter";

export interface GachaState {
  boosterInventory: Record<BoosterId, number>;
  activeBoosters: ActiveBoosterEntry[];
  ballInventory: Record<PokeBallId, number>;
  summonTickets: number;
  pityByBanner: Record<string, number>;
  summonHistory: SummonResultItem[];
  activeEncounter: CaptureEncounter | null;
  pendingEncounters: SummonResultItem[];
  processedGachaTxIds: string[];
}

export function createDefaultGachaState(): GachaState {
  return {
    boosterInventory: {
      exp_booster: 1,
      coin_booster: 1,
      catch_booster: 1,
      lucky_summon: 0,
      score_booster: 0,
    },
    activeBoosters: [],
    ballInventory: {
      poke_ball: 10,
      great_ball: 5,
      ultra_ball: 2,
      net_ball: 2,
      dusk_ball: 2,
      quick_ball: 2,
      master_ball: 1,
    },
    summonTickets: 12,
    pityByBanner: {},
    summonHistory: [],
    activeEncounter: null,
    pendingEncounters: [],
    processedGachaTxIds: [],
  };
}

export function applyBuyBooster<T extends PlayerSaveData>(state: T, boosterId: BoosterId): T {
  const def = BOOSTER_BY_ID[boosterId];
  if (!def || state.coins < def.price) return state;
  const nextCoins = state.coins - def.price;
  return {
    ...state,
    coins: nextCoins,
    economy: {
      ...state.economy,
      transactions: appendWalletTransaction(state, -def.price, `Bought ${def.name}`, nextCoins),
    },
    gacha: {
      ...state.gacha,
      boosterInventory: {
        ...state.gacha.boosterInventory,
        [boosterId]: (state.gacha.boosterInventory[boosterId] ?? 0) + 1,
      },
    },
  };
}

export function applyActivateBooster<T extends PlayerSaveData>(
  state: T,
  boosterId: BoosterId,
  nowMs = Date.now()
): T {
  const qty = state.gacha.boosterInventory[boosterId] ?? 0;
  if (qty <= 0) return state;
  return {
    ...state,
    gacha: {
      ...state.gacha,
      boosterInventory: {
        ...state.gacha.boosterInventory,
        [boosterId]: qty - 1,
      },
      activeBoosters: activateOrExtendBooster(state.gacha.activeBoosters, boosterId, nowMs),
    },
  };
}

export function applyBuyPokeBall<T extends PlayerSaveData>(
  state: T,
  ballId: PokeBallId,
  qty = 1
): T {
  const def = POKE_BALL_BY_ID[ballId];
  if (!def || !def.purchasable || qty <= 0) return state;
  const totalCost = def.price * qty;
  if (state.coins < totalCost) return state;
  const nextCoins = state.coins - totalCost;
  return {
    ...state,
    coins: nextCoins,
    economy: {
      ...state.economy,
      transactions: appendWalletTransaction(
        state,
        -totalCost,
        `Bought ${qty}× ${def.name}`,
        nextCoins
      ),
    },
    gacha: {
      ...state.gacha,
      ballInventory: {
        ...state.gacha.ballInventory,
        [ballId]: (state.gacha.ballInventory[ballId] ?? 0) + qty,
      },
    },
  };
}

export function applyPerformSummon<T extends PlayerSaveData>(
  state: T,
  bannerId: string,
  count: 1 | 10,
  txPrefix?: string,
  nowMs = Date.now(),
  rng?: () => number
): T {
  if (txPrefix && state.gacha.processedGachaTxIds.includes(txPrefix)) return state;
  if (state.gacha.summonTickets < count) return state;

  const useLuckyBooster = isBoosterActive(state.gacha.activeBoosters, "lucky_summon", nowMs);
  const currentPity = state.gacha.pityByBanner[bannerId] ?? 0;

  const { results, nextPity } = generateSummonBatch({
    bannerId,
    count,
    currentPity,
    ownedPokemonIds: state.ownedPokemonIds,
    useLuckyBooster,
    txPrefix,
    rng,
  });

  // Separate duplicates (convert to compensation coins without overwriting owned Pokémon)
  // vs new Pokémon (queued for mandatory Capture Encounter — NOT auto-added!)
  let compensationCoins = 0;
  const encountersToQueue: SummonResultItem[] = [];
  for (const r of results) {
    if (r.isDuplicate) {
      compensationCoins += DUPLICATE_COMPENSATION_COINS[r.rarity];
    } else {
      encountersToQueue.push(r);
    }
  }

  const nextCoins = state.coins + compensationCoins;
  const nextPending = [...state.gacha.pendingEncounters, ...encountersToQueue];
  let nextActiveEncounter = state.gacha.activeEncounter;
  if (!nextActiveEncounter && nextPending.length > 0) {
    const first = nextPending.shift()!;
    const entry = POKEDEX_ENTRIES.find((e) => e.id === first.pokemonId);
    if (entry) {
      nextActiveEncounter = createEncounterFromSummon(
        entry,
        first.rarity,
        first.txId,
        PITY_RULES.maxCaptureAttempts
      );
    }
  }

  return {
    ...state,
    coins: nextCoins,
    economy: {
      ...state.economy,
      transactions:
        compensationCoins > 0
          ? appendWalletTransaction(
              state,
              compensationCoins,
              `Duplicate summon compensation`,
              nextCoins
            )
          : state.economy.transactions,
    },
    gacha: {
      ...state.gacha,
      summonTickets: state.gacha.summonTickets - count,
      pityByBanner: {
        ...state.gacha.pityByBanner,
        [bannerId]: nextPity,
      },
      summonHistory: [...results, ...state.gacha.summonHistory].slice(0, 50),
      activeEncounter: nextActiveEncounter,
      pendingEncounters: nextPending,
      processedGachaTxIds: txPrefix
        ? [...state.gacha.processedGachaTxIds.slice(-99), txPrefix]
        : state.gacha.processedGachaTxIds,
    },
  };
}

export function applyStartNextEncounter<T extends PlayerSaveData>(state: T): T {
  if (state.gacha.activeEncounter && state.gacha.activeEncounter.status === "active") {
    return state;
  }
  const nextPending = [...state.gacha.pendingEncounters];
  const nextItem = nextPending.shift();
  if (!nextItem) {
    return { ...state, gacha: { ...state.gacha, activeEncounter: null } };
  }
  const entry = POKEDEX_ENTRIES.find((e) => e.id === nextItem.pokemonId);
  if (!entry) return state;
  return {
    ...state,
    gacha: {
      ...state.gacha,
      activeEncounter: createEncounterFromSummon(
        entry,
        nextItem.rarity,
        nextItem.txId,
        PITY_RULES.maxCaptureAttempts
      ),
      pendingEncounters: nextPending,
    },
  };
}

export function applyCaptureAttempt<T extends PlayerSaveData>(
  state: T,
  ballId: PokeBallId,
  txId: string,
  nowMs = Date.now(),
  rng: () => number = Math.random
): T {
  if (!txId || state.gacha.processedGachaTxIds.includes(txId)) return state;
  const enc = state.gacha.activeEncounter;
  if (!enc || enc.status !== "active") return state;
  const ownedQty = state.gacha.ballInventory[ballId] ?? 0;
  if (ownedQty <= 0) return state;

  const hasCatchBooster = isBoosterActive(state.gacha.activeBoosters, "catch_booster", nowMs);
  const catchChancePct = calculateEffectiveCatchRate({
    rarity: enc.rarity,
    ballId,
    encounter: enc,
    hasCatchBooster,
  });

  const caught = catchChancePct >= 100 || rng() * 100 < catchChancePct;
  const nextAttempts = enc.attemptsUsed + 1;
  const escaped = !caught && nextAttempts >= enc.maxAttempts;

  const nextBallInv = {
    ...state.gacha.ballInventory,
    [ballId]: ownedQty - 1,
  };

  let nextOwned = state.ownedPokemonIds;
  let nextCoins = state.coins;
  let nextTxs = state.economy.transactions;

  if (caught) {
    if (!nextOwned.includes(enc.pokemonId)) {
      nextOwned = [...nextOwned, enc.pokemonId];
    }
  } else if (escaped) {
    nextCoins = state.coins + PITY_RULES.escapeConsolationCoins;
    nextTxs = appendWalletTransaction(
      state,
      PITY_RULES.escapeConsolationCoins,
      `${enc.pokemonName} escaped consolation`,
      nextCoins
    );
  }

  const nextEncounter: CaptureEncounter = {
    ...enc,
    attemptsUsed: nextAttempts,
    status: caught ? "caught" : escaped ? "escaped" : "active",
    lastMessage: caught
      ? `Gotcha! ${enc.pokemonName} was caught!`
      : escaped
        ? `Oh no! ${enc.pokemonName} broke free and fled! (+${PITY_RULES.escapeConsolationCoins} coins)`
        : `Oh no! ${enc.pokemonName} broke free! (${enc.maxAttempts - nextAttempts} attempts left)`,
  };

  return {
    ...state,
    coins: nextCoins,
    ownedPokemonIds: nextOwned,
    economy: {
      ...state.economy,
      transactions: nextTxs,
    },
    gacha: {
      ...state.gacha,
      ballInventory: nextBallInv,
      activeEncounter: nextEncounter,
      processedGachaTxIds: [...state.gacha.processedGachaTxIds.slice(-99), txId],
    },
  };
}
