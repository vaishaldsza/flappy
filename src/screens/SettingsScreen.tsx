import React, { useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { useGameStore } from "../state/GameStore";
import { animateScreenEnter } from "../utils/animations";

interface SettingsScreenProps {
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const { state, setMuted, setSfxVolume, setScreenShake, resetProgress } = useGameStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = animateScreenEnter(rootRef.current);
    return () => {
      ctx?.revert();
    };
  }, []);

  useEffect(() => {
    if (!confirmReset) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") setConfirmReset(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmReset]);

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title="Settings" onBack={onBack} />
      <div className="screen-body settings-body">
        <div className="setting-card">
          <div className="setting-row">
            <div>
              <div className="setting-title">Sound Effects</div>
              <div className="setting-sub">Toggle game audio</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!state.settings.muted}
              className={`toggle-btn${!state.settings.muted ? " on" : ""}`}
              onClick={() => setMuted(!state.settings.muted)}
            >
              {state.settings.muted ? "Muted" : "On"}
            </button>
          </div>

          <div className="setting-row">
            <label htmlFor="sfx-volume" className="setting-title">
              SFX Volume ({Math.round(state.settings.sfxVolume * 100)}%)
            </label>
            <input
              id="sfx-volume"
              type="range"
              min={0}
              max={100}
              value={Math.round(state.settings.sfxVolume * 100)}
              onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
            />
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Screen Shake</div>
              <div className="setting-sub">Camera shake on hits & boss attacks</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.screenShake}
              className={`toggle-btn${state.settings.screenShake ? " on" : ""}`}
              onClick={() => setScreenShake(!state.settings.screenShake)}
            >
              {state.settings.screenShake ? "On" : "Off"}
            </button>
          </div>
        </div>

        <div className="setting-card">
          <div className="setting-title">Controls</div>
          <ul className="control-hints">
            <li>
              <strong>Flap:</strong> Space / Left Click / Tap
            </li>
            <li>
              <strong>Ability:</strong> Shift / E / HUD Ability Button
            </li>
            <li>
              <strong>Super Wings:</strong> Up / Down (W / S) or Drag
            </li>
            <li>
              <strong>Pause / Mute:</strong> P or Esc / M
            </li>
          </ul>
        </div>

        <button
          type="button"
          className="danger-btn"
          onClick={() => setConfirmReset(true)}
        >
          Reset Progress
        </button>
      </div>

      {confirmReset && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm reset">
          <div className="modal-card">
            <h3>Reset All Progress?</h3>
            <p>This clears coins, Poké Balls, unlocked Pokémon, and best scores.</p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-cta"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
