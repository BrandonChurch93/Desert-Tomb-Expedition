import { describe, it, expect } from 'vitest';
import showcaseConfig from '../config/showcase.json';
import { WalkSimulation } from '../src/walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../src/walk/live-step';
import { buildLayoutColliders, KEY_ROOM_SLABS, keyRoomSlabCentreY, type BoxCollider } from '../src/scenes/colliders';

function syncCollidersLikeBlockout(sim: WalkSimulation, colliders: BoxCollider[]) {
  const m = sim.state.mechanisms;
  for (const c of colliders) {
    if (c.escapeOnly) {
      c.active = m.escapeActive;
    } else if (
      c.areaId === '2' &&
      (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))
    ) {
      c.active = m.tombDoorOpenProgress < 0.85;
    } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
      c.active = m.pillarsFarDoorOpenProgress < 0.85;
    } else if (c.areaId === '5' && /^Bronze blade (\d+)/i.test(c.name)) {
      const idx = Number(c.name.match(/^Bronze blade (\d+)/i)![1]) - 1;
      if (idx >= 0 && idx < 4) {
        c.active = !m.bladeFallen[idx];
        c.centre[0] = Math.sin(m.bladeAnglesRad[idx]) * 7.45;
      }
    } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
      const slab = KEY_ROOM_SLABS.find((k) => k.name.test(c.name));
      if (slab) c.centre[1] = keyRoomSlabCentreY(slab, m.keyRoomDoorDropProgress);
      c.active = true;
    }
  }
}

function walkToward(
  sim: WalkSimulation,
  colliders: BoxCollider[],
  n: ReturnType<typeof liveNumbers>,
  tx: number,
  tz: number,
  maxTicks = 3000,
  tol = 0.35,
) {
  for (let i = 0; i < maxTicks; i++) {
    syncCollidersLikeBlockout(sim, colliders);
    const dx = tx - sim.state.walker.x;
    const dz = tz - sim.state.walker.z;
    if (Math.hypot(dx, dz) < tol) return true;
    sim.state.walker.yaw = Math.atan2(-dx, -dz);
    const prevX = sim.state.walker.x;
    const prevZ = sim.state.walker.z;
    stepLiveTicks(sim, colliders, n, { forward: 1, right: 0, turn: 0, run: true }, 1);
    if (i > 10 && Math.hypot(sim.state.walker.x - prevX, sim.state.walker.z - prevZ) < 1e-4) {
      return false;
    }
  }
  return false;
}

