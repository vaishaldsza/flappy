import React, { useState } from "react";
import { soundManager } from "../../game/audio/SoundManager";
import { TrainerAvatar, validateTrainerName } from "../../state/StorageAdapter";
import { ProfessorDialogue } from "./ProfessorDialogue";
import { TrainerAvatarArt } from "./TrainerAvatarArt";

interface TrainerNameInputProps {
  avatar: TrainerAvatar;
  initialName: string;
  onConfirm: (name: string) => void;
  onBack: () => void;
}

export const TrainerNameInput: React.FC<TrainerNameInputProps> = ({
  avatar,
  initialName,
  onConfirm,
  onBack,
}) => {
  const [rawName, setRawName] = useState(
    initialName && initialName !== "Trainer" ? initialName : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmedName, setConfirmedName] = useState<string | null>(null);

  if (confirmedName) {
    return (
      <ProfessorDialogue
        testId="name-greeting"
        lines={[`Ah, ${confirmedName}! It's wonderful to meet you!`]}
        continueLabel="Choose Starter"
        onComplete={() => onConfirm(confirmedName)}
      >
        <div className="intro-mini-avatar-badge">
          <TrainerAvatarArt avatar={avatar} size={64} />
          <span>{confirmedName}</span>
        </div>
      </ProfessorDialogue>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateTrainerName(rawName);
    if (!res.valid) {
      setError(res.error);
      return;
    }
    setError(null);
    soundManager.playSelect();
    setConfirmedName(res.trimmed);
  };

  return (
    <form className="intro-stage" onSubmit={handleSubmit} data-testid="trainer-name-input">
      <div className="rpg-prompt-bubble">
        <span className="rpg-prompt-speaker">Professor Skye</span>
        <p className="rpg-prompt-text">&ldquo;What should I call you?&rdquo;</p>
      </div>

      <div className="name-entry-card">
        <TrainerAvatarArt avatar={avatar} size={96} />
        <label htmlFor="trainer-name-field" className="name-entry-label">
          Trainer Name
        </label>
        <input
          id="trainer-name-field"
          className="name-entry-input"
          type="text"
          maxLength={12}
          autoFocus
          placeholder="Enter your name"
          value={rawName}
          onChange={(e) => {
            setRawName(e.target.value);
            if (error) setError(null);
          }}
        />
        <div className="name-entry-meta">
          <span className={`name-entry-error${error ? " visible" : ""}`} role="alert">
            {error ?? "Letters, numbers, spaces, hyphens, or apostrophes"}
          </span>
          <span className="name-char-count" data-testid="name-char-count">
            {rawName.length}/12
          </span>
        </div>
      </div>

      <div className="intro-nav-row">
        <button type="button" className="secondary-cta" onClick={onBack}>
          ◀ Back
        </button>
        <button type="submit" className="primary-cta">
          Confirm Name ▶
        </button>
      </div>
    </form>
  );
};
