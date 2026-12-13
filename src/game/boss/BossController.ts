import Phaser from "phaser";
import { BossDef, getBossForIndex } from "../../data/bosses";
import { CONFIG, PLAYABLE_HEIGHT } from "../config";
import { circleIntersectsRect } from "../utils/math";

export type BossPhase = "idle" | "entering" | "telegraph" | "attack" | "cooldown" | "defeated";

export interface BossStateSnapshot {
  id: string;
  name: string;
  phase: BossPhase;
  patternIndex: number;
  total: number;
}

interface SweepBeam {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

const LANE_COUNT = 4;
const LANE_HEIGHT = PLAYABLE_HEIGHT / LANE_COUNT;

export class BossController {
  private phase: BossPhase = "idle";
  private bossIndex = 0;
  private boss: BossDef = getBossForIndex(0);
  private patternIndex = 0;
  private timer = 0;
  private bossX = CONFIG.CANVAS.LOGICAL_WIDTH + 90;
  private bossY = PLAYABLE_HEIGHT / 2;
  private beams: SweepBeam[] = [];
  private age = 0;

  isActive(): boolean {
    return this.phase !== "idle" && this.phase !== "defeated";
  }

  getPhase(): BossPhase {
    return this.phase;
  }

  startEncounter(bossIndex: number): void {
    this.bossIndex = bossIndex;
    this.boss = getBossForIndex(bossIndex);
    this.patternIndex = 0;
    this.phase = "entering";
    this.timer = CONFIG.BOSS.ENTER_DURATION;
    this.bossX = CONFIG.CANVAS.LOGICAL_WIDTH + 90;
    this.bossY = PLAYABLE_HEIGHT / 2;
    this.beams = [];
  }

  reset(): void {
    this.phase = "idle";
    this.patternIndex = 0;
    this.timer = 0;
    this.beams = [];
  }

  getRewards(): { coins: number; balls: number } {
    const scale = 1 + this.bossIndex * 0.25;
    return {
      coins: Math.round(this.boss.rewards.coins * scale),
      balls: this.boss.rewards.balls + Math.floor(this.bossIndex / 2),
    };
  }

  getSnapshot(): BossStateSnapshot {
    return {
      id: this.boss.id,
      name: this.boss.name,
      phase: this.phase,
      patternIndex: this.patternIndex,
      total: this.boss.patternsToSurvive,
    };
  }

  /**
   * Advances boss state machine. Returns "defeated" on the exact frame the boss is beaten.
   */
  update(dt: number, isPaused = false): "defeated" | null {
    if (isPaused || this.phase === "idle" || this.phase === "defeated") return null;

    this.age += dt;
    this.bossY = PLAYABLE_HEIGHT / 2 + Math.sin(this.age * 2.2) * 32;

    if (this.phase === "entering") {
      this.timer = Math.max(0, this.timer - dt);
      const t = 1 - this.timer / CONFIG.BOSS.ENTER_DURATION;
      this.bossX = CONFIG.CANVAS.LOGICAL_WIDTH + 90 - t * 145;
      if (this.timer === 0) {
        this.startTelegraph();
      }
      return null;
    }

    if (this.phase === "telegraph") {
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer === 0) {
        this.startAttack();
      }
      return null;
    }

    if (this.phase === "attack") {
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i]!;
        b.x -= b.speed * dt;
        if (b.x + b.width < -20) {
          this.beams.splice(i, 1);
        }
      }
      if (this.beams.length === 0) {
        this.patternIndex += 1;
        if (this.patternIndex >= this.boss.patternsToSurvive) {
          this.phase = "defeated";
          return "defeated";
        }
        this.phase = "cooldown";
        this.timer = CONFIG.BOSS.COOLDOWN_DURATION;
      }
      return null;
    }

    if (this.phase === "cooldown") {
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer === 0) {
        this.startTelegraph();
      }
    }

    return null;
  }

  checkCollision(birdX: number, birdY: number, birdRadius: number): boolean {
    if (this.phase !== "attack") return false;
    for (const b of this.beams) {
      if (circleIntersectsRect(birdX, birdY, birdRadius, b.x, b.y, b.width, b.height)) {
        return true;
      }
    }
    return false;
  }

  draw(g: Phaser.GameObjects.Graphics, labelText?: Phaser.GameObjects.Text): void {
    if (!this.isActive()) {
      labelText?.setVisible(false);
      return;
    }

    // Telegraph warning lanes
    if (this.phase === "telegraph") {
      const pattern = this.boss.patterns[this.patternIndex % this.boss.patterns.length]!;
      const flash = 0.22 + 0.2 * Math.sin(this.age * 20);
      for (const lane of pattern.lanes) {
        const ly = lane * LANE_HEIGHT;
        g.fillStyle(0xef4444, flash);
        g.fillRect(0, ly + 4, CONFIG.CANVAS.LOGICAL_WIDTH, LANE_HEIGHT - 8);
        g.lineStyle(2, 0xfca5a5, 0.85);
        g.strokeRect(2, ly + 4, CONFIG.CANVAS.LOGICAL_WIDTH - 4, LANE_HEIGHT - 8);
      }
    }

    // Active attack beams
    if (this.phase === "attack") {
      for (const b of this.beams) {
        g.fillStyle(this.boss.colorInt, 0.9);
        g.fillRect(b.x, b.y, b.width, b.height);
        g.lineStyle(2, 0xffffff, 0.9);
        g.strokeRect(b.x, b.y, b.width, b.height);
      }
    }

    // Generic rounded boss placeholder sprite
    const r = this.boss.size / 2;
    g.fillStyle(this.boss.colorInt, 1);
    g.lineStyle(3, 0x0f172a, 1);
    g.fillCircle(this.bossX, this.bossY, r);
    g.strokeCircle(this.bossX, this.bossY, r);

    // Boss eyes
    g.fillStyle(0xffffff, 1);
    g.fillCircle(this.bossX - 12, this.bossY - 8, 7);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(this.bossX - 14, this.bossY - 8, 3.5);

    if (labelText) {
      labelText
        .setText(this.boss.name)
        .setPosition(this.bossX, this.bossY + r + 10)
        .setVisible(true);
    }
  }

  private startTelegraph(): void {
    const pattern = this.boss.patterns[this.patternIndex % this.boss.patterns.length]!;
    this.phase = "telegraph";
    this.timer = pattern.telegraphMs / 1000;
  }

  private startAttack(): void {
    const pattern = this.boss.patterns[this.patternIndex % this.boss.patterns.length]!;
    this.phase = "attack";
    this.beams = pattern.lanes.map((lane) => ({
      x: this.bossX - 30,
      y: lane * LANE_HEIGHT + 16,
      width: 96,
      height: LANE_HEIGHT - 32,
      speed: pattern.sweepSpeed,
    }));
  }
}
