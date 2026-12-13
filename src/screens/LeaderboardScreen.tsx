import React, { useCallback, useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { WORLDS } from "../data/worlds";
import { GameModeId, MODES } from "../game/config";
import { LeaderboardEntry } from "../services/LeaderboardService";
import { useGameStore } from "../state/GameStore";
import { animateScreenEnter } from "../utils/animations";

interface LeaderboardScreenProps {
  onBack: () => void;
  onOpenAuth?: () => void;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  onBack,
  onOpenAuth,
}) => {
  const { authUser, leaderboardService } = useGameStore();
  const [mode, setMode] = useState<GameModeId>("classic");
  const [worldFilter, setWorldFilter] = useState<string>("all");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [top, rank] = await Promise.all([
        leaderboardService.fetchTop({
          mode,
          worldId: worldFilter === "all" ? undefined : worldFilter,
          limit: 50,
        }),
        leaderboardService.fetchMyRank(mode),
      ]);
      setEntries(top);
      setMyRank(rank);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load leaderboard");
    } finally {
      setLoading(false);
    }
  }, [leaderboardService, mode, worldFilter]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const inTop = entries.some((e) => e.isCurrentUser);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Leaderboard" onBack={onBack} onOpenAuth={onOpenAuth} />
      <div className="screen-body">
        {!authUser && (
          <div className="guest-prompt">
            <span>Sign in to join the global board.</span>
            {onOpenAuth && (
              <button type="button" className="mini-buy-btn" onClick={onOpenAuth}>
                Sign In
              </button>
            )}
          </div>
        )}

        <div className="lb-tabs" role="tablist" aria-label="Leaderboard Modes">
          {(Object.values(MODES) as Array<(typeof MODES)[GameModeId]>).map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              className={`lb-tab${mode === m.id ? " active" : ""}`}
              onClick={() => setMode(m.id)}
            >
              {m.icon} {m.name}
            </button>
          ))}
        </div>

        <div className="lb-controls">
          <select
            aria-label="Filter by world"
            className="lb-select"
            value={worldFilter}
            onChange={(e) => setWorldFilter(e.target.value)}
          >
            <option value="all">All Worlds</option>
            {WORLDS.map((w) => (
              <option key={w.id} value={w.id}>
                {w.icon} {w.name}
              </option>
            ))}
          </select>

          <button type="button" className="mini-btn" onClick={() => void loadBoard()}>
            ↻ Refresh
          </button>
        </div>

        {loading && <p className="info-note">Loading leaderboard...</p>}
        {error && <p className="auth-error">{error}</p>}

        {!loading && !error && entries.length === 0 && (
          <p className="info-note">No scores recorded yet for this mode.</p>
        )}

        <div className="lb-list">
          {entries.map((entry) => (
            <div
              key={`${entry.rank}-${entry.displayName}`}
              className={`lb-row${entry.isCurrentUser ? " highlight" : ""}`}
            >
              <span className="lb-mode">
                #{entry.rank} {entry.displayName}
              </span>
              <span className="lb-score">{entry.score}</span>
            </div>
          ))}
        </div>

        {!inTop && myRank && (
          <div className="lb-my-rank">
            Your Rank: #{myRank.rank} — {myRank.score} pts
          </div>
        )}
      </div>
    </div>
  );
};
