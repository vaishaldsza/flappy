import React, { useEffect, useRef, useState } from "react";
import { PokemonSpritePreview } from "../components/PokemonSpritePreview";
import { TopBar } from "../components/TopBar";
import { ABILITIES } from "../data/abilities";
import { POKEMON_ROSTER } from "../data/pokemon";
import { RARITIES } from "../data/rarity";
import { canEvolvePokemon, useGameStore } from "../state/GameStore";
import { animateCarouselSnap, animatePulse, animateScreenEnter } from "../utils/animations";

interface PokemonSelectScreenProps {
  onBack: () => void;
  onNext: () => void;
  onGoShop: () => void;
}

export const PokemonSelectScreen: React.FC<PokemonSelectScreenProps> = ({
  onBack,
  onNext,
  onGoShop,
}) => {
  const { state, selectPokemon, evolvePokemon } = useGameStore();
  const initialIndex = Math.max(
    0,
    POKEMON_ROSTER.findIndex((p) => p.id === state.selectedPokemonId)
  );
  const [index, setIndex] = useState(initialIndex);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const swipeStartX = useRef<number | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  const step = (dir: -1 | 1) => {
    setIndex((prev) => (prev + dir + POKEMON_ROSTER.length) % POKEMON_ROSTER.length);
    animateCarouselSnap(cardRef.current, dir);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft") {
        e.preventDefault();
        step(-1);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        step(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const pokemon = POKEMON_ROSTER[index]!;
  const isOwned = state.ownedPokemonIds.includes(pokemon.id);
  const isEvolved = state.evolvedPokemonIds.includes(pokemon.id);
  const canEvolve = canEvolvePokemon(state, pokemon.id);
  const rarity = RARITIES[pokemon.rarity];
  const ability = ABILITIES[pokemon.abilityId];
  const evo = pokemon.evolutions[0];

  const handleSelectAndContinue = () => {
    if (!isOwned) return;
    if (selectPokemon(pokemon.id)) {
      onNext();
    }
  };

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Select Pokémon" onBack={onBack} />
      <div className="screen-body carousel-body">
        <div
          className="carousel-stage"
          onPointerDown={(e) => {
            swipeStartX.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (swipeStartX.current === null) return;
            const dx = e.clientX - swipeStartX.current;
            swipeStartX.current = null;
            if (Math.abs(dx) > 40) {
              step(dx < 0 ? 1 : -1);
            }
          }}
        >
          <button
            type="button"
            className="carousel-arrow"
            aria-label="Previous Pokémon"
            onClick={() => step(-1)}
          >
            ◀
          </button>

          <div
            ref={cardRef}
            className={`poke-detail-card${!isOwned ? " locked-card" : ""}`}
            style={{ borderColor: rarity.colorHex }}
          >
            <div className="poke-card-top">
              <span className="rarity-badge" style={{ backgroundColor: rarity.colorHex }}>
                {rarity.label} {isEvolved ? "• ✨ Stage 2" : ""}
              </span>
              <span className="type-badge">{pokemon.type.toUpperCase()}</span>
            </div>

            <div className="poke-preview-wrap">
              <PokemonSpritePreview pokemon={pokemon} locked={!isOwned} size={74} />
            </div>

            <h2 className="poke-name">{isEvolved ? evo.name : pokemon.name}</h2>

            <div className="stat-bars">
              <div className="stat-row">
                <span>Flap</span>
                <div className="stat-track">
                  <div
                    className="stat-fill"
                    style={{ width: `${Math.min(100, pokemon.stats.flapPower * 75)}%` }}
                  />
                </div>
              </div>
              <div className="stat-row">
                <span>Weight</span>
                <div className="stat-track">
                  <div
                    className="stat-fill"
                    style={{ width: `${Math.min(100, pokemon.stats.gravityScale * 75)}%` }}
                  />
                </div>
              </div>
              <div className="stat-row">
                <span>Agility</span>
                <div className="stat-track">
                  <div
                    className="stat-fill"
                    style={{ width: `${Math.min(100, (2 - pokemon.stats.hitboxScale) * 75)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="ability-box">
              <div className="ability-box-head">
                <span>
                  {ability.icon} {ability.name}
                </span>
                <span className="ability-meta">
                  {(ability.duration * (isEvolved ? 1.1 : 1)).toFixed(1)}s • CD{" "}
                  {(ability.cooldown * (isEvolved ? 0.9 : 1)).toFixed(1)}s
                </span>
              </div>
              <p className="ability-box-desc">{ability.description}</p>
            </div>

            {!isOwned && (
              <div className="locked-notice">
                <span>🔒 Locked — {pokemon.unlockCost} 🪙</span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="carousel-arrow"
            aria-label="Next Pokémon"
            onClick={() => step(1)}
          >
            ▶
          </button>
        </div>

        <div className="carousel-dots" aria-hidden="true">
          {POKEMON_ROSTER.map((p, i) => (
            <span key={p.id} className={`dot${i === index ? " active" : ""}`} />
          ))}
        </div>

        <div className="action-row">
          {!isOwned && (
            <button type="button" className="secondary-cta" onClick={onGoShop}>
              🛒 Go to Shop
            </button>
          )}
          {isOwned && !isEvolved && canEvolve && (
            <button
              type="button"
              className="secondary-cta"
              onClick={() => {
                if (evolvePokemon(pokemon.id)) {
                  animatePulse(cardRef.current);
                }
              }}
            >
              ✨ Evolve ({evo.ballCost} 🔴)
            </button>
          )}
          <button
            type="button"
            className="primary-cta"
            disabled={!isOwned}
            onClick={handleSelectAndContinue}
          >
            {isOwned ? `Select ${isEvolved ? evo.name : pokemon.name} ▶` : "Locked"}
          </button>
        </div>
      </div>
    </div>
  );
};
