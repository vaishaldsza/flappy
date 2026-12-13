import { AbilityCollisionResult, AbilityContext, BaseAbility } from "./Ability";

/**
 * Pikachu: Thunder Shield — survives one collision for 3s, cooldown 12s.
 */
export class ThunderShieldAbility extends BaseAbility {
  private charges = 0;

  constructor() {
    super("thunder-shield");
  }

  protected onActivate(ctx: AbilityContext): void {
    this.charges = 1;
    ctx.bird.grantShield(1);
  }

  override onObstacleCollision(): AbilityCollisionResult {
    if (!this.isActive || this.charges <= 0 || !this.ctx) return "none";
    this.charges -= 1;
    this.ctx.bird.clearAbilityShield();
    this.ctx.bird.grantInvincibility(0.9);
    this.ctx.emitBurst(this.ctx.bird.x, this.ctx.bird.y, 0xfacc15);
    this.ctx.playConsumeSfx();
    this.deactivate();
    return "survived";
  }

  protected onDeactivate(ctx: AbilityContext): void {
    this.charges = 0;
    ctx.bird.clearAbilityShield();
  }
}

/**
 * Charizard: Fire Dash — burns through one obstacle for 3s, cooldown 15s.
 */
export class FireDashAbility extends BaseAbility {
  private charges = 0;

  constructor() {
    super("fire-dash");
  }

  protected onActivate(ctx: AbilityContext): void {
    this.charges = 1;
    ctx.emitBurst(ctx.bird.x, ctx.bird.y, 0xfb923c);
  }

  override onObstacleCollision(): AbilityCollisionResult {
    if (!this.isActive || this.charges <= 0 || !this.ctx) return "none";
    this.charges -= 1;
    this.ctx.bird.grantInvincibility(0.4);
    this.ctx.emitBurst(this.ctx.bird.x + 18, this.ctx.bird.y, 0xfb923c);
    this.ctx.playConsumeSfx();
    this.deactivate();
    return "burned_obstacle";
  }

  protected onDeactivate(_ctx: AbilityContext): void {
    this.charges = 0;
  }
}

/**
 * Dragonite: Air Boost — slows obstacles to 55% for 4s, cooldown 14s.
 */
export class AirBoostAbility extends BaseAbility {
  constructor() {
    super("air-boost");
  }

  protected onActivate(ctx: AbilityContext): void {
    ctx.setObstacleSpeedMultiplier(0.55);
  }

  protected onDeactivate(ctx: AbilityContext): void {
    ctx.setObstacleSpeedMultiplier(1);
  }
}

/**
 * Pidgeot: Wind Control — stronger upward boost for 3s, cooldown 10s.
 */
export class WindControlAbility extends BaseAbility {
  constructor() {
    super("wind-control");
  }

  protected onActivate(ctx: AbilityContext): void {
    ctx.bird.setAbilityFlapMultiplier(1.28);
  }

  protected onDeactivate(ctx: AbilityContext): void {
    ctx.bird.setAbilityFlapMultiplier(1);
  }
}

/**
 * Gengar: Phase Through — intangible to obstacles for 2s, cooldown 16s.
 */
export class PhaseThroughAbility extends BaseAbility {
  constructor() {
    super("phase-through");
  }

  protected onActivate(ctx: AbilityContext): void {
    ctx.bird.setAbilityIntangible(true);
  }

  protected onDeactivate(ctx: AbilityContext): void {
    ctx.bird.setAbilityIntangible(false);
  }
}

/**
 * Rayquaza: Dragon Surge — full invincibility for 3s, cooldown 25s.
 */
export class DragonSurgeAbility extends BaseAbility {
  constructor() {
    super("dragon-surge");
  }

  protected onActivate(ctx: AbilityContext): void {
    ctx.bird.setAbilityInvincible(true);
    ctx.emitBurst(ctx.bird.x, ctx.bird.y, 0x10b981);
  }

  protected onDeactivate(ctx: AbilityContext): void {
    ctx.bird.setAbilityInvincible(false);
  }
}
