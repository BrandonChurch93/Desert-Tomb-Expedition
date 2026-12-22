// Whole-walk row G7 (lead Rulings 538mh and 538mi, Dec 21, 2026): a thing let go on the desktop against a solid.
//  - config/showcase.json `messages.note`: "A thing that cannot be reached (down the shaft under the blade bridge,
//    behind a shut door or a dropped slab, under the sand of the escape) is back at returnsTo after returnSeconds".
//  - The probe that found it (D4): Q pressed against the shut tomb door put the pry bar at z -0.207, past the slab
//    (world/layout.json, area 2: "Door slab with the socket ring", centre [0, 1.6, 0.15], size [1.2, 3.2, 0.3]).
//    The desktop's letting go set the thing 0.75 m ahead with no test for a solid on the way.
// Now the thing lands 0.75 m ahead, or short of the first solid on the way there. Open ground reads as before.
// Ruling 538mq (Dec 21, 2026): the camp's two walk-over cans, as drawn, count as such a solid for the thing let go.
// The letting go is the desktop's own (`dropHeldLive` with no hand, the Q key's path) and the walking is the live
// step. Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import layout from '../../world/layout.json';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { dropHeldLive, liveNumbers, stepLiveTicks } from './live-step';
import type { ToolId } from '../hands/tools';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const AHEAD = 0.75;
const f3 = (v: number): string => v.toFixed(3);
const say = (line: string): void => console.log(`DROPSOLID ${line}`);

interface Walk { sim: WalkSimulation; colliders: BoxCollider[] }
/** A walker standing at a place, the look to a yaw (0 looks to -z, π to +z), the layout's solids as they start: every door shut. */
function standing(x: number, z: number, yaw: number, areaId: string): Walk {
  const sim = new WalkSimulation(config.seed, HZ);
  const s = sim.state;
  const y = floorHeightAt(x, z);
  Object.assign(s.walker, { x, y, z, eyeY: y + EYE, yaw, pitch: 0 });
  s.areaId = areaId;
  return { sim, colliders: buildLayoutColliders() as BoxCollider[] };
}
function hold(k: Walk, id: ToolId): void {
  const t = k.sim.state.tools.inventory[id];
  t.location = 'main_hand'; t.everPickedUp = true; t.lastHand = 'main';
}
/** Walks on by the live step, the look held to the yaw, until the solids hold him (no nearer in a tick) or the ticks run out. */
function walkUntilHeld(k: Walk, yaw: number, maxTicks = 600): number {
  const w = k.sim.state.walker;
  for (let i = 0; i < maxTicks; i++) {
    const bx = w.x, bz = w.z;
    stepLiveTicks(k.sim, k.colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: yaw - w.yaw } as any, 1);
    if (Math.hypot(w.x - bx, w.z - bz) < 1e-6) return i;
  }
  return maxTicks;
}
/** Is the point in a solid a walker cannot pass? The walker's own test with a body 1 mm wide. */
function insideSolid(k: Walk, x: number, z: number, margin = 0.001): string[] | null {
  const r = resolveHorizontalCollision(x, k.sim.state.walker.y, z, margin, EYE, k.colliders);
  return r.collidedWith.length > 0 ? r.collidedWith : null;
}
/** How far ahead of the walker the thing lies, and how far off his line of sight (0 if it is on it). */
function landed(k: Walk, id: ToolId, from: { x: number; z: number; yaw: number }): { p: number[]; ahead: number; off: number } {
  const p = k.sim.state.tools.positions[id] as number[];
  const dx = p[0] - from.x, dz = p[2] - from.z;
  const ahead = -dx * Math.sin(from.yaw) - dz * Math.cos(from.yaw);
  const off = Math.abs(dx * Math.cos(from.yaw) - dz * Math.sin(from.yaw));
  return { p, ahead, off };
}
const solid = (areaId: string, name: RegExp): any =>
  (layout as any).areas.find((a: any) => a.id === areaId).solids.find((s: any) => name.test(s.name));

