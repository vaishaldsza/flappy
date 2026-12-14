import { describe, expect, it, vi } from "vitest";
import { ABILITIES, AbilityId } from "../src/data/abilities";
import { POKEMON_ROSTER } from "../src/data/pokemon";
import { RARITIES } from "../src/data/rarity";
import { AbilityBirdHandle, AbilityContext } from "../src/game/abilities/Ability";
import { AbilityController } from "../src/game/abilities/AbilityController";
import { abilityRegistry } from "../src/game/abilities/AbilityRegistry";

function createMockContext() {
  const state = {
    shieldCharges: 0,
    invincibleFor: 0,
    intangible: false,
    invincible: false,
    flapMultiplier: 1,
    speedMultiplier: 1,
    auraColor: null as number | null,
    bursts: 0,
    activateCalls: 0,
    endCalls: 0,
    consumeCalls: 0,
  };

  const bird: AbilityBirdHandle = {
    x: 105,
    y: 250,
    grantShield: (charges) => {
      state.shieldCharges = charges;
    },
    clearAbilityShield: () => {
      state.shieldCharges = 0;
    },
    grantInvincibility: (sec) => {
      state.invincibleFor = sec;
    },
    setAbilityIntangible: (active) => {
      state.intangible = active;
    },
    setAbilityInvincible: (active) => {
      state.invincible = active;
    },
    setAbilityFlapMultiplier: (mult) => {
      state.flapMultiplier = mult;
    },
    setAbilityAura: (colorInt) => {
      state.auraColor = colorInt;
    },
  };

  const ctx: AbilityContext = {
    bird,
    setObstacleSpeedMultiplier: (m) => {
      state.speedMultiplier = m;
    },
    emitBurst: () => {
      state.bursts += 1;
    },
    playActivateSfx: () => {
      state.activateCalls += 1;
    },
    playEndSfx: () => {
      state.endCalls += 1;
    },
    playConsumeSfx: () => {
      state.consumeCalls += 1;
    },
  };

  return { ctx, state };
}

describe("Phase 2: Data Validation & AbilityRegistry", () => {
  it("validates all Pokémon have unique ids, valid rarities, and registered abilities", () => {
    const ids = new Set<string>();
    for (const p of POKEMON_ROSTER) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);

      expect(RARITIES[p.rarity]).toBeDefined();
      expect(ABILITIES[p.abilityId]).toBeDefined();
      expect(abilityRegistry.has(p.abilityId)).toBe(true);
      expect(p.frames).toBeGreaterThan(0);
      expect(p.frameSize).toBeGreaterThan(0);
    }
    expect(POKEMON_ROSTER.length).toBeGreaterThanOrEqual(14);
  });

  it("throws a clear error when creating an unknown ability id", () => {
    expect(() => abilityRegistry.create("unknown-ability")).toThrowError(
      /Unknown ability id: "unknown-ability"/
    );
  });
});

describe("Phase 2: AbilityController State Machine & Abilities", () => {
  const allAbilityIds = Object.keys(ABILITIES) as AbilityId[];

  it.each(allAbilityIds)(
    "handles activation, duration expiry, cooldown, no early re-trigger, and reset for %s",
    (abilityId) => {
      const { ctx } = createMockContext();
      const ctrl = new AbilityController(abilityId);
      const def = ABILITIES[abilityId];

      expect(ctrl.getSnapshot().state).toBe("ready");

      // Trigger
      expect(ctrl.trigger(ctx)).toBe(true);
      expect(ctrl.getSnapshot().state).toBe("active");

      // Cannot re-trigger while active
      expect(ctrl.trigger(ctx)).toBe(false);

      // Pause freezes timers
      ctrl.update(def.duration, true);
      expect(ctrl.getSnapshot().state).toBe("active");

      // Expire active duration -> enters cooldown
      ctrl.update(def.duration + 0.01, false);
      expect(ctrl.getSnapshot().state).toBe("cooldown");
      expect(ctrl.trigger(ctx)).toBe(false);

      // Pause freezes cooldown
      ctrl.update(def.cooldown, true);
      expect(ctrl.getSnapshot().state).toBe("cooldown");

      // Expire cooldown -> returns to ready
      ctrl.update(def.cooldown + 0.01, false);
      expect(ctrl.getSnapshot().state).toBe("ready");

      // Trigger again then reset -> immediately ready with 0 timers
      expect(ctrl.trigger(ctx)).toBe(true);
      ctrl.reset();
      const snap = ctrl.getSnapshot();
      expect(snap.state).toBe("ready");
      expect(snap.remaining).toBe(0);
      expect(snap.cooldownRemaining).toBe(0);
    }
  );

  it("ThunderShield consumes exactly one collision and enters cooldown", () => {
    const { ctx, state } = createMockContext();
    const ctrl = new AbilityController("thunder-shield");

    ctrl.trigger(ctx);
    expect(state.shieldCharges).toBe(1);

    expect(ctrl.onObstacleCollision()).toBe("survived");
    expect(state.shieldCharges).toBe(0);
    expect(state.invincibleFor).toBeGreaterThan(0);
    expect(ctrl.getSnapshot().state).toBe("cooldown");

    // Second collision does nothing
    expect(ctrl.onObstacleCollision()).toBe("none");
  });

  it("FireDash burns through exactly one obstacle and enters cooldown", () => {
    const { ctx, state } = createMockContext();
    const ctrl = new AbilityController("fire-dash");

    ctrl.trigger(ctx);
    expect(ctrl.onObstacleCollision()).toBe("burned_obstacle");
    expect(state.consumeCalls).toBe(1);
    expect(ctrl.getSnapshot().state).toBe("cooldown");
    expect(ctrl.onObstacleCollision()).toBe("none");
  });

  it("PhaseThrough sets intangible only while active", () => {
    const { ctx, state } = createMockContext();
    const ctrl = new AbilityController("phase-through");

    expect(state.intangible).toBe(false);
    ctrl.trigger(ctx);
    expect(state.intangible).toBe(true);
    ctrl.update(ABILITIES["phase-through"].duration + 0.01, false);
    expect(state.intangible).toBe(false);
  });

  it("AirBoost slows obstacle speed only while active, and WindControl boosts flap", () => {
    const { ctx, state } = createMockContext();

    const air = new AbilityController("air-boost");
    air.trigger(ctx);
    expect(state.speedMultiplier).toBeLessThan(1);
    air.reset();
    expect(state.speedMultiplier).toBe(1);

    const wind = new AbilityController("wind-control");
    wind.trigger(ctx);
    expect(state.flapMultiplier).toBeGreaterThan(1);
    wind.reset();
    expect(state.flapMultiplier).toBe(1);
  });

  it("DragonSurge grants full invincibility and clears cleanly on deactivate", () => {
    const { ctx, state } = createMockContext();
    const spy = vi.spyOn(ctx.bird, "setAbilityInvincible");
    const ctrl = new AbilityController("dragon-surge");

    ctrl.trigger(ctx);
    expect(state.invincible).toBe(true);
    ctrl.reset();
    expect(state.invincible).toBe(false);
    expect(spy).toHaveBeenCalledWith(true);
    expect(spy).toHaveBeenCalledWith(false);
  });
});
