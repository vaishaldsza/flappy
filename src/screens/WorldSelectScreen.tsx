import React, { useEffect, useRef } from "react";
import { TopBar } from "../components/TopBar";
import { WORLDS } from "../data/worlds";
import { useGameStore } from "../state/GameStore";
import { animateCardsStagger, animateScreenEnter } from "../utils/animations";

interface WorldSelectScreenProps {
  onBack: () => void;
  onStartGame: () => void;
}

export const WorldSelectScreen: React.FC<WorldSelectScreenProps> = ({
  onBack,
  onStartGame,
}) => {
  const { state, setWorld, unlockWorld } = useGameStore();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const c1 = animateScreenEnter(rootRef.current);
    const c2 = animateCardsStagger(rootRef.current, ".world-card");
    return () => {
      c1?.revert();
      c2?.revert();
    };
  }, []);

  const maxBest = Math.max(0, ...Object.values(state.bestScores));

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Select World" onBack={onBack} />
      <div className="screen-body">
        <div className="world-list">
          {WORLDS.map((w) => {
            const isUnlocked = state.unlockedWorldIds.includes(w.id);
            const isSelected = state.selectedWorldId === w.id;
            const coinCost = w.unlock.coins;
            const canBuy = coinCost !== undefined && state.coins >= coinCost;

            return (
              <div
                key={w.id}
                className={`world-card${isSelected ? " selected" : ""}${!isUnlocked ? " locked" : ""}`}
                onClick={() => {
                  if (isUnlocked) setWorld(w.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.code === "Enter" || e.code === "Space") && isUnlocked) {
                    e.preventDefault();
                    setWorld(w.id);
                  }
                }}
              >
                <div className="world-swatch" style={{ backgroundColor: w.palette.accentHex }}>
                  <span>{w.icon}</span>
                </div>
                <div className="world-info">
                  <div className="world-head">
                    <span className="world-name">{w.name}</span>
                    {isUnlocked ? (
                      isSelected && <span className="selected-badge">Selected</span>
                    ) : (
                      <span className="coming-badge">
                        🔒 Best {w.unlock.bestScore ?? "—"}
                      </span>
                    )}
                  </div>
                  <p className="world-desc">{w.desc}</p>
                  {!isUnlocked && coinCost !== undefined && (
                    <div className="world-unlock-row">
                      <span className="world-req-note">
                        Your best: {maxBest} / {w.unlock.bestScore ?? 0}
                      </span>
                      <button
                        type="button"
                        className="mini-buy-btn"
                        disabled={!canBuy}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (unlockWorld(w.id, true)) {
                            setWorld(w.id);
                          }
                        }}
                      >
                        Unlock {coinCost} 🪙
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button type="button" className="primary-cta full-width" onClick={onStartGame}>
          🚀 Start Flight
        </button>
      </div>
    </div>
  );
};