describe('the Q key against the shut tomb door (row G7, probe D4)', () => {
  it('the layout has the slab where the probe met it', () => {
    const slab = solid('2', /^Door slab with the socket ring/);
    expect(slab.centre).toEqual([0.0, 1.6, 0.15]);
    expect(slab.size).toEqual([1.2, 3.2, 0.3]);
  });

  it('the pry bar let go by a walker held by the slab lands on his side of it, on the ground, in reach', () => {
    const k = standing(0, 2.0, 0, '2');
    const s = k.sim.state;
    hold(k, 'prybar');
    walkUntilHeld(k, 0);
    expect(s.walker.z).toBeGreaterThan(0.3 + RADIUS - 1e-6); // held by the slab or the ring on it
    expect(s.walker.z).toBeLessThan(0.6);
    const was = { x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw };
    const old = [was.x - Math.sin(was.yaw) * AHEAD, was.z - Math.cos(was.yaw) * AHEAD];
    expect(old[1]).toBeLessThan(0); // 0.75 m ahead is past the slab: the probe's place
    expect(insideSolid(k, old[0], old[1]) === null).toBe(true); // and free ground behind it, in the tomb
    const r = dropHeldLive(k.sim, k.colliders, live);
    const at = landed(k, 'prybar', was);
    say(`walker held at z ${f3(was.z)}; 0.75 m ahead is z ${f3(old[1])} (past the slab); the pry bar lies at [${at.p.map(f3).join(', ')}], ${f3(at.ahead)} m ahead of him`);
    expect(r.action).toBe('drop');
    expect(s.tools.inventory.prybar.location).toBe('ground');
    expect(at.p[2]).toBeGreaterThan(0.3); // his side of the slab's outer face
    expect(at.p[2]).toBeLessThanOrEqual(was.z + 1e-9); // and not behind him
    expect(at.off).toBeLessThan(1e-9); // on his line of sight
    expect(at.ahead).toBeGreaterThanOrEqual(0);
    expect(at.ahead).toBeLessThan(AHEAD);
    expect(at.p[1]).toBeCloseTo(floorHeightAt(at.p[0], at.p[2]) + 0.08, 9);
    expect(insideSolid(k, at.p[0], at.p[2])).toBeNull();
  });

  it('from anywhere before the shut front, on any heading, the thing never lands at or behind the slab', () => {
    let n = 0, short = 0;
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) for (const z of [0.6, 0.8, 1.0, 1.3]) for (let h = 0; h < 32; h++) {
      const yaw = (h * Math.PI) / 16;
      const k = standing(x, z, yaw, '2');
      const s = k.sim.state;
      const stand = resolveHorizontalCollision(x, s.walker.y, z, RADIUS, EYE, k.colliders);
      s.walker.x = stand.x; s.walker.z = stand.z;
      const was = { x: s.walker.x, z: s.walker.z, yaw };
      hold(k, 'disc');
      dropHeldLive(k.sim, k.colliders, live);
      const at = landed(k, 'disc', was);
      expect(s.tools.inventory.disc.location).toBe('ground');
      expect(at.p[2], `from (${f3(was.x)}, ${f3(was.z)}) heading ${Math.round((yaw * 180) / Math.PI)}`).toBeGreaterThan(0.3);
      expect(insideSolid(k, at.p[0], at.p[2])).toBeNull();
      n++; if (at.ahead < AHEAD - 1e-9) short++;
    }
    say(`before the shut front: ${n} lettings go, ${short} landed short of 0.75 m, none at or behind z 0.3`);
    expect(short).toBeGreaterThan(0);
  });

  it('with the door open the thing lands 0.75 m ahead through the doorway, as before', () => {
    const k = standing(0, 0.6, 0, '2');
    for (const c of k.colliders) {
      if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) c.active = false;
    }
    k.sim.state.mechanisms.tombDoorOpenProgress = 1;
    hold(k, 'prybar');
    const r = dropHeldLive(k.sim, k.colliders, live);
    const p = k.sim.state.tools.positions.prybar as number[];
    expect(r.action).toBe('drop');
    expect(p[0]).toBe(0 - Math.sin(0) * 0.75);
    expect(p[2]).toBe(0.6 - Math.cos(0) * 0.75);
    expect(p[1]).toBe(floorHeightAt(p[0], p[2]) + 0.08);
  });
});

