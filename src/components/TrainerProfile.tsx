import React, { useEffect } from "react";
import { POKEDEX_ENTRIES } from "../data/pokedex";
import { getStarterMeta } from "../data/starters";
import { useGameStore } from "../state/GameStore";
import { StarterArtwork } from "./intro/StarterArtwork";
import { TrainerAvatarArt } from "./intro/TrainerAvatarArt";

interface TrainerProfileProps {
  onClose: () => void;
  onReplayIntro: () => void;
}

export function computeTrainerLevel(state: {
  bestScores: Record<string, number>;
  completedChallenges: string[];
  ownedPokemonIds: string[];
  evolvedPokemonIds: string[];
}): number {
  const bestTotal = Object.values(state.bestScores).reduce((sum, v) => sum + (v ?? 0), 0);
  const xp =
    bestTotal * 5 +
    state.completedChallenges.length * 40 +
    state.ownedPokemonIds.length * 30 +
    state.evolvedPokemonIds.length * 60;
  return Math.max(1, 1 + Math.floor(xp / 100));
}

export const TrainerProfile: React.FC<TrainerProfileProps> = ({ onClose, onReplayIntro }) => {
  const { state } = useGameStore();
  const avatar = state.trainerIntro.avatar ?? "boy";
  const starter = getStarterMeta(state.trainerIntro.starterPokemonId ?? "pikachu");
  const level = computeTrainerLevel(state);
  const totalPokedex = POKEDEX_ENTRIES.length;
  const discoveredCount = state.ownedPokemonIds.length + (starter.isDirectlyPlayable ? 0 : 1);
  const pct = Math.min(100, Math.round((discoveredCount / Math.max(1, totalPokedex)) * 100));
  const bestOverall = Math.max(0, ...Object.values(state.bestScores));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Trainer Profile"
      onClick={onClose}
    >
      <div className="modal-card trainer-profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="trainer-profile-header">
          <div className="trainer-profile-avatars">
            <TrainerAvatarArt avatar={avatar} size={74} />
            <StarterArtwork starter={starter} size={56} />
          </div>
          <div className="trainer-profile-identity">
            <h3>{state.profile.name || "Trainer"}</h3>
            <span className="trainer-level-badge">Level {level} Sky Trainer</span>
            <span className="trainer-partner-line">
              Partner: <strong>{starter.pokedex.name}</strong>
            </span>
          </div>
        </div>

        <div className="trainer-profile-stats">
          <div className="trainer-stat-box">
            <span className="trainer-stat-label">Best Score</span>
            <span className="trainer-stat-val">{bestOverall}</span>
          </div>
          <div className="trainer-stat-box">
            <span className="trainer-stat-label">Owned</span>
            <span className="trainer-stat-val">{state.ownedPokemonIds.length}</span>
          </div>
          <div className="trainer-stat-box">
            <span className="trainer-stat-label">Pokédex</span>
            <span className="trainer-stat-val">
              {discoveredCount}/{totalPokedex} ({pct}%)
            </span>
          </div>
          <div className="trainer-stat-box">
            <span className="trainer-stat-label">Challenges</span>
            <span className="trainer-stat-val">{state.completedChallenges.length}</span>
          </div>
        </div>

        {state.trainerIntro.createdAt && (
          <p className="trainer-since-text">
            Journey started {new Date(state.trainerIntro.createdAt).toLocaleDateString()}
          </p>
        )}

        <div className="modal-actions">
          <button type="button" className="secondary-cta" onClick={onReplayIntro}>
            Replay Intro
          </button>
          <button type="button" className="primary-cta" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
