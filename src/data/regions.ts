export type RegionId =
  | "kanto"
  | "johto"
  | "hoenn"
  | "sinnoh"
  | "unova"
  | "kalos"
  | "alola"
  | "galar"
  | "paldea";

export interface RegionDef {
  id: RegionId;
  name: string;
  generation: number;
  accentHex: string;
}

export const REGIONS: RegionDef[] = [
  { id: "kanto", name: "Kanto", generation: 1, accentHex: "#ef4444" },
  { id: "johto", name: "Johto", generation: 2, accentHex: "#f59e0b" },
  { id: "hoenn", name: "Hoenn", generation: 3, accentHex: "#10b981" },
  { id: "sinnoh", name: "Sinnoh", generation: 4, accentHex: "#6366f1" },
  { id: "unova", name: "Unova", generation: 5, accentHex: "#64748b" },
  { id: "kalos", name: "Kalos", generation: 6, accentHex: "#3b82f6" },
  { id: "alola", name: "Alola", generation: 7, accentHex: "#f97316" },
  { id: "galar", name: "Galar", generation: 8, accentHex: "#ec4899" },
  { id: "paldea", name: "Paldea", generation: 9, accentHex: "#a855f7" },
];

export const REGIONS_BY_ID: Record<RegionId, RegionDef> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r])
) as Record<RegionId, RegionDef>;
