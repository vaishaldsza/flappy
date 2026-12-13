import { AbilityId } from "../../data/abilities";
import { Ability } from "./Ability";
import {
  AirBoostAbility,
  DragonSurgeAbility,
  FireDashAbility,
  PhaseThroughAbility,
  ThunderShieldAbility,
  WindControlAbility,
} from "./abilitiesImpl";

type AbilityConstructor = new () => Ability;

export class AbilityRegistry {
  private readonly creators = new Map<string, AbilityConstructor>();

  register(id: AbilityId | string, ctor: AbilityConstructor): void {
    this.creators.set(id, ctor);
  }

  create(id: string): Ability {
    const Ctor = this.creators.get(id);
    if (!Ctor) {
      throw new Error(`Unknown ability id: "${id}". Register it in AbilityRegistry before use.`);
    }
    return new Ctor();
  }

  has(id: string): boolean {
    return this.creators.has(id);
  }
}

export const abilityRegistry = new AbilityRegistry();
abilityRegistry.register("thunder-shield", ThunderShieldAbility);
abilityRegistry.register("fire-dash", FireDashAbility);
abilityRegistry.register("air-boost", AirBoostAbility);
abilityRegistry.register("wind-control", WindControlAbility);
abilityRegistry.register("phase-through", PhaseThroughAbility);
abilityRegistry.register("dragon-surge", DragonSurgeAbility);
