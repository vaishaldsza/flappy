import Phaser from "phaser";
import { HazardId } from "../../data/worlds";
import { PipeObstacle } from "../entities/Obstacles";

export interface HazardBirdTarget {
  x: number;
  y: number;
  vy: number;
  radius: number;
  isProtected(): boolean;
  setExternalGravityMultiplier(mult: number): void;
  onHazardHit(): void;
}

export interface HazardContext {
  speedScale: number;
  pipes: PipeObstacle[];
  isPaused: boolean;
}

export interface Hazard {
  readonly id: HazardId;
  update(dt: number, ctx: HazardContext): void;
  apply(bird: HazardBirdTarget, dt: number, ctx: HazardContext): void;
  draw(g: Phaser.GameObjects.Graphics): void;
  reset(): void;
  getWarningText(): string | null;
}
