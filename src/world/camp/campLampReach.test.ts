// The camp's oil lamp and the key: how near the walker must stand for the press to light the torch
// (Ruling 538oc item 2). Hand-driven play only: a fresh walk from the start through the live step's own press (what
// the desktop key reaches), no state set by hand, no walker placed. Code evidence, not a picture.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { CAMP_MAP_DESKTOP_REACH_M, CAMP_MAP_REST } from './campMap';
import { CAMP_LAMP_KEY_REACH_M } from './campTouchUse';
import { CAMP_OIL_LAMP } from './spec';

const live = liveNumbers(config);
const colliders = buildLayoutColliders() as BoxCollider[];
const say = (line: string): void => console.log(`CAMPLAMP ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const FLAME = CAMP_OIL_LAMP.firePoint;
const TOOL_CRATE: readonly [number, number] = [22.0, 54.454]; // where the pry bar lies in the open crate (taken from 3.2 m)
const STILL = { forward: 0, right: 0, turn: 0, run: false };

/** Turn (the mouse) to face a place and hold W for one tick. */
function stride(sim: WalkSimulation, x: number, z: number): void {
  const w = sim.state.walker;
  const want = Math.atan2(-(x - w.x), -(z - w.z));
  stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: want - w.yaw }, 1);
}

function walkUntil(sim: WalkSimulation, x: number, z: number, done: () => boolean, maxTicks = 3600): number {
  let ticks = 0;
  while (!done() && ticks < maxTicks) { stride(sim, x, z); ticks++; }
  return ticks;
}

describe('the camp lamp by the key (hand-driven play)', () => {
  it('Ruling 538oc item 2: the key lights the torch from beside the lamp only, not from the entry side of the camp on the way to the tools', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const s = sim.state, w = s.walker, inv = s.tools.inventory;
    const lamp = (): number => Math.hypot(FLAME[0] - w.x, FLAME[2] - w.z);
    const map = (): number => Math.hypot(CAMP_MAP_REST[0] - w.x, CAMP_MAP_REST[2] - w.z);
    const withHim = (id: 'torch' | 'prybar' | 'disc'): boolean => ['main_hand', 'other_hand', 'rides_at'].includes(inv[id].location);
    expect(CAMP_LAMP_KEY_REACH_M).toBe(1.6);
    expect(CAMP_LAMP_KEY_REACH_M).toBe(CAMP_MAP_DESKTOP_REACH_M);
    expect(lamp()).toBeGreaterThan(3.0);

    // 1. From the entry on W toward the open crate, the key pressed at every tick, until the three tools are his.
    //    Not one of those presses lights the torch: he is never beside the lamp on that way.
    let nearestLamp = lamp(), lightAt = -1, ticks = 0;
    const told: string[] = [];
    while (!(withHim('torch') && withHim('prybar') && withHim('disc')) && ticks < 900) {
      const r = interactLive(sim, live);
      if (r.action !== 'none') told.push(`tick ${ticks}, lamp ${f3(lamp())} m: ${r.action} (${r.detail})`);
      if (r.action === 'light_torch' && lightAt < 0) lightAt = lamp();
      stride(sim, TOOL_CRATE[0], TOOL_CRATE[1]);
      nearestLamp = Math.min(nearestLamp, lamp());
      ticks++;
    }
    say(`entry to the open crate, the key at every tick, ${ticks} ticks: ${told.join('; ')}; he stands at (${f3(w.x)}, ${f3(w.z)}), ${f3(lamp())} m from the lamp, nearest ${f3(nearestLamp)} m; torch ${inv.torch.location}, lit ${inv.torch.lit}`);
    expect(withHim('torch') && withHim('prybar') && withHim('disc')).toBe(true);
    expect(nearestLamp).toBeGreaterThan(CAMP_LAMP_KEY_REACH_M);
    expect(lightAt, `a press lit the torch ${f3(lightAt)} m from the lamp`).toBe(-1);
    expect(inv.torch.lit).toBe(false);

    // 2. From where the tools were taken straight toward the lamp to 2.64 m from it (the distance of the ruling):
    //    the press does not light it. The sheet on the table is still out of the key's reach there.
    walkUntil(sim, FLAME[0], FLAME[2], () => lamp() <= 2.64);
    const far = lamp(), farMap = map();
    const atFar = interactLive(sim, live);
    say(`toward the lamp, at (${f3(w.x)}, ${f3(w.z)}), ${f3(far)} m from the lamp, ${f3(farMap)} m from the sheet: ${atFar.action} (${atFar.detail}); lit ${inv.torch.lit}`);
    expect(far).toBeLessThanOrEqual(2.64);
    expect(far).toBeGreaterThan(2.6);
    expect(atFar.action).toBe('none');
    expect(inv.torch.lit).toBe(false);

    // 3. Round to the lamp's own side of the table (the state table's stand for camp_torch_lit is there) and up to
    //    the lamp: just outside the reach the torch stays unlit, just inside the press lights it.
    walkUntil(sim, 25.3, 53.9, () => Math.hypot(25.3 - w.x, 53.9 - w.z) <= 0.05);
    walkUntil(sim, FLAME[0], FLAME[2], () => lamp() <= CAMP_LAMP_KEY_REACH_M + 0.1);
    const outside = lamp();
    const atOutside = interactLive(sim, live);
    const litOutside = inv.torch.lit;
    walkUntil(sim, FLAME[0], FLAME[2], () => lamp() <= CAMP_LAMP_KEY_REACH_M - 0.1);
    const inside = lamp();
    const atInside = interactLive(sim, live);
    stepLiveTicks(sim, colliders, live, STILL, 1);
    say(`by (25.3, 53.9) toward the lamp: ${f3(outside)} m off: ${atOutside.action} (${atOutside.detail}), lit ${litOutside}; ${f3(inside)} m off at (${f3(w.x)}, ${f3(w.z)}): ${atInside.action} (${atInside.detail}), lit ${inv.torch.lit}, id ${s.stateId}`);
    expect(outside).toBeGreaterThan(CAMP_LAMP_KEY_REACH_M);
    expect(outside).toBeLessThanOrEqual(CAMP_LAMP_KEY_REACH_M + 0.1);
    expect(atOutside.action).not.toBe('light_torch');
    expect(litOutside).toBe(false);
    expect(inside).toBeLessThan(CAMP_LAMP_KEY_REACH_M);
    expect(inside).toBeGreaterThan(CAMP_LAMP_KEY_REACH_M - 0.2);
    expect(atInside.action).toBe('light_torch');
    expect(inv.torch.lit).toBe(true);
    expect(s.stateId).toBe('camp_torch_lit');
  });
});
