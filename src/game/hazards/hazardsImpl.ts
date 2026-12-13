import Phaser from "phaser";
import { CONFIG, PLAYABLE_HEIGHT } from "../config";
import { clamp } from "../utils/math";
import { Hazard, HazardBirdTarget, HazardContext } from "./Hazard";

/** Forest: swaying vines that gently shift pipe gaps */
export class SwayingVinesHazard implements Hazard {
  public readonly id = "swaying-vines" as const;
  private age = 0;

  update(dt: number, ctx: HazardContext): void {
    if (ctx.isPaused) return;
    this.age += dt * ctx.speedScale;

    for (let i = 0; i < ctx.pipes.length; i++) {
      const pipe = ctx.pipes[i]!;
      const shift = Math.sin(this.age * 2.1 + i * 1.3) * 28 * dt * ctx.speedScale;
      const minC = CONFIG.OBSTACLES.MIN_MARGIN + pipe.gapSize / 2;
      const maxC = PLAYABLE_HEIGHT - CONFIG.OBSTACLES.MIN_MARGIN - pipe.gapSize / 2;
      pipe.gapCenterY = clamp(pipe.gapCenterY + shift, minC, maxC);
    }
  }

  apply(_bird: HazardBirdTarget, _dt: number, _ctx: HazardContext): void {}

  draw(g: Phaser.GameObjects.Graphics): void {
    g.lineStyle(3, 0x2d6a4f, 0.75);
    for (let x = 40; x < CONFIG.CANVAS.LOGICAL_WIDTH; x += 90) {
      const sway = Math.sin(this.age * 2 + x * 0.05) * 14;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + sway, 58);
      g.strokePath();
    }
  }

  reset(): void {
    this.age = 0;
  }

  getWarningText(): string | null {
    return "🌿 Swaying Vines";
  }
}

interface Ember {
  x: number;
  y: number;
  vy: number;
  vx: number;
  r: number;
}

/** Volcano: falling embers; touching one triggers a hit unless protected */
export class FallingEmbersHazard implements Hazard {
  public readonly id = "falling-embers" as const;
  private embers: Ember[] = [];
  private spawnTimer = 0;

  update(dt: number, ctx: HazardContext): void {
    if (ctx.isPaused) return;
    this.spawnTimer += dt * ctx.speedScale;
    if (this.spawnTimer >= 0.75) {
      this.spawnTimer = 0;
      this.embers.push({
        x: 60 + Math.random() * (CONFIG.CANVAS.LOGICAL_WIDTH - 60),
        y: -10,
        vy: 145 + Math.random() * 80,
        vx: -45 - Math.random() * 35,
        r: 6,
      });
    }

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i]!;
      e.x += e.vx * ctx.speedScale * dt;
      e.y += e.vy * ctx.speedScale * dt;
      if (e.y > PLAYABLE_HEIGHT + 15 || e.x < -15) {
        this.embers.splice(i, 1);
      }
    }
  }

  apply(bird: HazardBirdTarget, _dt: number, ctx: HazardContext): void {
    if (ctx.isPaused || bird.isProtected()) return;
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i]!;
      const dx = bird.x - e.x;
      const dy = bird.y - e.y;
      const r = bird.radius + e.r;
      if (dx * dx + dy * dy <= r * r) {
        this.embers.splice(i, 1);
        bird.onHazardHit();
        return;
      }
    }
  }

  draw(g: Phaser.GameObjects.Graphics): void {
    for (const e of this.embers) {
      g.fillStyle(0xff4d00, 0.35);
      g.fillCircle(e.x, e.y, e.r + 4);
      g.fillStyle(0xffba08, 1);
      g.fillCircle(e.x, e.y, e.r);
    }
  }

  reset(): void {
    this.embers = [];
    this.spawnTimer = 0;
  }

  getWarningText(): string | null {
    return "🔥 Falling Embers";
  }
}

/** Ocean: vertical current zones that push the bird up or down */
export class OceanCurrentHazard implements Hazard {
  public readonly id = "ocean-current" as const;
  private age = 0;
  private activeZoneX = 80;
  private direction: -1 | 1 = -1;

  update(dt: number, ctx: HazardContext): void {
    if (ctx.isPaused) return;
    this.age += dt * ctx.speedScale;
    this.activeZoneX = 95 + Math.sin(this.age * 0.8) * 35;
    this.direction = Math.sin(this.age * 0.6) >= 0 ? -1 : 1;
  }

