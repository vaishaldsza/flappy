import React from "react";
import { PlayerSaveData } from "../state/StorageAdapter";

export type MigrationChoice = "merge" | "use_cloud" | "keep_separate";

interface MigrationModalProps {
  localData: PlayerSaveData;
  onChoose: (choice: MigrationChoice) => void;
}

export const MigrationModal: React.FC<MigrationModalProps> = ({ localData, onChoose }) => {
  const topBest = Math.max(0, ...Object.values(localData.bestScores));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Upload guest progress"
    >
      <div className="modal-card migration-card">
        <h3>Upload your guest progress?</h3>
        <p className="info-note">We found local progress on this device:</p>

        <div className="migration-summary">
          <div>🪙 Coins: {localData.coins}</div>
          <div>🔴 Poké Balls: {localData.pokeBalls}</div>
          <div>🐤 Pokémon Owned: {localData.ownedPokemonIds.length}</div>
          <div>🏆 Top Best Score: {topBest}</div>
        </div>

        <div className="btn-stack">
          <button
            type="button"
            className="primary-cta"
            onClick={() => onChoose("merge")}
          >
            Merge (Recommended)
          </button>
          <button
            type="button"
            className="secondary-cta"
            onClick={() => onChoose("use_cloud")}
          >
            Use Cloud Data
          </button>
          <button
            type="button"
            className="secondary-cta"
            onClick={() => onChoose("keep_separate")}
          >
            Keep Guest Data Separate
          </button>
        </div>
      </div>
    </div>
  );
};
