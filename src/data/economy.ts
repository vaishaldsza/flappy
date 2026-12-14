import { RarityId } from "./rarity";

// ============================================================================
// 1. Cosmetics & Accessories Catalog
// ============================================================================

export type CosmeticCategory =
  | "accessories"
  | "hats"
  | "scarves"
  | "wings"
  | "effects"
  | "trails"
  | "emotes"
  | "seasonal"
  | "bundles";

export type EquipSlot = "head" | "neck" | "back" | "trail" | "aura" | "emote";

export interface CosmeticItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  slot: EquipSlot;
  rarity: RarityId;
  price: number;
  icon: string;
  accentColor: string;
  description: string;
  isNew?: boolean;
  isSeasonal?: boolean;
  exclusiveToPass?: boolean;
  bundleItems?: string[];
}

export const COSMETIC_CATEGORIES: Array<{ id: CosmeticCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "accessories", label: "Accessories" },
  { id: "hats", label: "Hats" },
  { id: "scarves", label: "Scarves" },
  { id: "wings", label: "Wings" },
  { id: "effects", label: "Effects" },
  { id: "trails", label: "Trails" },
  { id: "emotes", label: "Emotes" },
  { id: "seasonal", label: "Seasonal" },
  { id: "bundles", label: "Bundles" },
];

export const COSMETIC_CATALOG: CosmeticItem[] = [
  {
    id: "classic-red-cap",
    name: "Classic Red Cap",
    category: "hats",
    slot: "head",
    rarity: "common",
    price: 150,
    icon: "🧢",
    accentColor: "#ef4444",
    description: "An iconic sky-trainer cap built for windy routes.",
  },
  {
    id: "blue-scarf",
    name: "Blue Scarf",
    category: "scarves",
    slot: "neck",
    rarity: "common",
    price: 200,
    icon: "🧣",
    accentColor: "#38bdf8",
    description: "A flowing azure scarf that flutters cleanly behind your partner.",
  },
  {
    id: "sky-goggles",
    name: "Sky Goggles",
    category: "accessories",
    slot: "head",
    rarity: "common",
    price: 180,
    icon: "🥽",
    accentColor: "#f59e0b",
    description: "Lightweight aviator goggles for soaring through cloud banks.",
    isNew: true,
  },
  {
    id: "cheer-spark-emote",
    name: "Cheer Spark",
    category: "emotes",
    slot: "emote",
    rarity: "common",
    price: 160,
    icon: "✨",
    accentColor: "#fde047",
    description: "A joyful pre-flight sparkle burst emote.",
  },
  {
    id: "star-glasses",
    name: "Star Glasses",
    category: "accessories",
    slot: "head",
    rarity: "rare",
    price: 350,
    icon: "🕶️",
    accentColor: "#60a5fa",
    description: "Star-shaped shades prized by veteran Sky Trainers.",
    isNew: true,
  },
  {
    id: "wind-scarf",
    name: "Gale Silk Scarf",
    category: "scarves",
    slot: "neck",
    rarity: "rare",
    price: 400,
    icon: "🌬️",
    accentColor: "#7dd3fc",
    description: "Woven from cloud-soft silk that catches every updraft.",
  },
  {
    id: "petal-trail",
    name: "Sakura Trail",
    category: "trails",
    slot: "trail",
    rarity: "rare",
    price: 450,
    icon: "🌸",
    accentColor: "#f9a8d4",
    description: "Leaves gentle floating blossom petals in midair.",
    isNew: true,
  },
  {
    id: "golden-crown",
    name: "Golden Crown",
    category: "hats",
    slot: "head",
    rarity: "epic",
    price: 800,
    icon: "👑",
    accentColor: "#facc15",
    description: "A gleaming royal crown earned by soaring champions.",
  },
  {
    id: "flame-wings",
    name: "Flame Wings",
    category: "wings",
    slot: "back",
    rarity: "epic",
    price: 1000,
    icon: "🔥",
    accentColor: "#fb923c",
    description: "Stylized ember wings that radiate fiery flair (cosmetic only).",
  },
  {
    id: "aurora-effect",
    name: "Aurora Shimmer",
    category: "effects",
    slot: "aura",
    rarity: "epic",
    price: 950,
    icon: "🌌",
    accentColor: "#2dd4bf",
    description: "Soft polar light ribbons circling your partner.",
  },
  {
    id: "festival-ribbon",
    name: "Sky Festival Ribbon",
    category: "seasonal",
    slot: "neck",
    rarity: "rare",
    price: 500,
    icon: "🎀",
    accentColor: "#f43f5e",
    description: "Limited Season 1 Sky Festival decorative ribbon.",
    isSeasonal: true,
    isNew: true,
  },
  {
    id: "rainbow-trail",
    name: "Rainbow Trail",
    category: "trails",
    slot: "trail",
    rarity: "legendary",
    price: 1500,
    icon: "🌈",
    accentColor: "#a855f7",
    description: "Paints a brilliant rainbow ribbon across the entire sky.",
  },
  {
    id: "crystal-aura",
    name: "Crystal Aura",
    category: "effects",
    slot: "aura",
    rarity: "legendary",
    price: 2000,
    icon: "💎",
    accentColor: "#38bdf8",
    description: "A dazzling prism halo symbolizing Sky Legend mastery.",
  },
  {
    id: "sky-festival-bundle",
    name: "Sky Festival Pack",
    category: "bundles",
    slot: "head",
    rarity: "epic",
    price: 1100,
    icon: "🎁",
    accentColor: "#fbbf24",
    description: "Includes Classic Red Cap, Blue Scarf, Star Glasses & Sakura Trail.",
    isNew: true,
    isSeasonal: true,
    bundleItems: ["classic-red-cap", "blue-scarf", "star-glasses", "petal-trail"],
  },
  // Pass-exclusive cosmetics
  {
    id: "pass-aviator-hat",
    name: "Sky Captain Hat",
    category: "hats",
    slot: "head",
    rarity: "rare",
    price: 0,
    icon: "🎩",
    accentColor: "#0ea5e9",
    description: "Exclusive Season 1 Premium Pass hat.",
    exclusiveToPass: true,
  },
  {
    id: "pass-comet-trail",
    name: "Comet Trail",
    category: "trails",
    slot: "trail",
    rarity: "epic",
    price: 0,
    icon: "☄️",
    accentColor: "#facc15",
    description: "Exclusive Season 1 Premium Pass comet trail.",
    exclusiveToPass: true,
  },
  {
    id: "pass-legend-wings",
    name: "Celestial Wings",
    category: "wings",
    slot: "back",
    rarity: "legendary",
    price: 0,
    icon: "🪽",
    accentColor: "#e879f9",
    description: "Exclusive Season 1 Level 50 Legendary cosmetic wings.",
    exclusiveToPass: true,
  },
];

