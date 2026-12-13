import React from "react";
import { ABILITIES } from "../data/abilities";
import { getPokemonById } from "../data/pokemon";
import { AbilitySnapshot } from "../game/abilities/AbilityController";
import { BossStateSnapshot } from "../game/boss/BossController";
import { EventBus, HudUpdatePayload } from "../game/bridge/EventBus";
import { GameState, MODES, POWERUP_META } from "../game/config";
import { useGameStore } from "../state/GameStore";

interface GameHudOverlayProps {
  gameState: GameState;
  hud: HudUpdatePayload;
  abilityState: AbilitySnapshot;
  bossState: BossStateSnapshot | null;
  hazardWarning: string | null;
  banner: string | null;
  onExitToMenu: () => void;
}

export const GameHudOverlay: React.FC<GameHudOverlayProps> = ({
  gameState,
  hud,
  abilityState,
  bossState,
  hazardWarning,
  banner,
  onExitToMenu,
}) => {
  const { state, setMuted } = useGameStore();
  const currentMode = MODES[hud.modeId];
  const activePokemon = getPokemonById(state.selectedPokemonId);
  const isEvolved = state.evolvedPokemonIds.includes(activePokemon.id);
  const abilityDef = ABILITIES[abilityState.id];
  const modeBest = Math.max(state.bestScores[hud.modeId] ?? 0, hud.score);

  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  let ringProgress = 1;
  if (abilityState.state === "active" && abilityState.duration > 0) {
    ringProgress = abilityState.remaining / abilityState.duration;
  } else if (abilityState.state === "cooldown" && abilityState.cooldown > 0) {
    ringProgress = 1 - abilityState.cooldownRemaining / abilityState.cooldown;
  }
  const ringOffset = ringCircumference * (1 - Math.max(0, Math.min(1, ringProgress)));

  const bossActive = bossState && bossState.phase !== "idle" && bossState.phase !== "defeated";
  const bossPct = bossActive
    ? Math.max(0, ((bossState.total - bossState.patternIndex) / bossState.total) * 100)
    : 0;

  return (
    <>
      <div className="top-controls">
        {(gameState === "playing" || gameState === "paused") && (
          <button
            className="icon-btn"
            type="button"
            aria-label="Pause game"
            title="Pause (P / Esc)"
            onClick={() => EventBus.emit(gameState === "paused" ? "resume" : "pause")}
          >
            <span aria-hidden="true">⏸</span>
          </button>
        )}
        <button
          className="icon-btn"
          type="button"
          aria-label={state.settings.muted ? "Unmute sound" : "Mute sound"}
          aria-pressed={state.settings.muted}
          title="Toggle sound (M)"
          onClick={() => setMuted(!state.settings.muted)}
        >
          <span aria-hidden="true">{state.settings.muted ? "🔇" : "🔊"}</span>
        </button>
      </div>

      <div className="hud">
        <div className="hud-top">
          <div className="hud-meta">
            <span className="hud-pill mode-pill">
              {currentMode.icon} {currentMode.name}
            </span>
            <span className="hud-pill">
              {isEvolved ? activePokemon.evolutions[0].name : activePokemon.name}
            </span>
            <span className="hud-pill">Best: {modeBest}</span>
          </div>
          {hud.modeInfoText && <div className="hud-mode-info">{hud.modeInfoText}</div>}
          {hazardWarning && <div className="hazard-pill">{hazardWarning}</div>}
        </div>

        {bossActive && (
          <div className="boss-bar" aria-label="Boss progress">
            <div className="boss-bar-head">
              <span>👾 {bossState.name}</span>
              <span>
                Pattern {Math.min(bossState.patternIndex + 1, bossState.total)}/{bossState.total}
              </span>
            </div>
            <div className="powerup-bar-track">
              <div
                className="powerup-bar-fill"
                style={{ width: `${bossPct}%`, background: "#ef4444" }}
              />
            </div>
          </div>
        )}

        <div className="powerup-hud">
          {hud.activePowerUps.map((p) => {
            const meta = POWERUP_META[p.type];
            return (
              <div key={p.type} className="powerup-pill">
                <span>{meta.icon}</span>
                <div className="powerup-bar-track">
                  <div
                    className="powerup-bar-fill"
                    style={{ width: `${p.pct.toFixed(1)}%`, background: meta.colorHex }}
                  />
                </div>
                <span>{p.text}</span>
              </div>
            );
          })}
        </div>
      </div>

      {(gameState === "playing" || gameState === "paused") && (
        <button
          type="button"
          className={`ability-btn ${abilityState.state}`}
          aria-label={`${abilityDef.name} (${abilityState.state})`}
          title={`${abilityDef.name} (Shift / E)`}
          disabled={abilityState.state !== "ready" || gameState !== "playing"}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            EventBus.emit("trigger-ability");
          }}
        >
          <svg className="ability-ring" viewBox="0 0 52 52" aria-hidden="true">
            <circle className="ability-ring-bg" cx="26" cy="26" r={ringRadius} />
            <circle
              className="ability-ring-fg"
              cx="26"
              cy="26"
              r={ringRadius}
              stroke={abilityDef.colorHex}
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
            />
          </svg>
          <span className="ability-icon" aria-hidden="true">
            {abilityDef.icon}
          </span>
          <span className="ability-timer">
            {abilityState.state === "ready"
              ? "Shift"
              : abilityState.state === "active"
                ? `${abilityState.remaining.toFixed(1)}s`
                : `${Math.ceil(abilityState.cooldownRemaining)}s`}
          </span>
        </button>
      )}

      {banner && (
        <div className="center-banner" aria-live="polite">
          {banner}
        </div>
      )}

      {gameState === "ready" && (
        <div className="ready-overlay">
          <div className="ready-pill">
            Tap / Space to Flap • Shift / E for {abilityDef.name}
          </div>
        </div>
      )}

      {gameState === "paused" && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <div className="card">
            <h2 id="pause-title" className="card-title">
              Paused
            </h2>
            <div className="btn-stack">
              <button
                className="primary-cta"
                type="button"
                onClick={() => EventBus.emit("resume")}
              >
                Resume
              </button>
              <button
                className="secondary-cta"
                type="button"
                onClick={() => EventBus.emit("restart")}
              >
                Restart
              </button>
              <button
                className="secondary-cta"
                type="button"
                onClick={() => {
                  EventBus.emit("return-to-menu");
                  onExitToMenu();
                }}
              >
                Main Menu
              </button>
            </div>
            <p className="hint">Press P or Esc to resume</p>
          </div>
        </div>
      )}
    </>
  );
};
