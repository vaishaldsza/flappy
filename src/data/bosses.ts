export interface BossPatternDef {
  lanes: number[];
  telegraphMs: number;
  sweepSpeed: number;
}

export interface BossDef {
  id: string;
  name: string;
  sprite: string;
  size: number;
  colorInt: number;
  colorHex: string;
  patternsToSurvive: number;
  patterns: BossPatternDef[];
  rewards: {
    coins: number;
    balls: number;
  };
}

// 4 vertical lanes (0 = top, 1 = upper-mid, 2 = lower-mid, 3 = bottom)
export const BOSSES: BossDef[] = [
  {
    id: "zapdos-titan",
    name: "Storm Zapdos",
    sprite: "zapdos-titan",
    size: 76,
    colorInt: 0xfacc15,
    colorHex: "#facc15",
    patternsToSurvive: 3,
    patterns: [
      { lanes: [0, 1], telegraphMs: 800, sweepSpeed: 420 },
      { lanes: [2, 3], telegraphMs: 800, sweepSpeed: 440 },
      { lanes: [0, 2, 3], telegraphMs: 800, sweepSpeed: 460 },
    ],
    rewards: { coins: 35, balls: 2 },
  },
  {
    id: "moltres-core",
    name: "Blaze Moltres",
    sprite: "moltres-core",
    size: 80,
    colorInt: 0xfb923c,
    colorHex: "#fb923c",
    patternsToSurvive: 3,
    patterns: [
      { lanes: [1, 2], telegraphMs: 800, sweepSpeed: 460 },
      { lanes: [0, 3], telegraphMs: 800, sweepSpeed: 480 },
      { lanes: [0, 1, 3], telegraphMs: 800, sweepSpeed: 500 },
    ],
    rewards: { coins: 50, balls: 3 },
  },
  {
    id: "rayquaza-apex",
    name: "Apex Rayquaza",
    sprite: "rayquaza-apex",
    size: 84,
    colorInt: 0x10b981,
    colorHex: "#10b981",
    patternsToSurvive: 3,
    patterns: [
      { lanes: [0, 2], telegraphMs: 800, sweepSpeed: 500 },
      { lanes: [1, 3], telegraphMs: 800, sweepSpeed: 520 },
      { lanes: [0, 1, 2], telegraphMs: 800, sweepSpeed: 540 },
    ],
    rewards: { coins: 75, balls: 4 },
  },
];

export function getBossForIndex(bossIndex: number): BossDef {
  return BOSSES[bossIndex % BOSSES.length]!;
}
