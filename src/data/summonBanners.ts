import { POKEDEX_ENTRIES } from "./pokedex";

export interface SummonBannerDef {
  id: string;
  name: string;
  subtitle: string;
  themeColor: string;
  startDateIso: string;
  endDateIso: string;
  ticketCostSingle: number;
  ticketCostTen: number;
  featuredIds: string[];
  poolIds: string[];
}

const allIds = POKEDEX_ENTRIES.map((e) => e.id);
const legendaryIds = POKEDEX_ENTRIES.filter((e) => e.isLegendary || e.isMythical).map((e) => e.id);
const dragonIds = POKEDEX_ENTRIES.filter(
  (e) => e.primaryType === "dragon" || e.secondaryType === "dragon"
).map((e) => e.id);
const specialIds = POKEDEX_ENTRIES.filter(
  (e) => e.isParadox || e.isUltraBeast || e.isMythical || e.rarity === "epic"
).map((e) => e.id);

export const SUMMON_BANNERS: SummonBannerDef[] = [
  {
    id: "sky_adventure",
    name: "Sky Adventure Banner",
    subtitle: "Skies across all 9 regions",
    themeColor: "#0ea5e9",
    startDateIso: "2026-12-01T00:00:00.000Z",
    endDateIso: "2027-02-28T23:59:59.999Z",
    ticketCostSingle: 1,
    ticketCostTen: 10,
    featuredIds: ["pidgeot", "staraptor", "corviknight", "kilowattrel"],
    poolIds: allIds,
  },
  {
    id: "legendary_sky",
    name: "Legendary Sky Banner",
    subtitle: "Guardians of the upper atmosphere",
    themeColor: "#facc15",
    startDateIso: "2026-12-01T00:00:00.000Z",
    endDateIso: "2027-01-31T23:59:59.999Z",
    ticketCostSingle: 1,
    ticketCostTen: 10,
    featuredIds: ["lugia", "ho-oh", "rayquaza", "yveltal"],
    poolIds: Array.from(new Set([...legendaryIds, "pidgeot", "swellow", "altaria", "noivern"])),
  },
  {
    id: "dragon_pokemon",
    name: "Dragon Pokémon Banner",
    subtitle: "Fearsome winged dragons",
    themeColor: "#6366f1",
    startDateIso: "2026-12-01T00:00:00.000Z",
    endDateIso: "2027-02-15T23:59:59.999Z",
    ticketCostSingle: 1,
    ticketCostTen: 10,
    featuredIds: ["dragonite", "salamence", "flygon", "noivern"],
    poolIds: Array.from(
      new Set([...dragonIds, "charizard", "aerodactyl", "talonflame", "kilowattrel"])
    ),
  },
  {
    id: "starter_pokemon",
    name: "Starter Pokémon Banner",
    subtitle: "Classic companions & evolutions",
    themeColor: "#4ade80",
    startDateIso: "2026-12-01T00:00:00.000Z",
    endDateIso: "2027-03-31T23:59:59.999Z",
    ticketCostSingle: 1,
    ticketCostTen: 10,
    featuredIds: ["pikachu", "pidgey", "rowlet", "dartrix"],
    poolIds: [
      "pikachu",
      "pidgey",
      "pidgeotto",
      "pidgeot",
      "rowlet",
      "dartrix",
      "butterfree",
      "taillow",
      "starly",
      "fletchling",
      "rookidee",
      "wattrel",
    ],
  },
  {
    id: "special_event",
    name: "Special Event Banner",
    subtitle: "Paradox, Ultra Beasts & rare fliers",
    themeColor: "#f472b6",
    startDateIso: "2026-12-01T00:00:00.000Z",
    endDateIso: "2027-01-15T23:59:59.999Z",
    ticketCostSingle: 1,
    ticketCostTen: 10,
    featuredIds: ["iron-jugulis", "celesteela", "volcarona", "togekiss"],
    poolIds: Array.from(new Set([...specialIds, "pikachu", "pidgey", "rowlet"])),
  },
];

export const SUMMON_BANNER_BY_ID: Record<string, SummonBannerDef> = Object.fromEntries(
  SUMMON_BANNERS.map((b) => [b.id, b])
);
