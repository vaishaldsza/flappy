import Phaser from "phaser";
import { CONFIG } from "./config";
import { BootScene } from "./scenes/BootScene";
import { GameScene } from "./scenes/GameScene";
import { PreloadScene } from "./scenes/PreloadScene";

export function createPhaserGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: CONFIG.CANVAS.LOGICAL_WIDTH,
    height: CONFIG.CANVAS.LOGICAL_HEIGHT,
    backgroundColor: "#4ec0ca",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, PreloadScene, GameScene],
  });
}
