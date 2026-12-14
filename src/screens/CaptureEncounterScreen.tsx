import gsap from "gsap";
import React, { useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { POKE_BALL_CATALOG, PokeBallId } from "../data/pokeBalls";
import { SUMMON_RARITY_META } from "../data/summonRates";
import { soundManager } from "../game/audio/SoundManager";
import { isBoosterActive } from "../services/BoosterService";
import { calculateEffectiveCatchRate } from "../services/CaptureService";
import { useGameStore } from "../state/GameStore";
import { animateScreenEnter } from "../utils/animations";

interface CaptureEncounterScreenProps {
  onBack: () => void;
}

export const CaptureEncounterScreen: React.FC<CaptureEncounterScreenProps> = ({ onBack }) => {
  const { state, attemptCapture, nextEncounter } = useGameStore();
  const [throwing, setThrowing] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const artRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  const enc = state.gacha.activeEncounter;
  const hasCatchBooster = isBoosterActive(state.gacha.activeBoosters, "catch_booster");

  if (!enc) {
    return (
      <div ref={rootRef} className="screen-shell">
        <TopBar title="Capture Encounter" onBack={onBack} />
        <div className="screen-body">
          <div className="setting-card" style={{ textAlign: "center" }}>
            <h3>No Active Encounter</h3>
            <p className="setting-sub">Summon a Pokémon to start a wild capture encounter!</p>
            <button type="button" className="primary-cta" style={{ marginTop: 10 }} onClick={onBack}>
              Back to Summon
            </button>
          </div>
        </div>
      </div>
    );
  }

  const rarityMeta = SUMMON_RARITY_META[enc.rarity];
  const remainingAttempts = Math.max(0, enc.maxAttempts - enc.attemptsUsed);
  const artworkUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${enc.nationalId}.png`;

  const handleThrow = (ballId: PokeBallId) => {
    if (throwing || enc.status !== "active") return;
    if ((state.gacha.ballInventory[ballId] ?? 0) <= 0) return;

    setThrowing(true);
    soundManager.playFlap(320, 620, "triangle");
    if (artRef.current) {
      gsap.fromTo(
        artRef.current,
        { scale: 1, x: 0 },
        { scale: 0.72, x: 10, duration: 0.22, yoyo: true, repeat: 2, ease: "power1.inOut" }
      );
    }
    window.setTimeout(() => {
      attemptCapture(ballId);
      setThrowing(false);
    }, 380);
  };

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Wild Encounter" onBack={onBack} />
      <div className="screen-body">
        <div className="encounter-stage" style={{ borderColor: rarityMeta.colorHex }}>
          <div className="encounter-top">
            <span className="rarity-badge" style={{ backgroundColor: rarityMeta.colorHex }}>
              {rarityMeta.label}
            </span>
            <span className="encounter-attempts">
              Attempts: {remainingAttempts} / {enc.maxAttempts}
            </span>
          </div>

          <img
            ref={artRef}
            src={artworkUrl}
            alt={enc.pokemonName}
            width={144}
            height={144}
            className={`encounter-art${enc.status === "caught" ? " caught" : ""}`}
          />

          <h2 className="encounter-name">{enc.pokemonName}</h2>
          <p className="encounter-dialogue">
            {enc.lastMessage ?? `A wild ${enc.pokemonName} appeared!`}
          </p>
          {hasCatchBooster && (
            <span className="booster-active-tag">🎯 Catch Rate Booster Active (+15%)</span>
          )}
        </div>

        {enc.status === "active" ? (
          <div className="ball-choice-grid">
            {POKE_BALL_CATALOG.map((ball) => {
              const qty = state.gacha.ballInventory[ball.id] ?? 0;
              const chance = calculateEffectiveCatchRate({
                rarity: enc.rarity,
                ballId: ball.id,
                encounter: enc,
                hasCatchBooster,
              });
              return (
                <button
                  key={ball.id}
                  type="button"
                  className="ball-choice-btn"
                  disabled={qty <= 0 || throwing}
                  onClick={() => handleThrow(ball.id)}
                >
                  <span className="ball-choice-icon">{ball.icon}</span>
                  <span className="ball-choice-name">{ball.name}</span>
                  <span className="ball-choice-chance">{chance}% chance</span>
                  <span className="ball-choice-qty">×{qty}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="display-action-row">
            {state.gacha.pendingEncounters.length > 0 && (
              <button
                type="button"
                className="primary-cta"
                onClick={() => {
                  nextEncounter();
                  soundManager.playMenuTransition();
                }}
              >
                Next Encounter ({state.gacha.pendingEncounters.length} left) ▶
              </button>
            )}
            <button type="button" className="secondary-cta" onClick={onBack}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
