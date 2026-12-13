export type HazardId =
  | "wind-gusts"
  | "swaying-vines"
  | "falling-embers"
  | "ocean-current"
  | "low-gravity";

export interface WorldPalette {
  skyTop: number;
  skyMid: number;
  skyBottom: number;
  cloud: number;
  groundTop: number;
  groundBase: number;
  accentHex: string;
}

export interface WorldDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  palette: WorldPalette;
  parallaxLayers: [number, number, number];
  ambientParticles: {
    colorInt: number;
    count: number;
    speedY: number;
  };
  obstacleSkin: {
    primary: number;
    highlight: number;
    stroke: number;
  };
  hazardId: HazardId;
  unlock: {
    bestScore?: number;
    coins?: number;
  };
}

export const WORLDS: WorldDef[] = [
  {
    id: "sky",
    name: "Sky",
    icon: "☁️",
    desc: "High-altitude clouds with periodic wind gusts.",
    palette: {
      skyTop: 0x4ec0ca,
      skyMid: 0x8be0e6,
      skyBottom: 0xc8f2f4,
      cloud: 0xffffff,
      groundTop: 0x73bf2e,
      groundBase: 0xded895,
      accentHex: "#38bdf8",
    },
    parallaxLayers: [0x90e0ef, 0x48cae4, 0x00b4d8],
    ambientParticles: { colorInt: 0xffffff, count: 14, speedY: 12 },
    obstacleSkin: { primary: 0x73bf2e, highlight: 0x9ce659, stroke: 0x2d4c16 },
    hazardId: "wind-gusts",
    unlock: {},
  },
  {
    id: "forest",
    name: "Forest",
    icon: "🌲",
    desc: "Emerald canopy with swaying vines that shift gaps.",
    palette: {
      skyTop: 0x2d6a4f,
      skyMid: 0x52b788,
      skyBottom: 0x95d5b2,
      cloud: 0xd8f3dc,
      groundTop: 0x40916c,
      groundBase: 0x6c584c,
      accentHex: "#34d399",
    },
    parallaxLayers: [0x40916c, 0x2d6a4f, 0x1b4332],
    ambientParticles: { colorInt: 0xb7e4c7, count: 18, speedY: 20 },
    obstacleSkin: { primary: 0x4f772d, highlight: 0x90a955, stroke: 0x132a13 },
    hazardId: "swaying-vines",
    unlock: { bestScore: 5, coins: 150 },
  },
  {
    id: "volcano",
    name: "Volcano",
    icon: "🌋",
    desc: "Molten ash skies with hazardous falling embers.",
    palette: {
      skyTop: 0x370617,
      skyMid: 0x9d0208,
      skyBottom: 0xe85d04,
      cloud: 0x6c757d,
      groundTop: 0x6a040f,
      groundBase: 0x2b2d42,
      accentHex: "#fb923c",
    },
    parallaxLayers: [0x6a040f, 0x370617, 0x1a040a],
    ambientParticles: { colorInt: 0xffba08, count: 22, speedY: 45 },
    obstacleSkin: { primary: 0x6c757d, highlight: 0xf48c06, stroke: 0x212529 },
    hazardId: "falling-embers",
    unlock: { bestScore: 12, coins: 400 },
  },
  {
    id: "ocean",
    name: "Ocean",
    icon: "🌊",
    desc: "Deep sea horizon with vertical ocean currents.",
    palette: {
      skyTop: 0x03045e,
      skyMid: 0x0077b6,
      skyBottom: 0x00b4d8,
      cloud: 0xcaf0f8,
      groundTop: 0x0096c7,
      groundBase: 0xe9c46a,
      accentHex: "#22d3ee",
    },
    parallaxLayers: [0x0096c7, 0x023e8a, 0x03045e],
    ambientParticles: { colorInt: 0x90e0ef, count: 20, speedY: -25 },
    obstacleSkin: { primary: 0x0096c7, highlight: 0x48cae4, stroke: 0x023e8a },
    hazardId: "ocean-current",
    unlock: { bestScore: 20, coins: 700 },
  },
  {
    id: "space",
    name: "Space",
    icon: "🪐",
    desc: "Cosmic nebula with low-gravity distortion zones.",
    palette: {
      skyTop: 0x10002b,
      skyMid: 0x240046,
      skyBottom: 0x3c096c,
      cloud: 0x7b2cbf,
      groundTop: 0x5a189a,
      groundBase: 0x1a1a2e,
      accentHex: "#c084fc",
    },
    parallaxLayers: [0x5a189a, 0x3c096c, 0x240046],
    ambientParticles: { colorInt: 0xe0aaff, count: 24, speedY: 8 },
    obstacleSkin: { primary: 0x7b2cbf, highlight: 0xc77dff, stroke: 0x10002b },
    hazardId: "low-gravity",
    unlock: { bestScore: 30, coins: 1200 },
  },
];

export const WORLDS_BY_ID: Record<string, WorldDef> = Object.fromEntries(
  WORLDS.map((w) => [w.id, w])
);

export function getWorldById(id: string): WorldDef {
  return WORLDS_BY_ID[id] ?? WORLDS[0]!;
}
