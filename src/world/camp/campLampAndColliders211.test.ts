import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveNumbers } from '../../walk/live-step';
import { CAMP_MAP_TABLE, CAMP_OIL_LAMP } from './spec';
import { CAMP_LAMP_KEY_REACH_M, CAMP_LAMP_TABLE_EDGE_REACH_M, campLampPressLights, distanceToCampMapTableXZ } from './campTouchUse';

const live = liveNumbers(config);

function simWithUnlitTorchAt(x: number, z: number) {
  const sim = new WalkSimulation();
  const s = sim.state;
  s.walker.x = x;
  s.walker.z = z;
  s.walker.y = -1.2;
  s.tools.inventory.torch.location = 'other_hand';
  s.tools.inventory.torch.lit = false;
  return sim;
}

function walkToward(
  colliders: ReturnType<typeof buildLayoutColliders>,
  start: [number, number],
  target: [number, number],
  maxSteps = 240,
  stepM = 0.043,
) {
  let x = start[0];
  let z = start[1];
  let stuckFrames = 0;
  for (let i = 0; i < maxSteps; i++) {
    const dx = target[0] - x;
    const dz = target[1] - z;
    const d = Math.hypot(dx, dz);
    if (d < 0.25) return { reached: true, x, z, steps: i, stuckFrames };
    const nx = x + (dx / d) * stepM;
    const nz = z + (dz / d) * stepM;
    const res = resolveHorizontalCollision(nx, -1.2, nz, 0.2, 1.7, colliders, { x, z });
    if (Math.hypot(res.x - x, res.z - z) < 0.002) stuckFrames++;
    x = res.x;
    z = res.z;
  }
  return { reached: false, x, z, steps: maxSteps, stuckFrames };
}

describe('Order 211: camp map-table lamp reach & rounded camp-to-canyon colliders', () => {
  it('lights the unlit torch on E from every natural side of the map table, including front-left beyond 1.6 m of the far-right flame', () => {
    const rad = (CAMP_MAP_TABLE.turnYDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const toWorld = (lx: number, lz: number): [number, number] => [
      CAMP_MAP_TABLE.centre[0] + lx * cos + lz * sin,
      CAMP_MAP_TABLE.centre[2] - lx * sin + lz * cos,
    ];

    // Natural visitor stands around all 4 sides of the 1.5 m x 0.7 m map table
    const stands: Array<{ label: string; pos: [number, number] }> = [
      { label: 'front-left (standing 0.60 m back, >1.6 m from flame)', pos: toWorld(-0.75, 0.95) },
      { label: 'front-center (flush)', pos: toWorld(0, 0.7) },
      { label: 'front-center (0.70 m back)', pos: toWorld(0, 1.05) },
      { label: 'front-right', pos: toWorld(0.55, 0.85) },
      { label: 'left end', pos: toWorld(-1.25, 0) },
      { label: 'right end', pos: toWorld(1.25, 0) },
      { label: 'back-center', pos: toWorld(0, -0.75) },
      { label: 'back-left', pos: toWorld(-0.6, -0.75) },
    ];

    // Prove front-left is genuinely beyond the old 1.6 m flame-only reach
    const frontLeft = stands[0].pos;
    const distFlame = Math.hypot(CAMP_OIL_LAMP.firePoint[0] - frontLeft[0], CAMP_OIL_LAMP.firePoint[2] - frontLeft[1]);
    expect(distFlame).toBeGreaterThan(CAMP_LAMP_KEY_REACH_M);
    expect(distanceToCampMapTableXZ(frontLeft[0], frontLeft[1])).toBeLessThanOrEqual(CAMP_LAMP_TABLE_EDGE_REACH_M);

    for (const { label, pos } of stands) {
      const sim = simWithUnlitTorchAt(pos[0], pos[1]);
      expect(campLampPressLights(sim.state.tools, sim.state.walker), label).toBe(true);
      const res = interactLive(sim, live);
      expect(res.action, `${label} should light torch, not ${res.action} (${res.detail})`).toBe('light_torch');
      expect(sim.state.tools.inventory.torch.lit, label).toBe(true);
    }
  });

  it('does not light the torch from the open tool crate or far across camp', () => {
    const farStands: [number, number][] = [
      [22.225, 54.381], // open tool crate
      [25.059, 54.693], // entry side (2.63 m from lamp)
    ];
    for (const [x, z] of farStands) {
      const sim = simWithUnlitTorchAt(x, z);
      expect(campLampPressLights(sim.state.tools, sim.state.walker)).toBe(false);
    }
  });

  it('rounds the tent corners and stacked-crates ends so walking from camp to the canyon slides past cleanly', () => {
    const colliders = buildLayoutColliders();
    const tent = colliders.find((c) => c.areaId === '1' && c.name === 'Canvas ridge tent');
    const stack = colliders.find((c) => c.areaId === '1' && c.name === 'Closed crates, stack of 3 right of the tent');
    expect(tent?.cornerRadius).toBe(0.5);
    expect(stack?.cornerRadius).toBe(0.08);

    // Glancing walk past the tent's canyon-side (-z,+x) corner toward the canyon mouth
    const pastTentCorner = walkToward(colliders, [19.4, 50.2], [15.5, 51.0]);
    expect(pastTentCorner.reached).toBe(true);
    expect(pastTentCorner.stuckFrames).toBe(0);

    // Glancing walk from camp courtyard past the stacked crates' east end toward the canyon
    const pastStackEastEnd = walkToward(colliders, [22.6, 52.8], [19.2, 49.0]);
    expect(pastStackEastEnd.reached).toBe(true);
    expect(pastStackEastEnd.stuckFrames).toBe(0);

    // Solid faces still stop a walker heading straight into the center of the tent
    const intoTentCenter = walkToward(colliders, [21.0, 52.4], [17.5, 52.4], 120);
    expect(intoTentCenter.reached).toBe(false);
    expect(intoTentCenter.x).toBeGreaterThan(19.0);
  });
});
