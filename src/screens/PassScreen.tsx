import React, { useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import {
  ACTIVE_SEASON,
  COSMETIC_BY_ID,
  getSeasonCountdownText,
  PREMIUM_PASS_PRICE_CONFIG,
} from "../data/economy";
import { soundManager } from "../game/audio/SoundManager";
import { getPassLevel } from "../state/economyReducer";
import { useGameStore } from "../state/GameStore";
import { animateScreenEnter } from "../utils/animations";

interface PassScreenProps {
  onBack: () => void;
  onOpenAuth?: () => void;
}

export const PassScreen: React.FC<PassScreenProps> = ({ onBack, onOpenAuth }) => {
  const { state, authUser, claimPassReward, unlockPremiumPass } = useGameStore();
  const [notice, setNotice] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  const pass = state.economy.pass;
  const level = getPassLevel(pass.xp);
  const xpIntoLevel = pass.xp % ACTIVE_SEASON.xpPerLevel;
  const xpPct =
    level >= ACTIVE_SEASON.maxLevel
      ? 100
      : Math.round((xpIntoLevel / ACTIVE_SEASON.xpPerLevel) * 100);
  const countdown = getSeasonCountdownText(ACTIVE_SEASON.endDateIso);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Pokémon Pass" onBack={onBack} onOpenAuth={onOpenAuth} />
      <div className="screen-body">
        <div className="pass-hero-card">
          <div className="pass-hero-top">
            <div>
              <span className="pass-season-tag">{ACTIVE_SEASON.theme}</span>
              <h2 className="pass-season-title">{ACTIVE_SEASON.name}</h2>
              <span className="pass-countdown">⏳ {countdown}</span>
            </div>
            <div className="pass-level-badge">
              <span>LV</span>
              <strong>{level}</strong>
              <small>/{ACTIVE_SEASON.maxLevel}</small>
            </div>
          </div>

          <div className="pass-xp-bar-wrap">
            <div className="stat-track" style={{ height: 10 }}>
              <div className="stat-fill pass-xp-fill" style={{ width: `${xpPct}%` }} />
            </div>
            <span className="pass-xp-text">
              {level >= ACTIVE_SEASON.maxLevel
                ? `MAX LEVEL (${pass.xp} XP)`
                : `${xpIntoLevel} / ${ACTIVE_SEASON.xpPerLevel} XP to Level ${level + 1}`}
            </span>
          </div>

          {!pass.isPremium ? (
            <div className="pass-upgrade-row">
              <span>
                Unlock all 50 Premium rewards (cosmetics only, retroactive for earned levels!).
              </span>
              <button
                type="button"
                className="primary-cta"
                onClick={() => {
                  if (!authUser) {
                    setNotice("Sign in first to link Premium Pass (test mode) to your account.");
                    onOpenAuth?.();
                    return;
                  }
                  unlockPremiumPass();
                  soundManager.playStarterConfirm();
                  setNotice(
                    "Test mode: Season 1 Premium Pass unlocked! Claim your earned rewards below."
                  );
                }}
              >
                Unlock Premium (₹{PREMIUM_PASS_PRICE_CONFIG.priceInr} Test)
              </button>
            </div>
          ) : (
            <div className="pass-active-badge">👑 Premium Pass Active for {ACTIVE_SEASON.name}</div>
          )}

          {notice && (
            <div className="display-notice" role="status">
              {notice}
            </div>
          )}
        </div>

        {/* Horizontal 50-Level Free & Premium Track */}
        <div className="pass-track-scroll" aria-label="Pokémon Pass 50-level progression track">
          {ACTIVE_SEASON.levels.map((tier) => {
            const unlocked = level >= tier.level;
            const freeClaimed = pass.claimedFreeLevels.includes(tier.level);
            const premClaimed = pass.claimedPremiumLevels.includes(tier.level);
            const freeIcon = tier.free.accessoryId
              ? COSMETIC_BY_ID[tier.free.accessoryId]?.icon ?? "🎁"
              : "🪙";
            const premIcon = tier.premium.accessoryId
              ? COSMETIC_BY_ID[tier.premium.accessoryId]?.icon ?? "👑"
              : "🪙";

            return (
              <div key={tier.level} className={`pass-tier-col${unlocked ? " unlocked" : ""}`}>
                <div className="pass-tier-level">Lv.{tier.level}</div>

                {/* Free Track Reward */}
                <button
                  type="button"
                  className={`pass-reward-node free${freeClaimed ? " claimed" : unlocked ? " ready" : ""}`}
                  disabled={!unlocked || freeClaimed}
                  onClick={() => {
                    claimPassReward(tier.level, "free");
                    soundManager.playStarterConfirm();
                  }}
                >
                  <span className="node-track-label">FREE</span>
                  <span className="node-icon">{freeIcon}</span>
                  <span className="node-label">{tier.free.label}</span>
                  <span className="node-state">
                    {freeClaimed ? "Claimed" : unlocked ? "Claim" : "Locked"}
                  </span>
                </button>

                {/* Premium Track Reward */}
                <button
                  type="button"
                  className={`pass-reward-node premium${premClaimed ? " claimed" : unlocked && pass.isPremium ? " ready" : ""}`}
                  disabled={!unlocked || !pass.isPremium || premClaimed}
                  onClick={() => {
                    claimPassReward(tier.level, "premium");
                    soundManager.playStarterConfirm();
                  }}
                >
                  <span className="node-track-label">👑 PREM</span>
                  <span className="node-icon">{premIcon}</span>
                  <span className="node-label">{tier.premium.label}</span>
                  <span className="node-state">
                    {premClaimed
                      ? "Claimed"
                      : !pass.isPremium
                        ? "Premium"
                        : unlocked
                          ? "Claim"
                          : "Locked"}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
