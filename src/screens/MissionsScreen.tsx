import React, { useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { EXTENDED_MISSIONS, MissionCategory } from "../data/economy";
import { DAILY_MISSIONS } from "../data/missions";
import { soundManager } from "../game/audio/SoundManager";
import {
  getMsUntilLocalMidnight,
  getStreakBonusMultiplier,
} from "../game/missions/DailyMissionService";
import { useGameStore } from "../state/GameStore";
import { animateCardsStagger, animateScreenEnter } from "../utils/animations";

interface MissionsScreenProps {
  onBack: () => void;
  onOpenPass?: () => void;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export const MissionsScreen: React.FC<MissionsScreenProps> = ({ onBack, onOpenPass }) => {
  const { state, claimDailyMission, claimExtendedMission } = useGameStore();
  const [category, setCategory] = useState<MissionCategory>("daily");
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
  }, [category]);

  const dm = state.dailyMissions;
  const em = state.economy.extendedMissions;
  const isPremium = state.economy.pass.isPremium;
  const bonusPct = Math.round((getStreakBonusMultiplier(dm.streak) - 1) * 100);

  const categoryMissions = EXTENDED_MISSIONS.filter((m) => m.category === category);
  const freeExt = categoryMissions.filter((m) => m.track === "free");
  const premiumExt = categoryMissions.filter((m) => m.track === "premium");

  const getProgressAndClaimed = (cat: MissionCategory, id: string) => {
    if (cat === "daily") {
      return {
        prog: em.dailyProgress[id] ?? 0,
        claimed: em.dailyClaimedIds.includes(id),
      };
    }
    if (cat === "weekly") {
      return {
        prog: em.weeklyProgress[id] ?? 0,
        claimed: em.weeklyClaimedIds.includes(id),
      };
    }
    return {
      prog: em.monthlyProgress[id] ?? 0,
      claimed: em.monthlyClaimedIds.includes(id),
    };
  };

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Missions" onBack={onBack} />
      <div className="screen-body">
        <div className="tab-pill-row" role="tablist" aria-label="Mission Categories">
          <button
            type="button"
            role="tab"
            aria-selected={category === "daily"}
            className={`region-tab-chip${category === "daily" ? " active" : ""}`}
            onClick={() => setCategory("daily")}
          >
            Daily
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={category === "weekly"}
            className={`region-tab-chip${category === "weekly" ? " active" : ""}`}
            onClick={() => setCategory("weekly")}
          >
            Weekly ({em.weekKey})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={category === "monthly"}
            className={`region-tab-chip${category === "monthly" ? " active" : ""}`}
            onClick={() => setCategory("monthly")}
          >
            Monthly ({em.monthKey})
          </button>
        </div>

        <div className="streak-banner">
          <span>
            {category === "daily" ? (
              <>
                🔥 Streak: <strong>{dm.streak} day{dm.streak === 1 ? "" : "s"}</strong> (+{bonusPct}%
                coins)
              </>
            ) : (
              <>
                ⭐ Pass: <strong>{isPremium ? "Premium Active" : "Free Track"}</strong>
              </>
            )}
          </span>
          <span className="reset-timer">
            {category === "daily"
              ? `Resets in ${countdown}`
              : category === "weekly"
                ? "Resets Monday"
                : "Resets 1st of month"}
          </span>
        </div>

        {/* Free Missions */}
        <div className="mission-list">
          {category === "daily" &&
            dm.missionIds.map((id) => {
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
                      {def.reward.balls ? `+${def.reward.balls}🔴 ` : ""}+75 XP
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
                    onClick={() => {
                      if (claimDailyMission(id)) soundManager.playStarterConfirm();
                    }}
                  >
                    {claimed ? "Claimed ✅" : ready ? "Claim Reward" : "In Progress"}
                  </button>
                </div>
              );
            })}

          {freeExt.map((def) => {
            const { prog, claimed } = getProgressAndClaimed(def.category, def.id);
            const pct = Math.min(100, (prog / def.target) * 100);
            const ready = prog >= def.target && !claimed;

            return (
              <div key={def.id} className={`daily-card${claimed ? " claimed" : ""}`}>
                <div className="daily-top">
                  <span className="mission-title">
                    {def.title} — <span className="mission-sub-inline">{def.description}</span>
                  </span>
                  <span className="daily-reward">{def.reward.label}</span>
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
                  onClick={() => {
                    claimExtendedMission(def.id);
                    soundManager.playStarterConfirm();
                  }}
                >
                  {claimed ? "Claimed ✅" : ready ? "Claim Reward" : "In Progress"}
                </button>
              </div>
            );
          })}
        </div>

        {/* Premium Track Missions */}
        {premiumExt.length > 0 && (
          <div className="premium-missions-section">
            <div className="premium-section-head">
              <span>👑 Premium Pass Missions</span>
              {!isPremium && onOpenPass && (
                <button type="button" className="mini-buy-btn" onClick={onOpenPass}>
                  View Pass
                </button>
              )}
            </div>
            <div className="mission-list">
              {premiumExt.map((def) => {
                const { prog, claimed } = getProgressAndClaimed(def.category, def.id);
                const pct = Math.min(100, (prog / def.target) * 100);
                const ready = isPremium && prog >= def.target && !claimed;

                return (
                  <div
                    key={def.id}
                    className={`daily-card premium-mission-card${claimed ? " claimed" : ""}${!isPremium ? " locked-premium" : ""}`}
                  >
                    <div className="daily-top">
                      <span className="mission-title">
                        👑 {def.title} — <span className="mission-sub-inline">{def.description}</span>
                      </span>
                      <span className="daily-reward">{def.reward.label}</span>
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
                      onClick={() => {
                        claimExtendedMission(def.id);
                        soundManager.playStarterConfirm();
                      }}
                    >
                      {claimed
                        ? "Claimed ✅"
                        : !isPremium
                          ? "🔒 Premium Pass Required"
                          : ready
                            ? "Claim Reward"
                            : "In Progress"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