  apply(bird: HazardBirdTarget, dt: number, ctx: HazardContext): void {
    if (ctx.isPaused || bird.isProtected()) return;
    if (Math.abs(bird.x - this.activeZoneX) < 55) {
      bird.vy += this.direction * 340 * ctx.speedScale * dt;
    }
  }

  draw(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0x48cae4, 0.14);
    g.fillRect(this.activeZoneX - 45, 0, 90, PLAYABLE_HEIGHT);
    g.lineStyle(2, 0x90e0ef, 0.45);
    const arrowY = this.direction < 0 ? 180 : 300;
    g.strokeCircle(this.activeZoneX, arrowY, 12);
  }

  reset(): void {
    this.age = 0;
  }

  getWarningText(): string | null {
    return this.direction < 0 ? "🌊 Upward Current" : "🌊 Downward Current";
  }
}

/** Sky: periodic wind gusts with telegraph warning */
export class WindGustsHazard implements Hazard {
  public readonly id = "wind-gusts" as const;
  private cycleTimer = 0;
  private gustDir: -1 | 1 = -1;

  update(dt: number, ctx: HazardContext): void {
    if (ctx.isPaused) return;
    this.cycleTimer += dt * ctx.speedScale;
    if (this.cycleTimer >= 6.5) {
      this.cycleTimer = 0;
      this.gustDir = this.gustDir === -1 ? 1 : -1;
    }
  }

  apply(bird: HazardBirdTarget, dt: number, ctx: HazardContext): void {
    if (ctx.isPaused || bird.isProtected()) return;
    if (this.cycleTimer >= 4.5 && this.cycleTimer < 6.2) {
      bird.vy += this.gustDir * 290 * ctx.speedScale * dt;
    }
  }

  draw(g: Phaser.GameObjects.Graphics): void {
    if (this.cycleTimer < 3.5) return;
    const isActive = this.cycleTimer >= 4.5;
    g.lineStyle(2, 0xffffff, isActive ? 0.55 : 0.25);
    for (let y = 80; y < PLAYABLE_HEIGHT - 40; y += 85) {
      const xOffset = isActive ? ((this.cycleTimer * 300) % 120) : 0;
      g.beginPath();
      g.moveTo(CONFIG.CANVAS.LOGICAL_WIDTH - xOffset, y);
      g.lineTo(CONFIG.CANVAS.LOGICAL_WIDTH - xOffset - 48, y + this.gustDir * 10);
      g.strokePath();
    }
  }

  reset(): void {
    this.cycleTimer = 0;
  }

  getWarningText(): string | null {
    if (this.cycleTimer >= 3.5 && this.cycleTimer < 4.5) return "⚠️ Wind Gust Incoming!";
    if (this.cycleTimer >= 4.5) return "💨 Wind Gust Active";
    return null;
  }
}

/** Space: low-gravity zones that reduce downward acceleration */
export class LowGravityHazard implements Hazard {
  public readonly id = "low-gravity" as const;
  private age = 0;
  private zoneTop = 120;
  private zoneBottom = 320;

  update(dt: number, ctx: HazardContext): void {
    if (ctx.isPaused) return;
    this.age += dt * ctx.speedScale;
    const center = 220 + Math.sin(this.age * 0.7) * 65;
    this.zoneTop = center - 85;
    this.zoneBottom = center + 85;
  }

  apply(bird: HazardBirdTarget, _dt: number, ctx: HazardContext): void {
    if (ctx.isPaused) return;
    if (bird.y >= this.zoneTop && bird.y <= this.zoneBottom) {
      bird.setExternalGravityMultiplier(0.52);
    } else {
      bird.setExternalGravityMultiplier(1);
    }
  }

  draw(g: Phaser.GameObjects.Graphics): void {
    g.fillStyle(0xc084fc, 0.14);
    g.fillRect(0, this.zoneTop, CONFIG.CANVAS.LOGICAL_WIDTH, this.zoneBottom - this.zoneTop);
    g.lineStyle(1.5, 0xe0aaff, 0.5);
    g.strokeRect(0, this.zoneTop, CONFIG.CANVAS.LOGICAL_WIDTH, this.zoneBottom - this.zoneTop);
  }

  reset(): void {
    this.age = 0;
  }

  getWarningText(): string | null {
    return "🪐 Low-G Zone";
  }
}