describe('Burial R8: full ordinary live-input expedition from default Area 1 spawn to Area 8 and return to Area 7', () => {
  it('completes Area 1 -> Area 2 -> Area 3 -> Area 4 -> Area 5 -> Area 6 (key pickup) -> Area 7 -> Area 8 (burial discovery + look-away + escape) -> Area 7 with zero teleport or autopilot', () => {
    const sim = new WalkSimulation();
    const colliders = buildLayoutColliders();
    const n = liveNumbers(showcaseConfig);
    const s = sim.state;

    // Area 1: Acquire all 4 camp tools via KeyE and light torch
    expect(walkToward(sim, colliders, n, 22.4, 53.3, 1200, 0.8)).toBe(true);
    for (let k = 0; k < 4; k++) interactLive(sim, n);
    expect(walkToward(sim, colliders, n, 25.0, 53.5, 1200, 0.8)).toBe(true);
    interactLive(sim, n);
    expect(walkToward(sim, colliders, n, 24.36, 52.15, 1200, 1.0)).toBe(true);
    interactLive(sim, n);
    expect(s.tools.inventory.torch.lit).toBe(true);
    expect(s.tools.inventory.prybar.everPickedUp).toBe(true);
    expect(s.tools.inventory.disc.everPickedUp).toBe(true);
    expect(s.tools.inventory.brush.everPickedUp).toBe(true);

    // Area 2: Walk down canyon to tomb front door seal [0, 1.1] and open with KeyE
    expect(walkToward(sim, colliders, n, 18.0, 44.0)).toBe(true);
    expect(walkToward(sim, colliders, n, 4.5, 28.5)).toBe(true);
    expect(walkToward(sim, colliders, n, 0.0, 18.0)).toBe(true);
    expect(walkToward(sim, colliders, n, 0.0, 1.5)).toBe(true);
    expect(interactLive(sim, n).action).toBe('door_open');
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 510);
    syncCollidersLikeBlockout(sim, colliders);
    expect(s.mechanisms.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.99);

    // Area 3 -> Area 4: Walk down ramp to Hall of Pillars, align mirrors (KeyE), wait 3.5s for far door leaves
    expect(walkToward(sim, colliders, n, 0.0, -52.0, 3000)).toBe(true);
    expect(interactLive(sim, n).action).toBe('align_four_mirrors');
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 220);
    syncCollidersLikeBlockout(sim, colliders);
    expect(s.mechanisms.pillarsFarDoorOpenProgress).toBeGreaterThanOrEqual(0.99);

    // Area 5: Walk to near bridge ledge, pull bridge chain (KeyE), wait 6.5s for bridge swing, cross to Area 6
    expect(walkToward(sim, colliders, n, 0.0, -55.2, 600)).toBe(true);
    expect(interactLive(sim, n).action).toBe('pull_bridge_chain');
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 390);
    expect(s.mechanisms.bridgeSwingProgress).toBeGreaterThanOrEqual(0.99);
    expect(walkToward(sim, colliders, n, 0.0, -67.2, 1200)).toBe(true);
    expect(s.areaId).toBe('6');

    // Area 6: Normally acquire the bronze key from the pedestal via KeyE
    const keyPickup = interactLive(sim, n);
    expect(keyPickup.action).toBe('pickup');
    expect(s.tools.inventory.key.everPickedUp).toBe(true);
    expect(s.tools.inventory.key.location).toBe('rides_at');

    // Area 7 (preceding playable area): Walk around pedestal in Area 6 and sand cone at (0,-85) into Gallery of Kings, defeat scorpion via KeyE with prybar
    expect(walkToward(sim, colliders, n, 0.4, -68.5, 600)).toBe(true);
    expect(walkToward(sim, colliders, n, 0.0, -71.0, 600)).toBe(true);
    expect(walkToward(sim, colliders, n, -1.2, -85.0, 1200)).toBe(true);
    expect(walkToward(sim, colliders, n, 0.0, -96.0, 1200)).toBe(true);
    expect(s.areaId).toBe('7');
    for (let h = 0; h < 5 && !s.mechanisms.scorpionDefeated; h++) {
      interactLive(sim, n);
    }
    expect(s.mechanisms.scorpionDefeated).toBe(true);

    // Approach Area 8 from adjoining Area 7 across z = -105.0
    expect(walkToward(sim, colliders, n, 0.0, -102.5, 1000)).toBe(true);
    expect(s.areaId).toBe('7');
    expect(walkToward(sim, colliders, n, 0.0, -106.0, 800)).toBe(true);
    expect(s.areaId).toBe('8');
    expect(interactLive(sim, n).action).toBe('light_burial_oil');

    // Climb dais to foot of sarcophagus, unlock with normally acquired bronze key, open lid
    expect(walkToward(sim, colliders, n, 0.0, -108.5, 800)).toBe(true);
    expect(s.walker.y).toBe(-3.0);
    expect(interactLive(sim, n).action).toBe('unlock_sarcophagus');
    expect(interactLive(sim, n).action).toBe('push_sarcophagus_lid');
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 365);
    expect(s.mechanisms.sarcophagusLidOpenProgress).toBe(1);

    // Look away (free turn) and verify zero pull-back
    const yaw0 = s.walker.yaw;
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 1.05, pitchDelta: 0.1 }, 1);
    const yaw1 = s.walker.yaw;
    stepLiveTicks(sim, colliders, n, { forward: 0, right: 0, turn: 0, run: false }, 60);
    expect(s.walker.yaw).toBeCloseTo(yaw1, 6);
    expect(yaw1 - yaw0).toBeCloseTo(1.05, 6);

    // Lift gold burial mask -> triggers real escapeActive, then return across z = -105.0 back into Area 7
    expect(interactLive(sim, n).action).toBe('lift_mask');
    expect(s.mechanisms.maskLifted).toBe(true);
    expect(s.mechanisms.escapeActive).toBe(true);
    expect(walkToward(sim, colliders, n, 0.0, -102.5, 1000)).toBe(true);
    expect(s.areaId).toBe('7');
    expect(s.walker.z).toBeGreaterThan(-104.5);
    expect(s.danger.setBackCount).toBe(0);
  });
});
