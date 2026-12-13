import { ABILITIES, AbilityId } from "../../data/abilities";

export interface AbilityBirdHandle {
  x: number;
  y: number;
  grantShield(charges: number): void;
  clearAbilityShield(): void;
  grantInvincibility(seconds: number): void;
  setAbilityIntangible(active: boolean): void;
  setAbilityInvincible(active: boolean): void;
  setAbilityFlapMultiplier(multiplier: number): void;
  setAbilityAura(colorInt: number | null): void;
}

export interface AbilityContext {
  bird: AbilityBirdHandle;
  setObstacleSpeedMultiplier(multiplier: number): void;
  emitBurst(x: number, y: number, colorInt: number): void;
  playActivateSfx(abilityId: AbilityId): void;
  playEndSfx(): void;
  playConsumeSfx(): void;
}

export type AbilityCollisionResult = "none" | "survived" | "burned_obstacle";

export interface Ability {
  readonly id: AbilityId;
  readonly duration: number;
  readonly cooldown: number;
  isActive: boolean;
  cooldownRemaining: number;
  activate(ctx: AbilityContext): void;
  update(dt: number): void;
  deactivate(): void;
  onObstacleCollision(): AbilityCollisionResult;
}

export abstract class BaseAbility implements Ability {
  public readonly id: AbilityId;
  public readonly duration: number;
  public readonly cooldown: number;
  public isActive = false;
  public cooldownRemaining = 0;

  protected ctx: AbilityContext | null = null;
  protected activeRemaining = 0;

  constructor(id: AbilityId) {
    const def = ABILITIES[id];
    this.id = id;
    this.duration = def.duration;
    this.cooldown = def.cooldown;
  }

  activate(ctx: AbilityContext): void {
    this.ctx = ctx;
    this.isActive = true;
    this.activeRemaining = this.duration;
    this.cooldownRemaining = 0;
    ctx.bird.setAbilityAura(ABILITIES[this.id].colorInt);
    ctx.playActivateSfx(this.id);
    this.onActivate(ctx);
  }

  update(dt: number): void {
    if (!this.isActive) return;
    this.activeRemaining = Math.max(0, this.activeRemaining - dt);
    this.onUpdate(dt);
    if (this.activeRemaining === 0) {
      this.deactivate();
    }
  }

  deactivate(): void {
    if (!this.isActive) return;
    this.isActive = false;
    this.activeRemaining = 0;
    if (this.ctx) {
      this.onDeactivate(this.ctx);
      this.ctx.bird.setAbilityAura(null);
      this.ctx.playEndSfx();
    }
    this.ctx = null;
  }

  onObstacleCollision(): AbilityCollisionResult {
    return "none";
  }

  protected abstract onActivate(ctx: AbilityContext): void;
  protected onUpdate(_dt: number): void {}
  protected abstract onDeactivate(ctx: AbilityContext): void;
}
