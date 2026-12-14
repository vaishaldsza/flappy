import React, { useEffect, useRef, useState } from "react";
import { DailyRewardsModal } from "../components/rewards/DailyRewardsModal";
import { StarterArtwork } from "../components/intro/StarterArtwork";
import { TrainerAvatarArt } from "../components/intro/TrainerAvatarArt";
import { ScreenId, TopBar } from "../components/TopBar";
import { computeTrainerLevel, TrainerProfile } from "../components/TrainerProfile";
import { POKEDEX_ENTRIES } from "../data/pokedex";
import { getStarterMeta } from "../data/starters";
import { getLocalDateKey } from "../game/missions/DailyMissionService";
import { getTranslations } from "../i18n/translations";
import { getPassLevel } from "../state/economyReducer";
import { useGameStore } from "../state/GameStore";
import { animateCardsStagger, animateScreenEnter } from "../utils/animations";

interface MainMenuScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenAuth: () => void;
  onReplayIntro: () => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  onNavigate,
  onOpenAuth,
  onReplayIntro,
}) => {
  const { state } = useGameStore();
  const [showProfile, setShowProfile] = useState(false);
  const [showRewards, setShowRewards] = useState(
    () =>
      state.trainerIntro.introCompleted &&
      state.economy.dailyLogin.lastClaimDate !== getLocalDateKey()
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const passLevel = getPassLevel(state.economy.pass.xp);
  const dailyRewardReady = state.economy.dailyLogin.lastClaimDate !== getLocalDateKey();
  const t = getTranslations(state.settings.language);

  useEffect(() => {
    const c1 = animateScreenEnter(rootRef.current);
    const c2 = animateCardsStagger(rootRef.current, ".menu-btn");
    return () => {
      c1?.revert();
      c2?.revert();
    };
  }, []);

  const avatar = state.trainerIntro.avatar ?? "boy";
  const starter = getStarterMeta(state.trainerIntro.starterPokemonId ?? "pikachu");
  const level = computeTrainerLevel(state);
  const totalPokedex = POKEDEX_ENTRIES.length;
  const discoveredCount = state.ownedPokemonIds.length + (starter.isDirectlyPlayable ? 0 : 1);
  const pokedexPct = Math.min(100, Math.round((discoveredCount / Math.max(1, totalPokedex)) * 100));

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title={t.mainMenu} onOpenAuth={onOpenAuth} />
      <div className="screen-body menu-body">
        <div className="hero-block">
          <h1 className="hero-title">PokéFly – Sky Adventure</h1>
          <p className="hero-sub">Flap, dash, and soar through endless skies</p>
        </div>

        <button
          type="button"
          className="menu-trainer-card"
          data-testid="menu-trainer-card"
          onClick={() => setShowProfile(true)}
          aria-label="Open Trainer Profile"
        >
          <div className="menu-trainer-avatars">
            <TrainerAvatarArt avatar={avatar} size={46} />
            <StarterArtwork starter={starter} size={36} />
          </div>
          <div className="menu-trainer-info">
            <div className="menu-trainer-name">
              {state.profile.name || "Trainer"}
              <span className="menu-trainer-lv">Lv. {level}</span>
            </div>
            <div className="menu-trainer-sub">
              Partner: {starter.pokedex.name} · Pokédex {discoveredCount}/{totalPokedex} (
              {pokedexPct}%)
            </div>
          </div>
          <span className="menu-trainer-chevron" aria-hidden="true">
            ›
          </span>
        </button>

        <div className="menu-actions">
          <button
            type="button"
            className="menu-btn primary-cta"
            onClick={() => onNavigate("mode_select")}
          >
            {state.trainerIntro.introCompleted ? `▶ ${t.continueAdventure}` : `▶ ${t.play}`}
          </button>

          <div className="menu-grid">
            <button type="button" className="menu-btn" onClick={() => onNavigate("pokemon_select")}>
              ⚡ {t.collection}
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("shop")}>
              🛒 {t.shop}
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("pokedex")}>
              📖 {t.pokedex}
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("missions")}>
              🎯 {t.missions}
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("pass")}>
              👑 {t.pass} Lv.{passLevel}
            </button>
            <button type="button" className="menu-btn" onClick={() => setShowRewards(true)}>
              🎁 {t.rewards} {dailyRewardReady ? "●" : ""}
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("wallet")}>
              🪙 {t.wallet}
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("summon")}>
              🎟️ Summon ({state.gacha.summonTickets})
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("boosters")}>
              ⚡ Boosters
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("inventory")}>
              🎒 Inventory
            </button>
            <button
              type="button"
              className="menu-btn"
              onClick={() => onNavigate("leaderboard")}
            >
              🏆 {t.leaderboard}
            </button>
            <button
              type="button"
              className="menu-btn secondary-cta"
              onClick={() => onNavigate("settings")}
            >
              ⚙️ {t.settings}
            </button>
          </div>
        </div>
      </div>

      {showProfile && (
        <TrainerProfile
          onClose={() => setShowProfile(false)}
          onReplayIntro={() => {
            setShowProfile(false);
            onReplayIntro();
          }}
        />
      )}

      {showRewards && <DailyRewardsModal onClose={() => setShowRewards(false)} />}
    </div>
  );
};
