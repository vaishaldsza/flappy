import Phaser from "phaser";
import { CONFIG, POWERUP_META, PowerUpType } from "../config";
import { Bird } from "./Bird";

export class PowerUpOrb {
  public x: number;
  public y: number;
  private baseY: number;
  public readonly type: PowerUpType;
  public readonly radius = CONFIG.POWERUPS.ORB_RADIUS;
  private age = Math.random() * Math.PI * 2;
  private graphics: Phaser.GameObjects.Graphics;
  private iconText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, type: PowerUpType) {
    this.x = x;
    this.baseY = y;
    this.y = y;
    this.type = type;

    const meta = POWERUP_META[type];
    this.graphics = scene.add.graphics().setDepth(15);
    this.iconText = scene.add
      .text(x, y, meta.icon, { fontSize: "14px" })
      .setOrigin(0.5)
      .setDepth(16);
  }

  update(dt: number, baseSpeed: number, speedScale: number): void {
    this.age += dt;
    this.x -= baseSpeed * speedScale * dt;
    this.y = this.baseY + Math.sin(this.age * 4) * 6;
  }

  isOffscreen(): boolean {
    return this.x + this.radius < -20;
  }

  collidesWith(bird: Bird): boolean {
    const dx = bird.x - this.x;
    const dy = bird.y - this.y;
    const r = bird.radius + this.radius;
    return dx * dx + dy * dy <= r * r;
  }

  draw(): void {
    const meta = POWERUP_META[this.type];
    const g = this.graphics;
    g.clear();

    g.fillStyle(meta.colorInt, 0.28);
    g.fillCircle(this.x, this.y, this.radius + 5);

    g.fillStyle(meta.colorInt, 1);
    g.lineStyle(2, 0xffffff, 1);
    g.fillCircle(this.x, this.y, this.radius);
    g.strokeCircle(this.x, this.y, this.radius);

    this.iconText.setPosition(this.x, this.y + 1);
  }

  destroy(): void {
    this.graphics.destroy();
    this.iconText.destroy();
  }
}

export class BonusCoin {
  public x: number;
  public y: number;
  public readonly radius = CONFIG.POWERUPS.COIN_RADIUS;
  private age = Math.random() * Math.PI * 2;
  private graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.x = x;
    this.y = y;
    this.graphics = scene.add.graphics().setDepth(14);
  }

  update(dt: number, baseSpeed: number, speedScale: number, bird: Bird): void {
    this.age += dt;
    this.x -= baseSpeed * speedScale * dt;

    if (bird.magnetTimer > 0) {
      const dx = bird.x - this.x;
      const dy = bird.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist <= CONFIG.POWERUPS.MAGNET_RADIUS) {
        const pull = CONFIG.POWERUPS.MAGNET_PULL_SPEED * dt;
        this.x += (dx / dist) * pull;
        this.y += (dy / dist) * pull;
      }
    }
  }

  isOffscreen(): boolean {
    return this.x + this.radius < -20;
  }

  collidesWith(bird: Bird): boolean {
    const dx = bird.x - this.x;
    const dy = bird.y - this.y;
    const r = bird.radius + this.radius;
    return dx * dx + dy * dy <= r * r;
  }

  draw(): void {
    const g = this.graphics;
    g.clear();

    const widthScale = 0.75 + 0.25 * Math.abs(Math.cos(this.age * 4));
    g.fillStyle(0xffd700, 1);
    g.lineStyle(2, 0xb8860b, 1);
    g.fillEllipse(this.x, this.y, this.radius * 2 * widthScale, this.radius * 2);
    g.strokeEllipse(this.x, this.y, this.radius * 2 * widthScale, this.radius * 2);
  }

  destroy(): void {
    this.graphics.destroy();
  }
}

export class PokeBallOrb {
  public x: number;
  public y: number;
  private baseY: number;
  public readonly radius = CONFIG.POWERUPS.POKEBALL_RADIUS;
  private age = Math.random() * Math.PI * 2;
  private graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.x = x;
    this.baseY = y;
    this.y = y;
    this.graphics = scene.add.graphics().setDepth(15);
  }

  update(dt: number, baseSpeed: number, speedScale: number, bird: Bird): void {
    this.age += dt;
    this.x -= baseSpeed * speedScale * dt;
    this.y = this.baseY + Math.sin(this.age * 3.5) * 5;

    if (bird.magnetTimer > 0) {
      const dx = bird.x - this.x;
      const dy = bird.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist <= CONFIG.POWERUPS.MAGNET_RADIUS) {
        const pull = CONFIG.POWERUPS.MAGNET_PULL_SPEED * dt;
        this.x += (dx / dist) * pull;
        this.y += (dy / dist) * pull;
      }
    }
  }

  isOffscreen(): boolean {
    return this.x + this.radius < -20;
  }

  collidesWith(bird: Bird): boolean {
    const dx = bird.x - this.x;
    const dy = bird.y - this.y;
    const r = bird.radius + this.radius;
    return dx * dx + dy * dy <= r * r;
  }

  draw(): void {
    const g = this.graphics;
    g.clear();
    // Top red half + bottom white half + center band
    g.fillStyle(0xef4444, 1);
    g.fillCircle(this.x, this.y, this.radius);
    g.fillStyle(0xffffff, 1);
    g.fillRect(this.x - this.radius, this.y, this.radius * 2, this.radius);
    g.lineStyle(2, 0x0f172a, 1);
    g.strokeCircle(this.x, this.y, this.radius);
    g.beginPath();
    g.moveTo(this.x - this.radius, this.y);
    g.lineTo(this.x + this.radius, this.y);
    g.strokePath();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(this.x, this.y, 4);
    g.strokeCircle(this.x, this.y, 4);
  }

  destroy(): void {
    this.graphics.destroy();
  }
}
