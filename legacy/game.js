"use strict";

// ============================================================================
// Tunable Configuration
// ============================================================================
const CONFIG = {
  CANVAS: {
    LOGICAL_WIDTH: 400,
    LOGICAL_HEIGHT: 600,
    GROUND_HEIGHT: 84,
    MAX_DPR: 3,
  },
  BIRD: {
    X: 105,
    RADIUS: 15,
    GRAVITY: 1550,
    FLAP_STRENGTH: -460,
    MAX_FALL_SPEED: 650,
    SUPER_WINGS_SPEED: 320,
    SHIELD_INVINCIBLE_SEC: 1.0,
  },
  DIFFICULTY: {
    BASE_PIPE_SPEED: 165,
    MAX_PIPE_SPEED: 315,
    SPEED_PER_POINT: 3.2,
    BASE_PIPE_GAP: 148,
    MIN_PIPE_GAP: 104,
    GAP_REDUCTION_PER_POINT: 0.9,
    BASE_SPAWN_INTERVAL: 1.55,
    MIN_SPAWN_INTERVAL: 0.92,
    SPAWN_REDUCTION_PER_POINT: 0.012,
  },
  OBSTACLES: {
    PIPE_WIDTH: 62,
    PIPE_CAP_HEIGHT: 24,
    PIPE_CAP_OVERHANG: 5,
    MIN_MARGIN: 62,
    MOVING_AMP: 34,
    MOVING_FREQ: 2.2,
    HORIZ_AMP: 22,
    HORIZ_FREQ: 2.4,
    WOODEN_WIDTH: 76,
    WOODEN_HEIGHT: 112,
    ROTATING_LENGTH: 108,
    ROTATING_THICKNESS: 18,
    ROTATING_SPEED: 2.2,
    DISAPPEARING_FREQ: 2.4,
  },
  POWERUPS: {
    SPAWN_CHANCE: 0.14,
    COIN_SPAWN_CHANCE: 0.42,
    ORB_RADIUS: 14,
    COIN_RADIUS: 10,
    MAGNET_DURATION: 8,
    MAGNET_RADIUS: 145,
    MAGNET_PULL_SPEED: 380,
    SLOWMO_DURATION: 5,
    SLOWMO_FACTOR: 0.5,
    SUPER_WINGS_DURATION: 3,
  },
  DAY_NIGHT: {
    POINTS_PER_PHASE: 10,
    TRANSITION_SPEED: 1.5,
  },
  RESTART_COOLDOWN_MS: 280,
  STORAGE_BEST_PREFIX: "flappy_best_v2_",
  STORAGE_CHALLENGE_KEY: "flappy_challenges_v2",
};

const PLAYABLE_HEIGHT = CONFIG.CANVAS.LOGICAL_HEIGHT - CONFIG.CANVAS.GROUND_HEIGHT;

const STATE = Object.freeze({
  MODE_SELECT: "mode_select",
  READY: "ready",
  PLAYING: "playing",
  PAUSED: "paused",
  GAME_OVER: "game_over",
});

const POWERUP_META = {
  shield: { label: "Shield", icon: "🛡", color: "#4fc3f7", duration: Infinity },
  magnet: { label: "Magnet", icon: "🧲", color: "#ff7043", duration: CONFIG.POWERUPS.MAGNET_DURATION },
  slowmo: { label: "Slow-Mo", icon: "⏱", color: "#ab47bc", duration: CONFIG.POWERUPS.SLOWMO_DURATION },
  superwings: { label: "Wings", icon: "🪽", color: "#ffd54f", duration: CONFIG.POWERUPS.SUPER_WINGS_DURATION },
};

// ============================================================================
// Game Modes & Challenge Missions
// ============================================================================
const MODES = {
  classic: {
    id: "classic",
    name: "Classic",
    icon: "🐤",
    desc: "Original rules. No power-ups or dynamic difficulty.",
    dynamicDifficulty: false,
    powerUpsEnabled: false,
    specialObstacles: false,
    dayNightEnabled: false,
    speedMultiplier: 1,
    gapMultiplier: 1,
    timeLimit: null,
    waveSize: null,
  },
  time_trial: {
    id: "time_trial",
    name: "Time Trial",
    icon: "⏱️",
    desc: "60s countdown. Score as high as you can!",
    dynamicDifficulty: true,
    powerUpsEnabled: true,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1.05,
    gapMultiplier: 1,
    timeLimit: 60,
    waveSize: null,
  },
  hardcore: {
    id: "hardcore",
    name: "Hardcore",
    icon: "🔥",
    desc: "Faster pipes, tighter gaps, no power-ups.",
    dynamicDifficulty: true,
    powerUpsEnabled: false,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1.32,
    gapMultiplier: 0.84,
    timeLimit: null,
    waveSize: null,
  },
  survival: {
    id: "survival",
    name: "Survival",
    icon: "🌊",
    desc: "Waves of escalating difficulty with breathers.",
    dynamicDifficulty: true,
    powerUpsEnabled: true,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1,
    gapMultiplier: 1,
    timeLimit: null,
    waveSize: 6,
    waveBreather: 2.2,
  },
  challenge: {
    id: "challenge",
    name: "Challenge",
    icon: "🎯",
    desc: "Complete progressive missions to unlock next.",
    dynamicDifficulty: true,
    powerUpsEnabled: true,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1,
    gapMultiplier: 1,
    timeLimit: null,
    waveSize: null,
  },
  endless: {
    id: "endless",
    name: "Endless",
    icon: "♾️",
    desc: "All obstacles, power-ups, and day/night cycle.",
    dynamicDifficulty: true,
    powerUpsEnabled: true,
    specialObstacles: true,
    dayNightEnabled: true,
    speedMultiplier: 1,
    gapMultiplier: 1,
    timeLimit: null,
    waveSize: null,
  },
};

const CHALLENGES = [
  {
    id: "no_ceiling_10",
    title: "Low Flyer",
    desc: "Score 10 without touching the ceiling",
    target: 10,
    type: "score_no_ceiling",
  },
  {
    id: "collect_3_powerups",
    title: "Orb Hunter",
    desc: "Collect 3 power-ups in one run",
    target: 3,
    type: "powerups",
  },
  {
    id: "pass_6_moving",
    title: "Wave Rider",
    desc: "Pass 6 moving pipes in one run",
    target: 6,
    type: "moving_pipes",
  },
  {
    id: "pass_5_hazards",
    title: "Obstacle Ace",
    desc: "Pass 5 wooden or rotating obstacles",
    target: 5,
    type: "hazards",
  },
  {
    id: "score_25",
    title: "Sky Legend",
    desc: "Score 25 points in a single run",
    target: 25,
    type: "score",
  },
];

// ============================================================================
// Math & Collision Helpers
// ============================================================================

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpColor(hexA, hexB, t) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Circle vs Axis-Aligned Bounding Box (AABB) collision check.
 */
function circleIntersectsRect(cx, cy, radius, rx, ry, rw, rh) {
  if (rw <= 0 || rh <= 0) return false;
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

/**
 * Circle vs Oriented Rectangle (rotated around its center) collision check.
 * Rotates the circle center into the rectangle's local coordinate frame.
 */
function circleIntersectsOrientedRect(cx, cy, radius, rectCx, rectCy, rw, rh, angle) {
  const dx = cx - rectCx;
  const dy = cy - rectCy;
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const localX = dx * cos - dy * sin;
  const localY = dx * sin + dy * cos;
  return circleIntersectsRect(localX, localY, radius, -rw / 2, -rh / 2, rw, rh);
}

// ============================================================================
// Sound Manager (Web Audio API)
// ============================================================================

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(type, startFreq, endFreq, duration, volume = 0.14) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playFlap() {
    this.playTone("sine", 340, 560, 0.1, 0.13);
  }

  playScore() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.06);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playPowerUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.18);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playShieldBreak() {
    this.playTone("triangle", 480, 140, 0.2, 0.18);
  }

  playHit() {
    this.playTone("sawtooth", 200, 55, 0.24, 0.2);
  }
}

