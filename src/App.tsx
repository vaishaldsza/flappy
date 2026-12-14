import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { StoryIntroFlow } from "./components/intro/StoryIntroFlow";
import { ScreenId, } from "./components/TopBar";
import { AbilitySnapshot } from "./game/abilities/AbilityController";
import { BossStateSnapshot } from "./game/boss/BossController";
import { EventBus, GameOverPayload, HudUpdatePayload } from "./game/bridge/EventBus";
import { GameState } from "./game/config";
import { applyPhaserScaleMode, createPhaserGame } from "./game/createPhaserGame";
import { GameHudOverlay } from "./screens/GameHudOverlay";
import { MainMenuScreen } from "./screens/MainMenuScreen";
import { ModeSelectScreen } from "./screens/ModeSelectScreen";
import { PokemonSelectScreen } from "./screens/PokemonSelectScreen";
import { WorldSelectScreen } from "./screens/WorldSelectScreen";
import { authService } from "./services/AuthService";
import { useGameStore } from "./state/GameStore";
import {
  computeContainerStyle,
  exitGameFullscreen,
  requestGameFullscreen,
  useViewportInfo,
} from "./utils/display";

// Code-split secondary screens & modals to keep initial JS bundle small
const ShopScreen = lazy(() =>
  import("./screens/ShopScreen").then((m) => ({ default: m.ShopScreen }))
);
const PokedexScreen = lazy(() =>
  import("./screens/PokedexScreen").then((m) => ({ default: m.PokedexScreen }))
);
const MissionsScreen = lazy(() =>
  import("./screens/MissionsScreen").then((m) => ({ default: m.MissionsScreen }))
);
const PassScreen = lazy(() =>
  import("./screens/PassScreen").then((m) => ({ default: m.PassScreen }))
);
const WalletScreen = lazy(() =>
  import("./screens/WalletScreen").then((m) => ({ default: m.WalletScreen }))
);
const BoostersScreen = lazy(() =>
  import("./screens/BoostersScreen").then((m) => ({ default: m.BoostersScreen }))
);
const SummonScreen = lazy(() =>
  import("./screens/SummonScreen").then((m) => ({ default: m.SummonScreen }))
);
const CaptureEncounterScreen = lazy(() =>
  import("./screens/CaptureEncounterScreen").then((m) => ({ default: m.CaptureEncounterScreen }))
);
const InventoryScreen = lazy(() =>
  import("./screens/InventoryScreen").then((m) => ({ default: m.InventoryScreen }))
);
const LeaderboardScreen = lazy(() =>
  import("./screens/LeaderboardScreen").then((m) => ({ default: m.LeaderboardScreen }))
);
const SettingsScreen = lazy(() =>
  import("./screens/SettingsScreen").then((m) => ({ default: m.SettingsScreen }))
);
const ResultsScreen = lazy(() =>
  import("./screens/ResultsScreen").then((m) => ({ default: m.ResultsScreen }))
);
const AuthModal = lazy(() =>
  import("./components/AuthModal").then((m) => ({ default: m.AuthModal }))
);
const MigrationModal = lazy(() =>
  import("./components/MigrationModal").then((m) => ({ default: m.MigrationModal }))
);

