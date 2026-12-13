import Phaser from "phaser";
import { CONFIG, ObstacleType, PLAYABLE_HEIGHT } from "../config";
import {
  circleIntersectsOrientedRect,
  circleIntersectsRect,
  clamp,
  lerpColorInt,
} from "../utils/math";
import { Bird } from "./Bird";

export abstract class Obstacle {
  public x: number;
  public readonly type: ObstacleType;
  public passed = false;
  protected age = 0;
  protected graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, type: ObstacleType) {
    this.x = x;
    this.type = type;
    this.graphics = scene.add.graphics().setDepth(10);
  }

  update(dt: number, baseSpeed: number, speedScale: number): void {
    this.age += dt * speedScale;
    this.x -= baseSpeed * speedScale * dt;
  }

  abstract draw(nightFactor: number): void;
  abstract collidesWith(bird: Bird): boolean;

  isOffscreen(): boolean {
    return this.x < -120;
  }

  getScoreX(): number {
    return this.x;
  }

  destroy(): void {
    this.graphics.destroy();
  }
}

export interface PipeSkin {
  primary: number;
  highlight: number;
  stroke: number;
}

export class PipeObstacle extends Obstacle {
  public readonly width: number = CONFIG.OBSTACLES.PIPE_WIDTH;
  public gapCenterY: number;
  public readonly gapSize: number;
  protected renderX: number;
  protected opacity = 1;
  private skin: PipeSkin;

  constructor(
    scene: Phaser.Scene,
    x: number,
    gapCenterY: number,
    gapSize: number,
    type: ObstacleType = "standard",
    skin: PipeSkin = { primary: 0x73bf2e, highlight: 0x9ce659, stroke: 0x2d4c16 }
  ) {
    super(scene, x, type);
    this.gapCenterY = gapCenterY;
    this.gapSize = gapSize;
    this.renderX = x;
    this.skin = skin;
  }

  get gapTop(): number {
    return this.gapCenterY - this.gapSize / 2;
  }

  get gapBottom(): number {
    return this.gapCenterY + this.gapSize / 2;
  }

  override update(dt: number, baseSpeed: number, speedScale: number): void {
    super.update(dt, baseSpeed, speedScale);
    this.renderX = this.x;
  }

  override isOffscreen(): boolean {
    return this.renderX + this.width + CONFIG.OBSTACLES.PIPE_CAP_OVERHANG < -30;
  }

  override getScoreX(): number {
    return this.renderX + this.width / 2;
  }

  collidesWith(bird: Bird): boolean {
    if (this.opacity <= 0.5) return false;

    const capH = CONFIG.OBSTACLES.PIPE_CAP_HEIGHT;
    const overhang = CONFIG.OBSTACLES.PIPE_CAP_OVERHANG;
    const capX = this.renderX - overhang;
    const capW = this.width + overhang * 2;

    const topShaftH = Math.max(0, this.gapTop - capH);
    const topCapY = this.gapTop - capH;
    if (
      circleIntersectsRect(bird.x, bird.y, bird.radius, this.renderX, 0, this.width, topShaftH) ||
      circleIntersectsRect(bird.x, bird.y, bird.radius, capX, topCapY, capW, capH)
    ) {
      return true;
    }

    const bottomShaftY = this.gapBottom + capH;
    const bottomShaftH = Math.max(0, PLAYABLE_HEIGHT - bottomShaftY);
    if (
      circleIntersectsRect(bird.x, bird.y, bird.radius, capX, this.gapBottom, capW, capH) ||
      circleIntersectsRect(
        bird.x,
        bird.y,
        bird.radius,
        this.renderX,
        bottomShaftY,
        this.width,
        bottomShaftH
      )
    ) {
      return true;
    }

    return false;
  }

  draw(nightFactor: number): void {
    const g = this.graphics;
    g.clear();
    g.setAlpha(this.opacity);

    this.drawSegment(0, this.gapTop, true, nightFactor);
    this.drawSegment(this.gapBottom, PLAYABLE_HEIGHT - this.gapBottom, false, nightFactor);
  }

