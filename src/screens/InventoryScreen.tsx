import React, { useEffect, useRef } from "react";
import { TopBar } from "../components/TopBar";
import { BOOSTER_CATALOG } from "../data/boosters";
import { COSMETIC_BY_ID } from "../data/economy";
import { POKE_BALL_CATALOG } from "../data/pokeBalls";
import { soundManager } from "../game/audio/SoundManager";
import { useGameStore } from "../state/GameStore";
import { animateScreenEnter } from "../utils/animations";

interface InventoryScreenProps {
  onBack: () => void;
  onOpenBoosters: () => void;
}

export const InventoryScreen: React.FC<InventoryScreenProps> = ({ onBack, onOpenBoosters }) => {
  const { state, buyPokeBall, activateBooster } = useGameStore();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Inventory" onBack={onBack} />
      <div className="screen-body">
        <div className="wallet-summary-card">
          <div>
            <span className="wallet-label">Summon &amp; Evolution Items</span>
            <div className="wallet-balance">
              🎟️ {state.gacha.summonTickets} Tickets • 🔴 {state.pokeBalls} Evo Balls
            </div>
          </div>
          <button type="button" className="secondary-cta" onClick={onOpenBoosters}>
            Manage Boosters
          </button>
        </div>

        <section className="setting-card">
          <div className="setting-title">Poké Ball Bag</div>
          <div className="inventory-grid">
            {POKE_BALL_CATALOG.map((ball) => {
              const qty = state.gacha.ballInventory[ball.id] ?? 0;
              return (
                <div key={ball.id} className="inv-item-card">
                  <span className="inv-icon">{ball.icon}</span>
                  <strong>{ball.name}</strong>
                  <span className="inv-qty">×{qty}</span>
                  {ball.purchasable && (
                    <button
                      type="button"
                      className="mini-buy-btn"
                      disabled={state.coins < ball.price}
                      onClick={() => {
                        buyPokeBall(ball.id, 1);
                        soundManager.playSelect();
                      }}
                    >
                      Buy {ball.price} 🪙
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="setting-card">
          <div className="setting-title">Boosters</div>
          <div className="inventory-grid">
            {BOOSTER_CATALOG.map((b) => {
              const qty = state.gacha.boosterInventory[b.id] ?? 0;
              return (
                <div key={b.id} className="inv-item-card">
                  <span className="inv-icon">{b.icon}</span>
                  <strong>{b.name}</strong>
                  <span className="inv-qty">×{qty}</span>
                  <button
                    type="button"
                    className="mini-buy-btn"
                    disabled={qty <= 0}
                    onClick={() => {
                      activateBooster(b.id);
                      soundManager.playPowerUp();
                    }}
                  >
                    Use
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="setting-card">
          <div className="setting-title">
            Owned Cosmetics ({state.economy.ownedAccessories.length})
          </div>
          {state.economy.ownedAccessories.length === 0 ? (
            <p className="setting-sub">Visit the Shop or Pokémon Pass to collect cosmetics!</p>
          ) : (
            <div className="inventory-grid">
              {state.economy.ownedAccessories.map((id) => {
                const item = COSMETIC_BY_ID[id];
                return (
                  <div key={id} className="inv-item-card">
                    <span className="inv-icon">{item?.icon ?? "🎁"}</span>
                    <strong>{item?.name ?? id}</strong>
                    <span className="inv-qty">{item?.slot ?? "cosmetic"}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