// ============================================================================
// Bird Class
// ============================================================================

class Bird {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = CONFIG.BIRD.X;
    this.y = PLAYABLE_HEIGHT * 0.46;
    this.vy = 0;
    this.radius = CONFIG.BIRD.RADIUS;
    this.rotation = 0;
    this.wingPhase = 0;

    // Power-up & invincibility state
    this.hasShield = false;
    this.invincibleTimer = 0;
    this.superWingsTimer = 0;
    this.magnetTimer = 0;
    this.slowMoTimer = 0;
    this.targetPointerY = null;
  }

  flap() {
    this.vy = CONFIG.BIRD.FLAP_STRENGTH;
    this.wingPhase = Math.PI;
  }

  activatePowerUp(type) {
    if (type === "shield") {
      this.hasShield = true;
    } else if (type === "magnet") {
      this.magnetTimer = CONFIG.POWERUPS.MAGNET_DURATION;
    } else if (type === "slowmo") {
      this.slowMoTimer = CONFIG.POWERUPS.SLOWMO_DURATION;
    } else if (type === "superwings") {
      this.superWingsTimer = CONFIG.POWERUPS.SUPER_WINGS_DURATION;
      this.vy = 0;
    }
  }

  updateIdle(dt, elapsedTime) {
    this.y = PLAYABLE_HEIGHT * 0.46 + Math.sin(elapsedTime * 3.5) * 8;
    this.rotation = 0;
    this.wingPhase += dt * 10;
  }

  update(dt, inputState) {
    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    }
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    }
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
    }

    // Super Wings flight mode: no gravity, smooth directional control
    if (this.superWingsTimer > 0) {
      this.superWingsTimer = Math.max(0, this.superWingsTimer - dt);
      const moveSpeed = CONFIG.BIRD.SUPER_WINGS_SPEED;
      let moveDir = 0;

      if (inputState.up) moveDir -= 1;
      if (inputState.down) moveDir += 1;

      if (moveDir !== 0) {
        this.vy = moveDir * moveSpeed;
        this.y += this.vy * dt;
      } else if (this.targetPointerY !== null) {
        const diff = this.targetPointerY - this.y;
        this.vy = clamp(diff * 8, -moveSpeed, moveSpeed);
        this.y += this.vy * dt;
      } else {
        this.vy *= Math.max(0, 1 - dt * 10);
        this.y += this.vy * dt;
      }

      this.y = clamp(this.y, this.radius + 4, PLAYABLE_HEIGHT - this.radius - 4);
      this.rotation = clamp(this.vy / moveSpeed * 0.35, -0.4, 0.4);
      this.wingPhase += dt * 20;

      // Safe landing back into gravity when Super Wings ends
      if (this.superWingsTimer === 0) {
        this.vy = -120;
        this.targetPointerY = null;
      }
      return;
    }

    // Standard gravity physics
    this.vy = Math.min(this.vy + CONFIG.BIRD.GRAVITY * dt, CONFIG.BIRD.MAX_FALL_SPEED);
    this.y += this.vy * dt;

    const targetRotation =
      this.vy < 0
        ? -0.45
        : Math.min((this.vy / CONFIG.BIRD.MAX_FALL_SPEED) * 1.35, 1.35);
    this.rotation += (targetRotation - this.rotation) * Math.min(1, dt * 12);

    const wingSpeed = this.vy < 0 ? 18 : 9;
    this.wingPhase += dt * wingSpeed;
  }

  draw(ctx, elapsedTime) {
    // Blink during post-shield invincibility
    if (this.invincibleTimer > 0 && Math.floor(elapsedTime * 18) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this.#drawVisuals(ctx, elapsedTime);
      ctx.restore();
      return;
    }
    this.#drawVisuals(ctx, elapsedTime);
  }

  #drawVisuals(ctx, elapsedTime) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Magnet field ring
    if (this.magnetTimer > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 112, 67, 0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 14 + Math.sin(elapsedTime * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Super Wings glow
    if (this.superWingsTimer > 0) {
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, this.radius + 16);
      grad.addColorStop(0, "rgba(255, 224, 102, 0.65)");
      grad.addColorStop(1, "rgba(255, 224, 102, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(this.rotation);

    // Body
    ctx.fillStyle = this.superWingsTimer > 0 ? "#ffe066" : "#f7d02c";
    ctx.strokeStyle = "#543847";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius + 2, this.radius - 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly highlight
    ctx.fillStyle = "#fce883";
    ctx.beginPath();
    ctx.ellipse(-2, 4, this.radius - 5, this.radius - 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(7, -5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupil
    ctx.fillStyle = "#222222";
    ctx.beginPath();
    ctx.arc(9, -5, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = "#f26419";
    ctx.beginPath();
    ctx.moveTo(12, -1);
    ctx.lineTo(24, 2);
    ctx.lineTo(12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated Wing
    const wingOffsetY = Math.sin(this.wingPhase) * 4;
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath();
    ctx.ellipse(-5, 2 + wingOffsetY, 8, 5.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Shield Bubble (unrotated)
    if (this.hasShield) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.strokeStyle = "rgba(79, 195, 247, 0.9)";
      ctx.fillStyle = "rgba(79, 195, 247, 0.2)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Specular highlight arc
      ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 4, -2.3, -1.4);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ============================================================================
// Obstacle Hierarchy
// ============================================================================

class Obstacle {
  constructor(x, type) {
    this.x = x;
    this.type = type;
    this.passed = false;
    this.age = 0;
  }

  update(dt, baseSpeed, speedScale) {
    this.age += dt * speedScale;
    this.x -= baseSpeed * speedScale * dt;
  }

  draw(_ctx, _nightFactor) {}

  collidesWith(_bird) {
    return false;
  }

  isOffscreen() {
    return this.x < -120;
  }

  getScoreX() {
    return this.x;
  }
}

class PipeObstacle extends Obstacle {
  constructor(x, gapCenterY, gapSize, type = "standard") {
    super(x, type);
    this.width = CONFIG.OBSTACLES.PIPE_WIDTH;
    this.gapCenterY = gapCenterY;
    this.gapSize = gapSize;
    this.renderX = x;
    this.opacity = 1;
  }

  get gapTop() {
    return this.gapCenterY - this.gapSize / 2;
  }

  get gapBottom() {
    return this.gapCenterY + this.gapSize / 2;
  }

  update(dt, baseSpeed, speedScale) {
    super.update(dt, baseSpeed, speedScale);
    this.renderX = this.x;
  }

  isOffscreen() {
    return this.renderX + this.width + CONFIG.OBSTACLES.PIPE_CAP_OVERHANG < -30;
  }

  getScoreX() {
    return this.renderX + this.width / 2;
  }

  collidesWith(bird) {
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
      circleIntersectsRect(bird.x, bird.y, bird.radius, this.renderX, bottomShaftY, this.width, bottomShaftH)
    ) {
      return true;
    }

    return false;
  }

  draw(ctx, nightFactor) {
    ctx.save();
    ctx.globalAlpha = this.opacity;
    this.#drawSegment(ctx, 0, this.gapTop, true, nightFactor);
    this.#drawSegment(ctx, this.gapBottom, PLAYABLE_HEIGHT - this.gapBottom, false, nightFactor);
    ctx.restore();
  }

  #drawSegment(ctx, y, height, isTop, nightFactor) {
    if (height <= 0) return;

    const capH = CONFIG.OBSTACLES.PIPE_CAP_HEIGHT;
    const overhang = CONFIG.OBSTACLES.PIPE_CAP_OVERHANG;

    const c1 = lerpColor("#5da82b", "#2f6122", nightFactor);
    const c2 = lerpColor("#9ce659", "#52963d", nightFactor);
    const c3 = lerpColor("#73bf2e", "#3d782a", nightFactor);
    const c4 = lerpColor("#4e8e22", "#264f1b", nightFactor);

    const grad = ctx.createLinearGradient(this.renderX, 0, this.renderX + this.width, 0);
    grad.addColorStop(0, c1);
    grad.addColorStop(0.25, c2);
    grad.addColorStop(0.6, c3);
    grad.addColorStop(1, c4);

    ctx.strokeStyle = "#2d4c16";
    ctx.lineWidth = 2.5;

    const shaftY = isTop ? y : y + capH;
    const shaftH = Math.max(0, height - capH);
    if (shaftH > 0) {
      ctx.fillStyle = grad;
      ctx.fillRect(this.renderX, shaftY, this.width, shaftH);
      ctx.strokeRect(this.renderX, shaftY, this.width, shaftH);
    }

    const capX = this.renderX - overhang;
    const capY = isTop ? y + height - capH : y;
    const capW = this.width + overhang * 2;

    ctx.fillStyle = grad;
    ctx.fillRect(capX, capY, capW, capH);
    ctx.strokeRect(capX, capY, capW, capH);

    // Dashed outline when phased out (disappearing obstacle)
    if (this.opacity <= 0.5) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
      ctx.strokeRect(capX, capY, capW, capH);
      ctx.restore();
    }
  }
}

class MovingPipeObstacle extends PipeObstacle {
  constructor(x, gapCenterY, gapSize) {
    super(x, gapCenterY, gapSize, "moving");
    this.baseCenterY = gapCenterY;
    this.phaseOffset = Math.random() * Math.PI * 2;
  }

  update(dt, baseSpeed, speedScale) {
    super.update(dt, baseSpeed, speedScale);
    const minC = CONFIG.OBSTACLES.MIN_MARGIN + this.gapSize / 2;
    const maxC = PLAYABLE_HEIGHT - CONFIG.OBSTACLES.MIN_MARGIN - this.gapSize / 2;
    const offset = Math.sin(this.age * CONFIG.OBSTACLES.MOVING_FREQ + this.phaseOffset) * CONFIG.OBSTACLES.MOVING_AMP;
    this.gapCenterY = clamp(this.baseCenterY + offset, minC, maxC);
  }
}

class HorizontalMovingPipeObstacle extends PipeObstacle {
  constructor(x, gapCenterY, gapSize) {
    super(x, gapCenterY, gapSize, "horizontal");
    this.phaseOffset = Math.random() * Math.PI * 2;
  }

  update(dt, baseSpeed, speedScale) {
    super.update(dt, baseSpeed, speedScale);
    this.renderX =
      this.x +
      Math.sin(this.age * CONFIG.OBSTACLES.HORIZ_FREQ + this.phaseOffset) * CONFIG.OBSTACLES.HORIZ_AMP;
  }
}

class DisappearingObstacle extends PipeObstacle {
  constructor(x, gapCenterY, gapSize) {
    super(x, gapCenterY, gapSize, "disappearing");
    this.phaseOffset = Math.random() * Math.PI * 2;
  }

  update(dt, baseSpeed, speedScale) {
    super.update(dt, baseSpeed, speedScale);
    // Smoothly oscillates between 0.12 and 1.0
    this.opacity =
      0.56 + 0.44 * Math.sin(this.age * CONFIG.OBSTACLES.DISAPPEARING_FREQ + this.phaseOffset);
  }
}

class WoodenBarrierObstacle extends Obstacle {
  constructor(x, y, width, height) {
    super(x, "wooden");
    this.y = y;
    this.width = width;
    this.height = height;
  }

  isOffscreen() {
    return this.x + this.width < -20;
  }

  getScoreX() {
    return this.x + this.width / 2;
  }

  collidesWith(bird) {
    return circleIntersectsRect(bird.x, bird.y, bird.radius, this.x, this.y, this.width, this.height);
  }

  draw(ctx, nightFactor) {
    ctx.save();
    const woodBase = lerpColor("#9c6644", "#5c3b28", nightFactor);
    const woodLight = lerpColor("#b08968", "#70513b", nightFactor);
    const bandColor = lerpColor("#6c757d", "#3f464d", nightFactor);

    ctx.fillStyle = woodBase;
    ctx.strokeStyle = "#3b2314";
    ctx.lineWidth = 2.5;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.strokeRect(this.x, this.y, this.width, this.height);

    // Plank lines
    ctx.fillStyle = woodLight;
    for (let py = this.y + 16; py < this.y + this.height - 8; py += 22) {
      ctx.fillRect(this.x + 3, py, this.width - 6, 3);
    }

    // Metal straps
    ctx.fillStyle = bandColor;
    ctx.fillRect(this.x + 6, this.y, 10, this.height);
    ctx.fillRect(this.x + this.width - 16, this.y, 10, this.height);
    ctx.restore();
  }
}

class RotatingObstacle extends Obstacle {
  constructor(x, centerY) {
    super(x, "rotating");
    this.centerY = centerY;
    this.length = CONFIG.OBSTACLES.ROTATING_LENGTH;
    this.thickness = CONFIG.OBSTACLES.ROTATING_THICKNESS;
    this.angle = Math.random() * Math.PI;
    this.spinDir = Math.random() < 0.5 ? 1 : -1;
  }

  update(dt, baseSpeed, speedScale) {
    super.update(dt, baseSpeed, speedScale);
    this.angle += this.spinDir * CONFIG.OBSTACLES.ROTATING_SPEED * speedScale * dt;
  }

  isOffscreen() {
    return this.x + this.length < -20;
  }

  getScoreX() {
    return this.x;
  }

  collidesWith(bird) {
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

  draw(ctx, nightFactor) {
    ctx.save();
    ctx.translate(this.x, this.centerY);
    ctx.rotate(this.angle);

    const barColor = lerpColor("#e63946", "#9e232d", nightFactor);
    const stripeColor = lerpColor("#ffb703", "#b88202", nightFactor);

    ctx.fillStyle = barColor;
    ctx.strokeStyle = "#3d1216";
    ctx.lineWidth = 2.5;
    ctx.fillRect(-this.length / 2, -this.thickness / 2, this.length, this.thickness);
    ctx.strokeRect(-this.length / 2, -this.thickness / 2, this.length, this.thickness);

    // Hazard stripes
    ctx.fillStyle = stripeColor;
    for (let sx = -this.length / 2 + 10; sx < this.length / 2 - 12; sx += 22) {
      ctx.fillRect(sx, -this.thickness / 2 + 2, 10, this.thickness - 4);
    }

    // Center hub
    ctx.fillStyle = "#495057";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

// ============================================================================
// Collectible PowerUps & Bonus Coins
// ============================================================================

class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.baseY = y;
    this.y = y;
    this.type = type;
    this.radius = CONFIG.POWERUPS.ORB_RADIUS;
    this.age = Math.random() * Math.PI * 2;
    this.collected = false;
  }

  update(dt, baseSpeed, speedScale) {
    this.age += dt;
    this.x -= baseSpeed * speedScale * dt;
    this.y = this.baseY + Math.sin(this.age * 4) * 6;
  }

  isOffscreen() {
    return this.x + this.radius < -20;
  }

  collidesWith(bird) {
    const dx = bird.x - this.x;
    const dy = bird.y - this.y;
    const r = bird.radius + this.radius;
    return dx * dx + dy * dy <= r * r;
  }

  draw(ctx) {
    const meta = POWERUP_META[this.type];
    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer glow
    ctx.fillStyle = meta.color;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 5, 0, Math.PI * 2);
    ctx.fill();

    // Orb body
    ctx.globalAlpha = 1;
    ctx.fillStyle = meta.color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Icon
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(meta.icon, 0, 1);

    ctx.restore();
  }
}

class Coin {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = CONFIG.POWERUPS.COIN_RADIUS;
    this.age = Math.random() * Math.PI * 2;
    this.collected = false;
  }

  update(dt, baseSpeed, speedScale, bird) {
    this.age += dt;
    this.x -= baseSpeed * speedScale * dt;

    // Score Magnet pulls coins within radius toward the bird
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

  isOffscreen() {
    return this.x + this.radius < -20;
  }

  collidesWith(bird) {
    const dx = bird.x - this.x;
    const dy = bird.y - this.y;
    const r = bird.radius + this.radius;
    return dx * dx + dy * dy <= r * r;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const scaleX = 0.75 + 0.25 * Math.abs(Math.cos(this.age * 4));
    ctx.scale(scaleX, 1);

    ctx.fillStyle = "#ffd700";
    ctx.strokeStyle = "#b8860b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fff3a1";
    ctx.fillRect(-2, -5, 4, 10);
    ctx.restore();
  }
}

// ============================================================================
// Main Game Controller
// ============================================================================

const SKY_PHASES = [
  { top: "#4ec0ca", mid: "#8be0e6", bottom: "#c8f2f4", cloud: "#ffffff", starAlpha: 0, night: 0 },       // Day
  { top: "#ff7e5f", mid: "#feb47b", bottom: "#ffd89b", cloud: "#ffe5d9", starAlpha: 0.2, night: 0.3 },   // Sunset
  { top: "#0f2027", mid: "#203a43", bottom: "#2c5364", cloud: "#5b7083", starAlpha: 0.95, night: 0.85 }, // Night
  { top: "#3a6186", mid: "#89253e", bottom: "#f5af19", cloud: "#ffd6c2", starAlpha: 0.25, night: 0.25 }, // Sunrise
];

class Game {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d");

    // UI Elements
    this.startOverlay = document.getElementById("start-overlay");
    this.modeGrid = document.getElementById("mode-grid");
    this.challengeBar = document.getElementById("challenge-bar");
    this.challengeLabel = document.getElementById("challenge-label");
    this.prevChallengeBtn = document.getElementById("prev-challenge-btn");
    this.nextChallengeBtn = document.getElementById("next-challenge-btn");
    this.startBtn = document.getElementById("start-btn");

    this.readyOverlay = document.getElementById("ready-overlay");
    this.hudEl = document.getElementById("hud");
    this.hudModeName = document.getElementById("hud-mode-name");
    this.hudBest = document.getElementById("hud-best");
    this.hudModeInfo = document.getElementById("hud-mode-info");
    this.powerupHud = document.getElementById("powerup-hud");
    this.centerBanner = document.getElementById("center-banner");

    this.pauseBtn = document.getElementById("pause-btn");
    this.muteBtn = document.getElementById("mute-btn");
    this.muteIcon = document.getElementById("mute-icon");
    this.pauseOverlay = document.getElementById("pause-overlay");
    this.resumeBtn = document.getElementById("resume-btn");
    this.pauseRestartBtn = document.getElementById("pause-restart-btn");
    this.pauseModesBtn = document.getElementById("pause-modes-btn");

    this.gameOverOverlay = document.getElementById("game-over-overlay");
    this.gameOverTitle = document.getElementById("game-over-title");
    this.gameOverSub = document.getElementById("game-over-sub");
    this.finalScoreEl = document.getElementById("final-score");
    this.bestScoreEl = document.getElementById("best-score");
    this.newBestBadgeEl = document.getElementById("new-best-badge");
    this.restartBtn = document.getElementById("restart-btn");
    this.modesBtn = document.getElementById("modes-btn");

    // Core Systems
    this.sound = new SoundManager();
    this.bird = new Bird();
    this.obstacles = [];
    this.powerUps = [];
    this.coins = [];
    this.clouds = this.#createClouds();
    this.stars = this.#createStars();

    // State
    this.state = STATE.MODE_SELECT;
    this.selectedModeId = "classic";
    this.mode = MODES[this.selectedModeId];
    this.challengeIndex = 0;
    this.completedChallenges = this.#loadCompletedChallenges();

    this.score = 0;
    this.bestScore = this.#loadBestScore(this.selectedModeId);
    this.spawnTimer = 0;
    this.groundOffset = 0;
    this.elapsedTime = 0;
    this.lastFrameTime = 0;
    this.gameOverTimestamp = 0;
    this.dayNightValue = 0;

    // Mode-specific runtime tracking
    this.timeRemaining = 0;
    this.wave = 1;
    this.waveObstaclesSpawned = 0;
    this.waveBreatherTimer = 0;
    this.bannerTimer = 0;
    this.touchedCeilingThisRun = false;
    this.powerUpsCollectedRun = 0;
    this.movingPipesPassedRun = 0;
    this.hazardsPassedRun = 0;

    // Input tracking for Super Wings
    this.inputState = { up: false, down: false };

    this.#configureCanvas();
    this.#renderModeCards();
    this.#updateChallengeBar();
    this.#bindEvents();
    requestAnimationFrame((ts) => this.#loop(ts));
  }

  // --------------------------------------------------------------------------
  // Initialization & Persistence
  // --------------------------------------------------------------------------

  #createClouds() {
    return [
      { x: 55, y: 95, scale: 0.9, speed: 18 },
      { x: 205, y: 145, scale: 1.15, speed: 24 },
      { x: 345, y: 75, scale: 0.78, speed: 15 },
      { x: 470, y: 170, scale: 1.0, speed: 21 },
    ];
  }

  #createStars() {
    const stars = [];
    for (let i = 0; i < 36; i++) {
      stars.push({
        x: (i * 73 + 19) % CONFIG.CANVAS.LOGICAL_WIDTH,
        y: (i * 41 + 11) % (PLAYABLE_HEIGHT * 0.65),
        r: (i % 3 === 0 ? 2 : 1.2),
        phase: i * 0.7,
      });
    }
    return stars;
  }

  #loadBestScore(modeId) {
    try {
      const saved = localStorage.getItem(CONFIG.STORAGE_BEST_PREFIX + modeId);
      const parsed = Number.parseInt(saved, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  #saveBestScore(modeId, value) {
    try {
      localStorage.setItem(CONFIG.STORAGE_BEST_PREFIX + modeId, String(value));
    } catch {
      // Ignore storage errors
    }
  }

  #loadCompletedChallenges() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_CHALLENGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  #saveCompletedChallenges() {
    try {
      localStorage.setItem(CONFIG.STORAGE_CHALLENGE_KEY, JSON.stringify(this.completedChallenges));
    } catch {
      // Ignore storage errors
    }
  }

  #configureCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.CANVAS.MAX_DPR);
    this.canvas.width = CONFIG.CANVAS.LOGICAL_WIDTH * dpr;
    this.canvas.height = CONFIG.CANVAS.LOGICAL_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // --------------------------------------------------------------------------
  // Mode Select & UI Rendering
  // --------------------------------------------------------------------------

  #renderModeCards() {
    this.modeGrid.innerHTML = "";
    for (const mode of Object.values(MODES)) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "mode-card" + (mode.id === this.selectedModeId ? " selected" : "");
      card.dataset.modeId = mode.id;
      card.setAttribute("role", "option");
      card.setAttribute("aria-selected", String(mode.id === this.selectedModeId));

      const best = this.#loadBestScore(mode.id);
      card.innerHTML = `
        <div class="mode-card-head">
          <span class="mode-card-title">${mode.icon} ${mode.name}</span>
          <span class="mode-card-best">Best ${best}</span>
        </div>
        <div class="mode-card-desc">${mode.desc}</div>
      `;

      card.addEventListener("click", () => {
        this.#selectMode(mode.id);
      });
      this.modeGrid.appendChild(card);
    }
  }

  #selectMode(modeId) {
    this.selectedModeId = modeId;
    this.mode = MODES[modeId];
    this.bestScore = this.#loadBestScore(modeId);

    for (const el of this.modeGrid.children) {
      const isSelected = el.dataset.modeId === modeId;
      el.classList.toggle("selected", isSelected);
      el.setAttribute("aria-selected", String(isSelected));
    }
    this.#updateChallengeBar();
  }

  #updateChallengeBar() {
    if (this.selectedModeId !== "challenge") {
      this.challengeBar.classList.add("hidden");
      return;
    }
    this.challengeBar.classList.remove("hidden");
    const ch = CHALLENGES[this.challengeIndex];
    const done = this.completedChallenges.includes(ch.id);
    this.challengeLabel.textContent = `Mission ${this.challengeIndex + 1}/${CHALLENGES.length}: ${ch.desc}${done ? " ✅" : ""}`;
  }

  #bindEvents() {
    window.addEventListener("resize", () => this.#configureCanvas());

    // Canvas pointer controls
    this.canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.#updatePointerTarget(e);
      this.#handlePrimaryAction();
    });

    this.canvas.addEventListener("pointermove", (e) => {
      if (e.buttons > 0 || e.pointerType === "touch") {
        this.#updatePointerTarget(e);
      }
    });

    this.canvas.addEventListener("pointerup", () => {
      this.bird.targetPointerY = null;
    });

    // Keyboard controls
    window.addEventListener("keydown", (e) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        this.inputState.up = true;
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        this.inputState.down = true;
      }

      if (this.state === STATE.MODE_SELECT) {
        this.#handleModeSelectKeys(e);
        return;
      }

      if (e.code === "KeyP" || e.code === "Escape") {
        if (this.state === STATE.PLAYING || this.state === STATE.PAUSED) {
          e.preventDefault();
          this.#togglePause();
        }
        return;
      }

      if (e.code === "KeyM") {
        this.#toggleMute();
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat) return;
        if (this.state === STATE.GAME_OVER) {
          this.#tryRestart();
        } else if (this.state === STATE.READY || this.state === STATE.PLAYING) {
          this.#handlePrimaryAction();
        }
      } else if (e.code === "Enter" && this.state === STATE.GAME_OVER) {
        e.preventDefault();
        this.#tryRestart();
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        this.inputState.up = false;
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        this.inputState.down = false;
      }
    });

    window.addEventListener("blur", () => {
      this.inputState.up = false;
      this.inputState.down = false;
    });

    // Buttons
    this.startBtn.addEventListener("click", () => this.#enterReadyState());
    this.prevChallengeBtn.addEventListener("click", () => {
      this.challengeIndex = (this.challengeIndex - 1 + CHALLENGES.length) % CHALLENGES.length;
      this.#updateChallengeBar();
    });
    this.nextChallengeBtn.addEventListener("click", () => {
      this.challengeIndex = (this.challengeIndex + 1) % CHALLENGES.length;
      this.#updateChallengeBar();
    });

    this.pauseBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.pauseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.#togglePause();
    });

    this.muteBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.muteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.#toggleMute();
    });

    this.resumeBtn.addEventListener("click", () => this.#togglePause());
    this.pauseRestartBtn.addEventListener("click", () => {
      this.pauseOverlay.classList.add("hidden");
      this.#enterReadyState();
    });
    this.pauseModesBtn.addEventListener("click", () => this.#returnToModeSelect());

    this.restartBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.#tryRestart();
    });
    this.modesBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.#returnToModeSelect();
    });
  }

  #handleModeSelectKeys(e) {
    const modeIds = Object.keys(MODES);
    const idx = modeIds.indexOf(this.selectedModeId);
    if (e.code === "ArrowRight") {
      e.preventDefault();
      this.#selectMode(modeIds[(idx + 1) % modeIds.length]);
    } else if (e.code === "ArrowLeft") {
      e.preventDefault();
      this.#selectMode(modeIds[(idx - 1 + modeIds.length) % modeIds.length]);
    } else if (e.code === "ArrowDown") {
      e.preventDefault();
      this.#selectMode(modeIds[(idx + 2) % modeIds.length]);
    } else if (e.code === "ArrowUp") {
      e.preventDefault();
      this.#selectMode(modeIds[(idx - 2 + modeIds.length) % modeIds.length]);
    } else if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      this.#enterReadyState();
    } else if (e.code === "KeyM") {
      this.#toggleMute();
    }
  }

  #updatePointerTarget(e) {
    if (this.bird.superWingsTimer <= 0) return;
    const rect = this.canvas.getBoundingClientRect();
    const relY = ((e.clientY - rect.top) / rect.height) * CONFIG.CANVAS.LOGICAL_HEIGHT;
    this.bird.targetPointerY = clamp(relY, this.bird.radius, PLAYABLE_HEIGHT - this.bird.radius);
  }

  #toggleMute() {
    const isMuted = this.sound.toggleMute();
    this.muteIcon.textContent = isMuted ? "🔇" : "🔊";
    this.muteBtn.setAttribute("aria-pressed", String(isMuted));
    this.muteBtn.setAttribute("aria-label", isMuted ? "Unmute sound" : "Mute sound");
    this.muteBtn.blur();
  }

  #togglePause() {
    if (this.state === STATE.PLAYING) {
      this.state = STATE.PAUSED;
      this.pauseOverlay.classList.remove("hidden");
    } else if (this.state === STATE.PAUSED) {
      this.state = STATE.PLAYING;
      this.pauseOverlay.classList.add("hidden");
      this.lastFrameTime = performance.now();
    }
    this.pauseBtn.blur();
  }

  // --------------------------------------------------------------------------
  // State Transitions & Reset
  // --------------------------------------------------------------------------

  #resetRunState() {
    this.bird.reset();
    this.obstacles = [];
    this.powerUps = [];
    this.coins = [];
    this.score = 0;
    this.spawnTimer = 0;
    this.dayNightValue = 0;
    this.bannerTimer = 0;
    this.centerBanner.classList.add("hidden");

    this.timeRemaining = this.mode.timeLimit || 0;
    this.wave = 1;
    this.waveObstaclesSpawned = 0;
    this.waveBreatherTimer = 0;

    this.touchedCeilingThisRun = false;
    this.powerUpsCollectedRun = 0;
    this.movingPipesPassedRun = 0;
    this.hazardsPassedRun = 0;
  }

  #enterReadyState() {
    this.#resetRunState();
    this.bestScore = this.#loadBestScore(this.selectedModeId);
    this.startOverlay.classList.add("hidden");
    this.gameOverOverlay.classList.add("hidden");
    this.pauseOverlay.classList.add("hidden");
    this.readyOverlay.classList.remove("hidden");
    this.hudEl.classList.remove("hidden");
    this.pauseBtn.classList.add("hidden");

    this.hudModeName.textContent = `${this.mode.icon} ${this.mode.name}`;
    this.hudBest.textContent = `Best: ${this.bestScore}`;
    this.#updateHud();

    this.state = STATE.READY;
  }

  #returnToModeSelect() {
    this.#resetRunState();
    this.gameOverOverlay.classList.add("hidden");
    this.pauseOverlay.classList.add("hidden");
    this.readyOverlay.classList.add("hidden");
    this.hudEl.classList.add("hidden");
    this.pauseBtn.classList.add("hidden");
    this.#renderModeCards();
    this.#updateChallengeBar();
    this.startOverlay.classList.remove("hidden");
    this.state = STATE.MODE_SELECT;
  }

  #handlePrimaryAction() {
    if (this.state === STATE.READY) {
      this.state = STATE.PLAYING;
      this.readyOverlay.classList.add("hidden");
      this.pauseBtn.classList.remove("hidden");
      this.spawnTimer = this.#getDifficulty().spawnInterval * 0.55;
      if (this.mode.waveSize) {
        this.#showBanner(`Wave ${this.wave}`, 1.6);
      }
      this.bird.flap();
      this.sound.playFlap();
    } else if (this.state === STATE.PLAYING) {
      if (this.bird.superWingsTimer > 0) {
        // Tap-to-rise in Super Wings mode
        this.bird.vy = -CONFIG.BIRD.SUPER_WINGS_SPEED * 0.8;
      } else {
        this.bird.flap();
        this.sound.playFlap();
      }
    }
  }

  #tryRestart() {
    if (performance.now() - this.gameOverTimestamp < CONFIG.RESTART_COOLDOWN_MS) {
      return;
    }
    this.restartBtn.blur();
    this.#enterReadyState();
  }

  #triggerGameOver(reasonTitle = "Game Over", subText = "") {
    if (this.state === STATE.GAME_OVER) return;
    this.state = STATE.GAME_OVER;
    this.gameOverTimestamp = performance.now();
    this.pauseBtn.classList.add("hidden");

    if (reasonTitle === "Mission Complete!" || reasonTitle === "Time's Up!") {
      this.sound.playPowerUp();
    } else {
      this.sound.playHit();
    }

    const isNewBest = this.score > this.bestScore;
    if (isNewBest) {
      this.bestScore = this.score;
      this.#saveBestScore(this.selectedModeId, this.bestScore);
    }

    this.gameOverTitle.textContent = reasonTitle;
    if (subText) {
      this.gameOverSub.textContent = subText;
      this.gameOverSub.classList.remove("hidden");
    } else {
      this.gameOverSub.classList.add("hidden");
    }

    this.finalScoreEl.textContent = String(this.score);
    this.bestScoreEl.textContent = String(this.bestScore);
    this.newBestBadgeEl.classList.toggle("hidden", !isNewBest);
    this.#updateHud();
    this.gameOverOverlay.classList.remove("hidden");
  }

  #showBanner(text, durationSec = 1.8) {
    this.centerBanner.textContent = text;
    this.centerBanner.classList.remove("hidden");
    this.bannerTimer = durationSec;
  }

  // --------------------------------------------------------------------------
  // Difficulty, Spawning & Challenge Progress
  // --------------------------------------------------------------------------

  #getDifficulty() {
    const D = CONFIG.DIFFICULTY;
    const effectiveScore = this.mode.waveSize
      ? this.score + (this.wave - 1) * 4
      : this.score;

    let speed = D.BASE_PIPE_SPEED;
    let gap = D.BASE_PIPE_GAP;
    let spawnInterval = D.BASE_SPAWN_INTERVAL;

    if (this.mode.dynamicDifficulty) {
      speed = Math.min(D.MAX_PIPE_SPEED, D.BASE_PIPE_SPEED + effectiveScore * D.SPEED_PER_POINT);
      gap = Math.max(D.MIN_PIPE_GAP, D.BASE_PIPE_GAP - effectiveScore * D.GAP_REDUCTION_PER_POINT);
      spawnInterval = Math.max(
        D.MIN_SPAWN_INTERVAL,
        D.BASE_SPAWN_INTERVAL - effectiveScore * D.SPAWN_REDUCTION_PER_POINT
      );
    }

    speed *= this.mode.speedMultiplier;
    gap = Math.max(88, gap * this.mode.gapMultiplier);

    return { speed, gap, spawnInterval };
  }

  #pickObstacleType() {
    if (!this.mode.specialObstacles) return "standard";

    const progress = this.mode.waveSize
      ? this.score + (this.wave - 1) * 5
      : this.score;

    const pool = [{ type: "standard", weight: 45 }];
    if (progress >= 3 || this.selectedModeId === "challenge") {
      pool.push({ type: "moving", weight: 22 });
    }
    if (progress >= 7 || this.selectedModeId === "challenge") {
      pool.push({ type: "horizontal", weight: 16 });
      pool.push({ type: "wooden", weight: 15 });
    }
    if (progress >= 12 || this.selectedModeId === "challenge") {
      pool.push({ type: "rotating", weight: 14 });
    }
    if (progress >= 18) {
      pool.push({ type: "disappearing", weight: 12 });
    }

    const total = pool.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    for (const item of pool) {
      r -= item.weight;
      if (r <= 0) return item.type;
    }
    return "standard";
  }

  #spawnObstacle() {
    const { gap } = this.#getDifficulty();
    const type = this.#pickObstacleType();
    const spawnX = CONFIG.CANVAS.LOGICAL_WIDTH + 30;
    const minCenter = CONFIG.OBSTACLES.MIN_MARGIN + gap / 2;
    const maxCenter = PLAYABLE_HEIGHT - CONFIG.OBSTACLES.MIN_MARGIN - gap / 2;
    const gapCenterY = minCenter + Math.random() * (maxCenter - minCenter);

    let obstacle;
    let safeY = gapCenterY;

    switch (type) {
      case "moving":
        obstacle = new MovingPipeObstacle(spawnX, gapCenterY, gap);
        break;
      case "horizontal":
        obstacle = new HorizontalMovingPipeObstacle(spawnX, gapCenterY, gap);
        break;
      case "disappearing":
        obstacle = new DisappearingObstacle(spawnX, gapCenterY, gap);
        break;
      case "wooden": {
        const w = CONFIG.OBSTACLES.WOODEN_WIDTH;
        const h = CONFIG.OBSTACLES.WOODEN_HEIGHT;
        const lane = Math.floor(Math.random() * 3);
        const y =
          lane === 0
            ? 50
            : lane === 1
            ? PLAYABLE_HEIGHT / 2 - h / 2
            : PLAYABLE_HEIGHT - h - 50;
        obstacle = new WoodenBarrierObstacle(spawnX, y, w, h);
        safeY = lane === 0 ? y + h + 65 : lane === 2 ? y - 65 : 75;
        break;
      }
      case "rotating": {
        const cy = 120 + Math.random() * (PLAYABLE_HEIGHT - 240);
        obstacle = new RotatingObstacle(spawnX + 35, cy);
        safeY = cy < PLAYABLE_HEIGHT / 2 ? cy + 95 : cy - 95;
        break;
      }
      default:
        obstacle = new PipeObstacle(spawnX, gapCenterY, gap);
        break;
    }

    this.obstacles.push(obstacle);

    // Spawn PowerUp orb or bonus Coin
    if (this.mode.powerUpsEnabled) {
      const itemX = obstacle.getScoreX();
      if (Math.random() < CONFIG.POWERUPS.SPAWN_CHANCE) {
        const types = Object.keys(POWERUP_META);
        const pType = types[Math.floor(Math.random() * types.length)];
        this.powerUps.push(new PowerUp(itemX, safeY, pType));
      } else if (Math.random() < CONFIG.POWERUPS.COIN_SPAWN_CHANCE) {
        this.coins.push(new Coin(itemX, safeY));
      }
    }
  }

  #checkChallengeProgress() {
    if (this.selectedModeId !== "challenge") return;
    const ch = CHALLENGES[this.challengeIndex];
    let current = 0;

    if (ch.type === "score_no_ceiling") {
      current = this.touchedCeilingThisRun ? 0 : this.score;
    } else if (ch.type === "powerups") {
      current = this.powerUpsCollectedRun;
    } else if (ch.type === "moving_pipes") {
      current = this.movingPipesPassedRun;
    } else if (ch.type === "hazards") {
      current = this.hazardsPassedRun;
    } else if (ch.type === "score") {
      current = this.score;
    }

    if (current >= ch.target) {
      if (!this.completedChallenges.includes(ch.id)) {
        this.completedChallenges.push(ch.id);
        this.#saveCompletedChallenges();
      }
      // Advance index if next mission exists
      if (this.challengeIndex < CHALLENGES.length - 1) {
        this.challengeIndex += 1;
      }
      this.#triggerGameOver("Mission Complete!", `${ch.title}: ${ch.desc}`);
    }
  }

  // --------------------------------------------------------------------------
  // Main Loop & Update
  // --------------------------------------------------------------------------

  #loop(timestamp) {
    if (this.lastFrameTime === 0) {
      this.lastFrameTime = timestamp;
    }
    const dt = Math.min((timestamp - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = timestamp;

    if (this.state !== STATE.PAUSED) {
      this.#update(dt);
    }
    this.#render();

    requestAnimationFrame((ts) => this.#loop(ts));
  }

  #update(dt) {
    this.elapsedTime += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) {
        this.centerBanner.classList.add("hidden");
      }
    }

    const speedScale = this.bird.slowMoTimer > 0 ? CONFIG.POWERUPS.SLOWMO_FACTOR : 1;
    const { speed, spawnInterval } = this.#getDifficulty();

    // Clouds & Ground scroll in Ready & Playing
    if (this.state === STATE.MODE_SELECT || this.state === STATE.READY || this.state === STATE.PLAYING) {
      for (const cloud of this.clouds) {
        cloud.x -= cloud.speed * speedScale * dt;
        if (cloud.x < -80) cloud.x = CONFIG.CANVAS.LOGICAL_WIDTH + 80;
      }
      this.groundOffset = (this.groundOffset + speed * speedScale * dt) % 24;
    }

    if (this.state === STATE.READY) {
      this.bird.updateIdle(dt, this.elapsedTime);
      return;
    }

    if (this.state !== STATE.PLAYING) return;

    // Day / Night interpolation
    if (this.mode.dayNightEnabled) {
      const targetPhase = Math.floor(this.score / CONFIG.DAY_NIGHT.POINTS_PER_PHASE);
      const diff = targetPhase - this.dayNightValue;
      this.dayNightValue += diff * Math.min(1, dt * CONFIG.DAY_NIGHT.TRANSITION_SPEED);
    }

    // Time Trial countdown
    if (this.mode.timeLimit) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining === 0) {
        this.#triggerGameOver("Time's Up!", `Final Score: ${this.score}`);
        return;
      }
    }

    // Bird physics
    this.bird.update(dt, this.inputState);

    // Ceiling check
    if (this.bird.y - this.bird.radius <= 0) {
      this.touchedCeilingThisRun = true;
      if (this.bird.hasShield || this.bird.invincibleTimer > 0 || this.bird.superWingsTimer > 0) {
        this.bird.y = this.bird.radius + 2;
        this.bird.vy = 80;
      } else {
        this.bird.y = this.bird.radius;
        this.#triggerGameOver();
        return;
      }
    }

    // Ground check
    if (this.bird.y + this.bird.radius >= PLAYABLE_HEIGHT) {
      if (this.bird.hasShield) {
        this.bird.hasShield = false;
        this.bird.invincibleTimer = CONFIG.BIRD.SHIELD_INVINCIBLE_SEC;
        this.bird.y = PLAYABLE_HEIGHT - this.bird.radius - 6;
        this.bird.flap();
        this.sound.playShieldBreak();
      } else if (this.bird.invincibleTimer > 0 || this.bird.superWingsTimer > 0) {
        this.bird.y = PLAYABLE_HEIGHT - this.bird.radius - 2;
        this.bird.vy = -120;
      } else {
        this.bird.y = PLAYABLE_HEIGHT - this.bird.radius;
        this.#triggerGameOver();
        return;
      }
    }

    // Spawning (with Survival wave breather support)
    if (this.waveBreatherTimer > 0) {
      this.waveBreatherTimer = Math.max(0, this.waveBreatherTimer - dt);
    } else {
      this.spawnTimer += dt * speedScale;
      if (this.spawnTimer >= spawnInterval) {
        this.spawnTimer -= spawnInterval;
        this.#spawnObstacle();

        if (this.mode.waveSize) {
          this.waveObstaclesSpawned += 1;
          if (this.waveObstaclesSpawned >= this.mode.waveSize) {
            this.wave += 1;
            this.waveObstaclesSpawned = 0;
            this.waveBreatherTimer = this.mode.waveBreather;
            this.#showBanner(`Wave ${this.wave}!`, 2.0);
          }
        }
      }
    }

    // Update obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.update(dt, speed, speedScale);

      if (obs.collidesWith(this.bird)) {
        if (this.bird.invincibleTimer > 0) {
          // Grace period active
        } else if (this.bird.hasShield) {
          this.bird.hasShield = false;
          this.bird.invincibleTimer = CONFIG.BIRD.SHIELD_INVINCIBLE_SEC;
          this.sound.playShieldBreak();
        } else {
          this.#triggerGameOver();
          return;
        }
      }

      if (!obs.passed && obs.getScoreX() < this.bird.x) {
        obs.passed = true;
        this.score += 1;
        this.sound.playScore();

        if (obs.type === "moving") this.movingPipesPassedRun += 1;
        if (obs.type === "wooden" || obs.type === "rotating") this.hazardsPassedRun += 1;
        this.#checkChallengeProgress();
        if (this.state !== STATE.PLAYING) return;
      }

      if (obs.isOffscreen()) {
        this.obstacles.splice(i, 1);
      }
    }

    // Update PowerUps
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      p.update(dt, speed, speedScale);
      if (p.collidesWith(this.bird)) {
        this.bird.activatePowerUp(p.type);
        this.powerUpsCollectedRun += 1;
        this.sound.playPowerUp();
        this.powerUps.splice(i, 1);
        this.#checkChallengeProgress();
        if (this.state !== STATE.PLAYING) return;
      } else if (p.isOffscreen()) {
        this.powerUps.splice(i, 1);
      }
    }

    // Update Coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.update(dt, speed, speedScale, this.bird);
      if (c.collidesWith(this.bird)) {
        this.score += 1;
        this.sound.playScore();
        this.coins.splice(i, 1);
        this.#checkChallengeProgress();
        if (this.state !== STATE.PLAYING) return;
      } else if (c.isOffscreen()) {
        this.coins.splice(i, 1);
      }
    }

    this.#updateHud();
  }

  #updateHud() {
    // Mode-specific info
    if (this.mode.timeLimit) {
      this.hudModeInfo.textContent = `⏱ ${Math.ceil(this.timeRemaining)}s`;
      this.hudModeInfo.classList.remove("hidden");
    } else if (this.mode.waveSize) {
      this.hudModeInfo.textContent = `🌊 Wave ${this.wave}`;
      this.hudModeInfo.classList.remove("hidden");
    } else if (this.selectedModeId === "challenge") {
      const ch = CHALLENGES[this.challengeIndex];
      if (ch.type === "score_no_ceiling" && this.touchedCeilingThisRun) {
        this.hudModeInfo.textContent = `❌ Touched ceiling — ${ch.desc}`;
      } else {
        let prog = this.score;
        if (ch.type === "powerups") prog = this.powerUpsCollectedRun;
        else if (ch.type === "moving_pipes") prog = this.movingPipesPassedRun;
        else if (ch.type === "hazards") prog = this.hazardsPassedRun;
        this.hudModeInfo.textContent = `🎯 ${Math.min(prog, ch.target)}/${ch.target} — ${ch.desc}`;
      }
      this.hudModeInfo.classList.remove("hidden");
    } else {
      this.hudModeInfo.classList.add("hidden");
    }

    // Active Power-Up bars
    const active = [];
    if (this.bird.hasShield) {
      active.push({ type: "shield", pct: 100, text: "Active" });
    }
    if (this.bird.magnetTimer > 0) {
      active.push({
        type: "magnet",
        pct: (this.bird.magnetTimer / CONFIG.POWERUPS.MAGNET_DURATION) * 100,
        text: `${this.bird.magnetTimer.toFixed(1)}s`,
      });
    }
    if (this.bird.slowMoTimer > 0) {
      active.push({
        type: "slowmo",
        pct: (this.bird.slowMoTimer / CONFIG.POWERUPS.SLOWMO_DURATION) * 100,
        text: `${this.bird.slowMoTimer.toFixed(1)}s`,
      });
    }
    if (this.bird.superWingsTimer > 0) {
      active.push({
        type: "superwings",
        pct: (this.bird.superWingsTimer / CONFIG.POWERUPS.SUPER_WINGS_DURATION) * 100,
        text: `${this.bird.superWingsTimer.toFixed(1)}s`,
      });
    }

    this.powerupHud.innerHTML = active
      .map((a) => {
        const meta = POWERUP_META[a.type];
        return `
          <div class="powerup-pill">
            <span>${meta.icon}</span>
            <div class="powerup-bar-track">
              <div class="powerup-bar-fill" style="width:${a.pct.toFixed(1)}%;background:${meta.color};"></div>
            </div>
            <span>${a.text}</span>
          </div>
        `;
      })
      .join("");
  }

  // --------------------------------------------------------------------------
  // Rendering
  // --------------------------------------------------------------------------

  #getSkyState() {
    if (!this.mode.dayNightEnabled) {
      return SKY_PHASES[0];
    }
    const total = SKY_PHASES.length;
    const wrapped = ((this.dayNightValue % total) + total) % total;
    const idxA = Math.floor(wrapped);
    const idxB = (idxA + 1) % total;
    const t = wrapped - idxA;
    const a = SKY_PHASES[idxA];
    const b = SKY_PHASES[idxB];

    return {
      top: lerpColor(a.top, b.top, t),
      mid: lerpColor(a.mid, b.mid, t),
      bottom: lerpColor(a.bottom, b.bottom, t),
      cloud: lerpColor(a.cloud, b.cloud, t),
      starAlpha: lerp(a.starAlpha, b.starAlpha, t),
      night: lerp(a.night, b.night, t),
    };
  }

  #render() {
    const ctx = this.ctx;
    const sky = this.#getSkyState();

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, PLAYABLE_HEIGHT);
    skyGrad.addColorStop(0, sky.top);
    skyGrad.addColorStop(0.65, sky.mid);
    skyGrad.addColorStop(1, sky.bottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CONFIG.CANVAS.LOGICAL_WIDTH, PLAYABLE_HEIGHT);

    // Stars at night
    if (sky.starAlpha > 0.02) {
      ctx.save();
      for (const s of this.stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.elapsedTime * 3 + s.phase);
        ctx.fillStyle = `rgba(255, 255, 235, ${sky.starAlpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Parallax clouds
    ctx.save();
    ctx.fillStyle = sky.cloud;
    ctx.globalAlpha = 0.85;
    for (const c of this.clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.arc(20, -6, 24, 0, Math.PI * 2);
      ctx.arc(42, 0, 18, 0, Math.PI * 2);
      ctx.arc(20, 8, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Obstacles
    for (const obs of this.obstacles) {
      obs.draw(ctx, sky.night);
    }

    // Coins & Power-ups
    for (const c of this.coins) c.draw(ctx);
    for (const p of this.powerUps) p.draw(ctx);

    // Ground
    this.#drawGround(ctx, sky.night);

    // Bird
    if (this.state !== STATE.MODE_SELECT) {
      this.bird.draw(ctx, this.elapsedTime);
    }

    // Playing Score
    if (this.state === STATE.PLAYING || this.state === STATE.PAUSED) {
      this.#drawScore(ctx);
    }
  }

  #drawGround(ctx, nightFactor) {
    const y = PLAYABLE_HEIGHT;
    const w = CONFIG.CANVAS.LOGICAL_WIDTH;
    const h = CONFIG.CANVAS.GROUND_HEIGHT;

    ctx.fillStyle = lerpColor("#ded895", "#7a754c", nightFactor);
    ctx.fillRect(0, y, w, h);

    ctx.fillStyle = lerpColor("#73bf2e", "#3d6e1d", nightFactor);
    ctx.fillRect(0, y, w, 18);

    ctx.fillStyle = lerpColor("#9ce659", "#558c2a", nightFactor);
    for (let x = -24; x < w + 24; x += 24) {
      const sx = x - this.groundOffset;
      ctx.beginPath();
      ctx.moveTo(sx, y + 3);
      ctx.lineTo(sx + 12, y + 3);
      ctx.lineTo(sx + 6, y + 15);
      ctx.lineTo(sx - 6, y + 15);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "#543847";
    ctx.fillRect(0, y, w, 3);
    ctx.fillStyle = lerpColor("#558c22", "#2f5213", nightFactor);
    ctx.fillRect(0, y + 18, w, 3);
  }

  #drawScore(ctx) {
    ctx.save();
    ctx.font = '800 42px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#543847";
    ctx.strokeText(String(this.score), CONFIG.CANVAS.LOGICAL_WIDTH / 2, 62);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(this.score), CONFIG.CANVAS.LOGICAL_WIDTH / 2, 62);
    ctx.restore();
  }
}

// ============================================================================
// Bootstrap
// ============================================================================

window.addEventListener("DOMContentLoaded", () => {
  new Game();
});
