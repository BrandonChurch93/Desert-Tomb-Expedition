// Ruling 538ut (job 494xc): the rows the lead accepted, pinned.
// A walker who stands, takes ONE tick toward the way out and stands again. Before the ease (rulings 538tz, 538um) the
// one tick dropped the sand to the 0.45 m cap and bought the walker 4.3 to 4.8 s; with the ease it takes off 0.0083 m.
// Before / after, seconds until caught (MEASURED Dec 23, 2026): burial 23.98 / 19.25, gallery 24.57 / 20.08,
// key room 23.67 / 18.83, bridge room (near ledge) 24.57 / 20.08, hall of pillars 25.02 / 20.70, ramp 19.50 / 19.50
// (the ramp had the ease already). One catch in each.
// Node only, the page's own step code for the keys (`stepLiveTicks`). SEEDED: the kit's own route script is played to
// the room's first escape state; ten ticks in, stand 10 s, one tick out, stand until caught.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { buildLayoutColliders } from '../../scenes/colliders';

const showcaseConfig = JSON.parse(readFileSync(process.cwd() + '/config/showcase.json', 'utf8'));
const nums = liveNumbers(showcaseConfig);
const HZ = nums.tickHz;

const ROWS: { name: string; seed: string; toward: [number, number]; caughtAfterS: number; setBack: string }[] = [
  { name: 'burial chamber', seed: 'escape_burial_start', toward: [0, -104.5], caughtAfterS: 19.25, setBack: 'sb_escape_burial' },
  { name: 'gallery', seed: 'escape_gallery_start', toward: [-0.3, -96], caughtAfterS: 20.08, setBack: 'sb_escape_gallery' },
  { name: 'key room', seed: 'escape_keyroom_start', toward: [0, -65], caughtAfterS: 18.83, setBack: 'sb_escape_keyroom' },
  { name: 'bridge room (near ledge)', seed: 'escape_bridge_start', toward: [0, -59.5], caughtAfterS: 20.08, setBack: 'sb_escape_bridge_sand' },
  { name: 'hall of pillars', seed: 'escape_pillars_start', toward: [0, -40], caughtAfterS: 20.7, setBack: 'sb_escape_pillars' },
  { name: 'ramp', seed: 'escape_ramp_start', toward: [0, 5], caughtAfterS: 19.5, setBack: 'sb_escape_ramp' },
];

describe('Ruling 538ut: stand 10 s, one tick toward the way out, stand again (the accepted rows)', () => {
  it.each(ROWS)('$name: caught after $caughtAfterS s, once ($setBack)', (r) => {
    const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
    const idx = full.findIndex((c) => c.targetStateId === r.seed);
    expect(idx).toBeGreaterThan(0);
    const sim = new WalkSimulation(showcaseConfig.seed, HZ);
    const colliders = buildLayoutColliders();
    sim.runScript(full.slice(0, idx + 1));
    const s = sim.state;
    const out = () => {
      const yaw = Math.atan2(-(r.toward[0] - s.walker.x), -(r.toward[1] - s.walker.z));
      stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: false, yawDelta: yaw - s.walker.yaw }, 1);
    };
    const still = () => stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0 }, 1);
    for (let i = 0; i < 10; i++) out();
    let ticks = 0;
    for (let i = 0; i < 10 * HZ; i++) { still(); ticks += 1; }
    expect(s.danger.setBackCount).toBe(0);
    out(); ticks += 1;
    while (s.danger.setBackCount === 0 && ticks < 60 * HZ) { still(); ticks += 1; }
    expect(s.danger.setBackCount).toBe(1);
    expect(s.danger.lastSetBack?.id).toBe(r.setBack);
    expect(Number((ticks / HZ).toFixed(2))).toBe(r.caughtAfterS);
  });
});
