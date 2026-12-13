import React, { useEffect, useRef, useState } from "react";
import { PokemonSpritePreview } from "../components/PokemonSpritePreview";
import { TopBar } from "../components/TopBar";
import { ABILITIES } from "../data/abilities";
import { POKEMON_ROSTER, Pokemon } from "../data/pokemon";
import { RARITIES } from "../data/rarity";
import { useGameStore } from "../state/GameStore";
import { animateCardsStagger, animatePulse, animateScreenEnter } from "../utils/animations";

interface ShopScreenProps {
  onBack: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({ onBack }) => {
  const { state, buyPokemon } = useGameStore();
  const [confirmTarget, setConfirmTarget] = useState<Pokemon | null>(null);
  const [purchasedId, setPurchasedId] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const c1 = animateScreenEnter(rootRef.current);
    const c2 = animateCardsStagger(rootRef.current, ".shop-card");
    return () => {
      c1?.revert();
      c2?.revert();
    };
  }, []);

  const handleConfirmBuy = () => {
    if (!confirmTarget) return;
    const ok = buyPokemon(confirmTarget.id);
    if (ok) {
      setPurchasedId(confirmTarget.id);
      animatePulse(cardRefs.current[confirmTarget.id] ?? null);
    }
    setConfirmTarget(null);
  };

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Poké Shop" onBack={onBack} />
      <div className="screen-body">
        <div className="shop-grid">
          {POKEMON_ROSTER.map((p) => {
            const owned = state.ownedPokemonIds.includes(p.id);
            const canAfford = state.coins >= p.unlockCost;
            const rarity = RARITIES[p.rarity];
            const ability = ABILITIES[p.abilityId];

            return (
              <div
                key={p.id}
                ref={(el) => {
                  cardRefs.current[p.id] = el;
                }}
                className={`shop-card${purchasedId === p.id ? " purchased-flash" : ""}`}
                style={{ borderColor: rarity.colorHex }}
              >
                <div className="shop-card-head">
                  <span className="rarity-badge" style={{ backgroundColor: rarity.colorHex }}>
                    {rarity.label}
                  </span>
                  <span className="shop-ability-icon" title={ability.name}>
                    {ability.icon}
                  </span>
                </div>

                <PokemonSpritePreview pokemon={p} locked={!owned} size={56} />
                <div className="shop-name">{p.name}</div>

                {owned ? (
                  <span className="owned-pill">Owned</span>
                ) : (
                  <button
                    type="button"
                    className="buy-btn"
                    disabled={!canAfford}
                    onClick={() => setConfirmTarget(p)}
                  >
                    Buy {p.unlockCost} 🪙
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {confirmTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm purchase">
          <div className="modal-card">
            <h3>Unlock {confirmTarget.name}?</h3>
            <p>
              Spend <strong>{confirmTarget.unlockCost} 🪙</strong> to unlock {confirmTarget.name}?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-cta"
                onClick={() => setConfirmTarget(null)}
              >
                Cancel
              </button>
              <button type="button" className="primary-cta" onClick={handleConfirmBuy}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
