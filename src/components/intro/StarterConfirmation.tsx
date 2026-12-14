import gsap from "gsap";
import React, { useEffect, useRef, useState } from "react";
import { getStarterMeta } from "../../data/starters";
import { soundManager } from "../../game/audio/SoundManager";
import { StarterPokemonId } from "../../state/StorageAdapter";
import { prefersReducedMotion } from "../../utils/animations";
import { ProfessorDialogue } from "./ProfessorDialogue";
import { StarterArtwork } from "./StarterArtwork";

interface StarterConfirmationProps {
  starterId: StarterPokemonId;
  onConfirm: () => void;
  onCancel: () => void;
}

export const StarterConfirmation: React.FC<StarterConfirmationProps> = ({
  starterId,
  onConfirm,
  onCancel,
}) => {
  const [confirmed, setConfirmed] = useState(false);
  const starter = getStarterMeta(starterId);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || prefersReducedMotion()) return;
    gsap.fromTo(
      el,
      { scale: 0.9, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.6)" }
    );
  }, [confirmed]);

  if (confirmed) {
    return (
      <ProfessorDialogue
        testId="starter-confirmed-dialogue"
        lines={[
          `An excellent choice! You and ${starter.pokedex.name} will make a wonderful team!`,
        ]}
        continueLabel="Begin Story"
        onComplete={onConfirm}
      >
        <div
          ref={cardRef}
          className="starter-confirm-spotlight confirmed"
          style={{ borderColor: starter.accentColor }}
        >
          <StarterArtwork starter={starter} size={112} className="starter-float" />
          <span className="starter-confirm-name">{starter.pokedex.name}</span>
        </div>
      </ProfessorDialogue>
    );
  }

  return (
    <div className="intro-stage" data-testid="starter-confirmation">
      <div
        ref={cardRef}
        className="starter-confirm-spotlight"
        style={{ background: starter.cardBg, borderColor: starter.accentColor }}
      >
        <StarterArtwork starter={starter} size={116} className="starter-float" />
        <h2 className="starter-confirm-name">{starter.pokedex.name}</h2>
        <div className="starter-card-types">
          {starter.displayTypes.map((t) => (
            <span key={t} className={`starter-type-pill type-${t.toLowerCase()}`}>
              {t}
            </span>
          ))}
        </div>
        <p className="starter-confirm-question">
          Would you like to choose <strong>{starter.pokedex.name}</strong> as your first partner?
        </p>
      </div>

      <div className="starter-confirm-actions">
        <button
          type="button"
          className="primary-cta"
          onClick={() => {
            soundManager.playStarterConfirm();
            setConfirmed(true);
          }}
        >
          Yes, this is my partner!
        </button>
        <button
          type="button"
          className="secondary-cta"
          onClick={() => {
            soundManager.playSelect();
            onCancel();
          }}
        >
          Let me choose another Pokémon.
        </button>
      </div>
    </div>
  );
};
