import Phaser from "phaser";
import { ScreenFitMode } from "../state/StorageAdapter";
import { CONFIG } from "./config";
import { BootScene } from "./scenes/BootScene";
import { GameScene } from "./scenes/GameScene";
import { PreloadScene } from "./scenes/PreloadScene";

export function computeLogicalGameWidth(containerWidth: number, containerHeight: number): number {
  const safeW = Math.max(1, containerWidth);
  const safeH = Math.max(1, containerHeight);
  const aspect = safeW / safeH;
  return Math.round(Math.max(360, Math.min(1440, CONFIG.CANVAS.LOGICAL_HEIGHT * aspect)));
}

export function applyPhaserScaleMode(
  game: Phaser.Game,
  screenFit: ScreenFitMode,
  containerWidth?: number,
  containerHeight?: number
): void {
  const nextMode = screenFit === "fill" ? Phaser.Scale.ENVELOP : Phaser.Scale.FIT;
  const targetWidth =
    screenFit === "maintain_aspect"
      ? CONFIG.CANVAS.LOGICAL_WIDTH
      : containerWidth && containerHeight
        ? computeLogicalGameWidth(containerWidth, containerHeight)
        : game.scale.width || CONFIG.CANVAS.LOGICAL_WIDTH;

  if (game.scale.scaleMode !== nextMode) {
    game.scale.scaleMode = nextMode;
  }
  if (game.scale.width !== targetWidth || game.scale.height !== CONFIG.CANVAS.LOGICAL_HEIGHT) {
    game.scale.setGameSize(targetWidth, CONFIG.CANVAS.LOGICAL_HEIGHT);
  }
  game.scale.refresh();
}

export function createPhaserGame(parent: HTMLElement): Phaser.Game {
  const initialW =
    parent.clientWidth > 0 && parent.clientHeight > 0
      ? computeLogicalGameWidth(parent.clientWidth, parent.clientHeight)
      : CONFIG.CANVAS.LOGICAL_WIDTH;
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: initialW,
    height: CONFIG.CANVAS.LOGICAL_HEIGHT,
    backgroundColor: "#4ec0ca",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      parent,
      expandParent: false,
    },
    scene: [BootScene, PreloadScene, GameScene],
  });
}