describe('the Q key on open ground and against the camp\'s props', () => {
  it('on open sand at Dig Camp the thing lies exactly 0.75 m ahead at the floor + 0.08, on every heading', () => {
    for (let h = 0; h < 16; h++) {
      const yaw = (h * Math.PI) / 8;
      const k = standing(23.5, 50.6, yaw, '1');
      const s = k.sim.state;
      for (let d = 0; d <= AHEAD + 0.2; d += 0.005) {
        expect(insideSolid(k, s.walker.x - Math.sin(yaw) * d, s.walker.z - Math.cos(yaw) * d), `open sand, heading ${h}`).toBeNull();
      }
      hold(k, 'torch');
      const r = dropHeldLive(k.sim, k.colliders, live);
      const p = s.tools.positions.torch as number[];
      expect(r.action).toBe('drop');
      expect(p[0]).toBe(23.5 - Math.sin(yaw) * 0.75);
      expect(p[2]).toBe(50.6 - Math.cos(yaw) * 0.75);
      expect(p[1]).toBe(floorHeightAt(p[0], p[2]) + 0.08);
    }
  });

  it('a walker held by the closed crate stack lets the thing go on his side of it, not in the crates or past them', () => {
    const stack = solid('1', /^Closed crates, stack of 3 right of the tent/);
    const k = standing(21.2, 53.2, 0, '1');
    const s = k.sim.state;
    const yaw = Math.atan2(-(stack.centre[0] - s.walker.x), -(stack.centre[2] - s.walker.z));
    hold(k, 'prybar');
    walkUntilHeld(k, yaw);
    const was = { x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw };
    const gap = Math.hypot(stack.centre[0] - was.x, stack.centre[2] - was.z);
    const old = [was.x - Math.sin(was.yaw) * AHEAD, was.z - Math.cos(was.yaw) * AHEAD];
    const oldIn = insideSolid(k, old[0], old[1]);
    const r = dropHeldLive(k.sim, k.colliders, live);
    const at = landed(k, 'prybar', was);
    say(`walker held at (${f3(was.x)}, ${f3(was.z)}), ${f3(gap)} m from the stack's centre; 0.75 m ahead is ${oldIn ? `inside ${oldIn.join(', ')}` : 'free'}; the pry bar lies ${f3(at.ahead)} m ahead of him at [${at.p.map(f3).join(', ')}]`);
    expect(gap).toBeLessThan(1.5);
    expect(r.action).toBe('drop');
    expect(s.tools.inventory.prybar.location).toBe('ground');
    expect(at.ahead).toBeLessThan(AHEAD - 0.1);
    expect(at.ahead).toBeGreaterThanOrEqual(0);
    for (let d = 0; d <= at.ahead + 1e-9; d += 0.005) { // nothing solid between him and the thing
      expect(insideSolid(k, was.x - Math.sin(was.yaw) * d, was.z - Math.cos(was.yaw) * d)).toBeNull();
    }
    expect(insideSolid(k, at.p[0], at.p[2])).toBeNull();
  });

  it('a walker set down inside a solid by a test (no live step puts him there) gets the plain 0.75 m, as before', () => {
    // `src/walk/session-input.test.ts` sets its walker in the open tool crate, where the pry bar starts, and reads 0.75 m.
    const crate = solid('1', /^Open crate lined with straw/);
    const k = standing(crate.centre[0], crate.centre[2], 0, '1');
    const s = k.sim.state;
    expect(insideSolid(k, s.walker.x, s.walker.z)).not.toBeNull();
    hold(k, 'prybar');
    const r = dropHeldLive(k.sim, k.colliders, live);
    const p = s.tools.positions.prybar as number[];
    expect(r.action).toBe('drop');
    expect(p[0]).toBe(crate.centre[0] - Math.sin(0) * 0.75);
    expect(p[2]).toBe(crate.centre[2] - Math.cos(0) * 0.75);
    // One walking tick and he is out of the crate; from there the thing lands short of it or clear of it, never in it.
    stepLiveTicks(k.sim, k.colliders, live, { forward: 1, right: 0, turn: 0, run: false } as any, 1);
    expect(insideSolid(k, s.walker.x, s.walker.z)).toBeNull();
    hold(k, 'torch');
    dropHeldLive(k.sim, k.colliders, live);
    const t = s.tools.positions.torch as number[];
    expect(insideSolid(k, t[0], t[2])).toBeNull();
  });

  it('all over the camp, on every heading: the thing never lies inside a solid, nothing solid lies between it and the walker, and a clear line gives the full 0.75 m', () => {
    // Ruling 538mq: the two walk-over cans, as they are drawn, are a solid to a thing let go: on the line they stop it
    // short, and a thing that would rest nearer them than 0.18 m rests beside them, off the line (0.06 m before
    // Ruling 538my; the collider entry itself is turned as drawn now, so the turn asked for here changes nothing).
    const cans = (buildLayoutColliders() as BoxCollider[]).filter((c) => c.name === 'Metal cans (2)').map((c) => ({ ...c, category: 'obstacle' as const, drawnYaw: true }));
    expect(cans.length).toBe(1);
    const inCans = (px: number, pz: number, margin = 0.001): boolean => resolveHorizontalCollision(px, -1.2, pz, margin, EYE, cans).collidedWith.length > 0;
    let n = 0, short = 0, full = 0, aside = 0, cansShort = 0, cansClipped = 0;
    const behind: string[] = [];
    for (let x = 17.5; x <= 26.01; x += 0.5) for (let z = 50.0; z <= 55.51; z += 0.5) for (let h = 0; h < 8; h++) {
      const yaw = (h * Math.PI) / 4 + 0.2;
      const k = standing(x, z, yaw, '1');
      const s = k.sim.state;
      const stand = resolveHorizontalCollision(x, s.walker.y, z, RADIUS, EYE, k.colliders);
      if (insideSolid(k, stand.x, stand.z, RADIUS - 1e-6)) continue; // two solids meet there: no walker can stand
      s.walker.x = stand.x; s.walker.z = stand.z;
      const was = { x: stand.x, z: stand.z, yaw };
      let clear = true;
      let onCans = inCans(was.x, was.z, 0.18); // a walker who stands on the cans (or within their 0.18 m margin) is not stopped by them: only by cans he comes to
      let cansAhead = false;
      for (let i = 1; i <= 150 && clear; i++) {
        const lx = was.x - Math.sin(yaw) * i * 0.005, lz = was.z - Math.cos(yaw) * i * 0.005;
        const c = inCans(lx, lz, 0.18);
        if (!c) onCans = false;
        if (c && !onCans) cansAhead = true;
        clear = insideSolid(k, lx, lz) === null;
      }
      hold(k, 'torch');
      const r = dropHeldLive(k.sim, k.colliders, live);
      if (r.action !== 'drop') continue;
      const at = landed(k, 'torch', was);
      const where = `from (${f3(was.x)}, ${f3(was.z)}) heading ${Math.round((yaw * 180) / Math.PI)}`;
      const offLine = at.off > 1e-9;
      // Rulings 538nc and 538ne: were a walker to stand within the cans' 0.18 m margin, the thing he lets go would rest
      // beside the cans at his own feet, at most his body's half width behind his middle. Since 538ne the cans stop
      // him 0.2 m off, so none stands there; the count below says so.
      if (offLine && at.ahead < 0) behind.push(`${where}: ${f3(-at.ahead)} m behind his middle, ${f3(at.off)} m off the line`);
      expect(at.ahead, where).toBeGreaterThanOrEqual(offLine ? -RADIUS : 0);
      expect(at.ahead, where).toBeLessThanOrEqual(AHEAD + 1e-9);
      if (offLine) { // beside the cans: 0.18 m from their drawn box, no farther off the line than that box is wide
        expect(inCans(at.p[0], at.p[2], 0.19), where).toBe(true);
        expect(at.off, where).toBeLessThan(0.6);
        aside++;
      }
      expect(inCans(at.p[0], at.p[2], 0.179), where).toBe(false);
      for (let d = 0; d <= at.ahead + 1e-9; d += 0.005) {
        expect(insideSolid(k, was.x - Math.sin(yaw) * d, was.z - Math.cos(yaw) * d), where).toBeNull();
      }
      expect(insideSolid(k, at.p[0], at.p[2]), where).toBeNull();
      if (offLine) { /* counted above */ }
      else if (clear && !cansAhead) { expect(at.ahead, where).toBeCloseTo(AHEAD, 9); full++; }
      else if (!clear) { expect(at.ahead, where).toBeLessThan(AHEAD); short++; }
      // The cans on the line and no solid: short of them, or, where the line only clips a corner of their box by
      // less than the sweep's 0.01 m step, the full 0.75 m past it (the rest point is clear of the box either way).
      else if (at.ahead < AHEAD - 1e-9) cansShort++; else cansClipped++;
      n++;
    }
    say(`camp: ${n} lettings go; ${full} on a clear line landed 0.75 m ahead; ${short} with a solid on the line landed short of it; ${cansShort} with the two cans as drawn on the line landed short of them; ${cansClipped} whose line clips a corner of the cans' box landed the full 0.75 m, past it; ${aside} came to rest beside the cans, off the line; of those, behind his middle ${behind.length}${behind.length ? ` (${behind.join('; ')})` : ''}`);
    expect(cansShort).toBeGreaterThan(0);
    expect(full).toBeGreaterThan(100);
    expect(short).toBeGreaterThan(10);
  }, 30_000);
});