  private drawSegment(y: number, height: number, isTop: boolean, nightFactor: number): void {
    if (height <= 0) return;
    const g = this.graphics;
    const capH = CONFIG.OBSTACLES.PIPE_CAP_HEIGHT;
    const overhang = CONFIG.OBSTACLES.PIPE_CAP_OVERHANG;

    const fillMain = lerpColorInt(this.skin.primary, 0x3d782a, nightFactor * 0.65);
    const fillHighlight = lerpColorInt(this.skin.highlight, 0x52963d, nightFactor * 0.65);
    const strokeCol = this.skin.stroke;

    const shaftY = isTop ? y : y + capH;
    const shaftH = Math.max(0, height - capH);
    if (shaftH > 0) {
      g.fillStyle(fillMain, 1);
      g.fillRect(this.renderX, shaftY, this.width, shaftH);
      g.fillStyle(fillHighlight, 1);
      g.fillRect(this.renderX + 8, shaftY, 10, shaftH);
      g.lineStyle(2.5, strokeCol, 1);
      g.strokeRect(this.renderX, shaftY, this.width, shaftH);
    }

    const capX = this.renderX - overhang;
    const capY = isTop ? y + height - capH : y;
    const capW = this.width + overhang * 2;

    g.fillStyle(fillMain, 1);
    g.fillRect(capX, capY, capW, capH);
    g.fillStyle(fillHighlight, 1);
    g.fillRect(capX + 8, capY + 2, 10, capH - 4);
    g.lineStyle(2.5, strokeCol, 1);
    g.strokeRect(capX, capY, capW, capH);

    if (this.opacity <= 0.5) {
      g.lineStyle(2, 0xffffff, 0.75);
      g.strokeRect(capX + 2, capY + 2, capW - 4, capH - 4);
    }
  }
}

export class MovingPipeObstacle extends PipeObstacle {
  private baseCenterY: number;
  private phaseOffset = Math.random() * Math.PI * 2;

  constructor(
    scene: Phaser.Scene,
    x: number,
    gapCenterY: number,
    gapSize: number,
    skin?: PipeSkin
  ) {
    super(scene, x, gapCenterY, gapSize, "moving", skin);
    this.baseCenterY = gapCenterY;
  }

  override update(dt: number, baseSpeed: number, speedScale: number): void {
    super.update(dt, baseSpeed, speedScale);
    const minC = CONFIG.OBSTACLES.MIN_MARGIN + this.gapSize / 2;
    const maxC = PLAYABLE_HEIGHT - CONFIG.OBSTACLES.MIN_MARGIN - this.gapSize / 2;
    const offset =
      Math.sin(this.age * CONFIG.OBSTACLES.MOVING_FREQ + this.phaseOffset) *
      CONFIG.OBSTACLES.MOVING_AMP;
    this.gapCenterY = clamp(this.baseCenterY + offset, minC, maxC);
  }
}

export class HorizontalMovingPipeObstacle extends PipeObstacle {
  private phaseOffset = Math.random() * Math.PI * 2;

  constructor(
    scene: Phaser.Scene,
    x: number,
    gapCenterY: number,
    gapSize: number,
    skin?: PipeSkin
  ) {
    super(scene, x, gapCenterY, gapSize, "horizontal", skin);
  }

  override update(dt: number, baseSpeed: number, speedScale: number): void {
    super.update(dt, baseSpeed, speedScale);
    this.renderX =
      this.x +
      Math.sin(this.age * CONFIG.OBSTACLES.HORIZ_FREQ + this.phaseOffset) *
        CONFIG.OBSTACLES.HORIZ_AMP;
  }
}

export class DisappearingObstacle extends PipeObstacle {
  private phaseOffset = Math.random() * Math.PI * 2;

  constructor(
    scene: Phaser.Scene,
    x: number,
    gapCenterY: number,
    gapSize: number,
    skin?: PipeSkin
  ) {
    super(scene, x, gapCenterY, gapSize, "disappearing", skin);
  }

