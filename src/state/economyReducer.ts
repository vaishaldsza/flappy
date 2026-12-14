import {
  ACTIVE_SEASON,
  COIN_PACKAGES,
  COSMETIC_BY_ID,
  DAILY_LOGIN_REWARDS,
  EquipSlot,
  EXTENDED_MISSIONS,
  ExtendedMissionObjective,
  MONTHLY_LOGIN_REWARDS,
  RewardGrant,
} from "../data/economy";
import { PlayerSaveData, WalletTransaction } from "./StorageAdapter";

export function getPassLevel(xp: number): number {
  return Math.min(ACTIVE_SEASON.maxLevel, Math.floor(Math.max(0, xp) / ACTIVE_SEASON.xpPerLevel));
}

export function appendWalletTransaction<T extends PlayerSaveData>(
  state: T,
  amount: number,
  reason: string,
  balanceAfter: number
): WalletTransaction[] {
  const tx: WalletTransaction = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    amount,
    reason,
    timestamp: new Date().toISOString(),
    balanceAfter,
  };
  return [...state.economy.transactions.slice(-49), tx];
}

export function applyRewardGrant<T extends PlayerSaveData>(
  state: T,
  grant: RewardGrant,
  reason: string
): T {
  const addCoins = Math.max(0, grant.coins ?? 0);
  const addBalls = Math.max(0, grant.balls ?? 0);
  const addXp = Math.max(0, grant.passXp ?? 0);
  const nextCoins = state.coins + addCoins;
  const nextBalls = state.pokeBalls + addBalls;

  const ownedSet = new Set(state.economy.ownedAccessories);
  if (grant.accessoryId) {
    ownedSet.add(grant.accessoryId);
    const item = COSMETIC_BY_ID[grant.accessoryId];
    if (item?.bundleItems) {
      for (const bid of item.bundleItems) ownedSet.add(bid);
    }
  }

  return {
    ...state,
    coins: nextCoins,
    pokeBalls: nextBalls,
    economy: {
      ...state.economy,
      ownedAccessories: Array.from(ownedSet),
      pass: {
        ...state.economy.pass,
        xp: state.economy.pass.xp + addXp,
      },
      transactions:
        addCoins > 0
          ? appendWalletTransaction(state, addCoins, reason, nextCoins)
          : state.economy.transactions,
    },
  };
}

function daysBetween(prevDateKey: string, nextDateKey: string): number {
  const [py, pm, pd] = prevDateKey.split("-").map(Number);
  const [ny, nm, nd] = nextDateKey.split("-").map(Number);
  if (!py || !pm || !pd || !ny || !nm || !nd) return 999;
  const prev = Date.UTC(py, pm - 1, pd);
  const next = Date.UTC(ny, nm - 1, nd);
  return Math.round((next - prev) / 86400000);
}

export function applyClaimDailyLogin<T extends PlayerSaveData>(state: T, dateKey: string): T {
  const dl = state.economy.dailyLogin;
  if (dl.lastClaimDate === dateKey) return state;

  let nextStreak = 1;
  let nextDay = 1;
  let broken = false;

  if (dl.lastClaimDate) {
    const gap = daysBetween(dl.lastClaimDate, dateKey);
    if (gap <= 0) {
      // Prevent backdating device clock to re-claim
      return state;
    }
    if (gap === 1) {
      nextStreak = dl.streak + 1;
      nextDay = (dl.currentDay % 7) + 1;
      // After claiming day 7 previously, start cycle cleanly at day 1
      if (dl.currentDay === 7) nextDay = 1;
    } else {
      broken = true;
      nextStreak = 1;
      nextDay = 1;
    }
  } else {
    nextDay = dl.currentDay;
    nextStreak = 1;
  }

  const rewardDef = DAILY_LOGIN_REWARDS.find((r) => r.day === nextDay) ?? DAILY_LOGIN_REWARDS[0]!;
  const updated = applyRewardGrant(state, rewardDef.reward, `Daily Login Day ${nextDay}`);
  return {
    ...updated,
    economy: {
      ...updated.economy,
      dailyLogin: {
        currentDay: nextDay,
        streak: nextStreak,
        lastClaimDate: dateKey,
        brokenStreakNotice: broken,
      },
    },
  };
}

