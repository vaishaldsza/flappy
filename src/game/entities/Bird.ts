import Phaser from "phaser";
import { getPokemonById, Pokemon } from "../../data/pokemon";
import { AbilityBirdHandle } from "../abilities/Ability";
import { CONFIG, PLAYABLE_HEIGHT, PowerUpType } from "../config";
import { HazardBirdTarget } from "../hazards/Hazard";
import { clamp } from "../utils/math";

export interface BirdInputState {
  up: boolean;
  down: boolean;
}

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  colorInt: number;
}

export class Bird implements AbilityBirdHandle, HazardBirdTarget {
  public x: number = CONFIG.BIRD.X;
  public y: number = PLAYABLE_HEIGHT * 0.46;
  public vy = 0;
  public radius: number = CONFIG.BIRD.RADIUS;
  public rotation = 0;

  // Power-ups & Ability state
  public hasShield = false;
  public abilityShieldCharges = 0;
  public invincibleTimer = 0;
  public superWingsTimer = 0;
  public magnetTimer = 0;
  public slowMoTimer = 0;
  public targetPointerY: number | null = null;

  public abilityIntangible = false;
  public abilityInvincible = false;
  public abilityFlapMultiplier = 1;
  private abilityAuraColor: number | null = null;
  private externalGravityMultiplier = 1;
  private isEvolved = false;
  private onHazardHitCallback: (() => void) | null = null;
  private squashX = 1;
  private squashY = 1;

  private pokemon: Pokemon;
  private sprite: Phaser.GameObjects.Sprite;
  private fxGraphics: Phaser.GameObjects.Graphics;
  private particles: TrailParticle[] = [];
  private trailAccumulator = 0;

  constructor(scene: Phaser.Scene, pokemonId = "pikachu") {
    this.pokemon = getPokemonById(pokemonId);
    this.fxGraphics = scene.add.graphics().setDepth(19);
    this.sprite = scene.add
      .sprite(this.x, this.y, `pokemon-${this.pokemon.id}`)
      .setDepth(20);
    this.applyPokemon(this.pokemon);
    this.reset();
  }

  getPokemon(): Pokemon {
    return this.pokemon;
  }

  setPokemon(pokemonId: string, evolved = false): void {
    this.isEvolved = evolved;
    this.applyPokemon(getPokemonById(pokemonId));
  }

  setOnHazardHit(cb: () => void): void {
    this.onHazardHitCallback = cb;
  }

  isProtected(): boolean {
    return (
      this.hasShield ||
      this.abilityShieldCharges > 0 ||
      this.invincibleTimer > 0 ||
      this.abilityInvincible ||
      this.abilityIntangible
    );
  }

  setExternalGravityMultiplier(mult: number): void {
    this.externalGravityMultiplier = mult;
  }

  onHazardHit(): void {
    this.onHazardHitCallback?.();
  }

  private applyPokemon(p: Pokemon): void {
    this.pokemon = p;
    this.radius = Math.max(8, p.frameSize * 0.24 * p.stats.hitboxScale);
    const evolvedKey = `pokemon-${p.id}-evolved`;
    const baseKey = `pokemon-${p.id}`;
    const key =
      this.isEvolved && this.sprite.scene.textures.exists(evolvedKey) ? evolvedKey : baseKey;
    const animKey =
      this.isEvolved && this.sprite.scene.anims.exists(`poke-fly-${p.id}-evolved`)
        ? `poke-fly-${p.id}-evolved`
        : `poke-fly-${p.id}`;
    if (this.sprite.scene.textures.exists(key)) {
      this.sprite.setTexture(key);
    }
    if (this.sprite.scene.anims.exists(animKey)) {
      this.sprite.play(animKey, true);
    }
    this.sprite.setScale(this.isEvolved ? 1.12 : 1);
  }

  setVisible(visible: boolean): void {
    this.sprite.setVisible(visible);
    this.fxGraphics.setVisible(visible);
  }

  reset(): void {
    this.x = CONFIG.BIRD.X;
    this.y = PLAYABLE_HEIGHT * 0.46;
    this.vy = 0;
    this.rotation = 0;

    this.hasShield = false;
    this.abilityShieldCharges = 0;
    this.invincibleTimer = 0;
    this.superWingsTimer = 0;
    this.magnetTimer = 0;
    this.slowMoTimer = 0;
    this.targetPointerY = null;

    this.abilityIntangible = false;
    this.abilityInvincible = false;
    this.abilityFlapMultiplier = 1;
    this.abilityAuraColor = null;
    this.externalGravityMultiplier = 1;
    this.particles = [];
    this.trailAccumulator = 0;

    this.sprite.setPosition(this.x, this.y).setRotation(0).setAlpha(1);
  }

  flap(): void {
    this.vy =
      CONFIG.BIRD.FLAP_STRENGTH * this.pokemon.stats.flapPower * this.abilityFlapMultiplier;
    this.squashX = 1.18;
    this.squashY = 0.82;
    this.emitBurst(this.x - 10, this.y + 4, this.pokemon.trailEffect.colorInt, 4);
  }

