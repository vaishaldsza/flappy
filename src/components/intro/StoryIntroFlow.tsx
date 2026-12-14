import React, { useEffect, useState } from "react";
import { soundManager } from "../../game/audio/SoundManager";
import { StarterPokemonId, TrainerAvatar } from "../../state/StorageAdapter";
import { IntroCinematic } from "./IntroCinematic";
import { ProfessorDialogue } from "./ProfessorDialogue";
import { StarterConfirmation } from "./StarterConfirmation";
import { StarterSelection } from "./StarterSelection";
import { StoryIntroduction } from "./StoryIntroduction";
import { TrainerNameInput } from "./TrainerNameInput";
import { TrainerSelection } from "./TrainerSelection";

export type IntroStep =
  | "opening"
  | "professor"
  | "avatar"
  | "name"
  | "starter"
  | "starter_confirm"
  | "story";

const PROFESSOR_INTRO_LINES = [
  "Hello there! Welcome to the world of Pokémon!",
  "My name is Professor Skye.",
  "I have spent many years studying Pokémon, especially those that soar through the skies.",
  "The world is filled with extraordinary creatures. Some live in forests, some swim through oceans, and others travel across vast skies.",
  "Every Pokémon has its own personality, abilities, and story.",
  "And every great Pokémon Trainer has a journey waiting for them.",
  "Before we begin, tell me a little about yourself!",
];

interface StoryIntroFlowProps {
  initialName: string;
  initialAvatar: TrainerAvatar | null;
  initialStarter: StarterPokemonId | null;
  isReplay?: boolean;
  onComplete: (result: {
    name: string;
    avatar: TrainerAvatar;
    starterPokemonId: StarterPokemonId;
  }) => void;
  onCancelReplay?: () => void;
}

export const StoryIntroFlow: React.FC<StoryIntroFlowProps> = ({
  initialName,
  initialAvatar,
  initialStarter,
  isReplay = false,
  onComplete,
  onCancelReplay,
}) => {
  const [step, setStep] = useState<IntroStep>("opening");
  const [avatar, setAvatar] = useState<TrainerAvatar | null>(initialAvatar);
  const [trainerName, setTrainerName] = useState(initialName || "Trainer");
  const [starterId, setStarterId] = useState<StarterPokemonId | null>(initialStarter);

  useEffect(() => {
    return () => {
      soundManager.stopIntroMusic();
    };
  }, []);

  return (
    <div className="intro-shell" data-testid="story-intro-flow">
      {isReplay && onCancelReplay && (
        <button
          type="button"
          className="intro-exit-replay-btn"
          onClick={() => {
            soundManager.stopIntroMusic();
            onCancelReplay();
          }}
        >
          ✕ Exit Replay
        </button>
      )}

      {step === "opening" && <IntroCinematic onContinue={() => setStep("professor")} />}

      {step === "professor" && (
        <ProfessorDialogue
          testId="professor-intro"
          lines={PROFESSOR_INTRO_LINES}
          continueLabel="Continue"
          onComplete={() => setStep("avatar")}
        />
      )}

      {step === "avatar" && (
        <TrainerSelection
          initialAvatar={avatar}
          onBack={() => setStep("professor")}
          onSelect={(chosen) => {
            setAvatar(chosen);
            setStep("name");
          }}
        />
      )}

      {step === "name" && avatar && (
        <TrainerNameInput
          avatar={avatar}
          initialName={trainerName}
          onBack={() => setStep("avatar")}
          onConfirm={(cleanName) => {
            setTrainerName(cleanName);
            setStep("starter");
          }}
        />
      )}

      {step === "starter" && (
        <StarterSelection
          selectedId={starterId}
          onBack={() => setStep("name")}
          onChoose={(id) => {
            setStarterId(id);
            setStep("starter_confirm");
          }}
        />
      )}

      {step === "starter_confirm" && starterId && (
        <StarterConfirmation
          starterId={starterId}
          onCancel={() => setStep("starter")}
          onConfirm={() => setStep("story")}
        />
      )}

      {step === "story" && avatar && starterId && (
        <StoryIntroduction
          playerName={trainerName}
          avatar={avatar}
          starterId={starterId}
          onStartAdventure={() =>
            onComplete({
              name: trainerName,
              avatar,
              starterPokemonId: starterId,
            })
          }
        />
      )}
    </div>
  );
};
