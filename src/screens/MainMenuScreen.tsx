import React, { useEffect, useRef } from "react";
import { animateCardsStagger, animateScreenEnter } from "../utils/animations";
import { ScreenId, TopBar } from "../components/TopBar";

interface MainMenuScreenProps {
  onNavigate: (screen: ScreenId) => void;
  onOpenAuth: () => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({ onNavigate, onOpenAuth }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const c1 = animateScreenEnter(rootRef.current);
    const c2 = animateCardsStagger(rootRef.current, ".menu-btn");
    return () => {
      c1?.revert();
      c2?.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Main Menu" onOpenAuth={onOpenAuth} />
      <div className="screen-body menu-body">
        <div className="hero-block">
          <h1 className="hero-title">PokéFly – Sky Adventure</h1>
          <p className="hero-sub">Flap, dash, and soar through endless skies</p>
        </div>

        <div className="menu-actions">
          <button
            type="button"
            className="menu-btn primary-cta"
            onClick={() => onNavigate("mode_select")}
          >
            ▶ Play
          </button>

          <div className="menu-grid">
            <button type="button" className="menu-btn" onClick={() => onNavigate("shop")}>
              🛒 Shop
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("pokedex")}>
              📖 Pokédex
            </button>
            <button type="button" className="menu-btn" onClick={() => onNavigate("missions")}>
              🎯 Missions
            </button>
            <button
              type="button"
              className="menu-btn"
              onClick={() => onNavigate("leaderboard")}
            >
              🏆 Leaderboard
            </button>
          </div>

          <button
            type="button"
            className="menu-btn secondary-cta"
            onClick={() => onNavigate("settings")}
          >
            ⚙️ Settings
          </button>
        </div>
      </div>
    </div>
  );
};
