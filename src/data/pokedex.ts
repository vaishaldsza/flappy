import {
  FlightClassification,
  PokedexEntry,
  PokemonElementType,
} from "./pokemonCategories";
import { RARITIES, RarityId } from "./rarity";
import { RegionId } from "./regions";

interface RawPokedexTuple {
  n: number;
  id: string;
  name: string;
  r: RegionId;
  g: number;
  t1: PokemonElementType;
  t2?: PokemonElementType;
  fc?: FlightClassification;
  rar?: RarityId;
  leg?: boolean;
  myth?: boolean;
  para?: boolean;
  ub?: boolean;
  evo: string[];
  desc: string;
  play?: string;
  unlock?: string;
}

function artworkUrl(nationalId: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${nationalId}.png`;
}

function makeEntry(x: RawPokedexTuple): PokedexEntry {
  const isFlying = x.t1 === "flying" || x.t2 === "flying";
  const fc: FlightClassification = x.fc ?? (isFlying ? "flying-type" : "non-flying-flier");
  const rar: RarityId = x.rar ?? (x.leg || x.myth ? "legendary" : x.para || x.ub ? "epic" : "common");
  return {
    nationalId: x.n,
    id: x.id,
    name: x.name,
    region: x.r,
    generation: x.g,
    primaryType: x.t1,
    secondaryType: x.t2,
    flightClass: fc,
    rarity: rar,
    isLegendary: Boolean(x.leg),
    isMythical: Boolean(x.myth),
    isParadox: Boolean(x.para),
    isRegionalForm: false,
    isUltraBeast: Boolean(x.ub),
    evolutionChain: x.evo,
    description: x.desc,
    artworkUrl: artworkUrl(x.n),
    playableId: x.play ?? x.id,
    unlockCondition: x.unlock ?? `Shop: ${RARITIES[rar].unlockCost} Coins`,
  };
}

const RAW_ENTRIES: RawPokedexTuple[] = [
  // ================= KANTO (Gen 1) =================
  { n: 6, id: "charizard", name: "Charizard", r: "kanto", g: 1, t1: "fire", t2: "flying", rar: "epic", evo: ["Charmander", "Charmeleon", "Charizard"], desc: "Spits fire hot enough to melt boulders and flies at extreme altitudes.", play: "charizard", unlock: "Shop: 1500 Coins" },
  { n: 12, id: "butterfree", name: "Butterfree", r: "kanto", g: 1, t1: "bug", t2: "flying", evo: ["Caterpie", "Metapod", "Butterfree"], desc: "Its wings are covered in toxic dust that repels water in flight.", play: "butterfree", unlock: "Shop: 250 Coins" },
  { n: 16, id: "pidgey", name: "Pidgey", r: "kanto", g: 1, t1: "normal", t2: "flying", evo: ["Pidgey", "Pidgeotto", "Pidgeot"], desc: "A docile bird Pokémon with an unerring sense of direction.", play: "pidgey", unlock: "Starter or Shop" },
  { n: 17, id: "pidgeotto", name: "Pidgeotto", r: "kanto", g: 1, t1: "normal", t2: "flying", evo: ["Pidgey", "Pidgeotto", "Pidgeot"], desc: "Patrols a wide territory from high in the sky." },
  { n: 18, id: "pidgeot", name: "Pidgeot", r: "kanto", g: 1, t1: "normal", t2: "flying", rar: "rare", evo: ["Pidgey", "Pidgeotto", "Pidgeot"], desc: "Flaps its glossy wings at Mach 2 to whip up blinding gusts.", play: "pidgeot", unlock: "Shop: 500 Coins" },
  { n: 21, id: "spearow", name: "Spearow", r: "kanto", g: 1, t1: "normal", t2: "flying", evo: ["Spearow", "Fearow"], desc: "Flaps its short wings furiously to dart through tall grass." },
  { n: 22, id: "fearow", name: "Fearow", r: "kanto", g: 1, t1: "normal", t2: "flying", rar: "rare", evo: ["Spearow", "Fearow"], desc: "Capable of soaring effortlessly for an entire day without landing." },
  { n: 25, id: "pikachu", name: "Pikachu", r: "kanto", g: 1, t1: "electric", fc: "grounded-playable", rar: "common", evo: ["Pichu", "Pikachu", "Raichu"], desc: "Stores electricity in its cheeks; rides sky currents as a starter partner.", play: "pikachu", unlock: "Starter (Free)" },
  { n: 41, id: "zubat", name: "Zubat", r: "kanto", g: 1, t1: "poison", t2: "flying", evo: ["Zubat", "Golbat", "Crobat"], desc: "Navigates dark caves using ultrasonic echolocation." },
  { n: 42, id: "golbat", name: "Golbat", r: "kanto", g: 1, t1: "poison", t2: "flying", evo: ["Zubat", "Golbat", "Crobat"], desc: "Glides silently through the night sky in search of prey." },
  { n: 83, id: "farfetchd", name: "Farfetch'd", r: "kanto", g: 1, t1: "normal", t2: "flying", rar: "rare", evo: ["Farfetch'd"], desc: "Always carries a crisp stalk of leek while flying." },
  { n: 84, id: "doduo", name: "Doduo", r: "kanto", g: 1, t1: "normal", t2: "flying", evo: ["Doduo", "Dodrio"], desc: "Its two heads share brains to race across plains at 60 mph." },
  { n: 85, id: "dodrio", name: "Dodrio", r: "kanto", g: 1, t1: "normal", t2: "flying", rar: "rare", evo: ["Doduo", "Dodrio"], desc: "Three heads represent joy, sadness, and anger." },
  { n: 94, id: "gengar", name: "Gengar", r: "kanto", g: 1, t1: "ghost", t2: "poison", fc: "levitator", rar: "epic", evo: ["Gastly", "Haunter", "Gengar"], desc: "Lurks in shadows and phases through solid obstacles in midair.", play: "gengar", unlock: "Shop: 1500 Coins" },
  { n: 123, id: "scyther", name: "Scyther", r: "kanto", g: 1, t1: "bug", t2: "flying", rar: "rare", evo: ["Scyther", "Scizor / Kleavor"], desc: "Moves so fast its twin scythes blur like streaks of light." },
  { n: 130, id: "gyarados", name: "Gyarados", r: "kanto", g: 1, t1: "water", t2: "flying", rar: "epic", evo: ["Magikarp", "Gyarados"], desc: "Once enraged, this ferocious sea dragon rampages through storms." },
  { n: 142, id: "aerodactyl", name: "Aerodactyl", r: "kanto", g: 1, t1: "rock", t2: "flying", rar: "epic", evo: ["Aerodactyl"], desc: "An ancient predator restored from amber that ruled prehistoric skies." },
  { n: 144, id: "articuno", name: "Articuno", r: "kanto", g: 1, t1: "ice", t2: "flying", leg: true, evo: ["Articuno"], desc: "A legendary bird Pokémon that chills moisture in the air to make snow.", play: "articuno", unlock: "Shop: 3500 Coins" },
  { n: 145, id: "zapdos", name: "Zapdos", r: "kanto", g: 1, t1: "electric", t2: "flying", leg: true, evo: ["Zapdos"], desc: "A legendary bird Pokémon said to appear from dark thunderclouds.", play: "zapdos", unlock: "Shop: 3500 Coins" },
  { n: 146, id: "moltres", name: "Moltres", r: "kanto", g: 1, t1: "fire", t2: "flying", leg: true, evo: ["Moltres"], desc: "Scatters glowing embers with every beat of its flaming wings.", play: "moltres", unlock: "Shop: 3500 Coins" },
  { n: 149, id: "dragonite", name: "Dragonite", r: "kanto", g: 1, t1: "dragon", t2: "flying", rar: "rare", evo: ["Dratini", "Dragonair", "Dragonite"], desc: "Circles the globe in just 16 hours despite its bulky build.", play: "dragonite", unlock: "Shop: 500 Coins" },
  { n: 150, id: "mewtwo", name: "Mewtwo", r: "kanto", g: 1, t1: "psychic", fc: "levitator", leg: true, evo: ["Mewtwo"], desc: "Levitates effortlessly with immense psychic power." },
  { n: 151, id: "mew", name: "Mew", r: "kanto", g: 1, t1: "psychic", fc: "levitator", myth: true, evo: ["Mew"], desc: "A mythical Pokémon said to contain the genetic code of all Pokémon." },

  // ================= JOHTO (Gen 2) =================
  { n: 163, id: "hoothoot", name: "Hoothoot", r: "johto", g: 2, t1: "normal", t2: "flying", evo: ["Hoothoot", "Noctowl"], desc: "Keeps perfect rhythm by tilting its head with an internal clock." },
  { n: 164, id: "noctowl", name: "Noctowl", r: "johto", g: 2, t1: "normal", t2: "flying", rar: "rare", evo: ["Hoothoot", "Noctowl"], desc: "Flies silently through pitch-black nights with keen eyesight." },
  { n: 165, id: "ledyba", name: "Ledyba", r: "johto", g: 2, t1: "bug", t2: "flying", evo: ["Ledyba", "Ledian"], desc: "Timid insect Pokémon that gathers in swarms when cold." },
  { n: 166, id: "ledian", name: "Ledian", r: "johto", g: 2, t1: "bug", t2: "flying", evo: ["Ledyba", "Ledian"], desc: "Soars under starry skies, scattering glowing dust." },
  { n: 169, id: "crobat", name: "Crobat", r: "johto", g: 2, t1: "poison", t2: "flying", rar: "epic", evo: ["Zubat", "Golbat", "Crobat"], desc: "Four wings let it fly faster and more silently than ever." },
  { n: 176, id: "togetic", name: "Togetic", r: "johto", g: 2, t1: "fairy", t2: "flying", rar: "rare", evo: ["Togepi", "Togetic", "Togekiss"], desc: "Floats in midair even without flapping its wings." },
  { n: 177, id: "natu", name: "Natu", r: "johto", g: 2, t1: "psychic", t2: "flying", evo: ["Natu", "Xatu"], desc: "Hops along branches to peck at cactus shoots." },
  { n: 178, id: "xatu", name: "Xatu", r: "johto", g: 2, t1: "psychic", t2: "flying", rar: "rare", evo: ["Natu", "Xatu"], desc: "Stands motionless while gazing into both the past and the future." },
  { n: 187, id: "hoppip", name: "Hoppip", r: "johto", g: 2, t1: "grass", t2: "flying", evo: ["Hoppip", "Skiploom", "Jumpluff"], desc: "Light enough to drift away on the slightest breeze." },
  { n: 188, id: "skiploom", name: "Skiploom", r: "johto", g: 2, t1: "grass", t2: "flying", evo: ["Hoppip", "Skiploom", "Jumpluff"], desc: "Its head flower blooms wider as the weather warms." },
  { n: 189, id: "jumpluff", name: "Jumpluff", r: "johto", g: 2, t1: "grass", t2: "flying", rar: "rare", evo: ["Hoppip", "Skiploom", "Jumpluff"], desc: "Rides seasonal winds across oceans while scattering cotton spores." },
  { n: 193, id: "yanma", name: "Yanma", r: "johto", g: 2, t1: "bug", t2: "flying", evo: ["Yanma", "Yanmega"], desc: "Hovers in place by beating its wings at high speed." },
  { n: 198, id: "murkrow", name: "Murkrow", r: "johto", g: 2, t1: "dark", t2: "flying", evo: ["Murkrow", "Honchkrow"], desc: "Collects shiny objects under the cover of twilight." },
  { n: 207, id: "gligar", name: "Gligar", r: "johto", g: 2, t1: "ground", t2: "flying", evo: ["Gligar", "Gliscor"], desc: "Glides silently down from steep cliffs using its membrane." },
  { n: 225, id: "delibird", name: "Delibird", r: "johto", g: 2, t1: "ice", t2: "flying", evo: ["Delibird"], desc: "Carries food in its hollow tail to share with lost travelers." },
  { n: 226, id: "mantine", name: "Mantine", r: "johto", g: 2, t1: "water", t2: "flying", rar: "rare", evo: ["Mantyke", "Mantine"], desc: "Leaps gracefully over ocean waves like a glider." },
  { n: 227, id: "skarmory", name: "Skarmory", r: "johto", g: 2, t1: "steel", t2: "flying", rar: "epic", evo: ["Skarmory"], desc: "Armored in hollow steel, it flies at speeds over 180 mph." },
  { n: 249, id: "lugia", name: "Lugia", r: "johto", g: 2, t1: "psychic", t2: "flying", leg: true, evo: ["Lugia"], desc: "Guardian of the seas; a single flap of its wings can level cliffs.", play: "lugia", unlock: "Shop: 3500 Coins" },
  { n: 250, id: "ho-oh", name: "Ho-Oh", r: "johto", g: 2, t1: "fire", t2: "flying", leg: true, evo: ["Ho-Oh"], desc: "Flies continuously around the world leaving a rainbow trail.", play: "ho-oh", unlock: "Shop: 3500 Coins" },

  // ================= HOENN (Gen 3) =================
  { n: 267, id: "beautifly", name: "Beautifly", r: "hoenn", g: 3, t1: "bug", t2: "flying", evo: ["Wurmple", "Silcoon", "Beautifly"], desc: "Flutters over flowerbeds sipping sweet nectar." },
  { n: 276, id: "taillow", name: "Taillow", r: "hoenn", g: 3, t1: "normal", t2: "flying", evo: ["Taillow", "Swellow"], desc: "Courageously challenges even large foes in flight." },
  { n: 277, id: "swellow", name: "Swellow", r: "hoenn", g: 3, t1: "normal", t2: "flying", rar: "rare", evo: ["Taillow", "Swellow"], desc: "Dives cleanly from high altitude to snatch prey." },
  { n: 278, id: "wingull", name: "Wingull", r: "hoenn", g: 3, t1: "water", t2: "flying", evo: ["Wingull", "Pelipper"], desc: "Rides ocean updrafts without flapping its long wings." },
  { n: 279, id: "pelipper", name: "Pelipper", r: "hoenn", g: 3, t1: "water", t2: "flying", rar: "rare", evo: ["Wingull", "Pelipper"], desc: "Skims sea waves and scoops fish into its massive bill." },
  { n: 284, id: "masquerain", name: "Masquerain", r: "hoenn", g: 3, t1: "bug", t2: "flying", evo: ["Surskit", "Masquerain"], desc: "Four wings enable agile flight in any direction." },
  { n: 291, id: "ninjask", name: "Ninjask", r: "hoenn", g: 3, t1: "bug", t2: "flying", rar: "rare", evo: ["Nincada", "Ninjask"], desc: "Flies so fast it appears nearly invisible." },
  { n: 330, id: "flygon", name: "Flygon", r: "hoenn", g: 3, t1: "ground", t2: "dragon", fc: "non-flying-flier", rar: "epic", evo: ["Trapinch", "Vibrava", "Flygon"], desc: "Known as the Desert Spirit; its wings whip up sandstorms." },
  { n: 333, id: "swablu", name: "Swablu", r: "hoenn", g: 3, t1: "normal", t2: "flying", evo: ["Swablu", "Altaria"], desc: "Grooms its cotton-like wings until they are spotless." },
  { n: 334, id: "altaria", name: "Altaria", r: "hoenn", g: 3, t1: "dragon", t2: "flying", rar: "rare", evo: ["Swablu", "Altaria"], desc: "Hums a soothing soprano melody while soaring through clouds." },
  { n: 357, id: "tropius", name: "Tropius", r: "hoenn", g: 3, t1: "grass", t2: "flying", rar: "rare", evo: ["Tropius"], desc: "Flaps broad leafy wings to carry children through tropical skies." },
  { n: 373, id: "salamence", name: "Salamence", r: "hoenn", g: 3, t1: "dragon", t2: "flying", rar: "epic", evo: ["Bagon", "Shelgon", "Salamence"], desc: "Having finally grown wings, it soars across the sky in triumph." },
  { n: 380, id: "latias", name: "Latias", r: "hoenn", g: 3, t1: "dragon", t2: "psychic", fc: "non-flying-flier", leg: true, evo: ["Latias"], desc: "Refracts light with its down to become invisible in flight." },
  { n: 381, id: "latios", name: "Latios", r: "hoenn", g: 3, t1: "dragon", t2: "psychic", fc: "non-flying-flier", leg: true, evo: ["Latios"], desc: "Folds its forelegs back to outpace jet planes." },
  { n: 384, id: "rayquaza", name: "Rayquaza", r: "hoenn", g: 3, t1: "dragon", t2: "flying", leg: true, rar: "legendary", evo: ["Rayquaza"], desc: "Lives in the ozone layer and descends to quell storms.", play: "rayquaza", unlock: "Shop: 5000 Coins" },

  // ================= SINNOH (Gen 4) =================
  { n: 396, id: "starly", name: "Starly", r: "sinnoh", g: 4, t1: "normal", t2: "flying", evo: ["Starly", "Staravia", "Staraptor"], desc: "Travels in large flocks that fill forests with chirping." },
  { n: 397, id: "staravia", name: "Staravia", r: "sinnoh", g: 4, t1: "normal", t2: "flying", evo: ["Starly", "Staravia", "Staraptor"], desc: "Recognizes its own weakness and flies in tight formation." },
  { n: 398, id: "staraptor", name: "Staraptor", r: "sinnoh", g: 4, t1: "normal", t2: "flying", rar: "rare", evo: ["Starly", "Staravia", "Staraptor"], desc: "Its powerful wing muscles let it carry heavy prey effortlessly.", play: "staraptor", unlock: "Shop: 500 Coins" },
  { n: 414, id: "mothim", name: "Mothim", r: "sinnoh", g: 4, t1: "bug", t2: "flying", evo: ["Burmy", "Mothim"], desc: "Flits from flower to flower gathering nectar at night." },
  { n: 415, id: "combee", name: "Combee", r: "sinnoh", g: 4, t1: "bug", t2: "flying", evo: ["Combee", "Vespiquen"], desc: "Three honeybee heads work together to collect pollen." },
  { n: 416, id: "vespiquen", name: "Vespiquen", r: "sinnoh", g: 4, t1: "bug", t2: "flying", rar: "rare", evo: ["Combee", "Vespiquen"], desc: "Commands its colony with pheromones from midair." },
  { n: 425, id: "drifloon", name: "Drifloon", r: "sinnoh", g: 4, t1: "ghost", t2: "flying", evo: ["Drifloon", "Drifblim"], desc: "Drifts lazily on winds like a wandering balloon." },
  { n: 426, id: "drifblim", name: "Drifblim", r: "sinnoh", g: 4, t1: "ghost", t2: "flying", rar: "rare", evo: ["Drifloon", "Drifblim"], desc: "Floats silently through twilight skies carried by gusts." },
  { n: 430, id: "honchkrow", name: "Honchkrow", r: "sinnoh", g: 4, t1: "dark", t2: "flying", rar: "epic", evo: ["Murkrow", "Honchkrow"], desc: "Summons a flock of Murkrow with a single deep cry." },
  { n: 441, id: "chatot", name: "Chatot", r: "sinnoh", g: 4, t1: "normal", t2: "flying", evo: ["Chatot"], desc: "Mimics human speech and keeps tempo with its metronome tail." },
  { n: 458, id: "mantyke", name: "Mantyke", r: "sinnoh", g: 4, t1: "water", t2: "flying", evo: ["Mantyke", "Mantine"], desc: "Skims sunlit waves alongside schools of Remoraid." },
  { n: 468, id: "togekiss", name: "Togekiss", r: "sinnoh", g: 4, t1: "fairy", t2: "flying", rar: "epic", evo: ["Togepi", "Togetic", "Togekiss"], desc: "Visits peaceful regions to share blessings from the sky.", play: "togekiss", unlock: "Shop: 1500 Coins" },
  { n: 469, id: "yanmega", name: "Yanmega", r: "sinnoh", g: 4, t1: "bug", t2: "flying", rar: "epic", evo: ["Yanma", "Yanmega"], desc: "Generates shockwaves just by flapping its massive wings." },
  { n: 472, id: "gliscor", name: "Gliscor", r: "sinnoh", g: 4, t1: "ground", t2: "flying", rar: "epic", evo: ["Gligar", "Gliscor"], desc: "Circles the world on faint breezes without a single wingbeat." },

  // ================= UNOVA (Gen 5) =================
  { n: 519, id: "pidove", name: "Pidove", r: "unova", g: 5, t1: "normal", t2: "flying", evo: ["Pidove", "Tranquill", "Unfezant"], desc: "Commonly seen roosting in bustling city parks." },
  { n: 520, id: "tranquill", name: "Tranquill", r: "unova", g: 5, t1: "normal", t2: "flying", evo: ["Pidove", "Tranquill", "Unfezant"], desc: "No matter how far it flies, it always finds its Trainer." },
  { n: 521, id: "unfezant", name: "Unfezant", r: "unova", g: 5, t1: "normal", t2: "flying", rar: "rare", evo: ["Pidove", "Tranquill", "Unfezant"], desc: "Flies with remarkable speed and aerial grace." },
  { n: 527, id: "woobat", name: "Woobat", r: "unova", g: 5, t1: "psychic", t2: "flying", evo: ["Woobat", "Swoobat"], desc: "Leaves heart-shaped marks when it clings to cave walls." },
  { n: 528, id: "swoobat", name: "Swoobat", r: "unova", g: 5, t1: "psychic", t2: "flying", rar: "rare", evo: ["Woobat", "Swoobat"], desc: "Emits ultrasonic waves strong enough to shatter concrete." },
  { n: 561, id: "sigilyph", name: "Sigilyph", r: "unova", g: 5, t1: "psychic", t2: "flying", rar: "rare", evo: ["Sigilyph"], desc: "Guards ancient cities along the exact same flight path." },
  { n: 566, id: "archen", name: "Archen", r: "unova", g: 5, t1: "rock", t2: "flying", evo: ["Archen", "Archeops"], desc: "An ancestor of bird Pokémon that glided between treetops." },
  { n: 567, id: "archeops", name: "Archeops", r: "unova", g: 5, t1: "rock", t2: "flying", rar: "epic", evo: ["Archen", "Archeops"], desc: "Needs a running start on land before taking off into the sky." },
  { n: 580, id: "ducklett", name: "Ducklett", r: "unova", g: 5, t1: "water", t2: "flying", evo: ["Ducklett", "Swanna"], desc: "Better at diving than flying, but glides over lakes." },
  { n: 581, id: "swanna", name: "Swanna", r: "unova", g: 5, t1: "water", t2: "flying", rar: "rare", evo: ["Ducklett", "Swanna"], desc: "Takes flight at dawn in graceful formations." },
  { n: 587, id: "emolga", name: "Emolga", r: "unova", g: 5, t1: "electric", t2: "flying", rar: "rare", evo: ["Emolga"], desc: "Glides from tree to tree discharging electric sparks." },
  { n: 627, id: "rufflet", name: "Rufflet", r: "unova", g: 5, t1: "normal", t2: "flying", evo: ["Rufflet", "Braviary"], desc: "Fearlessly challenges strong opponents to grow." },
  { n: 628, id: "braviary", name: "Braviary", r: "unova", g: 5, t1: "normal", t2: "flying", rar: "epic", evo: ["Rufflet", "Braviary"], desc: "Gallant soldier of the sky that never backs down.", play: "braviary", unlock: "Shop: 1500 Coins" },
  { n: 629, id: "vullaby", name: "Vullaby", r: "unova", g: 5, t1: "dark", t2: "flying", evo: ["Vullaby", "Mandibuzz"], desc: "Its tiny wings are still growing as it hops across crags." },
  { n: 630, id: "mandibuzz", name: "Mandibuzz", r: "unova", g: 5, t1: "dark", t2: "flying", rar: "rare", evo: ["Vullaby", "Mandibuzz"], desc: "Circles high in the sky watching for weakened prey." },
  { n: 635, id: "hydreigon", name: "Hydreigon", r: "unova", g: 5, t1: "dark", t2: "dragon", fc: "non-flying-flier", rar: "epic", evo: ["Deino", "Zweilous", "Hydreigon"], desc: "Patrols the skies on six wings, attacking anything that moves." },
  { n: 637, id: "volcarona", name: "Volcarona", r: "unova", g: 5, t1: "bug", t2: "fire", fc: "non-flying-flier", rar: "epic", evo: ["Larvesta", "Volcarona"], desc: "Scatters burning scales from its six fiery wings like a sun.", play: "volcarona", unlock: "Shop: 1500 Coins" },
  { n: 641, id: "tornadus", name: "Tornadus", r: "unova", g: 5, t1: "flying", leg: true, evo: ["Tornadus"], desc: "Expels fierce gales from its tail, racing at 200 mph." },
  { n: 642, id: "thundurus", name: "Thundurus", r: "unova", g: 5, t1: "electric", t2: "flying", leg: true, evo: ["Thundurus"], desc: "Flies across Unova firing lightning bolts from its tail." },
  { n: 645, id: "landorus", name: "Landorus", r: "unova", g: 5, t1: "ground", t2: "flying", leg: true, evo: ["Landorus"], desc: "Nurtures fertile soil wherever it descends from the clouds." },

  // ================= KALOS (Gen 6) =================
  { n: 661, id: "fletchling", name: "Fletchling", r: "kalos", g: 6, t1: "normal", t2: "flying", evo: ["Fletchling", "Fletchinder", "Talonflame"], desc: "Communicates with fellows using cheerful chirps." },
  { n: 662, id: "fletchinder", name: "Fletchinder", r: "kalos", g: 6, t1: "fire", t2: "flying", evo: ["Fletchling", "Fletchinder", "Talonflame"], desc: "Heats its flame sac to accelerate to blistering speeds." },
  { n: 663, id: "talonflame", name: "Talonflame", r: "kalos", g: 6, t1: "fire", t2: "flying", rar: "epic", evo: ["Fletchling", "Fletchinder", "Talonflame"], desc: "Dives at over 300 mph, showering embers from its wings.", play: "talonflame", unlock: "Shop: 1500 Coins" },
  { n: 666, id: "vivillon", name: "Vivillon", r: "kalos", g: 6, t1: "bug", t2: "flying", evo: ["Scatterbug", "Spewpa", "Vivillon"], desc: "Its wing patterns vary depending on the climate of its home." },
  { n: 701, id: "hawlucha", name: "Hawlucha", r: "kalos", g: 6, t1: "fighting", t2: "flying", rar: "rare", evo: ["Hawlucha"], desc: "Gracefully glides into acrobatic aerial finishing moves." },
  { n: 714, id: "noibat", name: "Noibat", r: "kalos", g: 6, t1: "flying", t2: "dragon", evo: ["Noibat", "Noivern"], desc: "Uses 200,000-Hz ultrasonic waves to locate ripe fruit." },
  { n: 715, id: "noivern", name: "Noivern", r: "kalos", g: 6, t1: "flying", t2: "dragon", rar: "epic", evo: ["Noibat", "Noivern"], desc: "Cruises moonless skies emitting boulder-shattering sonic waves.", play: "noivern", unlock: "Shop: 1500 Coins" },
  { n: 717, id: "yveltal", name: "Yveltal", r: "kalos", g: 6, t1: "dark", t2: "flying", leg: true, evo: ["Yveltal"], desc: "Spreads its crimson wings wide when absorbing life energy.", play: "yveltal", unlock: "Shop: 3500 Coins" },

  // ================= ALOLA (Gen 7) =================
  { n: 722, id: "rowlet", name: "Rowlet", r: "alola", g: 7, t1: "grass", t2: "flying", evo: ["Rowlet", "Dartrix", "Decidueye"], desc: "Silently glides down on unsuspecting foes without a sound.", play: "rowlet", unlock: "Starter or Shop" },
  { n: 723, id: "dartrix", name: "Dartrix", r: "alola", g: 7, t1: "grass", t2: "flying", rar: "rare", evo: ["Rowlet", "Dartrix", "Decidueye"], desc: "Throws razor-sharp quill feathers with pinpoint precision." },
  { n: 731, id: "pikipek", name: "Pikipek", r: "alola", g: 7, t1: "normal", t2: "flying", evo: ["Pikipek", "Trumbeak", "Toucannon"], desc: "Pecks at trees 16 times per second to carve nests." },
  { n: 732, id: "trumbeak", name: "Trumbeak", r: "alola", g: 7, t1: "normal", t2: "flying", evo: ["Pikipek", "Trumbeak", "Toucannon"], desc: "Fires berry seeds from its beak like rapid-fire pellets." },
  { n: 733, id: "toucannon", name: "Toucannon", r: "alola", g: 7, t1: "normal", t2: "flying", rar: "rare", evo: ["Pikipek", "Trumbeak", "Toucannon"], desc: "Superheats its beak over 212°F before launching strikes." },
  { n: 741, id: "oricorio", name: "Oricorio", r: "alola", g: 7, t1: "fire", t2: "flying", rar: "rare", evo: ["Oricorio"], desc: "Changes form and type by sipping nectar from Alolan flowers." },
  { n: 774, id: "minior", name: "Minior", r: "alola", g: 7, t1: "rock", t2: "flying", rar: "rare", evo: ["Minior"], desc: "Formed in the stratosphere; sheds its rocky shell when lightened." },
  { n: 797, id: "celesteela", name: "Celesteela", r: "alola", g: 7, t1: "steel", t2: "flying", ub: true, evo: ["Celesteela"], desc: "An Ultra Beast that blasts rocket-like gas from its twin arms." },

  // ================= GALAR (Gen 8) =================
  { n: 821, id: "rookidee", name: "Rookidee", r: "galar", g: 8, t1: "flying", evo: ["Rookidee", "Corvisquire", "Corviknight"], desc: "Small but fearless bird that darts nimbly around larger foes." },
  { n: 822, id: "corvisquire", name: "Corvisquire", r: "galar", g: 8, t1: "flying", evo: ["Rookidee", "Corvisquire", "Corviknight"], desc: "Cleverly uses stones and ropes as tools while airborne." },
  { n: 823, id: "corviknight", name: "Corviknight", r: "galar", g: 8, t1: "flying", t2: "steel", rar: "epic", evo: ["Rookidee", "Corvisquire", "Corviknight"], desc: "Rules Galar skies as an armored Flying Taxi partner.", play: "corviknight", unlock: "Shop: 1500 Coins" },
  { n: 845, id: "cramorant", name: "Cramorant", r: "galar", g: 8, t1: "flying", t2: "water", rar: "rare", evo: ["Cramorant"], desc: "Dives into waves to gulp down fish—and occasionally Pikachu." },
  { n: 905, id: "enamorus", name: "Enamorus", r: "galar", g: 8, t1: "fairy", t2: "flying", leg: true, evo: ["Enamorus"], desc: "Flies over the sea bringing the arrival of spring." },

  // ================= PALDEA (Gen 9) =================
  { n: 931, id: "squawkabilly", name: "Squawkabilly", r: "paldea", g: 9, t1: "normal", t2: "flying", evo: ["Squawkabilly"], desc: "Forms noisy flocks in Paldean cities differentiated by plumage." },
  { n: 940, id: "wattrel", name: "Wattrel", r: "paldea", g: 9, t1: "electric", t2: "flying", evo: ["Wattrel", "Kilowattrel"], desc: "Charges static electricity in its wing bones as it rides sea winds." },
  { n: 941, id: "kilowattrel", name: "Kilowattrel", r: "paldea", g: 9, t1: "electric", t2: "flying", rar: "rare", evo: ["Wattrel", "Kilowattrel"], desc: "Inflates its throat sac to amplify electricity and ride jet streams.", play: "kilowattrel", unlock: "Shop: 500 Coins" },
  { n: 962, id: "bombirdier", name: "Bombirdier", r: "paldea", g: 9, t1: "flying", t2: "dark", rar: "rare", evo: ["Bombirdier"], desc: "Carries rocks in its chest apron to drop from high above." },
  { n: 973, id: "flamigo", name: "Flamigo", r: "paldea", g: 9, t1: "flying", t2: "fighting", rar: "rare", evo: ["Flamigo"], desc: "Ties its neck into a knot so belly energy won't leak out." },
  { n: 993, id: "iron-jugulis", name: "Iron Jugulis", r: "paldea", g: 9, t1: "dark", t2: "flying", para: true, evo: ["Iron Jugulis"], desc: "A Paradox Pokémon resembling a mechanical Hydreigon.", play: "iron-jugulis", unlock: "Shop: 1500 Coins" },
];

export const POKEDEX_ENTRIES: PokedexEntry[] = RAW_ENTRIES.map(makeEntry).sort(
  (a, b) => a.nationalId - b.nationalId
);
