import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import { AspectRatioPref, DisplaySettings } from "../state/StorageAdapter";

export interface ViewportInfo {
  width: number;
  height: number;
  orientation: "landscape" | "portrait";
  isFullscreen: boolean;
}

export const ASPECT_RATIO_VALUES: Record<Exclude<AspectRatioPref, "auto">, number> = {
  "16:9": 16 / 9,
  "16:10": 16 / 10,
  "4:3": 4 / 3,
  "21:9": 21 / 9,
  "9:16": 9 / 16,
};

export const ASPECT_RATIO_OPTIONS: Array<{ id: AspectRatioPref; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "16:9", label: "16:9" },
  { id: "16:10", label: "16:10" },
  { id: "4:3", label: "4:3" },
  { id: "21:9", label: "21:9" },
  { id: "9:16", label: "9:16" },
];

export const UI_SCALE_PRESETS = [0.75, 0.85, 1, 1.1, 1.25] as const;

export function getOrientation(width: number, height: number): "landscape" | "portrait" {
  return width >= height ? "landscape" : "portrait";
}

export function isFullscreenSupported(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.fullscreenEnabled ||
      (document as Document & { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled
  );
}

export function isCurrentlyFullscreen(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.fullscreenElement ||
      (document as Document & { webkitFullscreenElement?: Element | null }).webkitFullscreenElement
  );
}

export async function requestGameFullscreen(el: HTMLElement | null): Promise<boolean> {
  if (!el || !isFullscreenSupported()) return false;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      return true;
    }
    const webkitEl = el as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
    if (webkitEl.webkitRequestFullscreen) {
      await webkitEl.webkitRequestFullscreen();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function exitGameFullscreen(): Promise<boolean> {
  if (typeof document === "undefined") return false;
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
      return true;
    }
    const webkitDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    if (webkitDoc.webkitFullscreenElement && webkitDoc.webkitExitFullscreen) {
      await webkitDoc.webkitExitFullscreen();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function computeContainerStyle(
  display: DisplaySettings,
  viewport: Pick<ViewportInfo, "width" | "height">
): CSSProperties {
  const safeW = Math.max(1, viewport.width);
  const safeH = Math.max(1, viewport.height);
  const uiScale = Math.max(0.75, Math.min(1.5, display.uiScale));
  const baseStyle: CSSProperties = {
    ["--ui-scale" as string]: String(uiScale),
  };

  // Fill the full viewport by default (Auto Fit or Fullscreen with auto aspect)
  const useAutoFull =
    (display.displayMode === "auto" || display.displayMode === "fullscreen") &&
    display.aspectRatio === "auto" &&
    display.screenFit !== "maintain_aspect";

  if (useAutoFull) {
    return {
      ...baseStyle,
      width: "100%",
      height: "100%",
    };
  }

  // Determine target aspect ratio
  let targetRatio: number | null = null;
  if (display.aspectRatio !== "auto") {
    targetRatio = ASPECT_RATIO_VALUES[display.aspectRatio];
  } else if (display.orientation === "landscape") {
    targetRatio = 16 / 9;
  } else if (display.orientation === "portrait") {
    targetRatio = 9 / 16;
  } else if (display.screenFit === "maintain_aspect") {
    targetRatio = safeW >= safeH ? 16 / 9 : 2 / 3;
  }

  if (targetRatio === null) {
    // Windowed with auto ratio: comfortable framed inset on desktop, full on mobile
    if (safeW >= 900) {
      return {
        ...baseStyle,
        width: "min(96dvw, 1280px)",
        height: "min(94dvh, 840px)",
      };
    }
    return {
      ...baseStyle,
      width: "100%",
      height: "100%",
    };
  }

  // Compute largest box matching targetRatio that fits inside the viewport
  const pad = display.displayMode === "windowed" && safeW >= 640 ? 24 : 0;
  const availW = Math.max(1, safeW - pad);
  const availH = Math.max(1, safeH - pad);

  let boxW = availW;
  let boxH = availW / targetRatio;
  if (boxH > availH) {
    boxH = availH;
    boxW = availH * targetRatio;
  }

  return {
    ...baseStyle,
    width: `${Math.round(boxW)}px`,
    height: `${Math.round(boxH)}px`,
  };
}

export function useViewportInfo(): ViewportInfo {
  const read = (): ViewportInfo => {
    if (typeof window === "undefined") {
      return { width: 1280, height: 720, orientation: "landscape", isFullscreen: false };
    }
    const width = window.innerWidth;
    const height = window.innerHeight;
    return {
      width,
      height,
      orientation: getOrientation(width, height),
      isFullscreen: isCurrentlyFullscreen(),
    };
  };

  const [info, setInfo] = useState<ViewportInfo>(read);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const update = () => setInfo(read());
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("webkitfullscreenchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      document.removeEventListener("fullscreenchange", update);
      document.removeEventListener("webkitfullscreenchange", update);
    };
  }, []);

  return info;
}
