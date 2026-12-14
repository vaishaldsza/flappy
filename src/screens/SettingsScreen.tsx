import React, { useEffect, useRef, useState } from "react";
import { TopBar } from "../components/TopBar";
import { getTranslations, LANGUAGE_OPTIONS } from "../i18n/translations";
import { useGameStore } from "../state/GameStore";
import {
  DEFAULT_DISPLAY_SETTINGS,
  DisplayMode,
  DisplaySettings,
  OrientationPref,
  ScreenFitMode,
} from "../state/StorageAdapter";
import { animateScreenEnter } from "../utils/animations";
import {
  ASPECT_RATIO_OPTIONS,
  isFullscreenSupported,
  UI_SCALE_PRESETS,
  useViewportInfo,
} from "../utils/display";

interface SettingsScreenProps {
  onBack: () => void;
  onReplayIntro?: () => void;
  onToggleFullscreen?: (enter: boolean) => Promise<boolean>;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onBack,
  onReplayIntro,
  onToggleFullscreen,
}) => {
  const {
    state,
    setMuted,
    setSfxVolume,
    setScreenShake,
    setLanguage,
    setDisplaySettings,
    resetDisplaySettings,
    resetProgress,
  } = useGameStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [draftDisplay, setDraftDisplay] = useState<DisplaySettings>(state.settings.display);
  const [displayNotice, setDisplayNotice] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const viewport = useViewportInfo();
  const fsSupported = isFullscreenSupported();
  const t = getTranslations(state.settings.language);

  useEffect(() => {
    setDraftDisplay(state.settings.display);
  }, [state.settings.display]);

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

  const handleApplyDisplay = async () => {
    setDisplaySettings(draftDisplay);
    if (draftDisplay.displayMode === "fullscreen" && onToggleFullscreen) {
      const ok = await onToggleFullscreen(true);
      setDisplayNotice(
        ok
          ? "Display settings applied (Fullscreen active)."
          : "Display settings applied. Fullscreen is unavailable in this browser."
      );
      return;
    }
    if (draftDisplay.displayMode !== "fullscreen" && viewport.isFullscreen && onToggleFullscreen) {
      await onToggleFullscreen(false);
    }
    setDisplayNotice("Display settings applied.");
  };

  const handleResetDisplay = async () => {
    setDraftDisplay({ ...DEFAULT_DISPLAY_SETTINGS });
    resetDisplaySettings();
    if (viewport.isFullscreen && onToggleFullscreen) {
      await onToggleFullscreen(false);
    }
    setDisplayNotice("Display reset to defaults (Auto Fit, 100% UI).");
  };

  const handleFullscreenToggle = async () => {
    if (!onToggleFullscreen) return;
    const entering = !viewport.isFullscreen;
    const ok = await onToggleFullscreen(entering);
    if (ok) {
      const nextMode: DisplayMode = entering ? "fullscreen" : "auto";
      setDraftDisplay((prev) => ({ ...prev, displayMode: nextMode }));
      setDisplaySettings({ displayMode: nextMode });
      setDisplayNotice(entering ? "Entered fullscreen." : "Exited fullscreen.");
    } else {
      setDisplayNotice("Fullscreen is not supported in this environment.");
    }
  };

  return (
    <div ref={rootRef} className="screen-shell">
      <TopBar title={t.settings} onBack={onBack} />
      <div className="screen-body settings-body">
        {/* Language Selector */}
        <section className="setting-card" aria-label="Language Settings">
          <div className="display-card-header">
            <div>
              <div className="setting-title">🌐 {t.language}</div>
              <div className="setting-sub">{t.languageDesc}</div>
            </div>
          </div>
          <div className="display-chip-row" role="radiogroup" aria-label="Game language">
            {LANGUAGE_OPTIONS.map((lang) => (
              <button
                key={lang.code}
                type="button"
                role="radio"
                aria-checked={state.settings.language === lang.code}
                className={`display-chip${state.settings.language === lang.code ? " active" : ""}`}
                onClick={() => setLanguage(lang.code)}
              >
                {lang.nativeName}
              </button>
            ))}
          </div>
        </section>

        {/* Display & Screen Size Section */}
        <section className="setting-card display-settings-card" aria-label="Display Settings">
          <div className="display-card-header">
            <div>
              <div className="setting-title">Display &amp; Screen Size</div>
              <div className="setting-sub">
                Adjust rendering area, aspect ratio, and UI scale
              </div>
            </div>
            <div className="viewport-badge" data-testid="viewport-readout">
              {viewport.width} × {viewport.height} ·{" "}
              {viewport.orientation === "landscape" ? "Landscape" : "Portrait"}
            </div>
          </div>

          <div className="display-group">
            <span className="display-group-label">Display Mode</span>
            <div className="display-chip-row" role="radiogroup" aria-label="Display mode">
              {(
                [
                  { id: "auto", label: "Auto Fit" },
                  { id: "fullscreen", label: "Fullscreen" },
                  { id: "windowed", label: "Windowed" },
                ] as Array<{ id: DisplayMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={draftDisplay.displayMode === opt.id}
                  className={`display-chip${draftDisplay.displayMode === opt.id ? " active" : ""}`}
                  onClick={() => setDraftDisplay((prev) => ({ ...prev, displayMode: opt.id }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {onToggleFullscreen && (
              <button
                type="button"
                className="display-fs-btn"
                disabled={!fsSupported}
                onClick={() => void handleFullscreenToggle()}
              >
                {viewport.isFullscreen
                  ? "Exit Fullscreen"
                  : fsSupported
                    ? "Enter Fullscreen"
                    : "Fullscreen Unsupported"}
              </button>
            )}
          </div>

          <div className="display-group">
            <span className="display-group-label">Preferred Aspect Ratio</span>
            <div className="display-chip-row" role="radiogroup" aria-label="Aspect ratio">
              {ASPECT_RATIO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={draftDisplay.aspectRatio === opt.id}
                  className={`display-chip${draftDisplay.aspectRatio === opt.id ? " active" : ""}`}
                  onClick={() => setDraftDisplay((prev) => ({ ...prev, aspectRatio: opt.id }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="display-group">
            <div className="display-label-row">
              <label htmlFor="ui-scale-slider" className="display-group-label">
                UI Scale
              </label>
              <span className="display-scale-value" data-testid="ui-scale-value">
                {Math.round(draftDisplay.uiScale * 100)}%
              </span>
            </div>
            <div className="display-chip-row">
              {UI_SCALE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`display-chip${Math.abs(draftDisplay.uiScale - preset) < 0.005 ? " active" : ""}`}
                  onClick={() => setDraftDisplay((prev) => ({ ...prev, uiScale: preset }))}
                >
                  {Math.round(preset * 100)}%
                </button>
              ))}
            </div>
            <input
              id="ui-scale-slider"
              className="display-slider"
              type="range"
              min={75}
              max={150}
              step={5}
              value={Math.round(draftDisplay.uiScale * 100)}
              onChange={(e) =>
                setDraftDisplay((prev) => ({
                  ...prev,
                  uiScale: Number(e.target.value) / 100,
                }))
              }
            />
          </div>

          <div className="display-group">
            <span className="display-group-label">Screen Fit</span>
            <div className="display-chip-row" role="radiogroup" aria-label="Screen fit">
              {(
                [
                  { id: "fit", label: "Fit Screen" },
                  { id: "fill", label: "Fill Screen" },
                  { id: "maintain_aspect", label: "Maintain Aspect Ratio" },
                ] as Array<{ id: ScreenFitMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={draftDisplay.screenFit === opt.id}
                  className={`display-chip${draftDisplay.screenFit === opt.id ? " active" : ""}`}
                  onClick={() => setDraftDisplay((prev) => ({ ...prev, screenFit: opt.id }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="display-group">
            <span className="display-group-label">Orientation Preference</span>
            <div className="display-chip-row" role="radiogroup" aria-label="Orientation">
              {(
                [
                  { id: "auto", label: "Auto" },
                  { id: "landscape", label: "Landscape" },
                  { id: "portrait", label: "Portrait" },
                ] as Array<{ id: OrientationPref; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={draftDisplay.orientation === opt.id}
                  className={`display-chip${draftDisplay.orientation === opt.id ? " active" : ""}`}
                  onClick={() => setDraftDisplay((prev) => ({ ...prev, orientation: opt.id }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <p className="display-disclaimer">
            Adjusts the game rendering area and UI scale in your browser without changing your
            device&apos;s physical resolution.
          </p>

          {displayNotice && (
            <div className="display-notice" role="status">
              {displayNotice}
            </div>
          )}

          <div className="display-action-row">
            <button
              type="button"
              className="secondary-cta"
              onClick={() => void handleResetDisplay()}
            >
              Reset to Default
            </button>
            <button
              type="button"
              className="primary-cta"
              onClick={() => void handleApplyDisplay()}
            >
              Apply Changes
            </button>
          </div>
        </section>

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
              <div className="setting-sub">Camera shake on hits &amp; boss attacks</div>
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

        {onReplayIntro && (
          <div className="setting-card">
            <div className="setting-row">
              <div>
                <div className="setting-title">Story Introduction</div>
                <div className="setting-sub">
                  Replay Professor Skye&apos;s intro without resetting progress
                </div>
              </div>
              <button type="button" className="secondary-cta" onClick={onReplayIntro}>
                Replay Intro
              </button>
            </div>
          </div>
        )}

        <button type="button" className="danger-btn" onClick={() => setConfirmReset(true)}>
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
