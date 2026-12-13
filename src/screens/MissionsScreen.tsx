import React, { useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { DAILY_MISSIONS } from "../data/missions";
import {
  getMsUntilLocalMidnight,
  getStreakBonusMultiplier,
} from "../game/missions/DailyMissionService";
import { useGameStore } from "../state/GameStore";
import { animateCardsStagger, animateScreenEnter } from "../utils/animations";

interface MissionsScreenProps {
  onBack: () => void;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export const MissionsScreen: React.FC<MissionsScreenProps> = ({ onBack }) => {
  const { state, claimDailyMission } = useGameStore();
  const [countdown, setCountdown] = useState(() => formatCountdown(getMsUntilLocalMidnight()));
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const c1 = animateScreenEnter(rootRef.current);
    const c2 = animateCardsStagger(rootRef.current, ".daily-card");
    const timer = window.setInterval(() => {
      setCountdown(formatCountdown(getMsUntilLocalMidnight()));
    }, 1000);
    return () => {
      window.clearInterval(timer);
      c1?.revert();
      c2?.revert();
    };
  }, []);

  const dm = state.dailyMissions;
  const bonusPct = Math.round((getStreakBonusMultiplier(dm.streak) - 1) * 100);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Daily Missions" onBack={onBack} />
      <div className="screen-body">
        <div className="streak-banner">
          <span>
            🔥 Streak: <strong>{dm.streak} day{dm.streak === 1 ? "" : "s"}</strong> (+{bonusPct}%
            coins)
          </span>
          <span className="reset-timer">Resets in {countdown}</span>
        </div>

        <div className="mission-list">
          {dm.missionIds.map((id) => {
            const def = DAILY_MISSIONS.find((m) => m.id === id);
            if (!def) return null;
            const prog = dm.progress[id] ?? 0;
            const pct = Math.min(100, (prog / def.target) * 100);
            const claimed = dm.claimedIds.includes(id);
            const ready = prog >= def.target && !claimed;

            return (
              <div key={id} className={`daily-card${claimed ? " claimed" : ""}`}>
                <div className="daily-top">
                  <span className="mission-title">{def.text}</span>
                  <span className="daily-reward">
                    {def.reward.coins ? `+${def.reward.coins}🪙 ` : ""}
                    {def.reward.balls ? `+${def.reward.balls}🔴` : ""}
                  </span>
                </div>

                <div className="daily-progress-row">
                  <div className="stat-track" style={{ flex: 1 }}>
                    <div className="stat-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="daily-count">
                    {Math.min(prog, def.target)}/{def.target}
                  </span>
                </div>

                <button
                  type="button"
                  className={claimed ? "secondary-cta" : "primary-cta"}
                  disabled={!ready}
                  onClick={() => claimDailyMission(id)}
                >
                  {claimed ? "Claimed ✅" : ready ? "Claim Reward" : "In Progress"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
