// Ruling 538qd item 2d: what hits follows what is seen. At every tick the acting blade volume (the collider
// `Bronze blade N`, moved from the walk's `bladeAnglesRad` by `syncBridgeBladeColliders`) and the drawn blade (the
// bridge unit's pivot, `update(t)`, t = tick x dt, as `blockoutCore.step` calls it) are in the same place.
//
// Stated tolerance, all four blades, one minute of live ticks:
//   across the bridge (x): 0.000001 m;
//   along the bridge (z):  0.000001 m;
//   height (y):            0.21 m. The acting volume keeps the height of the layout's row (y -2.95) and the drawn
//                          blade rises on its chains by 7.45 x (1 - cos 13.6 deg) = 0.209 m at each end of its swing.
//                          Both stay inside the height of a walker's body on the deck (y -3.5 to -1.85).
// The swing is the layout's: 1.75 m to each side (world/layout.json, area 5, "Swings 1.75 to each side").
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, syncBridgeBladeColliders } from '../../scenes/colliders';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';
import { buildBridgeUnit, BRIDGE_BLADES } from './index';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const TICKS = 3600; // one minute
const TOL_XZ_M = 1e-6;
const TOL_Y_M = 0.21;
const SWING_M = 1.75;
const still = { forward: 0, right: 0, turn: 0, run: false };

describe('Blade Bridge: the acting blade is where the drawn blade is, every tick (Ruling 538qd item 2d)', () => {
  it('all four blades, 3,600 live ticks: the collider and the drawn blade within 0.000001 m across and along, 0.21 m in height', () => {
    const bridge = buildBridgeUnit({ seed: config.seed, tier: 'rough' });
    const sim = new WalkSimulation(config.seed, HZ);
    const colliders = buildLayoutColliders();
    const m = sim.state.mechanisms;
    const boxes = [1, 2, 3, 4].map((n) => colliders.find((c) => c.areaId === '5' && c.name === `Bronze blade ${n}`)!);
    const worst = [0, 1, 2, 3].map(() => ({ dx: 0, dy: 0, dz: 0, far: 0 }));
    for (let i = 0; i <= TICKS; i++) {
      if (i > 0) stepLiveTicks(sim, colliders, live, still, 1); // tick 0: the walk as it starts
      bridge.update(sim.state.tick / HZ);
      syncBridgeBladeColliders(colliders, m.bladeAnglesRad, m.bladeFallen);
      for (let b = 0; b < 4; b++) {
        const spec = BRIDGE_BLADES[b];
        const turn = bridge.blades[b].pivotGroup.rotation.z;
        const drawn = [Math.sin(turn) * spec.chainLength, spec.pivotY - Math.cos(turn) * spec.chainLength, spec.z];
        const box = boxes[b];
        expect(box.active).toBe(true);
        const dx = Math.abs(box.centre[0] - drawn[0]);
        const dy = Math.abs(box.centre[1] - drawn[1]);
        const dz = Math.abs(box.centre[2] - drawn[2]);
        expect(dx).toBeLessThanOrEqual(TOL_XZ_M);
        expect(dz).toBeLessThanOrEqual(TOL_XZ_M);
        expect(dy).toBeLessThanOrEqual(TOL_Y_M);
        const w = worst[b];
        w.dx = Math.max(w.dx, dx); w.dy = Math.max(w.dy, dy); w.dz = Math.max(w.dz, dz);
        w.far = Math.max(w.far, Math.abs(box.centre[0]));
      }
    }
    bridge.dispose();
    for (let b = 0; b < 4; b++) {
      const w = worst[b];
      console.log(`blade ${b + 1}, ${TICKS + 1} ticks: greatest difference across ${w.dx.toExponential(2)} m, along ${w.dz.toExponential(2)} m, in height ${w.dy.toFixed(3)} m; acting volume farthest from the middle ${w.far.toFixed(4)} m`);
      // the acting volume swings the drawn swing: 1.75 m to each side, and not past it
      expect(w.far).toBeLessThanOrEqual(SWING_M + TOL_XZ_M);
      expect(w.far).toBeGreaterThan(SWING_M - 0.001);
    }
  });
});