export function applyClaimMonthlyLogin<T extends PlayerSaveData>(
  state: T,
  dateKey: string,
  dayNumber: number
): T {
  const ml = state.economy.monthlyLogin;
  if (dayNumber < 1 || dayNumber > 30) return state;
  if (ml.lastClaimDate === dateKey) return state;
  if (ml.lastClaimDate && daysBetween(ml.lastClaimDate, dateKey) <= 0) return state;
  if (ml.claimedDays.includes(dayNumber)) return state;

  const rewardDef =
    MONTHLY_LOGIN_REWARDS.find((r) => r.day === dayNumber) ?? MONTHLY_LOGIN_REWARDS[0]!;
  const updated = applyRewardGrant(state, rewardDef.reward, `Monthly Login Day ${dayNumber}`);
  return {
    ...updated,
    economy: {
      ...updated.economy,
      monthlyLogin: {
        ...updated.economy.monthlyLogin,
        claimedDays: [...ml.claimedDays, dayNumber],
        lastClaimDate: dateKey,
      },
    },
  };
}

export function applyBuyAccessory<T extends PlayerSaveData>(state: T, accessoryId: string): T {
  const item = COSMETIC_BY_ID[accessoryId];
  if (!item || item.exclusiveToPass) return state;
  if (state.economy.ownedAccessories.includes(accessoryId)) return state;
  if (state.coins < item.price) return state;

  const nextCoins = state.coins - item.price;
  const ownedSet = new Set(state.economy.ownedAccessories);
  ownedSet.add(item.id);
  if (item.bundleItems) {
    for (const bid of item.bundleItems) ownedSet.add(bid);
  }

  return {
    ...state,
    coins: nextCoins,
    economy: {
      ...state.economy,
      ownedAccessories: Array.from(ownedSet),
      transactions: appendWalletTransaction(state, -item.price, `Bought ${item.name}`, nextCoins),
    },
  };
}

export function applyEquipAccessory<T extends PlayerSaveData>(state: T, accessoryId: string): T {
  if (!state.economy.ownedAccessories.includes(accessoryId)) return state;
  const item = COSMETIC_BY_ID[accessoryId];
  if (!item) return state;
  return {
    ...state,
    economy: {
      ...state.economy,
      equippedAccessories: {
        ...state.economy.equippedAccessories,
        [item.slot]: accessoryId,
      },
    },
  };
}

export function applyUnequipAccessory<T extends PlayerSaveData>(state: T, slot: EquipSlot): T {
  const next = { ...state.economy.equippedAccessories };
  delete next[slot];
  return {
    ...state,
    economy: {
      ...state.economy,
      equippedAccessories: next,
    },
  };
}

export function applyRecordExtendedMission<T extends PlayerSaveData>(
  state: T,
  objective: ExtendedMissionObjective,
  amount: number,
  isAbsolute = false
): T {
  const em = state.economy.extendedMissions;
  const nextDaily = { ...em.dailyProgress };
  const nextWeekly = { ...em.weeklyProgress };
  const nextMonthly = { ...em.monthlyProgress };
  let changed = false;

  for (const m of EXTENDED_MISSIONS) {
    if (m.objective !== objective) continue;
    const map =
      m.category === "daily" ? nextDaily : m.category === "weekly" ? nextWeekly : nextMonthly;
    const prev = map[m.id] ?? 0;
    const candidate = isAbsolute ? Math.max(prev, amount) : prev + amount;
    const clamped = Math.min(m.target, candidate);
    if (clamped !== prev) {
      map[m.id] = clamped;
      changed = true;
    }
  }

  if (!changed) return state;
  return {
    ...state,
    economy: {
      ...state.economy,
      extendedMissions: {
        ...em,
        dailyProgress: nextDaily,
        weeklyProgress: nextWeekly,
        monthlyProgress: nextMonthly,
      },
    },
  };
}

