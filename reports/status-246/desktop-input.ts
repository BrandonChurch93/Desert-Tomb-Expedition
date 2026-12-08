// Run in src/walk in an isolated checkout with the Hall oil trial patch applied.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers } from './live-step';

const config = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const n = liveNumbers(config);
const sim = new WalkSimulation(246, 60);
const s = sim.state;
// This checkpoint supplies a walker and a carried torch, NOT an oil state.
s.areaId = '4';
Object.assign(s.walker, { x: -1.60, y: -3.50, z: -29.8, eyeY: -3.50 + n.eyeHeightM, yaw: 0, pitch: 0 });
Object.assign(s.tools.inventory.torch, { location: 'main_hand', lit: true });
const m = s.mechanisms;
assert.equal(m.pillarsOilLit, false);
assert.equal(m.pillarsOilOrigin, null);
const miss = interactLive(sim, n);
assert.equal(m.pillarsOilLit, false);
assert.equal(m.pillarsOilOrigin, null);
assert.equal(m.pillarsOilFireProgress, 0);
const target = [-2.55, -2.92, -29.8] as const;
const dx = target[0] - s.walker.x, dz = target[2] - s.walker.z;
s.walker.yaw = Math.atan2(-dx, -dz);
s.walker.pitch = Math.atan2(target[1] - s.walker.eyeY, Math.hypot(dx, dz));
const hit = interactLive(sim, n);
assert.equal(hit.action, 'light_pillars_oil');
assert.equal(m.pillarsOilLit, true);
assert.notEqual(m.pillarsOilOrigin, null);
const samples = [0, 30, 180, 360, 361].map((tick, i, ticks) => {
  for (let k = i ? ticks[i-1] : 0; k < tick; k++) sim.stepOneTick();
  const progress = m.pillarsOilFireProgress;
  assert.ok(Math.abs(progress - Math.min(1, tick / 360)) < 1e-8);
  return { tick, seconds: tick / 60, progress };
});
const fresh = new WalkSimulation(246, 60).state.mechanisms;
assert.equal(fresh.pillarsOilLit, false);
assert.equal(fresh.pillarsOilOrigin, null);
assert.equal(fresh.pillarsOilFireProgress, 0);
console.log(JSON.stringify({ miss: miss.action, hit: hit.action, origin: m.pillarsOilOrigin, samples, fresh: { lit: fresh.pillarsOilLit, origin: fresh.pillarsOilOrigin, progress: fresh.pillarsOilFireProgress } }, null, 2));