export const COSMETIC_BY_ID: Record<string, CosmeticItem> = Object.fromEntries(
  COSMETIC_CATALOG.map((c) => [c.id, c])
);

// ============================================================================
// 2. Daily (7-Day) & Monthly (30-Day) Login Rewards
// ============================================================================

export interface RewardGrant {
  coins?: number;
  balls?: number;
  passXp?: number;
  accessoryId?: string;
  label: string;
}

export const DAILY_LOGIN_REWARDS: Array<{ day: number; reward: RewardGrant }> = [
  { day: 1, reward: { coins: 100, passXp: 40, label: "100 PokéCoins" } },
  { day: 2, reward: { coins: 150, passXp: 50, label: "150 PokéCoins" } },
  {
    day: 3,
    reward: {
      accessoryId: "sky-goggles",
      passXp: 60,
      label: "Common Accessory",
    },
  },
  { day: 4, reward: { coins: 200, passXp: 70, label: "200 PokéCoins" } },
  {
    day: 5,
    reward: {
      accessoryId: "star-glasses",
      passXp: 80,
      label: "Rare Accessory",
    },
  },
  { day: 6, reward: { coins: 250, passXp: 100, label: "250 PokéCoins" } },
  {
    day: 7,
    reward: {
      coins: 500,
      balls: 3,
      passXp: 150,
      accessoryId: "festival-ribbon",
      label: "500 PokéCoins + Special Reward",
    },
  },
];

