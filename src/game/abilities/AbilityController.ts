import { AbilityId } from "../../data/abilities";
import { Ability, AbilityCollisionResult, AbilityContext } from "./Ability";
import { abilityRegistry } from "./AbilityRegistry";

export type AbilityMachineState = "ready" | "active" | "cooldown";

export interface AbilitySnapshot {
  id: AbilityId;
  state: AbilityMachineState;
  remaining: number;
  cooldownRemaining: number;
  duration: number;
  cooldown: number;
}

export class AbilityController {
  private ability: Ability;
  private state: AbilityMachineState = "ready";
  private activeRemaining = 0;
  private cooldownRemaining = 0;
  private durationMultiplier = 1;
  private cooldownMultiplier = 1;

  constructor(abilityId: AbilityId) {
    this.ability = abilityRegistry.create(abilityId);
  }

  setModifiers(durationMultiplier: number, cooldownMultiplier: number): void {
    this.durationMultiplier = Math.max(0.5, durationMultiplier);
    this.cooldownMultiplier = Math.max(0.5, cooldownMultiplier);
  }

  getEffectiveDuration(): number {
    return this.ability.duration * this.durationMultiplier;
  }

  getEffectiveCooldown(): number {
    return this.ability.cooldown * this.cooldownMultiplier;
  }

  setAbility(abilityId: AbilityId): void {
    this.ability.deactivate();
    this.ability = abilityRegistry.create(abilityId);
    this.state = "ready";
    this.activeRemaining = 0;
    this.cooldownRemaining = 0;
    this.ability.cooldownRemaining = 0;
  }

  trigger(ctx: AbilityContext): boolean {
    if (this.state !== "ready") return false;
    this.state = "active";
    this.activeRemaining = this.getEffectiveDuration();
    this.cooldownRemaining = 0;
    this.ability.cooldownRemaining = 0;
    this.ability.activate(ctx);
    return true;
  }

  update(dt: number, isPaused = false): void {
    if (isPaused || dt <= 0) return;

    if (this.state === "active") {
      // Allow controller to manage effective evolved duration
      this.activeRemaining = Math.max(0, this.activeRemaining - dt);
      if (this.activeRemaining === 0) {
        this.ability.deactivate();
        this.enterCooldown();
      } else if (!this.ability.isActive) {
        this.enterCooldown();
      }
    } else if (this.state === "cooldown") {
      this.cooldownRemaining = Math.max(0, this.cooldownRemaining - dt);
      this.ability.cooldownRemaining = this.cooldownRemaining;
      if (this.cooldownRemaining === 0) {
        this.state = "ready";
      }
    }
  }

  onObstacleCollision(): AbilityCollisionResult {
    if (this.state !== "active") return "none";
    const result = this.ability.onObstacleCollision();
    if (!this.ability.isActive && this.state === "active") {
      this.enterCooldown();
    }
    return result;
  }

  reset(): void {
    this.ability.deactivate();
    this.state = "ready";
    this.activeRemaining = 0;
    this.cooldownRemaining = 0;
    this.ability.cooldownRemaining = 0;
  }

  getSnapshot(): AbilitySnapshot {
    return {
      id: this.ability.id,
      state: this.state,
      remaining: this.activeRemaining,
      cooldownRemaining: this.cooldownRemaining,
      duration: this.getEffectiveDuration(),
      cooldown: this.getEffectiveCooldown(),
    };
  }

  private enterCooldown(): void {
    this.state = "cooldown";
    this.activeRemaining = 0;
    this.cooldownRemaining = this.getEffectiveCooldown();
    this.ability.cooldownRemaining = this.cooldownRemaining;
  }
}