  override update(dt: number, baseSpeed: number, speedScale: number): void {
    super.update(dt, baseSpeed, speedScale);
    this.opacity =
      0.56 + 0.44 * Math.sin(this.age * CONFIG.OBSTACLES.DISAPPEARING_FREQ + this.phaseOffset);
  }
}

export class WoodenBarrierObstacle extends Obstacle {
  private y: number;
  private width: number;
  private height: number;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
    super(scene, x, "wooden");
    this.y = y;
    this.width = width;
    this.height = height;
  }

  override isOffscreen(): boolean {
    return this.x + this.width < -20;
  }

  override getScoreX(): number {
    return this.x + this.width / 2;
  }

  collidesWith(bird: Bird): boolean {
    return circleIntersectsRect(
      bird.x,
      bird.y,
      bird.radius,
      this.x,
      this.y,
      this.width,
      this.height
    );
  }

  draw(nightFactor: number): void {
    const g = this.graphics;
    g.clear();

    const woodBase = lerpColorInt(0x9c6644, 0x5c3b28, nightFactor);
    const woodLight = lerpColorInt(0xb08968, 0x70513b, nightFactor);
    const bandColor = lerpColorInt(0x6c757d, 0x3f464d, nightFactor);

    g.fillStyle(woodBase, 1);
    g.fillRect(this.x, this.y, this.width, this.height);
    g.lineStyle(2.5, 0x3b2314, 1);
    g.strokeRect(this.x, this.y, this.width, this.height);

    g.fillStyle(woodLight, 1);
    for (let py = this.y + 16; py < this.y + this.height - 8; py += 22) {
      g.fillRect(this.x + 3, py, this.width - 6, 3);
    }

    g.fillStyle(bandColor, 1);
    g.fillRect(this.x + 6, this.y, 10, this.height);
    g.fillRect(this.x + this.width - 16, this.y, 10, this.height);
  }
}

export class RotatingObstacle extends Obstacle {
  private centerY: number;
  private length = CONFIG.OBSTACLES.ROTATING_LENGTH;
  private thickness = CONFIG.OBSTACLES.ROTATING_THICKNESS;
  private angle = Math.random() * Math.PI;
  private spinDir = Math.random() < 0.5 ? 1 : -1;

  constructor(scene: Phaser.Scene, x: number, centerY: number) {
    super(scene, x, "rotating");
    this.centerY = centerY;
  }

  override update(dt: number, baseSpeed: number, speedScale: number): void {
    super.update(dt, baseSpeed, speedScale);
    this.angle += this.spinDir * CONFIG.OBSTACLES.ROTATING_SPEED * speedScale * dt;
  }

  override isOffscreen(): boolean {
    return this.x + this.length < -20;
  }

  override getScoreX(): number {
    return this.x;
  }

  collidesWith(bird: Bird): boolean {
    return circleIntersectsOrientedRect(
      bird.x,
      bird.y,
      bird.radius,
      this.x,
      this.centerY,
      this.length,
      this.thickness,
      this.angle
    );
  }

  draw(nightFactor: number): void {
    const g = this.graphics;
    g.clear();

    const barColor = lerpColorInt(0xe63946, 0x9e232d, nightFactor);
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const hw = this.length / 2;
    const hh = this.thickness / 2;

    const pt = (lx: number, ly: number): [number, number] => [
      this.x + lx * cos - ly * sin,
      this.centerY + lx * sin + ly * cos,
    ];

    const [x1, y1] = pt(-hw, -hh);
    const [x2, y2] = pt(hw, -hh);
    const [x3, y3] = pt(hw, hh);
    const [x4, y4] = pt(-hw, hh);

    g.fillStyle(barColor, 1);
    g.lineStyle(2.5, 0x3d1216, 1);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.lineTo(x3, y3);
    g.lineTo(x4, y4);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Center hub
    g.fillStyle(0x495057, 1);
    g.fillCircle(this.x, this.centerY, 10);
    g.strokeCircle(this.x, this.centerY, 10);
  }
}
