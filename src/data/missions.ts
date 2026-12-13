export type DailyMissionType =
  | "score"
  | "pipes"
  | "collect-balls"
  | "use-ability"
  | "defeat-boss"
  | "play-mode";

export interface DailyMissionDef {
  id: string;
  text: string;
  type: DailyMissionType;
  target: number;
  modeFilter?: string;
  reward: {
    coins?: number;
    balls?: number;
  };
}

export const DAILY_MISSIONS: DailyMissionDef[] = [
  {
    id: "dm_score_15",
    text: "Reach a score of 15 in a single run",
    type: "score",
    target: 15,
    reward: { coins: 40 },
  },
  {
    id: "dm_pipes_25",
    text: "Pass 25 obstacles total",
    type: "pipes",
    target: 25,
    reward: { coins: 50 },
  },
  {
    id: "dm_balls_3",
    text: "Collect 3 Poké Balls",
    type: "collect-balls",
    target: 3,
    reward: { coins: 60, balls: 1 },
  },
  {
    id: "dm_ability_5",
    text: "Activate Pokémon abilities 5 times",
    type: "use-ability",
    target: 5,
    reward: { coins: 45 },
  },
  {
    id: "dm_boss_1",
    text: "Survive and defeat 1 Boss",
    type: "defeat-boss",
    target: 1,
    reward: { coins: 100, balls: 2 },
  },
  {
    id: "dm_play_endless",
    text: "Play 2 runs in Endless mode",
    type: "play-mode",
    target: 2,
    modeFilter: "endless",
    reward: { coins: 35, balls: 1 },
  },
  {
    id: "dm_pipes_40",
    text: "Pass 40 obstacles total",
    type: "pipes",
    target: 40,
    reward: { coins: 80, balls: 1 },
  },
  {
    id: "dm_ability_8",
    text: "Activate Pokémon abilities 8 times",
    type: "use-ability",
    target: 8,
    reward: { coins: 70, balls: 1 },
  },
];
