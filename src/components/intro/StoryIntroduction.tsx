import gsap from "gsap";
import React, { useEffect, useRef, useState } from "react";
import { getStarterMeta } from "../../data/starters";
import { soundManager } from "../../game/audio/SoundManager";
import { StarterPokemonId, TrainerAvatar } from "../../state/StorageAdapter";
import { prefersReducedMotion } from "../../utils/animations";
import { ProfessorDialogue } from "./ProfessorDialogue";
import { StarterArtwork } from "./StarterArtwork";
import { TrainerAvatarArt } from "./TrainerAvatarArt";

interface StoryIntroductionProps {
  playerName: string;
  avatar: TrainerAvatar;
  starterId: StarterPokemonId;
  onStartAdventure: () => void;
}

const STORY_LINES = [
  "Now that you've chosen your first partner, your adventure can begin.",
  "Beyond this town lies a vast world filled with incredible Pokémon and mysterious places.",
  "High above the clouds are islands that few Trainers have ever explored.",
  "Some Pokémon have made these skies their home. Others guard ancient places and hidden treasures.",
  "Your goal is to explore these skies, discover new Pokémon, complete challenges, and become a legendary Sky Trainer!",
  "But remember...",
  "A strong Trainer isn't someone who simply catches the strongest Pokémon.",
  "It's someone who understands and grows alongside their Pokémon.",
  "Your journey starts now!",
];

export const StoryIntroduction: React.FC<StoryIntroductionProps> = ({
  playerName,
  avatar,
  starterId,
  onStartAdventure,
}) => {
  const [showWelcome, setShowWelcome] = useState(false);
  const welcomeRef = useRef<HTMLDivElement | null>(null);
  const starter = getStarterMeta(starterId);

  useEffect(() => {
    if (!showWelcome || !welcomeRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      welcomeRef.current,
      { opacity: 0, scale: 0.92, y: 18 },
      { opacity: 1, scale: 1, y: 0, duration: 0.45, ease: "back.out(1.4)" }
    );
  }, [showWelcome]);

  if (showWelcome) {
    return (
      <div className="intro-stage" data-testid="intro-welcome">
        <div ref={welcomeRef} className="welcome-card">
          <div className="welcome-pair">
            <TrainerAvatarArt avatar={avatar} size={96} />
            <StarterArtwork starter={starter} size={84} className="starter-float" />
          </div>
          <h2 className="welcome-title">Welcome, {playerName}!</h2>
          <p className="welcome-partner">
            Your partner: <strong>{starter.pokedex.name}</strong>
          </p>
          <button
            type="button"
            className="primary-cta welcome-start-btn"
            onClick={() => {
              soundManager.playStarterConfirm();
              soundManager.stopIntroMusic();
              onStartAdventure();
            }}
          >
            START ADVENTURE
          </button>
        </div>
      </div>
    );
  }

  return (
    <ProfessorDialogue
      testId="story-introduction"
      lines={STORY_LINES}
      continueLabel="Continue"
      onComplete={() => setShowWelcome(true)}
    />
  );
};
