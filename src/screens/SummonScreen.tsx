import gsap from "gsap";
import React, { useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { SUMMON_BANNERS } from "../data/summonBanners";
import { PITY_RULES, SUMMON_RARITY_META, SUMMON_RARITY_ORDER } from "../data/summonRates";
import { soundManager } from "../game/audio/SoundManager";
import { isBoosterActive } from "../services/BoosterService";
import { getNormalizedRates } from "../services/SummonService";
import { useGameStore } from "../state/GameStore";
import { animateScreenEnter } from "../utils/animations";

interface SummonScreenProps {
  onBack: () => void;
  onEnterEncounter: () => void;
}

export const SummonScreen: React.FC<SummonScreenProps> = ({ onBack, onEnterEncounter }) => {
  const { state, performSummon } = useGameStore();
  const [bannerId, setBannerId] = useState(SUMMON_BANNERS[0]!.id);
  const [portalBusy, setPortalBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const portalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  const banner = SUMMON_BANNERS.find((b) => b.id === bannerId) ?? SUMMON_BANNERS[0]!;
  const pity = state.gacha.pityByBanner[banner.id] ?? 0;
  const luckyActive = isBoosterActive(state.gacha.activeBoosters, "lucky_summon");
  const rates = getNormalizedRates(luckyActive, pity);
  const tickets = state.gacha.summonTickets;
  const hasEncounter =
    (state.gacha.activeEncounter?.status === "active") || state.gacha.pendingEncounters.length > 0;
  const latestResults = state.gacha.summonHistory.slice(0, 10);

  const handleSummon = (count: 1 | 10) => {
    if (tickets < count || portalBusy) return;
    setPortalBusy(true);
    soundManager.playStarterReveal();
    if (portalRef.current) {
      gsap.fromTo(
        portalRef.current,
        { scale: 0.9, rotate: -6 },
        { scale: 1.08, rotate: 6, duration: 0.28, yoyo: true, repeat: 1, ease: "power2.out" }
      );
    }
    window.setTimeout(() => {
      performSummon(banner.id, count);
      setPortalBusy(false);
    }, 320);
  };

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Pokémon Summoning" onBack={onBack} />
      <div className="screen-body">
        <div className="summon-hero" style={{ borderColor: banner.themeColor }}>
          <div>
            <h2 className="summon-title">POKÉMON SUMMONING</h2>
            <p className="summon-sub">
              Discover Pokémon hidden across the skies! (Earnable tickets only — summoned Pokémon
              must be caught in an encounter.)
            </p>
          </div>
          <div className="summon-ticket-pill" data-testid="summon-tickets">
            🎟️ {tickets} Ticket{tickets === 1 ? "" : "s"}
          </div>
        </div>

        {/* Banner Tabs */}
        <div className="select-region-tabs" role="tablist" aria-label="Summon Banners">
          {SUMMON_BANNERS.map((b) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={banner.id === b.id}
              className={`region-tab-chip${banner.id === b.id ? " active" : ""}`}
              onClick={() => setBannerId(b.id)}
            >
              {b.name.replace(" Banner", "")}
            </button>
          ))}
        </div>

        {/* Portal Card */}
        <div className="summon-portal-card" style={{ borderColor: banner.themeColor }}>
          <div ref={portalRef} className="summon-portal-orb">
            <span>{luckyActive ? "🍀" : "✨"}</span>
          </div>
          <div className="summon-portal-info">
            <h3>{banner.name}</h3>
            <p>{banner.subtitle} • Pool: {banner.poolIds.length} Pokémon</p>
            <div className="pity-bar-wrap">
              <span>
                Pity: <strong>{pity}</strong> / {PITY_RULES.hardPityAt} (Guaranteed Epic+ at{" "}
                {PITY_RULES.hardPityAt}, boosted at {PITY_RULES.softPityAt})
              </span>
              <div className="stat-track">
                <div
                  className="stat-fill"
                  style={{ width: `${Math.min(100, (pity / PITY_RULES.hardPityAt) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Visible Rarity Rates */}
        <div className="setting-card">
          <div className="setting-title">
            Disclosed Summon Rates {luckyActive ? "(🍀 Lucky Booster Active)" : "(Base)"}
          </div>
          <div className="rates-row">
            {SUMMON_RARITY_ORDER.map((r) => (
              <span
                key={r}
                className="rate-chip"
                style={{ borderColor: SUMMON_RARITY_META[r].colorHex }}
              >
                {SUMMON_RARITY_META[r].label}: <strong>{rates[r].toFixed(1)}%</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Summon Buttons */}
        <div className="display-action-row">
          <button
            type="button"
            className="secondary-cta"
            disabled={tickets < 1 || portalBusy}
            onClick={() => handleSummon(1)}
          >
            Single Summon (1 🎟️)
          </button>
          <button
            type="button"
            className="primary-cta"
            disabled={tickets < 10 || portalBusy}
            onClick={() => handleSummon(10)}
          >
            10× Summon (10 🎟️)
          </button>
        </div>

        {hasEncounter && (
          <button
            type="button"
            className="primary-cta full-width encounter-cta"
            onClick={onEnterEncounter}
          >
            🎯 Enter Wild Capture Encounter (
            {state.gacha.pendingEncounters.length +
              (state.gacha.activeEncounter?.status === "active" ? 1 : 0)}{" "}
            waiting)
          </button>
        )}

        {/* Recent History */}
        {latestResults.length > 0 && (
          <div className="setting-card">
            <div className="setting-title">Recent Summons</div>
            <div className="summon-history-grid">
              {latestResults.map((item) => (
                <div
                  key={item.txId}
                  className="summon-history-chip"
                  style={{ borderColor: SUMMON_RARITY_META[item.rarity].colorHex }}
                >
                  <strong>{item.pokemonName}</strong>
                  <span>{SUMMON_RARITY_META[item.rarity].label}</span>
                  {item.isDuplicate && <span className="dup-tag">Duplicate → Coins</span>}
                  {item.wasPityGuaranteed && <span className="pity-tag">Pity!</span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
