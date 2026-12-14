import gsap from "gsap";
import React, { useEffect, useRef, useState } from "react";
import { soundManager } from "../../game/audio/SoundManager";
import { TrainerAvatar } from "../../state/StorageAdapter";
import { prefersReducedMotion } from "../../utils/animations";
import { TrainerAvatarArt } from "./TrainerAvatarArt";

interface TrainerSelectionProps {
  initialAvatar: TrainerAvatar | null;
  onSelect: (avatar: TrainerAvatar) => void;
  onBack: () => void;
}

export const TrainerSelection: React.FC<TrainerSelectionProps> = ({
  initialAvatar,
  onSelect,
  onBack,
}) => {
  const [selected, setSelected] = useState<TrainerAvatar | null>(initialAvatar);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".trainer-choice-card",
        { opacity: 0, y: 18, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.35, stagger: 0.09, ease: "back.out(1.3)" }
      );
    }, el);
    return () => ctx.revert();
  }, []);

  const handlePick = (avatar: TrainerAvatar, target: HTMLElement | null) => {
    setSelected(avatar);
    soundManager.playSelect();
    if (target && !prefersReducedMotion()) {
      gsap.fromTo(
        target,
        { scale: 0.96 },
        { scale: 1.04, duration: 0.16, yoyo: true, repeat: 1, ease: "power1.inOut" }
      );
    }
  };

  return (
    <div ref={rootRef} className="intro-stage" data-testid="trainer-selection">
      <div className="rpg-prompt-bubble">
        <span className="rpg-prompt-speaker">Professor Skye</span>
        <p className="rpg-prompt-text">&ldquo;First, are you a boy or a girl?&rdquo;</p>
      </div>

      <div className="trainer-choice-grid" role="radiogroup" aria-label="Choose trainer avatar">
        <button
          type="button"
          role="radio"
          aria-checked={selected === "boy"}
          className={`trainer-choice-card${selected === "boy" ? " selected" : ""}`}
          onClick={(e) => handlePick("boy", e.currentTarget)}
        >
          <TrainerAvatarArt avatar="boy" size={120} />
          <span className="trainer-choice-label">Boy Trainer</span>
          <span className="trainer-choice-tag">Avatar Style A</span>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={selected === "girl"}
          className={`trainer-choice-card${selected === "girl" ? " selected" : ""}`}
          onClick={(e) => handlePick("girl", e.currentTarget)}
        >
          <TrainerAvatarArt avatar="girl" size={120} />
          <span className="trainer-choice-label">Girl Trainer</span>
          <span className="trainer-choice-tag">Avatar Style B</span>
        </button>
      </div>

      <p className="intro-subtle-note">
        This selects your trainer avatar appearance only.
      </p>

      <div className="intro-nav-row">
        <button type="button" className="secondary-cta" onClick={onBack}>
          ◀ Back
        </button>
        <button
          type="button"
          className="primary-cta"
          disabled={!selected}
          onClick={() => {
            if (!selected) return;
            soundManager.playDialogueAdvance();
            onSelect(selected);
          }}
        >
          Continue ▶
        </button>
      </div>
    </div>
  );
};
