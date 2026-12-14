import React, { useEffect, useRef } from "react";
import { TopBar } from "../components/TopBar";
import {
  CHALLENGES,
  CLASSIC_DIFFICULTIES,
  ClassicDifficulty,
  GameModeId,
  MODES,
} from "../game/config";
import { useGameStore } from "../state/GameStore";
import { animateCardsStagger, animateScreenEnter } from "../utils/animations";

interface ModeSelectScreenProps {
  onBack: () => void;
  onNext: () => void;
}

export const ModeSelectScreen: React.FC<ModeSelectScreenProps> = ({ onBack, onNext }) => {
  const { state, setMode, setClassicDifficulty, setChallengeIndex } = useGameStore();
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const c1 = animateScreenEnter(rootRef.current);
    const c2 = animateCardsStagger(rootRef.current, ".mode-card");
    return () => {
      c1?.revert();
      c2?.revert();
    };
  }, []);

  const currentChallenge = CHALLENGES[state.challengeIndex] ?? CHALLENGES[0]!;
  const challengeDone = state.completedChallenges.includes(currentChallenge.id);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Select Mode" onBack={onBack} />
      <div className="screen-body">
        <div className="mode-grid" role="listbox" aria-label="Game Modes">
          {(Object.values(MODES) as Array<(typeof MODES)[GameModeId]>).map((mode) => {
            const selected = state.selectedMode === mode.id;
            const best = state.bestScores[mode.id] ?? 0;
            return (
              <button
                key={mode.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`mode-card${selected ? " selected" : ""}`}
                onClick={() => setMode(mode.id)}
              >
                <div className="mode-card-head">
                  <span className="mode-card-title">
                    {mode.icon} {mode.name}
                  </span>
                  <span className="mode-card-best">Best {best}</span>
                </div>
                <p className="mode-card-desc">{mode.desc}</p>
              </button>
            );
          })}
        </div>

        {state.selectedMode === "classic" && (
          <div className="difficulty-bar" role="radiogroup" aria-label="Classic difficulty">
            <span className="difficulty-bar-label">Classic Difficulty</span>
            <div className="difficulty-options">
              {(["easy", "intermediate", "hard"] as ClassicDifficulty[]).map((diffId) => {
                const diff = CLASSIC_DIFFICULTIES[diffId];
                const active = state.classicDifficulty === diffId;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`difficulty-btn difficulty-${diff.id}${active ? " selected" : ""}`}
                    onClick={() => setClassicDifficulty(diff.id)}
                  >
                    <span className="difficulty-btn-title">
                      <span aria-hidden="true">{diff.icon}</span> {diff.label}
                    </span>
                    <span className="difficulty-btn-desc">{diff.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {state.selectedMode === "challenge" && (
          <div className="challenge-bar">
            <span className="challenge-label">
              Mission {state.challengeIndex + 1}/{CHALLENGES.length}: {currentChallenge.desc}
              {challengeDone ? " ✅" : ""}
            </span>
            <div className="challenge-nav">
              <button
                type="button"
                className="mini-btn"
                aria-label="Previous mission"
                onClick={() =>
                  setChallengeIndex(
                    (state.challengeIndex - 1 + CHALLENGES.length) % CHALLENGES.length
                  )
                }
              >
                ◀
              </button>
              <button
                type="button"
                className="mini-btn"
                aria-label="Next mission"
                onClick={() => setChallengeIndex((state.challengeIndex + 1) % CHALLENGES.length)}
              >
                ▶
              </button>
            </div>
          </div>
        )}

        <button type="button" className="primary-cta full-width" onClick={onNext}>
          Next: Choose Pokémon ▶
        </button>
      </div>
    </div>
  );
};
