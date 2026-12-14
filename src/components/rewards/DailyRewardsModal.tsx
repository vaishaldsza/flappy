import gsap from "gsap";
import React, { useEffect, useRef, useState } from "react";
import { DAILY_LOGIN_REWARDS, MONTHLY_LOGIN_REWARDS } from "../../data/economy";
import { soundManager } from "../../game/audio/SoundManager";
import { getLocalDateKey } from "../../game/missions/DailyMissionService";
import { useGameStore } from "../../state/GameStore";
import { prefersReducedMotion } from "../../utils/animations";

interface DailyRewardsModalProps {
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({ onClose }) => {
  const { state, claimDailyLogin, claimMonthlyLogin } = useGameStore();
  const [tab, setTab] = useState<"daily" | "monthly">("daily");
  const [justClaimedText, setJustClaimedText] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const todayKey = getLocalDateKey();
  const dl = state.economy.dailyLogin;
  const ml = state.economy.monthlyLogin;
  const dailyAvailable = dl.lastClaimDate !== todayKey;
  const nextDailyDay = dailyAvailable
    ? dl.lastClaimDate
      ? dl.currentDay === 7
        ? 1
        : (dl.currentDay % 7) + 1
      : dl.currentDay
    : dl.currentDay;

  const monthlyAvailable = ml.lastClaimDate !== todayKey && ml.claimedDays.length < 30;
  const nextMonthlyDay = Math.min(30, ml.claimedDays.length + 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pulseReward = () => {
    if (cardRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        cardRef.current,
        { scale: 0.97 },
        { scale: 1.02, duration: 0.16, yoyo: true, repeat: 1, ease: "power1.inOut" }
      );
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Login Rewards"
      onClick={onClose}
    >
      <div
        ref={cardRef}
        className="modal-card rewards-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rewards-header">
          <div>
            <h3>🎁 Login Rewards</h3>
            <p className="rewards-sub">
              Streak: <strong>{dl.streak} day{dl.streak === 1 ? "" : "s"}</strong>
              {dailyAvailable ? " • Reward ready!" : " • Come back tomorrow"}
            </p>
          </div>
          <button type="button" className="mini-btn" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="tab-pill-row" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "daily"}
            className={`region-tab-chip${tab === "daily" ? " active" : ""}`}
            onClick={() => setTab("daily")}
          >
            7-Day Cycle {dailyAvailable ? "●" : ""}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "monthly"}
            className={`region-tab-chip${tab === "monthly" ? " active" : ""}`}
            onClick={() => setTab("monthly")}
          >
            30-Day Calendar {monthlyAvailable ? "●" : ""}
          </button>
        </div>

        {dl.brokenStreakNotice && tab === "daily" && (
          <div className="streak-broken-banner">
            Your login streak reset because a day was missed. Claim today to start a new streak!
          </div>
        )}

        {justClaimedText && (
          <div className="display-notice" role="status">
            Claimed: {justClaimedText}
          </div>
        )}

        {tab === "daily" ? (
          <>
            <div className="daily-reward-grid">
              {DAILY_LOGIN_REWARDS.map((entry) => {
                const isClaimed =
                  !dailyAvailable && entry.day <= dl.currentDay
                    ? true
                    : dailyAvailable && dl.lastClaimDate && dl.currentDay !== 7 && entry.day < nextDailyDay;
                const isToday = entry.day === nextDailyDay && dailyAvailable;
                return (
                  <div
                    key={entry.day}
                    className={`reward-day-card${isToday ? " is-today" : ""}${isClaimed ? " is-claimed" : ""}${entry.day === 7 ? " is-day-seven" : ""}`}
                  >
                    <span className="reward-day-num">Day {entry.day}</span>
                    <span className="reward-day-icon">
                      {entry.reward.accessoryId ? "🎁" : "🪙"}
                    </span>
                    <span className="reward-day-label">{entry.reward.label}</span>
                    {isClaimed && <span className="reward-day-badge">Claimed</span>}
                    {isToday && <span className="reward-day-badge today">Today</span>}
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="primary-cta full-width"
              disabled={!dailyAvailable}
              onClick={() => {
                const rewardDef = DAILY_LOGIN_REWARDS.find((r) => r.day === nextDailyDay);
                claimDailyLogin(todayKey);
                soundManager.playStarterConfirm();
                pulseReward();
                if (rewardDef) setJustClaimedText(rewardDef.reward.label);
              }}
            >
              {dailyAvailable ? `Claim Day ${nextDailyDay} Reward` : "Claimed Today ✅"}
            </button>
          </>
        ) : (
          <>
            <div className="monthly-reward-grid">
              {MONTHLY_LOGIN_REWARDS.map((entry) => {
                const claimed = ml.claimedDays.includes(entry.day);
                const isNext = entry.day === nextMonthlyDay && monthlyAvailable;
                const isMilestone = entry.day === 10 || entry.day === 20 || entry.day === 30;
                return (
                  <div
                    key={entry.day}
                    className={`monthly-day-cell${claimed ? " claimed" : ""}${isNext ? " today" : ""}${isMilestone ? " milestone" : ""}`}
                    title={entry.reward.label}
                  >
                    <span className="monthly-num">D{entry.day}</span>
                    <span className="monthly-icon">
                      {entry.reward.accessoryId ? "💎" : entry.reward.balls ? "🔴" : "🪙"}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="rewards-sub">
              Progress: {ml.claimedDays.length}/30 days claimed ({ml.monthKey}) • Next:{" "}
              <strong>{MONTHLY_LOGIN_REWARDS[nextMonthlyDay - 1]?.reward.label}</strong>
            </p>
            <button
              type="button"
              className="primary-cta full-width"
              disabled={!monthlyAvailable}
              onClick={() => {
                const rewardDef = MONTHLY_LOGIN_REWARDS[nextMonthlyDay - 1];
                claimMonthlyLogin(nextMonthlyDay, todayKey);
                soundManager.playStarterConfirm();
                pulseReward();
                if (rewardDef) setJustClaimedText(rewardDef.reward.label);
              }}
            >
              {monthlyAvailable ? `Claim Monthly Day ${nextMonthlyDay}` : "Monthly Reward Claimed ✅"}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