  activatePowerUp(type: PowerUpType): void {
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

  // AbilityBirdHandle implementation
  grantShield(charges: number): void {
    this.abilityShieldCharges = Math.max(0, charges);
  }

  clearAbilityShield(): void {
    this.abilityShieldCharges = 0;
  }

  grantInvincibility(seconds: number): void {
    this.invincibleTimer = Math.max(this.invincibleTimer, seconds);
  }

  setAbilityIntangible(active: boolean): void {
    this.abilityIntangible = active;
  }

  setAbilityInvincible(active: boolean): void {
    this.abilityInvincible = active;
  }

  setAbilityFlapMultiplier(multiplier: number): void {
    this.abilityFlapMultiplier = multiplier;
  }

  setAbilityAura(colorInt: number | null): void {
    this.abilityAuraColor = colorInt;
  }

  emitBurst(x: number, y: number, colorInt: number, count = 10): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= CONFIG.BIRD.MAX_TRAIL_PARTICLES) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 40 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd - 30,
        vy: Math.sin(angle) * spd,
        life: 0.42,
        maxLife: 0.42,
        radius: 2.5 + Math.random() * 2.5,
        colorInt,
      });
    }
  }

  updateIdle(dt: number, elapsedTime: number): void {
    this.y = PLAYABLE_HEIGHT * 0.46 + Math.sin(elapsedTime * 3.5) * 8;
    this.rotation = 0;
    this.updateParticles(dt, false);
  }

  update(dt: number, inputState: BirdInputState): void {
    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    }
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    }
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
    }

    this.updateParticles(dt, true);
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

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
      this.rotation = clamp((this.vy / moveSpeed) * 0.35, -0.4, 0.4);

      if (this.superWingsTimer === 0) {
        this.vy = -120;
        this.targetPointerY = null;
      }
      return;
    }

    const effectiveGravity =
      CONFIG.BIRD.GRAVITY * this.pokemon.stats.gravityScale * this.externalGravityMultiplier;
    this.vy = Math.min(this.vy + effectiveGravity * dt, CONFIG.BIRD.MAX_FALL_SPEED);
    this.y += this.vy * dt;

    const targetRotation =
      this.vy < 0 ? -0.45 : Math.min((this.vy / CONFIG.BIRD.MAX_FALL_SPEED) * 1.35, 1.35);
    this.rotation += (targetRotation - this.rotation) * Math.min(1, dt * 12);
  }

  private updateParticles(dt: number, spawnTrail: boolean): void {
    if (spawnTrail) {
      this.trailAccumulator += dt;
      if (this.trailAccumulator >= 0.045) {
        this.trailAccumulator = 0;
        this.particles.push({
          x: this.x - 14,
          y: this.y + (Math.random() - 0.5) * 8,
          vx: -70 - Math.random() * 35,
          vy: (Math.random() - 0.5) * 20,
          life: 0.35,
          maxLife: 0.35,
          radius: 3 + Math.random() * 2,
          colorInt: this.abilityAuraColor ?? this.pokemon.trailEffect.colorInt,
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  draw(elapsedTime: number): void {
    const g = this.fxGraphics;
    g.clear();
    if (!this.sprite.visible) return;

    // Trail & burst particles
    for (const p of this.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      g.fillStyle(p.colorInt, a * 0.75);
      g.fillCircle(p.x, p.y, p.radius * a);
    }

    // Visual alpha for invincibility blink or Phase Through intangibility
    let spriteAlpha = 1;
    if (this.abilityIntangible) {
      spriteAlpha = 0.45;
    } else if (this.invincibleTimer > 0 && Math.floor(elapsedTime * 18) % 2 === 0) {
      spriteAlpha = 0.45;
    }

    const baseScale = this.isEvolved ? 1.12 : 1;
    this.sprite
      .setPosition(this.x, this.y)
      .setRotation(this.rotation)
      .setAlpha(spriteAlpha)
      .setScale(baseScale * this.squashX, baseScale * this.squashY);

    if (this.magnetTimer > 0) {
      g.lineStyle(2, 0xff7043, 0.55);
      g.strokeCircle(this.x, this.y, this.radius + 14 + Math.sin(elapsedTime * 6) * 2);
    }

    if (this.superWingsTimer > 0) {
      g.fillStyle(0xffe066, 0.28);
      g.fillCircle(this.x, this.y, this.radius + 14);
    }

    if (this.isEvolved) {
      g.lineStyle(2, 0xfde047, 0.75);
      g.strokeCircle(this.x, this.y, this.radius + 5);
    }

    if (this.abilityAuraColor !== null) {
      g.fillStyle(this.abilityAuraColor, 0.24);
      g.lineStyle(2.5, this.abilityAuraColor, 0.85);
      g.fillCircle(this.x, this.y, this.radius + 10);
      g.strokeCircle(this.x, this.y, this.radius + 10);
    }

    if (this.hasShield || this.abilityShieldCharges > 0) {
      const shieldCol = this.abilityShieldCharges > 0 ? 0xfacc15 : 0x4fc3f7;
      g.fillStyle(shieldCol, 0.18);
      g.lineStyle(2.5, shieldCol, 0.9);
      g.fillCircle(this.x, this.y, this.radius + 8);
      g.strokeCircle(this.x, this.y, this.radius + 8);
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.fxGraphics.destroy();
  }
}
