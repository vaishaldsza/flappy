import React from "react";
import { useGameStore } from "../state/GameStore";

export type ScreenId =
  | "story_intro"
  | "main_menu"
  | "mode_select"
  | "pokemon_select"
  | "world_select"
  | "game"
  | "results"
  | "shop"
  | "pokedex"
  | "missions"
  | "pass"
  | "wallet"
  | "summon"
  | "encounter"
  | "boosters"
  | "inventory"
  | "leaderboard"
  | "settings";

interface TopBarProps {
  title: string;
  onBack?: () => void;
  onOpenAuth?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ title, onBack, onOpenAuth }) => {
  const { state, authUser, syncStatus } = useGameStore();

  const statusBadge =
    authUser === null
      ? null
      : syncStatus === "synced"
        ? "Synced"
        : syncStatus === "pending"
          ? "Sync pending"
          : "Offline";

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        {onBack && (
          <button type="button" className="nav-back-btn" aria-label="Back" onClick={onBack}>
            ◀
          </button>
        )}
        <div className="top-title-stack">
          <span className="top-bar-title">{title}</span>
          <button
            type="button"
            className="profile-chip"
            onClick={onOpenAuth}
            title="Account & Cloud Save"
          >
            <span>👤 {authUser ? authUser.displayName : "Guest"}</span>
            {statusBadge && <span className={`sync-dot ${syncStatus}`}>{statusBadge}</span>}
          </button>
        </div>
      </div>
      <div className="currency-group" aria-label="Currencies">
        <span className="currency-pill" title="Coins">
          <span aria-hidden="true">🪙</span>
          <span data-testid="top-coins">{state.coins}</span>
        </span>
        <span className="currency-pill" title="Poké Balls">
          <span aria-hidden="true">🔴</span>
          <span data-testid="top-balls">{state.pokeBalls}</span>
        </span>
      </div>
    </header>
  );
};