export const MONTHLY_LOGIN_REWARDS: Array<{ day: number; reward: RewardGrant }> = Array.from(
  { length: 30 },
  (_, i) => {
    const day = i + 1;
    if (day === 30) {
      return {
        day,
        reward: {
          coins: 1000,
          balls: 5,
          passXp: 300,
          accessoryId: "crystal-aura",
          label: "1,000 Coins + Crystal Aura",
        },
      };
    }
    if (day === 20) {
      return {
        day,
        reward: {
          coins: 400,
          balls: 2,
          passXp: 160,
          accessoryId: "petal-trail",
          label: "400 Coins + Sakura Trail",
        },
      };
    }
    if (day === 10) {
      return {
        day,
        reward: {
          coins: 300,
          balls: 2,
          passXp: 120,
          accessoryId: "blue-scarf",
          label: "300 Coins + Blue Scarf",
        },
      };
    }
    if (day % 5 === 0) {
      return {
        day,
        reward: {
          coins: 150 + day * 8,
          balls: 1,
          passXp: 80,
          label: `${150 + day * 8} Coins + 1 Ball`,
        },
      };
    }
    const coins = 50 + Math.floor(day / 3) * 15;
    return {
      day,
      reward: { coins, passXp: 30, label: `${coins} Coins` },
    };
  }
);

// ============================================================================
// 3. Seasonal Pokémon Pass (50 Levels — Free & Premium Tracks)
// ============================================================================

export interface PassLevelReward {
  level: number;
  xpRequired: number;
  free: RewardGrant;
  premium: RewardGrant;
}

export interface PassSeasonConfig {
  id: string;
  name: string;
  theme: string;
  startDateIso: string;
  endDateIso: string;
  xpPerLevel: number;
  maxLevel: number;
  levels: PassLevelReward[];
}

export function buildSeasonLevels(maxLevel = 50, xpPerLevel = 200): PassLevelReward[] {
  return Array.from({ length: maxLevel }, (_, i) => {
    const level = i + 1;
    let free: RewardGrant = { coins: 75 + Math.floor(level / 5) * 25, label: `${75 + Math.floor(level / 5) * 25} Coins` };
    let premium: RewardGrant = { coins: 150 + Math.floor(level / 5) * 40, balls: 1, label: `${150 + Math.floor(level / 5) * 40} Coins + 1 Ball` };

    if (level === 1) {
      free = { coins: 100, label: "100 PokéCoins" };
      premium = { accessoryId: "pass-aviator-hat", label: "Exclusive Hat" };
    } else if (level === 2) {
      free = { accessoryId: "classic-red-cap", label: "Common Accessory" };
      premium = { coins: 200, label: "200 PokéCoins" };
    } else if (level === 3) {
      free = { coins: 150, label: "150 PokéCoins" };
      premium = { accessoryId: "pass-comet-trail", label: "Special Trail" };
    } else if (level === 5) {
      free = { accessoryId: "star-glasses", label: "Rare Accessory" };
      premium = { accessoryId: "cheer-spark-emote", coins: 200, label: "Premium Emote + 200 Coins" };
    } else if (level === 10) {
      free = { coins: 300, label: "300 PokéCoins" };
      premium = { accessoryId: "golden-crown", label: "Epic Accessory" };
    } else if (level === 15) {
      free = { accessoryId: "sky-goggles", label: "Common Cosmetic" };
      premium = { coins: 350, balls: 2, label: "Exclusive Sky Theme + 350 Coins" };
    } else if (level === 20) {
      free = { coins: 500, label: "500 PokéCoins" };
      premium = { accessoryId: "wind-scarf", label: "Rare Accessory" };
    } else if (level === 25) {
      free = { accessoryId: "festival-ribbon", label: "Rare Accessory" };
      premium = { accessoryId: "aurora-effect", label: "Special Aura" };
    } else if (level === 30) {
      free = { coins: 600, label: "600 PokéCoins" };
      premium = { accessoryId: "rainbow-trail", label: "Exclusive Trail" };
    } else if (level === 40) {
      free = { accessoryId: "flame-wings", label: "Epic Cosmetic" };
      premium = { accessoryId: "sky-festival-bundle", coins: 500, label: "Premium Bundle" };
    } else if (level === 50) {
      free = { coins: 1000, balls: 5, label: "1,000 PokéCoins + 5 Balls" };
      premium = {
        accessoryId: "pass-legend-wings",
        coins: 1200,
        balls: 8,
        label: "Legendary Cosmetic Set",
      };
    }

    return {
      level,
      xpRequired: level * xpPerLevel,
      free,
      premium,
    };
  });
}

