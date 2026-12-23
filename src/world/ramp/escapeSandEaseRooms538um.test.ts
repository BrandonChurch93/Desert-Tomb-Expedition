// Ruling 538um (job 494xc): the ease of ruling 538tz, for the other five rooms of the escape:
// burial, gallery, key room, bridge room (its ledges; the sand never rises on the span) and hall of pillars.
// WANTED and kept in each room: while the walker stands still the sand rises at that room's logged rate, and a walker
// who stands until it is at eye height (1.65 m) is set back. The FAULT: when the walker stepped out again the sand
// fell to the 0.45 m cap in one tick. The rule: over the cap it eases down at 0.5 m a second to the 0.45 m floor,
// never more than 0.01 m in one tick.
// Node only, the page's own step code for the keys (`stepLiveTicks`). SEEDED: the kit's own route script is played to
// the room's first escape state; from there on every tick is the keys' step (ten ticks in, then the test).
// The other escape dangers (falling pieces, the breaking span) are not in play at these standing points.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { buildLayoutColliders } from '../../scenes/colliders';
import { ESCAPE_ROOM_SAND_RISE_MPS, escapeRoomAtZ } from '../../scenes/mechanisms';

const showcaseConfig = JSON.parse(readFileSync(process.cwd() + '/config/showcase.json', 'utf8'));
const nums = liveNumbers(showcaseConfig);
const HZ = nums.tickHz;
const CAP_M = 0.45;
const EASE_MPS = 0.5;
const MOST_A_TICK_M = 0.01;

type Room = 'burial' | 'gallery' | 'keyroom' | 'bridge' | 'pillars';
/** Each room: the route state it is SEEDED at, the point the keys walk toward (the way out), its rate and its set-back. */
const ROOMS: { room: Room; name: string; seed: string; toward: [number, number]; rate: number; setBack: string }[] = [
  { room: 'burial', name: 'burial chamber', seed: 'escape_burial_start', toward: [0, -104.5], rate: 0.086, setBack: 'sb_escape_burial' },
  { room: 'gallery', name: 'gallery', seed: 'escape_gallery_start', toward: [-0.3, -96], rate: 0.0825, setBack: 'sb_escape_gallery' },
  { room: 'keyroom', name: 'key room', seed: 'escape_keyroom_start', toward: [0, -65], rate: 0.088, setBack: 'sb_escape_keyroom' },
  { room: 'bridge', name: 'bridge room (near ledge)', seed: 'escape_bridge_start', toward: [0, -59.5], rate: 0.0825, setBack: 'sb_escape_bridge_sand' },
  { room: 'pillars', name: 'hall of pillars', seed: 'escape_pillars_start', toward: [0, -40], rate: 0.08, setBack: 'sb_escape_pillars' },
];

function inRoom(r: (typeof ROOMS)[number]) {
  const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
  const idx = full.findIndex((c) => c.targetStateId === r.seed);
  expect(idx).toBeGreaterThan(0);
  const sim = new WalkSimulation(showcaseConfig.seed, HZ);
  const colliders = buildLayoutColliders();
  sim.runScript(full.slice(0, idx + 1));
  const s = sim.state;
  /** One tick of the keys toward the way out (walking; the bridge ledge is 1.5 m long). */
  const out = () => {
    const yaw = Math.atan2(-(r.toward[0] - s.walker.x), -(r.toward[1] - s.walker.z));
    stepLiveTicks(sim, colliders, nums, { forward: 1, right: 0, turn: 0, run: false, yawDelta: yaw - s.walker.yaw }, 1);
  };
  const still = (ticks: number) => { for (let i = 0; i < ticks; i++) stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false, yawDelta: 0 }, 1); };
  const sand = () => s.mechanisms.escapeSandLevelM[r.room];
  expect(s.mechanisms.escapeActive).toBe(true);
  for (let i = 0; i < 10; i++) out(); // ten ticks in from the room's first point, clear of its doorway
  expect(escapeRoomAtZ(s.walker.z)).toBe(r.room);
  expect(sand()).toBeLessThan(CAP_M);
  return { s, out, still, sand };
}

for (const r of ROOMS) {
  describe(`Ruling 538um: the ${r.name}'s sand eases down, it does not fall in one tick (SEEDED at ${r.seed})`, () => {
    it(`WANTED, kept: while the walker stands still the sand rises ${r.rate} m a second`, () => {
      const w = inRoom(r);
      expect(escapeRoomAtZ(w.s.walker.z)).toBe(r.room);
      const a = w.sand();
      w.still(10 * HZ);
      expect(ESCAPE_ROOM_SAND_RISE_MPS[r.room]).toBe(r.rate);
      expect(w.sand() - a).toBeCloseTo(10 * r.rate, 6);
      expect(w.s.danger.setBackCount).toBe(0);
    });

    it('stand 10 s, step out for one tick: the sand drops at most 0.01 m in that tick', () => {
      const w = inRoom(r);
      w.still(10 * HZ);
      const before = w.sand();
      expect(before).toBeGreaterThan(0.75);
      const z = w.s.walker.z;
      w.out();
      expect(w.s.walker.z).toBeGreaterThan(z);
      const drop = before - w.sand();
      expect(drop, `the sand fell ${drop.toFixed(3)} m in one tick (from ${before.toFixed(3)} m)`).toBeLessThanOrEqual(MOST_A_TICK_M + 1e-9);
      expect(drop).toBeGreaterThan(0);
    });

    it('then eases down at 0.5 m a second to the 0.45 m floor, no tick more than 0.01 m, and stays there', () => {
      const w = inRoom(r);
      w.still(10 * HZ);
      const start = w.sand();
      let last = start; let most = 0; let ticks = 0;
      while (w.sand() > CAP_M && ticks < 10 * HZ) {
        w.out(); ticks += 1;
        most = Math.max(most, Math.abs(last - w.sand()));
        expect(w.sand()).toBeCloseTo(Math.max(CAP_M, start - (ticks * EASE_MPS) / HZ), 6);
        last = w.sand();
      }
      expect(most).toBeLessThanOrEqual(MOST_A_TICK_M + 1e-9);
      expect(ticks).toBe(Math.ceil(((start - CAP_M) / EASE_MPS) * HZ - 1e-6));
      expect(w.sand()).toBe(CAP_M);
      for (let i = 0; i < 5; i++) { w.out(); expect(w.sand()).toBe(CAP_M); }
      expect(escapeRoomAtZ(w.s.walker.z)).toBe(r.room); // still in the room: the ease was this room's own
      expect(w.s.danger.setBackCount).toBe(0);
    });

    it(`standing again while it eases: the sand rises again from where it is, ${r.rate} m a second`, () => {
      const w = inRoom(r);
      w.still(10 * HZ);
      for (let i = 0; i < 12; i++) w.out();
      const mid = w.sand();
      w.still(HZ);
      expect(w.sand() - mid).toBeCloseTo(r.rate, 6);
    });

    it(`WANTED, kept: a walker who stands until the sand is at eye height is set back (${r.setBack})`, () => {
      const w = inRoom(r);
      let secs = 0;
      while (w.s.danger.setBackCount === 0 && secs < 60) { w.still(HZ); secs += 1; }
      expect(w.s.danger.setBackCount).toBe(1);
      expect(w.s.danger.lastSetBack?.id).toBe(r.setBack);
      expect(secs).toBeGreaterThanOrEqual(17);
      expect(secs).toBeLessThanOrEqual(21);
    });
  });
}
