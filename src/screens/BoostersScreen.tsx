import React, { useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { BOOSTER_CATALOG } from "../data/boosters";
import { soundManager } from "../game/audio/SoundManager";
import {
  formatRemainingDuration,
  getActiveBoosterRemainingMs,
} from "../services/BoosterService";
import { useGameStore } from "../state/GameStore";
import { animateScreenEnter } from "../utils/animations";

interface BoostersScreenProps {
  onBack: () => void;
}

export const BoostersScreen: React.FC<BoostersScreenProps> = ({ onBack }) => {
  const { state, buyBooster, activateBooster } = useGameStore();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.clearInterval(timer);
      ctx?.revert();
    };
  }, []);

  const activeList = state.gacha.activeBoosters.filter((b) => b.expiresAtMs > nowMs);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Boosters" onBack={onBack} />
      <div className="screen-body">
        {activeList.length > 0 && (
          <div className="active-boosters-banner" aria-label="Active boosters">
            {activeList.map((ab) => {
              const def = BOOSTER_CATALOG.find((b) => b.id === ab.boosterId);
              if (!def) return null;
              return (
                <div
                  key={ab.boosterId}
                  className="active-booster-pill"
                  style={{ borderColor: def.accentColor }}
                >
                  <span>
                    {def.icon} <strong>{def.name}</strong> ({def.effectLabel})
                  </span>
                  <span className="booster-timer">
                    {formatRemainingDuration(ab.expiresAtMs - nowMs)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="shop-grid booster-grid">
          {BOOSTER_CATALOG.map((b) => {
            const qty = state.gacha.boosterInventory[b.id] ?? 0;
            const remainingMs = getActiveBoosterRemainingMs(state.gacha.activeBoosters, b.id, nowMs);
            const isActive = remainingMs > 0;
            const canAfford = state.coins >= b.price;

            return (
              <div
                key={b.id}
                className={`shop-card booster-card${isActive ? " is-active" : ""}`}
                style={{ borderColor: b.accentColor }}
              >
                <div className="shop-card-head">
                  <span className="rarity-badge" style={{ backgroundColor: b.accentColor }}>
                    {b.effectLabel}
                  </span>
                  <span className="booster-qty-badge">Owned: {qty}</span>
                </div>
                <div className="cosmetic-icon-badge" style={{ borderColor: b.accentColor }}>
                  <span aria-hidden="true">{b.icon}</span>
                </div>
                <div className="shop-name">{b.name}</div>
                <p className="cosmetic-desc">{b.description}</p>
                {isActive && (
                  <div className="booster-active-tag">
                    ACTIVE • {formatRemainingDuration(remainingMs)}
                  </div>
                )}
                <div className="booster-actions">
                  <button
                    type="button"
                    className="primary-cta"
                    disabled={qty <= 0}
                    onClick={() => {
                      activateBooster(b.id);
                      soundManager.playPowerUp();
                    }}
                  >
                    {isActive ? "Extend (+1h)" : "Activate (1h)"}
                  </button>
                  <button
                    type="button"
                    className="buy-btn"
                    disabled={!canAfford}
                    onClick={() => {
                      buyBooster(b.id);
                      soundManager.playSelect();
                    }}
                  >
                    Buy {b.price} 🪙
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