export const ACTIVE_SEASON: PassSeasonConfig = {
  id: "season_1_sky_festival",
  name: "Season 1: Sky Festival",
  theme: "Bright Cloud Festival",
  startDateIso: "2026-12-01T00:00:00.000Z",
  endDateIso: "2027-02-28T23:59:59.999Z",
  xpPerLevel: 200,
  maxLevel: 50,
  levels: buildSeasonLevels(50, 200),
};

// ============================================================================
// 4. Extended Missions (Weekly, Monthly & Premium Tracks)
// ============================================================================

export type MissionCategory = "daily" | "weekly" | "monthly";
export type MissionTrack = "free" | "premium";
export type ExtendedMissionObjective =
  | "games_played"
  | "score_total"
  | "score_single"
  | "coins_collected"
  | "pipes_passed"
  | "balls_collected"
  | "bosses_defeated"
  | "modes_played"
  | "hardcore_runs"
  | "daily_claimed";

export interface ExtendedMissionDef {
  id: string;
  title: string;
  description: string;
  category: MissionCategory;
  track: MissionTrack;
  objective: ExtendedMissionObjective;
  target: number;
  reward: RewardGrant;
}

export const EXTENDED_MISSIONS: ExtendedMissionDef[] = [
  // Premium Daily
  {
    id: "pd_score_50",
    title: "Ace of the Skies",
    description: "Score 50 in a single run",
    category: "daily",
    track: "premium",
    objective: "score_single",
    target: 50,
    reward: { coins: 350, passXp: 150, label: "350 Coins + 150 XP" },
  },
  {
    id: "pd_hardcore_1",
    title: "Fearless Flight",
    description: "Complete 1 Hardcore run",
    category: "daily",
    track: "premium",
    objective: "hardcore_runs",
    target: 1,
    reward: { coins: 300, passXp: 120, label: "300 Coins + 120 XP" },
  },
  {
    id: "pd_boss_1",
    title: "Storm Breaker",
    description: "Defeat 1 boss",
    category: "daily",
    track: "premium",
    objective: "bosses_defeated",
    target: 1,
    reward: { coins: 280, balls: 2, passXp: 140, label: "280 Coins + 2 Balls" },
  },

  // Weekly Free
  {
    id: "wf_games_20",
    title: "Sky Regular",
    description: "Play 20 games",
    category: "weekly",
    track: "free",
    objective: "games_played",
    target: 20,
    reward: { coins: 400, passXp: 260, label: "400 Coins + 260 XP" },
  },
  {
    id: "wf_score_200",
    title: "Point Climber",
    description: "Reach 200 total points",
    category: "weekly",
    track: "free",
    objective: "score_total",
    target: 200,
    reward: { coins: 450, passXp: 280, label: "450 Coins + 280 XP" },
  },
  {
    id: "wf_coins_100",
    title: "Treasure Wing",
    description: "Collect 100 coins in runs",
    category: "weekly",
    track: "free",
    objective: "coins_collected",
    target: 100,
    reward: { coins: 350, passXp: 220, label: "350 Coins + 220 XP" },
  },
  {
    id: "wf_daily_5",
    title: "Dedicated Trainer",
    description: "Claim 5 daily missions",
    category: "weekly",
    track: "free",
    objective: "daily_claimed",
    target: 5,
    reward: { coins: 500, balls: 2, passXp: 300, label: "500 Coins + 2 Balls" },
  },
  // Weekly Premium
  {
    id: "wp_boss_3",
    title: "Boss Vanquisher",
    description: "Defeat 3 bosses this week",
    category: "weekly",
    track: "premium",
    objective: "bosses_defeated",
    target: 3,
    reward: { coins: 650, passXp: 400, accessoryId: "wind-scarf", label: "650 Coins + Rare Scarf" },
  },
  {
    id: "wp_balls_20",
    title: "Ball Master",
    description: "Collect 20 Poké Balls",
    category: "weekly",
    track: "premium",
    objective: "balls_collected",
    target: 20,
    reward: { coins: 600, passXp: 380, label: "600 Coins + 380 XP" },
  },

  // Monthly Free
  {
    id: "mf_games_100",
    title: "Sky Veteran",
    description: "Complete 100 games",
    category: "monthly",
    track: "free",
    objective: "games_played",
    target: 100,
    reward: { coins: 1200, balls: 5, passXp: 700, label: "1,200 Coins + 5 Balls" },
  },
  {
    id: "mf_score_2000",
    title: "Horizon Legend",
    description: "Reach 2,000 total score",
    category: "monthly",
    track: "free",
    objective: "score_total",
    target: 2000,
    reward: { coins: 1500, passXp: 850, accessoryId: "petal-trail", label: "1,500 Coins + Trail" },
  },
  {
    id: "mf_boss_10",
    title: "Guardian Challenger",
    description: "Defeat 10 bosses",
    category: "monthly",
    track: "free",
    objective: "bosses_defeated",
    target: 10,
    reward: { coins: 1400, passXp: 800, label: "1,400 Coins + 800 XP" },
  },
  // Monthly Premium
  {
    id: "mp_hardcore_5",
    title: "Iron Wings",
    description: "Complete 5 Hardcore runs",
    category: "monthly",
    track: "premium",
    objective: "hardcore_runs",
    target: 5,
    reward: { coins: 1800, passXp: 1000, accessoryId: "golden-crown", label: "1,800 Coins + Crown" },
  },
  {
    id: "mp_coins_500",
    title: "Cloud Tycoon",
    description: "Collect 500 coins in runs",
    category: "monthly",
    track: "premium",
    objective: "coins_collected",
    target: 500,
    reward: { coins: 2000, passXp: 1200, accessoryId: "rainbow-trail", label: "2,000 Coins + Rainbow Trail" },
  },
];

