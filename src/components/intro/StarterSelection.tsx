import gsap from "gsap";
import React, { useEffect, useRef } from "react";
import { STARTER_LIST } from "../../data/starters";
import { soundManager } from "../../game/audio/SoundManager";
import { StarterPokemonId } from "../../state/StorageAdapter";
import { prefersReducedMotion } from "../../utils/animations";
import { StarterArtwork } from "./StarterArtwork";

interface StarterSelectionProps {
  selectedId: StarterPokemonId | null;
  onChoose: (id: StarterPokemonId) => void;
  onBack: () => void;
}

export const StarterSelection: React.FC<StarterSelectionProps> = ({
  selectedId,
  onChoose,
  onBack,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    soundManager.playStarterReveal();
    const el = rootRef.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".starter-card",
        { opacity: 0, y: 20, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: 0.36, stagger: 0.1, ease: "back.out(1.4)" }
      );
    }, el);
    return () => ctx.revert();
  }, []);

  const handleCardClick = (id: StarterPokemonId, el: HTMLElement | null) => {
    soundManager.playSelect();
    if (el && !prefersReducedMotion()) {
      gsap.fromTo(
        el,
        { scale: 0.96 },
        { scale: 1.03, duration: 0.15, yoyo: true, repeat: 1, ease: "power1.inOut" }
      );
    }
    onChoose(id);
  };

  return (
    <div ref={rootRef} className="intro-stage" data-testid="starter-selection">
      <div className="rpg-prompt-bubble">
        <span className="rpg-prompt-speaker">Professor Skye</span>
        <p className="rpg-prompt-text">
          &ldquo;Choose the Pokémon that will begin your sky adventure!&rdquo;
        </p>
      </div>

      <div className="starter-grid" role="list" aria-label="Starter Pokémon">
        {STARTER_LIST.map((starter) => {
          const isSelected = selectedId === starter.id;
          return (
            <button
              key={starter.id}
              type="button"
              role="listitem"
              data-testid={`starter-card-${starter.id}`}
              className={`starter-card${isSelected ? " selected" : ""}`}
              style={{
                background: starter.cardBg,
                borderColor: isSelected ? starter.accentColor : undefined,
              }}
              onClick={(e) => handleCardClick(starter.id, e.currentTarget)}
            >
              <div className="starter-card-art">
                <StarterArtwork starter={starter} size={78} />
              </div>
              <div className="starter-card-name">{starter.pokedex.name}</div>
              <div className="starter-card-types">
                {starter.displayTypes.map((t) => (
                  <span key={t} className={`starter-type-pill type-${t.toLowerCase()}`}>
                    {t}
                  </span>
                ))}
              </div>
              <p className="starter-card-personality">{starter.personality}</p>
              <p className="starter-card-desc">{starter.introDescription}</p>
              {!starter.isDirectlyPlayable && (
                <span className="starter-companion-note">Starter Companion</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="intro-nav-row">
        <button type="button" className="secondary-cta" onClick={onBack}>
          ◀ Back
        </button>
      </div>
    </div>
  );
};
