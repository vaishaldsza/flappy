import { HazardId } from "../../data/worlds";
import { Hazard } from "./Hazard";
import {
  FallingEmbersHazard,
  LowGravityHazard,
  OceanCurrentHazard,
  SwayingVinesHazard,
  WindGustsHazard,
} from "./hazardsImpl";

type HazardCtor = new () => Hazard;

export class HazardRegistry {
  private readonly creators = new Map<string, HazardCtor>();

  register(id: HazardId | string, ctor: HazardCtor): void {
    this.creators.set(id, ctor);
  }

  create(id: string): Hazard {
    const Ctor = this.creators.get(id);
    if (!Ctor) {
      throw new Error(`Unknown hazard id: "${id}". Register it in HazardRegistry before use.`);
    }
    return new Ctor();
  }

  has(id: string): boolean {
    return this.creators.has(id);
  }
}

export const hazardRegistry = new HazardRegistry();
hazardRegistry.register("swaying-vines", SwayingVinesHazard);
hazardRegistry.register("falling-embers", FallingEmbersHazard);
hazardRegistry.register("ocean-current", OceanCurrentHazard);
hazardRegistry.register("wind-gusts", WindGustsHazard);
hazardRegistry.register("low-gravity", LowGravityHazard);