export function applyClaimExtendedMission<T extends PlayerSaveData>(state: T, missionId: string): T {
  const def = EXTENDED_MISSIONS.find((m) => m.id === missionId);
  if (!def) return state;
  if (def.track === "premium" && !state.economy.pass.isPremium) return state;

  const em = state.economy.extendedMissions;
  const progressMap =
    def.category === "daily"
      ? em.dailyProgress
      : def.category === "weekly"
        ? em.weeklyProgress
        : em.monthlyProgress;
  const claimedList =
    def.category === "daily"
      ? em.dailyClaimedIds
      : def.category === "weekly"
        ? em.weeklyClaimedIds
        : em.monthlyClaimedIds;

  if (claimedList.includes(missionId)) return state;
  if ((progressMap[missionId] ?? 0) < def.target) return state;

  const updated = applyRewardGrant(state, def.reward, `Mission: ${def.title}`);
  const nextEm = { ...updated.economy.extendedMissions };
  if (def.category === "daily") {
    nextEm.dailyClaimedIds = [...nextEm.dailyClaimedIds, missionId];
  } else if (def.category === "weekly") {
    nextEm.weeklyClaimedIds = [...nextEm.weeklyClaimedIds, missionId];
  } else {
    nextEm.monthlyClaimedIds = [...nextEm.monthlyClaimedIds, missionId];
  }

  return {
    ...updated,
    economy: {
      ...updated.economy,
      extendedMissions: nextEm,
    },
  };
}

export function applyClaimPassReward<T extends PlayerSaveData>(
  state: T,
  level: number,
  track: "free" | "premium"
): T {
  if (level < 1 || level > ACTIVE_SEASON.maxLevel) return state;
  const currentLevel = getPassLevel(state.economy.pass.xp);
  if (currentLevel < level) return state;
  if (track === "premium" && !state.economy.pass.isPremium) return state;

  const claimedList =
    track === "free"
      ? state.economy.pass.claimedFreeLevels
      : state.economy.pass.claimedPremiumLevels;
  if (claimedList.includes(level)) return state;

  const levelDef = ACTIVE_SEASON.levels.find((l) => l.level === level);
  if (!levelDef) return state;
  const reward = track === "free" ? levelDef.free : levelDef.premium;

  const updated = applyRewardGrant(
    state,
    reward,
    `Pass Lv.${level} (${track === "free" ? "Free" : "Premium"})`
  );
  return {
    ...updated,
    economy: {
      ...updated.economy,
      pass: {
        ...updated.economy.pass,
        claimedFreeLevels:
          track === "free"
            ? [...updated.economy.pass.claimedFreeLevels, level]
            : updated.economy.pass.claimedFreeLevels,
        claimedPremiumLevels:
          track === "premium"
            ? [...updated.economy.pass.claimedPremiumLevels, level]
            : updated.economy.pass.claimedPremiumLevels,
      },
    },
  };
}

export function applyTestCoinPurchase<T extends PlayerSaveData>(
  state: T,
  orderId: string,
  packageId: string
): T {
  if (!orderId || state.economy.processedOrderIds.includes(orderId)) return state;
  const pkg = COIN_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) return state;
  const nextCoins = state.coins + pkg.coins;
  return {
    ...state,
    coins: nextCoins,
    economy: {
      ...state.economy,
      processedOrderIds: [...state.economy.processedOrderIds.slice(-99), orderId],
      transactions: appendWalletTransaction(
        state,
        pkg.coins,
        `Store Purchase (Test): ${pkg.name}`,
        nextCoins
      ),
    },
  };
}
