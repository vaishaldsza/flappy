// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SettingsScreen } from "../src/screens/SettingsScreen";
import { GameStoreProvider } from "../src/state/GameStore";
import {
  createDefaultSaveData,
  DEFAULT_DISPLAY_SETTINGS,
  migrateSaveData,
  PlayerSaveData,
} from "../src/state/StorageAdapter";
import { computeContainerStyle, getOrientation } from "../src/utils/display";

afterEach(() => {
  cleanup();
});

function createMemoryAdapter(initial: PlayerSaveData) {
  let saved: PlayerSaveData = structuredClone(initial);
  return {
    getSaved: () => saved,
    adapter: {
      load: () => structuredClone(saved),
      save: (data: PlayerSaveData) => {
        saved = structuredClone(data);
      },
      reset: () => {
        saved = createDefaultSaveData();
        return structuredClone(saved);
      },
    },
  };
}

describe("Responsive Display Utilities", () => {
  it("computes full viewport style for Auto Fit across desktop, laptop, tablet, mobile, and ultrawide", () => {
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
      { width: 2560, height: 1080 },
    ];

    for (const vp of viewports) {
      const style = computeContainerStyle(DEFAULT_DISPLAY_SETTINGS, vp);
      expect(style.width).toBe("100%");
      expect(style.height).toBe("100%");
    }
  });

  it("respects preferred aspect ratios without overflowing the viewport", () => {
    const style16by9 = computeContainerStyle(
      { ...DEFAULT_DISPLAY_SETTINGS, displayMode: "windowed", aspectRatio: "16:9" },
      { width: 1920, height: 1080 }
    );
    expect(parseInt(String(style16by9.width), 10)).toBeLessThanOrEqual(1920);
    expect(parseInt(String(style16by9.height), 10)).toBeLessThanOrEqual(1080);

    const style9by16 = computeContainerStyle(
      { ...DEFAULT_DISPLAY_SETTINGS, displayMode: "windowed", aspectRatio: "9:16" },
      { width: 1920, height: 1080 }
    );
    const w = parseInt(String(style9by16.width), 10);
    const h = parseInt(String(style9by16.height), 10);
    expect(h).toBeGreaterThan(w);
    expect(h).toBeLessThanOrEqual(1080);
  });

  it("clamps UI scale into 0.75–1.50 and sets --ui-scale CSS variable", () => {
    const low = computeContainerStyle(
      { ...DEFAULT_DISPLAY_SETTINGS, uiScale: 0.4 },
      { width: 1280, height: 720 }
    ) as Record<string, string>;
    expect(low["--ui-scale"]).toBe("0.75");

    const high = computeContainerStyle(
      { ...DEFAULT_DISPLAY_SETTINGS, uiScale: 2.0 },
      { width: 1280, height: 720 }
    ) as Record<string, string>;
    expect(high["--ui-scale"]).toBe("1.5");
  });

  it("detects landscape and portrait orientations accurately", () => {
    expect(getOrientation(1920, 1080)).toBe("landscape");
    expect(getOrientation(390, 844)).toBe("portrait");
    expect(getOrientation(768, 1024)).toBe("portrait");
    expect(getOrientation(1024, 768)).toBe("landscape");
  });

  it("migrates legacy saves without display settings to sensible defaults", () => {
    const migrated = migrateSaveData({
      coins: 120,
      settings: { muted: true, sfxVolume: 0.5, screenShake: false } as PlayerSaveData["settings"],
    });
    expect(migrated.coins).toBe(120);
    expect(migrated.settings.muted).toBe(true);
    expect(migrated.settings.display).toEqual(DEFAULT_DISPLAY_SETTINGS);
  });
});

describe("SettingsScreen Display Controls", () => {
  it("renders viewport readout, applies display settings, and resets to default", () => {
    const mem = createMemoryAdapter(createDefaultSaveData());
    render(
      <GameStoreProvider adapter={mem.adapter}>
        <SettingsScreen onBack={() => {}} />
      </GameStoreProvider>
    );

    expect(screen.getByTestId("viewport-readout")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Windowed" }));
    fireEvent.click(screen.getByRole("radio", { name: "16:9" }));
    fireEvent.click(screen.getByRole("button", { name: "125%" }));
    fireEvent.click(screen.getByRole("radio", { name: "Fill Screen" }));
    fireEvent.click(screen.getByRole("radio", { name: "Landscape" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply Changes" }));

    expect(mem.getSaved().settings.display).toEqual({
      displayMode: "windowed",
      aspectRatio: "16:9",
      uiScale: 1.25,
      screenFit: "fill",
      orientation: "landscape",
    });

    fireEvent.click(screen.getByRole("button", { name: "Reset to Default" }));
    expect(mem.getSaved().settings.display).toEqual(DEFAULT_DISPLAY_SETTINGS);
  });
});