export function App() {
  const {
    state,
    authUser,
    leaderboardService,
    pendingMigration,
    resolveMigration,
    setProfileName,
    completeIntro,
    handleSignedOut,
    applyRunRewards,
    recordDailyEvent,
    setMuted,
  } = useGameStore();
  const phaserRootRef = useRef<HTMLDivElement | null>(null);
  const gameContainerRef = useRef<HTMLDivElement | null>(null);
  const phaserGameRef = useRef<ReturnType<typeof createPhaserGame> | null>(null);
  const viewport = useViewportInfo();
  const containerStyle = computeContainerStyle(state.settings.display, viewport);

  const [screen, setScreen] = useState<ScreenId>(() =>
    state.trainerIntro.introCompleted ? "main_menu" : "story_intro"
  );
  const [isReplayingIntro, setIsReplayingIntro] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [gameState, setGameState] = useState<GameState>("mode_select");
  const [banner, setBanner] = useState<string | null>(null);
  const [bossState, setBossState] = useState<BossStateSnapshot | null>(null);
  const [hazardWarning, setHazardWarning] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{
    payload: GameOverPayload;
    bestScore: number;
    isNewBest: boolean;
  } | null>(null);

  const [abilityState, setAbilityState] = useState<AbilitySnapshot>({
    id: "thunder-shield",
    state: "ready",
    remaining: 0,
    cooldownRemaining: 0,
    duration: 3,
    cooldown: 12,
  });

  const [hud, setHud] = useState<HudUpdatePayload>({
    modeId: "classic",
    score: 0,
    bestScore: 0,
    modeInfoText: null,
    activePowerUps: [],
  });

  const bestScoresRef = useRef(state.bestScores);
  bestScoresRef.current = state.bestScores;
  const applyRewardsRef = useRef(applyRunRewards);
  applyRewardsRef.current = applyRunRewards;
  const recordDailyRef = useRef(recordDailyEvent);
  recordDailyRef.current = recordDailyEvent;
  const setMutedRef = useRef(setMuted);
  setMutedRef.current = setMuted;
  const authUserRef = useRef(authUser);
  authUserRef.current = authUser;
  const lbRef = useRef(leaderboardService);
  lbRef.current = leaderboardService;
  const worldIdRef = useRef(state.selectedWorldId);
  worldIdRef.current = state.selectedWorldId;

  const screenFitRef = useRef(state.settings.display.screenFit);
  screenFitRef.current = state.settings.display.screenFit;

  useEffect(() => {
    const container = phaserRootRef.current;
    if (!container) return;

    const game = createPhaserGame(container);
    phaserGameRef.current = game;
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            applyPhaserScaleMode(
              game,
              screenFitRef.current,
              container.clientWidth,
              container.clientHeight
            );
          })
        : null;
    resizeObserver?.observe(container);
    let bannerTimer: number | undefined;
    let prevBallsRun = 0;

    const unsubs = [
      EventBus.on("state-changed", (next) => setGameState(next)),
      EventBus.on("hud-updated", (payload) => setHud(payload)),
      EventBus.on("abilityState", (snap) => setAbilityState(snap)),
      EventBus.on("bossState", (snap) => setBossState(snap)),
      EventBus.on("hazardState", (warn) => setHazardWarning(warn)),
      EventBus.on("mute-changed", (muted) => setMutedRef.current(muted)),
      EventBus.on("score", (s) => {
        recordDailyRef.current("score", s, undefined, true);
      }),
      EventBus.on("pipesPassed", (count) => {
        recordDailyRef.current("pipes", count);
      }),
      EventBus.on("balls", (totalBallsRun) => {
        const delta = totalBallsRun - prevBallsRun;
        prevBallsRun = totalBallsRun;
        if (delta > 0) recordDailyRef.current("collect-balls", delta);
      }),
      EventBus.on("abilityUsed", () => {
        recordDailyRef.current("use-ability", 1);
      }),
      EventBus.on("bossDefeated", () => {
        recordDailyRef.current("defeat-boss", 1);
      }),
      EventBus.on("banner-show", ({ text, durationMs }) => {
        setBanner(text);
        if (bannerTimer) window.clearTimeout(bannerTimer);
        bannerTimer = window.setTimeout(() => setBanner(null), durationMs);
      }),
      EventBus.on("gameOver", (payload) => {
        prevBallsRun = 0;
        const prevBest = bestScoresRef.current[payload.mode] ?? 0;
        const isNewBest = payload.score > prevBest;
        const bestScore = Math.max(prevBest, payload.score);

        recordDailyRef.current("play-mode", 1, payload.mode);
        applyRewardsRef.current({
          runId: payload.runId,
          mode: payload.mode,
          pokemonId: payload.pokemonId,
          score: payload.score,
          coinsEarned: payload.coinsEarned,
          ballsEarned: payload.ballsEarned,
          bossesDefeated: payload.bossesDefeated,
          abilityUses: payload.abilityUses,
          completedChallengeId: payload.completedChallengeId,
        });

        if (authUserRef.current && payload.score > 0) {
          void lbRef.current.submitScore({
            mode: payload.mode,
            worldId: worldIdRef.current,
            pokemonId: payload.pokemonId,
            score: payload.score,
          });
        }

        setLastResult({ payload, bestScore, isNewBest });
        setScreen("results");
      }),
    ];

    return () => {
      if (bannerTimer) window.clearTimeout(bannerTimer);
      resizeObserver?.disconnect();
      for (const unsub of unsubs) unsub();
      phaserGameRef.current = null;
      game.destroy(true);
    };
  }, []);

  useEffect(() => {
    const game = phaserGameRef.current;
    const container = phaserRootRef.current;
    if (!game) return;
    applyPhaserScaleMode(
      game,
      state.settings.display.screenFit,
      container?.clientWidth,
      container?.clientHeight
    );
  }, [state.settings.display.screenFit, viewport.width, viewport.height]);

  useEffect(() => {
    EventBus.emit("setMute", state.settings.muted);
    EventBus.emit("setVolume", state.settings.sfxVolume);
    EventBus.emit("setScreenShake", state.settings.screenShake);
  }, [state.settings.muted, state.settings.sfxVolume, state.settings.screenShake]);

  // If cloud sync hydrates a save that has already completed the intro, skip to main menu
  useEffect(() => {
    if (screen === "story_intro" && !isReplayingIntro && state.trainerIntro.introCompleted) {
      setScreen("main_menu");
    }
  }, [screen, isReplayingIntro, state.trainerIntro.introCompleted]);

  const startReplayIntro = () => {
    setIsReplayingIntro(true);
    setScreen("story_intro");
  };

  const startGame = () => {
    setScreen("game");
    EventBus.emit("startGame", {
      pokemonId: state.selectedPokemonId,
      worldId: state.selectedWorldId,
      mode: state.selectedMode,
      classicDifficulty: state.classicDifficulty,
      challengeIndex: state.challengeIndex,
      isEvolved: state.evolvedPokemonIds.includes(state.selectedPokemonId),
    });
  };

  return (
    <main
      className={`page mode-${state.settings.display.displayMode} orient-${viewport.orientation}`}
      data-display-mode={state.settings.display.displayMode}
      data-orientation={viewport.orientation}
    >
      <div
        ref={gameContainerRef}
        className={`game-container fit-${state.settings.display.screenFit}${screen === "game" ? " is-playing" : ""}`}
        style={containerStyle}
      >
        <div
          ref={phaserRootRef}
          className={`phaser-root${screen === "game" ? "" : " is-hidden"}`}
        />

        {screen === "game" && (
          <GameHudOverlay
            gameState={gameState}
            hud={hud}
            abilityState={abilityState}
            bossState={bossState}
            hazardWarning={hazardWarning}
            banner={banner}
            onExitToMenu={() => setScreen("main_menu")}
          />
        )}

        {screen === "story_intro" && (
          <StoryIntroFlow
            initialName={state.profile.name}
            initialAvatar={state.trainerIntro.avatar}
            initialStarter={state.trainerIntro.starterPokemonId}
            isReplay={isReplayingIntro}
            onComplete={({ name, avatar, starterPokemonId }) => {
              completeIntro({ name, avatar, starterPokemonId, isReplay: isReplayingIntro });
              setIsReplayingIntro(false);
              setScreen("main_menu");
            }}
            onCancelReplay={
              isReplayingIntro
                ? () => {
                    setIsReplayingIntro(false);
                    setScreen("main_menu");
                  }
                : undefined
            }
          />
        )}

        {screen === "main_menu" && (
          <MainMenuScreen
            onNavigate={setScreen}
            onOpenAuth={() => setShowAuthModal(true)}
            onReplayIntro={startReplayIntro}
          />
        )}

        {screen === "mode_select" && (
          <ModeSelectScreen
            onBack={() => setScreen("main_menu")}
            onNext={() => setScreen("pokemon_select")}
          />
        )}

        {screen === "pokemon_select" && (
          <PokemonSelectScreen
            onBack={() => setScreen("mode_select")}
            onNext={() => setScreen("world_select")}
            onGoShop={() => setScreen("shop")}
          />
        )}

        {screen === "world_select" && (
          <WorldSelectScreen
            onBack={() => setScreen("pokemon_select")}
            onStartGame={startGame}
          />
        )}

        <Suspense fallback={null}>
          {screen === "results" && lastResult && (
            <ResultsScreen
              result={lastResult.payload}
              bestScore={lastResult.bestScore}
              isNewBest={lastResult.isNewBest}
              onRetry={startGame}
              onChangePokemon={() => setScreen("pokemon_select")}
              onMainMenu={() => setScreen("main_menu")}
            />
          )}

          {screen === "shop" && (
            <ShopScreen
              onBack={() => setScreen("main_menu")}
              onOpenAuth={() => setShowAuthModal(true)}
            />
          )}
          {screen === "pokedex" && <PokedexScreen onBack={() => setScreen("main_menu")} />}
          {screen === "missions" && (
            <MissionsScreen
              onBack={() => setScreen("main_menu")}
              onOpenPass={() => setScreen("pass")}
            />
          )}
          {screen === "pass" && (
            <PassScreen
              onBack={() => setScreen("main_menu")}
              onOpenAuth={() => setShowAuthModal(true)}
            />
          )}
          {screen === "wallet" && (
            <WalletScreen
              onBack={() => setScreen("main_menu")}
              onOpenShop={() => setScreen("shop")}
            />
          )}
          {screen === "boosters" && <BoostersScreen onBack={() => setScreen("main_menu")} />}
          {screen === "summon" && (
            <SummonScreen
              onBack={() => setScreen("main_menu")}
              onEnterEncounter={() => setScreen("encounter")}
            />
          )}
          {screen === "encounter" && (
            <CaptureEncounterScreen onBack={() => setScreen("summon")} />
          )}
          {screen === "inventory" && (
            <InventoryScreen
              onBack={() => setScreen("main_menu")}
              onOpenBoosters={() => setScreen("boosters")}
            />
          )}
          {screen === "leaderboard" && (
            <LeaderboardScreen
              onBack={() => setScreen("main_menu")}
              onOpenAuth={() => setShowAuthModal(true)}
            />
          )}
          {screen === "settings" && (
            <SettingsScreen
              onBack={() => setScreen("main_menu")}
              onReplayIntro={startReplayIntro}
              onToggleFullscreen={(enter) =>
                enter ? requestGameFullscreen(document.documentElement) : exitGameFullscreen()
              }
            />
          )}

          {showAuthModal && (
            <AuthModal
              auth={authService}
              user={authUser}
              onClose={() => setShowAuthModal(false)}
              onDisplayNameUpdated={setProfileName}
              onSignedOut={handleSignedOut}
            />
          )}

          {pendingMigration && (
            <MigrationModal
              localData={pendingMigration.localData}
              onChoose={(choice) => void resolveMigration(choice)}
            />
          )}
        </Suspense>
      </div>
    </main>
  );
}

export default App;