// ============================================================================
// 5. Configurable Real-Money PokéCoin Store Packages (Test Mode Config)
// ============================================================================

export interface CoinPackageConfig {
  id: string;
  name: string;
  coins: number;
  bonusLabel?: string;
  priceInr: number;
  priceUsd: number;
  highlight?: boolean;
}

export const COIN_PACKAGES: CoinPackageConfig[] = [
  { id: "starter_pack", name: "Starter Pack", coins: 500, priceInr: 49, priceUsd: 0.99 },
  {
    id: "explorer_pack",
    name: "Explorer Pack",
    coins: 1200,
    bonusLabel: "+10% Bonus",
    priceInr: 99,
    priceUsd: 1.99,
  },
  {
    id: "adventurer_pack",
    name: "Adventurer Pack",
    coins: 2500,
    bonusLabel: "Most Popular",
    priceInr: 199,
    priceUsd: 3.99,
    highlight: true,
  },
  {
    id: "champion_pack",
    name: "Champion Pack",
    coins: 5500,
    bonusLabel: "+25% Bonus",
    priceInr: 399,
    priceUsd: 6.99,
  },
  {
    id: "legendary_pack",
    name: "Legendary Pack",
    coins: 12000,
    bonusLabel: "Best Value",
    priceInr: 799,
    priceUsd: 12.99,
  },
];

export const PREMIUM_PASS_PRICE_CONFIG = {
  seasonId: ACTIVE_SEASON.id,
  priceInr: 299,
  priceUsd: 4.99,
};

// ============================================================================
// 6. Date Key Helpers (Daily / Weekly / Monthly)
// ============================================================================

export function getLocalMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getIsoWeekKey(date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function getSeasonCountdownText(endIso: string, nowMs = Date.now()): string {
  const diff = Math.max(0, new Date(endIso).getTime() - nowMs);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  if (days > 0) return `${days}d ${hours}h left`;
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${hours}h ${mins}m left`;
}
