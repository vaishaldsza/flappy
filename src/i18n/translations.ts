export type LanguageCode = "en" | "hi" | "es" | "ja";

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string; nativeName: string }> = [
  { code: "en", label: "English", nativeName: "English" },
  { code: "hi", label: "Hindi", nativeName: "हिन्दी" },
  { code: "es", label: "Spanish", nativeName: "Español" },
  { code: "ja", label: "Japanese", nativeName: "日本語" },
];

export interface TranslationStrings {
  mainMenu: string;
  continueAdventure: string;
  play: string;
  collection: string;
  shop: string;
  pokedex: string;
  missions: string;
  pass: string;
  rewards: string;
  wallet: string;
  leaderboard: string;
  settings: string;
  language: string;
  languageDesc: string;
  searchPokedex: string;
  clear: string;
  all: string;
  legendary: string;
  mythical: string;
  paradox: string;
  shiny: string;
  normal: string;
  details: string;
  evolutionChain: string;
  status: string;
  playableStats: string;
  flapPower: string;
  weight: string;
  agility: string;
  nationalId: string;
  generation: string;
  region: string;
  ability: string;
  noPokemonMatch: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    mainMenu: "Main Menu",
    continueAdventure: "Continue Adventure",
    play: "Play",
    collection: "Collection",
    shop: "Shop",
    pokedex: "Pokédex",
    missions: "Missions",
    pass: "Pass",
    rewards: "Rewards",
    wallet: "Wallet",
    leaderboard: "Leaderboard",
    settings: "Settings",
    language: "Language",
    languageDesc: "Choose your display language",
    searchPokedex: "Search name, #ID, type, or region...",
    clear: "Clear",
    all: "All",
    legendary: "Legendary",
    mythical: "Mythical",
    paradox: "Paradox",
    shiny: "Shiny",
    normal: "Normal",
    details: "Pokémon Details",
    evolutionChain: "Evolution Chain",
    status: "Status",
    playableStats: "Flight Stats",
    flapPower: "Flap Power",
    weight: "Gravity",
    agility: "Agility",
    nationalId: "National ID",
    generation: "Generation",
    region: "Region",
    ability: "Ability",
    noPokemonMatch: "No Pokémon match the selected filters.",
  },
  hi: {
    mainMenu: "मुख्य मेनू",
    continueAdventure: "यात्रा जारी रखें",
    play: "खेलें",
    collection: "संग्रह",
    shop: "दुकान",
    pokedex: "पोकेडेक्स",
    missions: "मिशन",
    pass: "पास",
    rewards: "इनाम",
    wallet: "वॉलेट",
    leaderboard: "लीडरबोर्ड",
    settings: "सेटिंग्स",
    language: "भाषा",
    languageDesc: "अपनी पसंदीदा भाषा चुनें",
    searchPokedex: "नाम, #ID, प्रकार या क्षेत्र खोजें...",
    clear: "हटाएं",
    all: "सभी",
    legendary: "लेजेंडरी",
    mythical: "मिथिकल",
    paradox: "पैराडॉक्स",
    shiny: "शाइनी",
    normal: "सामान्य",
    details: "पोकेमॉन विवरण",
    evolutionChain: "इवोल्यूशन श्रृंखला",
    status: "स्थिति",
    playableStats: "उड़ान आँकड़े",
    flapPower: "पंख शक्ति",
    weight: "गुरुत्वाकर्षण",
    agility: "फुर्ती",
    nationalId: "नेशनल आईडी",
    generation: "जनरेशन",
    region: "क्षेत्र",
    ability: "क्षमता",
    noPokemonMatch: "चयनित फ़िल्टर से कोई पोकेमॉन नहीं मिला।",
  },
  es: {
    mainMenu: "Menú Principal",
    continueAdventure: "Continuar Aventura",
    play: "Jugar",
    collection: "Colección",
    shop: "Tienda",
    pokedex: "Pokédex",
    missions: "Misiones",
    pass: "Pase",
    rewards: "Premios",
    wallet: "Cartera",
    leaderboard: "Clasificación",
    settings: "Ajustes",
    language: "Idioma",
    languageDesc: "Elige el idioma del juego",
    searchPokedex: "Buscar nombre, #ID, tipo o región...",
    clear: "Limpiar",
    all: "Todos",
    legendary: "Legendario",
    mythical: "Mítico",
    paradox: "Paradoja",
    shiny: "Variocolor",
    normal: "Normal",
    details: "Detalles del Pokémon",
    evolutionChain: "Cadena Evolutiva",
    status: "Estado",
    playableStats: "Estadísticas de Vuelo",
    flapPower: "Fuerza de Vuelo",
    weight: "Gravedad",
    agility: "Agilidad",
    nationalId: "ID Nacional",
    generation: "Generación",
    region: "Región",
    ability: "Habilidad",
    noPokemonMatch: "Ningún Pokémon coincide con los filtros.",
  },
  ja: {
    mainMenu: "メインメニュー",
    continueAdventure: "ぼうけんをつづける",
    play: "プレイ",
    collection: "コレクション",
    shop: "ショップ",
    pokedex: "ポケモン図鑑",
    missions: "ミッション",
    pass: "パス",
    rewards: "報酬",
    wallet: "ウォレット",
    leaderboard: "ランキング",
    settings: "設定",
    language: "言語",
    languageDesc: "表示言語を選択してください",
    searchPokedex: "名前・番号・タイプ・地方で検索...",
    clear: "クリア",
    all: "すべて",
    legendary: "伝説",
    mythical: "幻",
    paradox: "パラドックス",
    shiny: "色違い",
    normal: "通常",
    details: "ポケモン詳細",
    evolutionChain: "進化ライン",
    status: "状態",
    playableStats: "飛行ステータス",
    flapPower: "はばたき",
    weight: "重力",
    agility: "すばやさ",
    nationalId: "全国図鑑",
    generation: "世代",
    region: "地方",
    ability: "とくせい",
    noPokemonMatch: "条件に合うポケモンがいません。",
  },
};

export function getTranslations(lang: LanguageCode | undefined): TranslationStrings {
  return TRANSLATIONS[lang ?? "en"] ?? TRANSLATIONS.en;
}
