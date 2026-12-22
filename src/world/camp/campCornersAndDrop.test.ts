// Trial merge of 494lv (the desktop's letting go stops short of a solid) with 494ly (the camp's cans are walk-over),
// for the lead's answer of 3:23 PM, Dec 21, 2026:
//  2. "The two remaining corners (crate stack with the tent; map table with the closed crate) stay solid. Send one
//     proof per corner that a walker who stops there can back out and go round. Hands measured a stop at
//     [20.870, -1.200, 51.906] against the crate stack and the cans on the sixth join; re-test that point with 494ly."
//  3. "Test your Q drop (494lv) together with 494ly on one trial merge: pick up, drop with Q, pick up again beside
//     the cans."
// Everything is driven through the production listeners of `bindDesktopControls` (W, S, Shift, E, Q and the mouse),
// wired as src/main.ts and the engine wire them: E to `interactLive`, Q to `dropHeldLive`, the keys held to the live
// step. Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
// Ruling 538mq (lead, shortly after 4:05 PM): "The Q drop treats the two water cans' drawn volume as solid again, so a
// dropped thing never comes to rest inside can metal. The walker still walks over as in 494lv. The same rule holds
// for the headset hand-open release." The last block proves it: the 36-drop table again, a ray test on the model's
// own triangles over the whole box, and the hand-open release (`dropHeldLive` with a hand, the session's own path).
// Ruling 538my (lead, 4:51 PM): "Turn the cans entry in src/scenes/colliders.ts to match the cans as drawn" and
// "Wider margin: yes, measured against the turned box, so no set-down item rests inside it." The entry is turned as
// drawn now (`drawnYaw`), a thing let go rests 0.18 m clear of it, and so in neither the turned box nor the upright
// box round the drawn cans. The tables below count both boxes; the last block measures the entry against the model.
// Ruling 538nc (lead, 5:21 PM): the same turn, by name, for the camp's six other turned props; the tent is turned only.
// Ruling 538ne (lead, 5:37 PM): "Both drawn crates stay where they are drawn. Move only their two box middles in
// colliders.ts to the drawn place", "If the water cans can still be walked through after items 1, 3, 4 and 5, give
// them boxes in the same candidate" and "by code the narrowest walking gap between tent, map table and crates before
// and after, in metres". The cans' one box (the layout has one row for the two) stops the walker again, turned as
// drawn; the tests of the walk over them are replaced by tests of the stop and of the way round.
// Ruling 538oe (lead, Dec 21, about 11:05 PM), option (b): the two crates' rows in world/layout.json are corrected
// to the drawn place (with the one world.layout.sha256 line), so the override in colliders.ts is gone and each box is
// its row again. The old rows are kept here, as figures, for the "before" of the tables.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks, type LiveHand } from '../../walk/live-step';
import { bindDesktopControls } from '../../ui/desktop-controls';
import { ALL_TOOL_IDS, type ToolId } from '../../hands/tools';
import { CAMP_CLOSED_CRATES } from './spec';
import layout from '../../../world/layout.json';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const TARGET: [number, number] = [19.0, 50.0];
const OLD_STOP: [number, number] = [20.870, 51.906];
const CANS: [number, number] = [20.984, 51.558];
// Rulings 538nc and 538ne: the camp's props stop a walker where they are drawn. The crate stack as drawn lies across
// the straight line from the tool crate to [19.0, 50.0], and the cans stand beside its long face; a person goes east
// of the cans and round the stack's south-east end, past these points.
const WAY_OUT: [number, number] = [22.6, 53.2]; // the kit's own point: tools/lib/emulator.mjs CAMP_WAY_OUT[1]
const EAST_OF_CANS: [number, number] = [21.7, 51.6];
const ROUND_STACK: [number, number] = [21.2, 50.5];
const f3 = (v: number): string => v.toFixed(3);
const at2 = (p: { x: number; z: number }): string => `[${f3(p.x)}, ${f3(p.z)}]`;
const say = (line: string): void => console.log(`CAMPTRIAL ${line}`);

/** A desktop: the production listeners on fakes, a walker, the layout's solids. */
function desktop(x: number, z: number) {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  const y = floorHeightAt(x, z);
  Object.assign(w, { x, y, z, eyeY: y + EYE, yaw: 0, pitch: 0 });
  sim.state.areaId = '1';
  const colliders = buildLayoutColliders() as BoxCollider[];
  const doc = { pointerLockElement: null as EventTarget | null };
  const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: () => {} });
  doc.pointerLockElement = canvas; // the pointer is locked: the mouse turns the look
  const win = new EventTarget();
  const held = new Set<string>();
  let yawDelta = 0;
  const done: { action: string; detail: string }[] = [];
  bindDesktopControls(canvas as unknown as HTMLCanvasElement, win as unknown as Window, held, {
    dismissNote: () => {},
    use: () => { done.push(interactLive(sim, live, undefined, { canTakeCampCrateTools: () => true })); }, // as engine.interactBlockout
    drop: () => { done.push(dropHeldLive(sim, colliders, live)); }, // as engine.dropHeldBlockout
    look: (dx) => { yawDelta -= dx * 0.0025; }, // as src/main.ts turns a mouse move into the look
  });
  const fire = (name: string, data: object) => win.dispatchEvent(Object.assign(new Event(name), data));
  const d = {
    sim, w, colliders, done,
    down: (code: string) => fire('keydown', { code, repeat: false }),
    up: (code: string) => fire('keyup', { code }),
    /** A key pressed and let go; returns what the press did. */
    press: (code: string) => { const n = done.length; d.down(code); d.up(code); return done[n] ?? { action: 'none', detail: 'the key did nothing' }; },
    /** The mouse moved so that the look is on a point. */
    aim: (p: [number, number]) => {
      const want = Math.atan2(-(p[0] - w.x), -(p[1] - w.z));
      let turn = want - (w.yaw + yawDelta);
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      fire('mousemove', { movementX: -turn / 0.0025, movementY: 0 });
    },
    /** One frame of the desktop loop: the keys held become the tick's input. Returns how far he moved. */
    frame: (): number => {
      const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
      const r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
      const run = held.has('ShiftLeft') || held.has('ShiftRight');
      const bx = w.x, bz = w.z;
      stepLiveTicks(sim, colliders, live, { forward: f, right: r, turn: 0, run, yawDelta, pitchDelta: 0 } as any, 1);
      yawDelta = 0;
      return Math.hypot(w.x - bx, w.z - bz);
    },
    /** A frame with no key's move, so that a turn of the mouse is taken up. */
    settle: () => { d.frame(); },
    dist: (p: [number, number]) => Math.hypot(p[0] - w.x, p[1] - w.z),
    /** W and Shift held, the mouse kept on the point, until within `stop` of it or held. */
    runTo: (p: [number, number], stop = 0.3, maxFrames = 900): { frames: number; still: number; arrived: boolean } => {
      d.aim(p); d.down('ShiftLeft'); d.down('KeyW');
      let frames = 0, still = 0;
      while (frames < maxFrames && d.dist(p) > stop && still < 30) { d.aim(p); if (d.frame() < 1e-6) still++; frames++; }
      d.up('KeyW'); d.up('ShiftLeft');
      return { frames, still, arrived: d.dist(p) <= stop };
    },
    /** W and Shift held with the mouse left where the first aim put it: the straight walk that is held at a corner. */
    runStraight: (p: [number, number], maxFrames = 900): { frames: number; held: boolean } => {
      d.aim(p); d.down('ShiftLeft'); d.down('KeyW');
      let frames = 0, still = 0;
      while (frames < maxFrames && d.dist(p) > 0.3 && still < 5) { d.aim(p); if (d.frame() < 1e-6) still++; else still = 0; frames++; }
      d.up('KeyW'); d.up('ShiftLeft');
      return { frames, held: still >= 5 };
    },
    /** One key held for `frames` frames at a walk; returns how far he went. */
    holdKey: (code: string, frames: number): number => {
      const bx = w.x, bz = w.z;
      d.down(code);
      for (let i = 0; i < frames; i++) d.frame();
      d.up(code);
      return Math.hypot(w.x - bx, w.z - bz);
    },
    touching: (): string[] => resolveHorizontalCollision(w.x, w.y, w.z, RADIUS + 0.01, EYE, colliders).collidedWith,
  };
  return d;
}
type Desk = ReturnType<typeof desktop>;
const inHand = (d: Desk, id: ToolId): boolean => ['main_hand', 'other_hand'].includes(d.sim.state.tools.inventory[id].location);
const heldTool = (d: Desk): ToolId | undefined => ALL_TOOL_IDS.find((id) => inHand(d, id));
/** The solids a point is in: the walker's own test with a body 1 mm wide. */
const inSolid = (d: Desk, x: number, z: number): string[] => resolveHorizontalCollision(x, d.w.y, z, 0.001, EYE, d.colliders).collidedWith;
/** Whether a point is over the cans' own collider box (turned as drawn since Ruling 538my), by the collision code itself. */
function overCansCollider(x: number, z: number): boolean {
  const cans = buildLayoutColliders().filter((c) => c.name === 'Metal cans (2)').map((c) => ({ ...c, category: 'obstacle' as const }));
  return resolveHorizontalCollision(x, -1.2, z, 0.001, EYE, cans as BoxCollider[]).collidedWith.length > 0;
}
/** The cans as they are drawn: the shipped model's own box, read by code. */
function drawnCansBox(): { min: number[]; max: number[] } {
  const b = readFileSync(new URL('../../../public/assets/camp/camp_metal_cans.glb', import.meta.url));
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const node of j.nodes) {
    if (node.mesh === undefined) continue;
    const t = node.translation ?? [0, 0, 0], sc = node.scale ?? [1, 1, 1];
    for (const p of j.meshes[node.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION];
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], t[i] + sc[i] * a.min[i], t[i] + sc[i] * a.max[i]);
        max[i] = Math.max(max[i], t[i] + sc[i] * a.min[i], t[i] + sc[i] * a.max[i]);
      }
    }
  }
  return { min, max };
}
const inBox = (p: number[], b: { min: number[]; max: number[] }): boolean => p.every((v, i) => v >= b.min[i] && v <= b.max[i]);
/** The cans' own triangles, in the world: the shipped model, read by code. */
function cansTriangles(file = 'camp_metal_cans.glb'): number[][][] {
  const b = readFileSync(new URL(`../../../public/assets/camp/${file}`, import.meta.url));
  const jsonLen = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = b.subarray(20 + jsonLen + 8);
  const read = (index: number): number[][] => {
    const a = j.accessors[index], bv = j.bufferViews[a.bufferView];
    const size: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
    const nc = a.type === 'VEC3' ? 3 : 1;
    const stride = bv.byteStride ?? size[a.componentType] * nc;
    const off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const one = (o: number): number => a.componentType === 5126 ? bin.readFloatLE(o) : a.componentType === 5125 ? bin.readUInt32LE(o)
      : a.componentType === 5123 ? bin.readUInt16LE(o) : a.componentType === 5122 ? bin.readInt16LE(o) : a.componentType === 5121 ? bin.readUInt8(o) : bin.readInt8(o);
    return Array.from({ length: a.count }, (_, k) => Array.from({ length: nc }, (_, c) => one(off + k * stride + c * size[a.componentType])));
  };
  const out: number[][][] = [];
  for (const node of j.nodes) {
    if (node.mesh === undefined) continue;
    const t = node.translation ?? [0, 0, 0], sc = node.scale ?? [1, 1, 1];
    for (const p of j.meshes[node.mesh].primitives) {
      const pos = read(p.attributes.POSITION).map((v) => v.map((c, i) => t[i] + sc[i] * c));
      const idx = read(p.indices).map((v) => v[0]);
      for (let k = 0; k < idx.length; k += 3) out.push([pos[idx[k]], pos[idx[k + 1]], pos[idx[k + 2]]]);
    }
  }
  return out;
}
/** Is a point inside a can's metal? Rays from the point through the triangles: an odd count of crossings on most of five rays. */
function insideCanMetal(p: number[], tris: number[][][]): boolean {
  const dirs = [[0.011, 1, 0.007], [1, 0.013, 0.007], [-0.3, 0.2, 0.93], [0.41, -0.13, -0.9], [-0.87, 0.31, 0.21]];
  let odd = 0;
  for (const d of dirs) {
    let n = 0;
    for (const [v0, v1, v2] of tris) {
      const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]], e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
      const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
      const a = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
      if (Math.abs(a) < 1e-12) continue;
      const sv = [p[0] - v0[0], p[1] - v0[1], p[2] - v0[2]];
      const u = (sv[0] * h[0] + sv[1] * h[1] + sv[2] * h[2]) / a;
      if (u < 0 || u > 1) continue;
      const q = [sv[1] * e1[2] - sv[2] * e1[1], sv[2] * e1[0] - sv[0] * e1[2], sv[0] * e1[1] - sv[1] * e1[0]];
      const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / a;
      if (v < 0 || u + v > 1) continue;
      if ((e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / a > 1e-9) n++;
    }
    odd += n % 2;
  }
  return odd >= 3;
}
/** Whether a point is within the cans' drawn volume: the layout's box turned as the model is drawn (what the drop treats as solid). */
function inCansDrawnVolume(x: number, z: number, margin = 0.001): boolean {
  const cans = buildLayoutColliders().filter((c) => c.name === 'Metal cans (2)').map((c) => ({ ...c, category: 'obstacle' as const, drawnYaw: true }));
  return resolveHorizontalCollision(x, -1.2, z, margin, EYE, cans as BoxCollider[]).collidedWith.length > 0;
}

describe('the trial merge has both changes', () => {
  it('the cans stop the walker again (Ruling 538ne; floor from 494ly until then) and the desktop letting go tests for a solid (494lv)', () => {
    expect(buildLayoutColliders().find((c) => c.name === 'Metal cans (2)')?.category).toBe('obstacle');
    expect(readFileSync(new URL('../../walk/live-step.ts', import.meta.url), 'utf8')).toContain('0.1 m short of the first solid on the way there');
  });
});

/** How far a point is from a collider's box in plan (0 inside it): the least body half width at which the collision code finds it. */
function awayFrom(c: BoxCollider, x: number, z: number): number {
  const one = [{ ...c, category: 'obstacle' as const }] as BoxCollider[];
  const hit = (m: number): boolean => resolveHorizontalCollision(x, c.centre[1], z, m, 0.01, one).collidedWith.length > 0;
  if (hit(1e-6)) return 0;
  let lo = 0, hi = 64;
  for (let i = 0; i < 48; i++) { const mid = (lo + hi) / 2; if (hit(mid)) hi = mid; else lo = mid; }
  return hi;
}
/** A box's four corners in plan, turned as the collision code turns it. */
function cornersOf(c: BoxCollider): [number, number][] {
  const turn = c.drawnYaw ? -c.turnYRad : c.turnYRad;
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([sx, sz]) => {
    const lx = (sx * c.size[0]) / 2, lz = (sz * c.size[2]) / 2;
    return [c.centre[0] + lx * Math.cos(turn) - lz * Math.sin(turn), c.centre[2] + lx * Math.sin(turn) + lz * Math.cos(turn)] as [number, number];
  });
}
/** The gap between two boxes in plan, in metres (0 where they meet): between two such boxes the least distance is at a corner of one. */
function gapBetween(a: BoxCollider, b: BoxCollider): number {
  return Math.min(...cornersOf(a).map(([x, z]) => awayFrom(b, x, z)), ...cornersOf(b).map(([x, z]) => awayFrom(a, x, z)));
}

describe('where a straight walk is held by a prop as it is drawn (Rulings 538nc and 538ne): he backs out and goes round (desktop keys)', () => {
  const holds: { name: string; from: [number, number]; toward: [number, number]; stop: [number, number]; solids: string[]; round: [number, number][] }[] = [
    { name: 'the crate stack, its long face', from: [20.5, 53.9], toward: TARGET, stop: [20.240, 51.771],
      solids: ['Closed crates, stack of 3 right of the tent'], round: [EAST_OF_CANS, ROUND_STACK, TARGET] },
    { name: 'the cans, from the north', from: [CANS[0], CANS[1] + 1.0], toward: CANS, stop: [21.185, 51.845],
      solids: ['Metal cans (2)'], round: [EAST_OF_CANS, ROUND_STACK, TARGET] },
  ];
  for (const c of holds) {
    it(`${c.name}: held at [${c.stop.join(', ')}], S backs him out, the mouse and W take him round to [19.0, 50.0]`, () => {
      const d = desktop(c.from[0], c.from[1]);
      expect(inSolid(d, c.from[0], c.from[1]), 'the start is on open sand').toEqual([]);
      const a = d.runStraight(c.toward);
      const stop = { x: d.w.x, z: d.w.z };
      expect(a.held, 'the straight walk is held').toBe(true);
      expect(Math.hypot(stop.x - c.stop[0], stop.z - c.stop[1])).toBeLessThan(0.05);
      expect(d.touching().sort()).toEqual([...c.solids].sort());
      // Back out: S alone, at a walk, one second.
      const back = d.holdKey('KeyS', 60);
      const backAt = { x: d.w.x, z: d.w.z };
      expect(back).toBeGreaterThan(1.0);
      expect(d.touching()).toEqual([]);
      // Go round: the mouse on each point in turn, W and Shift held.
      const legs: string[] = [];
      let frames = 0, still = 0;
      for (const p of c.round) {
        const r = d.runTo(p);
        frames += r.frames; still += r.still;
        legs.push(`${at2(d.w)} after ${r.frames} frames`);
        expect(r.arrived, `to [${p.join(', ')}]`).toBe(true);
      }
      say(`hold, ${c.name}: from [${c.from.map(f3).join(', ')}] W + Shift, the mouse on [${c.toward.map(f3).join(', ')}]: held at ${at2(stop)} after ${a.frames} frames, against ${c.solids.join(' and ')}; `
        + `S held 60 frames at a walk: backed out ${f3(back)} m to ${at2(backAt)}, touching nothing; then round by ${c.round.slice(0, -1).map((p) => `[${p.join(', ')}]`).join(', ')}: ${legs.join(' > ')}; `
        + `${frames} frames, ${still} without a move; ${f3(d.dist(TARGET))} m from [19.0, 50.0]`);
      expect(still, 'frames without a move on the way round').toBe(0);
      expect(d.dist(TARGET)).toBeLessThanOrEqual(0.3);
    });
  }
});

describe('Ruling 538ne item 3: the cans stop the walker where they are drawn (desktop keys)', () => {
  const entry = (buildLayoutColliders() as BoxCollider[]).find((c) => c.name === 'Metal cans (2)')!;
  const stack = (buildLayoutColliders() as BoxCollider[]).find((c) => c.name === 'Closed crates, stack of 3 right of the tent')!;

  it('from every way a body can come: W + Shift with the mouse on the cans\' middle is held one body\'s half width from their box, never nearer; the eye stays over a metre from the drawn cans', () => {
    const drawn = drawnCansBox();
    let ways = 0;
    for (let k = 0; k < 8; k++) {
      const ang = (k * Math.PI) / 4;
      const from: [number, number] = [CANS[0] + Math.sin(ang), CANS[1] + Math.cos(ang)];
      const d = desktop(from[0], from[1]);
      if (resolveHorizontalCollision(from[0], d.w.y, from[1], RADIUS, EYE, d.colliders).collidedWith.length > 0) continue; // the start is in the crate stack as drawn
      ways++;
      d.aim(CANS); d.down('ShiftLeft'); d.down('KeyW');
      let nearest = Infinity, eye = Infinity, frames = 0, over = 0;
      for (; frames < 240; frames++) {
        d.aim(CANS); d.frame();
        nearest = Math.min(nearest, awayFrom(entry, d.w.x, d.w.z));
        eye = Math.min(eye, Math.hypot(...[d.w.x, d.w.eyeY, d.w.z].map((v, i) => Math.max(drawn.min[i] - v, 0, v - drawn.max[i]))));
        if (overCansCollider(d.w.x, d.w.z)) over++;
      }
      d.up('KeyW'); d.up('ShiftLeft');
      say(`538ne, into the cans, way ${k} from ${at2({ x: from[0], z: from[1] })}: after ${frames} frames at ${at2(d.w)}, ${f3(d.dist(CANS))} m from their middle, touching ${d.touching().join(' and ') || 'nothing'}; his middle came no nearer their box than ${f3(nearest)} m (his half width ${f3(RADIUS)} m); frames with his middle over the box ${over}; the eye's least distance from the drawn cans ${f3(eye)} m`);
      expect(d.touching()).toContain('Metal cans (2)');
      expect(nearest).toBeGreaterThan(RADIUS - 0.001);
      expect(nearest).toBeLessThan(RADIUS + 0.011);
      expect(over).toBe(0);
      expect(eye).toBeGreaterThan(1.0);
    }
    expect(ways).toBe(6);
  });

  it('the gap between the cans and the crate stack as drawn is narrower than his body; what a walk into it does, measured', () => {
    const gap = gapBetween(entry, stack);
    const from: [number, number] = [CANS[0], CANS[1] - 1.0], to: [number, number] = [20.45, 52.0]; // south of the cans; a point beyond the gap
    const d = desktop(from[0], from[1]);
    d.aim(to); d.down('ShiftLeft'); d.down('KeyW');
    let frames = 0, nearCans = Infinity, nearStack = Infinity;
    for (; frames < 400 && d.dist(to) > 0.3; frames++) {
      d.aim(to); d.frame();
      nearCans = Math.min(nearCans, awayFrom(entry, d.w.x, d.w.z));
      nearStack = Math.min(nearStack, awayFrom(stack, d.w.x, d.w.z));
    }
    d.up('KeyW'); d.up('ShiftLeft');
    say(`538ne, the gap between the cans' box and the crate stack's box as drawn: ${f3(gap)} m (his body ${f3(2 * RADIUS)} m); W + Shift from ${at2({ x: from[0], z: from[1] })} with the mouse on ${at2({ x: to[0], z: to[1] })} beyond it: ${d.dist(to) <= 0.3 ? `through after ${frames} frames` : 'not through'}, at ${at2(d.w)}; `
      + `his middle came no nearer the cans' box than ${f3(nearCans)} m and no nearer the stack's box than ${f3(nearStack)} m (his half width ${f3(RADIUS)} m: the collision code pushes him out of one box at a time, the later one last)`);
    expect(gap).toBeGreaterThan(0.25);
    expect(gap).toBeLessThan(2 * RADIUS);
    // His middle is never inside either box, and never nearer the cans than his half width.
    expect(nearCans).toBeGreaterThan(RADIUS - 0.001);
    expect(nearStack).toBeGreaterThan(0.05);
  });

  it('the way round: from the tool crate by the kit\'s way-out point and round the stack\'s end to [19.0, 50.0]; the layout\'s own path points and the kit\'s way out, entry to canyon mouth', () => {
    for (const from of [[23.0, 53.6], [23.5, 54.5]] as [number, number][]) {
      const d = desktop(from[0], from[1]);
      let frames = 0, still = 0;
      for (const p of [WAY_OUT, ROUND_STACK, TARGET]) { const r = d.runTo(p); frames += r.frames; still += r.still; expect(r.arrived, `to [${p.join(', ')}]`).toBe(true); }
      const straight = desktop(from[0], from[1]);
      const held = straight.runStraight(TARGET);
      say(`538ne, the way round: from [${from.join(', ')}] W + Shift, the mouse on [${WAY_OUT.join(', ')}], [${ROUND_STACK.join(', ')}], [19.0, 50.0] in turn: ${frames} frames to ${at2(d.w)}, ${still} without a move; `
        + `the mouse kept on [19.0, 50.0] alone: ${held.held ? 'held' : 'not held'} at ${at2(straight.w)} against ${straight.touching().join(' and ') || 'nothing'} after ${held.frames} frames`);
      expect(still).toBe(0);
      expect(held.held).toBe(true);
      expect(straight.touching()).toEqual(['Closed crates, stack of 3 right of the tent']);
    }
    // world/layout.json area 1 path (entry, map table, tool crate, table again, canyon gap), with the kit's way out
    // (tools/lib/emulator.mjs CAMP_WAY_OUT) before the last leg, and the kit's other point [20.0, 49.0].
    const path = ((layout as any).areas.find((a: any) => a.id === '1').path as { p: number[] }[]).map((q) => [q.p[0], q.p[2]] as [number, number]);
    expect(path.length).toBe(5);
    const wayOut: [number, number][] = [[24.303, 53.293], [22.6, 53.2], [21.5, 51.0]];
    for (const route of [[...path.slice(0, 4), ...wayOut, path[4]], [path[0], path[2], wayOut[1], wayOut[2], [20.0, 49.0] as [number, number]]]) {
      const d = desktop(route[0][0], route[0][1]);
      const legs: string[] = [];
      let still = 0;
      for (const p of route.slice(1)) { const r = d.runTo(p, 0.3, 4000); still += r.still; legs.push(`${at2(d.w)} after ${r.frames} frames`); expect(r.arrived, `to [${p.join(', ')}]`).toBe(true); }
      say(`538ne, the camp's own points by keys: ${route.map((q) => `[${q.join(', ')}]`).join(' > ')}: ${legs.join(' > ')}; ${still} frames without a move`);
      expect(still).toBe(0);
    }
  });
});

describe('pick up, drop with Q, pick up again beside the cans (494lv with 494ly, desktop keys)', () => {
  const drawn = drawnCansBox();

  it('walked: from the entry to the tool crate, E takes a thing; beside the cans Q lets it go and E takes it again', () => {
    const d = desktop(25.556, 55.011);
    const tools = d.sim.state.tools;
    expect(d.runTo([22.9, 54.0]).arrived).toBe(true);
    const took = d.press('KeyE');
    const id = heldTool(d);
    expect(id, `E beside the tool crate: ${took.detail}`).toBeDefined();
    // To a stand 0.75 m from the cans' middle, on the tool crate's side, then the look on the cans.
    const stand: [number, number] = [CANS[0] + 0.53, CANS[1] + 0.53];
    expect(d.runTo(stand, 0.05).arrived).toBe(true);
    d.aim(CANS); d.settle();
    const was = { x: d.w.x, z: d.w.z };
    const let1 = d.press('KeyQ');
    expect(let1.action).toBe('drop');
    expect(tools.inventory[id!].location).toBe('ground');
    const p = [...tools.positions[id!]];
    const away = Math.hypot(p[0] - was.x, p[2] - was.z);
    const again = d.press('KeyE');
    say(`walked: E beside the tool crate at ${at2({ x: 22.9, z: 54.0 })}: "${took.detail}" (${id}); stood at ${at2(was)}, ${f3(Math.hypot(CANS[0] - was.x, CANS[1] - was.z))} m from the cans' middle, looking at it; `
      + `Q: "${let1.detail}", it lies at [${p.map(f3).join(', ')}], ${f3(away)} m from him; in a solid: ${inSolid(d, p[0], p[2]).join(', ') || 'none'}; over the cans' collider: ${overCansCollider(p[0], p[2])}; inside the upright box round the drawn cans: ${inBox(p, drawn)}; within the cans' drawn volume (that box turned as they are drawn): ${inCansDrawnVolume(p[0], p[2])}; `
      + `E: "${again.detail}", now ${tools.inventory[id!].location}`);
    expect(inSolid(d, p[0], p[2]), 'not in a solid that stops a walker').toEqual([]);
    expect(inCansDrawnVolume(p[0], p[2]), 'not within the cans as they are drawn (Ruling 538mq)').toBe(false);
    expect(insideCanMetal(p, cansTriangles()), 'not inside can metal').toBe(false);
    expect(inHand(d, id!), 'E takes it again').toBe(true);
  });

  it('placed round the cans, 8 ways, at 0.75 m and at 0.60 m, each thing of the crate: Q then E takes it again every time', () => {
    let tried = 0, taken = 0, inASolid = 0, overCans = 0, inDrawn = 0, short = 0, skipped = 0, inMetal = 0, inVolume = 0;
    const tris = cansTriangles();
    const rows: string[] = [];
    for (const id of ['torch', 'prybar', 'disc'] as ToolId[]) {
      // Rulings 538nc and 538ne: with the crate stack turned as drawn and the cans a solid again, a body can stand at
      // only two of the eight ways at 0.45 m; the inner ring is at 0.60 m now, so that the table stays at 12 stands
      // (ways 0, 1, 2, 3, 4 and 7 on each ring; ways 5 and 6 are in the stack).
      for (const radius of [0.75, 0.6]) {
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const sx = CANS[0] + radius * Math.sin(ang), sz = CANS[1] + radius * Math.cos(ang);
          const d = desktop(sx, sz);
          if (resolveHorizontalCollision(sx, d.w.y, sz, RADIUS, EYE, d.colliders).collidedWith.length > 0) { skipped++; continue; } // his body would be in the crate stack as drawn
          const tools = d.sim.state.tools;
          // The thing lies at his feet (as if let go there before); E takes it from the ground.
          const t = tools.inventory[id];
          t.location = 'ground'; t.everPickedUp = true;
          tools.positions[id] = [sx, d.w.y + 0.08, sz];
          for (const other of ['torch', 'prybar', 'disc'] as ToolId[]) if (other !== id) tools.positions[other] = [40, -1.12, 40]; // the others out of reach, so that E means this one
          expect(d.press('KeyE').action, `${id} taken at [${f3(sx)}, ${f3(sz)}]`).not.toBe('none');
          expect(heldTool(d)).toBe(id);
          d.aim(CANS); d.settle();
          expect(d.press('KeyQ').action).toBe('drop');
          const p = [...tools.positions[id]];
          const away = Math.hypot(p[0] - d.w.x, p[2] - d.w.z);
          tried++;
          const solid = inSolid(d, p[0], p[2]);
          if (solid.length) inASolid++;
          const over = overCansCollider(p[0], p[2]);
          if (over) overCans++;
          const within = inBox(p, drawn);
          if (within) inDrawn++;
          const metal = insideCanMetal(p, tris);
          if (metal) inMetal++;
          if (inCansDrawnVolume(p[0], p[2])) inVolume++;
          if (away < 0.749) short++;
          const again = d.press('KeyE');
          if (inHand(d, id)) taken++;
          if (id === 'prybar') rows.push(`${radius} m, way ${k}: stood ${at2(d.w)}, lies [${p.map(f3).join(', ')}] ${f3(away)} m ahead${solid.length ? `, IN ${solid.join(', ')}` : ''}${over ? ', over the cans\' collider' : ''}${within ? ', inside the upright box round the drawn cans (not their drawn volume)' : ''}; E: ${again.detail}`);
          expect(solid, `${id} at [${p.map(f3).join(', ')}]`).toEqual([]);
          expect(metal, `${id} at [${p.map(f3).join(', ')}] inside can metal`).toBe(false);
          expect(inHand(d, id), `${id} taken again`).toBe(true);
        }
      }
    }
    say(`placed round the cans: ${tried} lettings go (${skipped} stands left out, his body would be in the crate stack); taken again by E ${taken}; lying in a solid that stops a walker ${inASolid}; over the cans' collider ${overCans}; inside the box round the drawn cans ${inDrawn}; within the cans' drawn volume ${inVolume}; resting inside can metal ${inMetal} (ray test, ${tris.length} triangles); stopped short of 0.75 m by a solid or the cans ahead ${short}`);
    for (const r of rows) say(`pry bar, ${r}`);
    expect(taken).toBe(tried);
    expect(inMetal).toBe(0);
    expect(inVolume).toBe(0);
    expect(overCans, 'none over the cans\' collider entry, turned as drawn (Ruling 538my)').toBe(0);
    expect(inDrawn, 'none inside the upright box round the drawn cans (Ruling 538my)').toBe(0);
    expect(tried).toBe(36);
  });
});

describe('Ruling 538mq: a thing let go never comes to rest inside can metal (Q and the hand-open release)', () => {
  const tris = cansTriangles();
  const drawn = drawnCansBox();
  const THING_Y = -1.2 + 0.08; // where a thing let go lies: 0.08 m over the sand
  /** A walker holding a thing in his main hand, as after a pick-up. */
  const holding = (d: Desk, id: ToolId): void => {
    const t = d.sim.state.tools.inventory[id];
    t.location = 'main_hand'; t.everPickedUp = true; t.lastHand = 'main';
  };

  it('the ray test over the whole box: every point of the drawn box that is inside can metal is within the volume the drop treats as solid', () => {
    let points = 0, metal = 0, metalOutsideVolume = 0, metalOutsideCollider = 0;
    for (let y = drawn.min[1] + 0.01; y < drawn.max[1]; y += 0.04) {
      for (let x = drawn.min[0] + 0.005; x < drawn.max[0]; x += 0.02) for (let z = drawn.min[2] + 0.005; z < drawn.max[2]; z += 0.02) {
        points++;
        if (!insideCanMetal([x, y, z], tris)) continue;
        metal++;
        if (!inCansDrawnVolume(x, z)) metalOutsideVolume++;
        if (!overCansCollider(x, z)) metalOutsideCollider++;
      }
    }
    say(`ray test over the whole box (0.02 m apart, every 0.04 m of height, ${tris.length} triangles): ${points} points, ${metal} inside can metal; of those outside the volume the drop treats as solid ${metalOutsideVolume}; outside the cans' own collider entry (turned as drawn since Ruling 538my) ${metalOutsideCollider}`);
    expect(metal).toBeGreaterThan(500);
    expect(metalOutsideVolume).toBe(0);
    expect(metalOutsideCollider).toBe(0);
  });

  it('Q from every stand within 1.3 m of the cans (0.1 m apart, 24 looks each): the thing rests in no can, in no solid, and E takes it again', () => {
    let stands = 0, onCans = 0, drops = 0, inMetal = 0, inVolume = 0, inUpright = 0, overEntry = 0, inASolid = 0, taken = 0, moved = 0, least = Infinity, farthest = 0;
    for (let sx = CANS[0] - 1.3; sx <= CANS[0] + 1.3 + 1e-9; sx += 0.1) for (let sz = CANS[1] - 1.3; sz <= CANS[1] + 1.3 + 1e-9; sz += 0.1) {
      if (Math.hypot(sx - CANS[0], sz - CANS[1]) > 1.3) continue;
      const probe = desktop(sx, sz);
      if (resolveHorizontalCollision(sx, probe.w.y, sz, RADIUS, EYE, probe.colliders).collidedWith.length > 0) continue; // no live step stands him there
      stands++;
      if (inCansDrawnVolume(sx, sz)) onCans++;
      for (let k = 0; k < 24; k++) {
        const d = desktop(sx, sz);
        const tools = d.sim.state.tools;
        holding(d, 'prybar');
        d.aim([sx - Math.sin((k * Math.PI) / 12), sz - Math.cos((k * Math.PI) / 12)]); d.settle();
        expect(d.press('KeyQ').action).toBe('drop');
        const p = [...tools.positions.prybar];
        drops++;
        const away = Math.hypot(p[0] - d.w.x, p[2] - d.w.z);
        farthest = Math.max(farthest, away);
        if (insideCanMetal(p, tris)) inMetal++;
        if (inCansDrawnVolume(p[0], p[2])) inVolume++;
        if (inBox(p, drawn)) inUpright++;
        if (overCansCollider(p[0], p[2])) overEntry++;
        if (inSolid(d, p[0], p[2]).length) inASolid++;
        // How near the cans' turned box it rests (0.18 m is the rule's least since Ruling 538my; 0.06 m before).
        for (const m of [0.17, 0.19, 0.3, 0.5]) if (inCansDrawnVolume(p[0], p[2], m)) { least = Math.min(least, m); break; }
        if (away > 0.751) moved++;
        d.press('KeyE');
        if (inHand(d, 'prybar')) taken++;
      }
    }
    say(`Q round the cans: ${stands} stands (${onCans} of them on the cans themselves), ${drops} lettings go; resting inside can metal ${inMetal}; within the cans' drawn volume ${inVolume}; in a solid that stops a walker ${inASolid}; taken again by E ${taken}; farther than 0.75 m from him ${moved} (farthest ${f3(farthest)} m); nearest to the cans' drawn volume: ${least === Infinity ? 'farther than 0.5 m' : least === 0.17 ? 'nearer than 0.17 m' : `between 0.17 m and ${least} m`}`);
    expect(stands).toBeGreaterThan(300);
    expect(onCans, 'no body stands on the cans since Ruling 538ne').toBe(0);
    say(`Q round the cans, Ruling 538my: of ${drops} lettings go, over the cans' collider entry (turned as drawn) ${overEntry}; inside the upright box round the drawn cans ${inUpright}; none rests nearer the turned box than 0.17 m: ${least > 0.17}`);
    expect(inMetal).toBe(0);
    expect(inVolume).toBe(0);
    expect(overEntry).toBe(0);
    expect(inUpright).toBe(0);
    expect(inASolid).toBe(0);
    expect(taken).toBe(drops);
    expect(moved, 'none farther than 0.75 m from him').toBe(0);
    expect(farthest).toBeLessThan(0.751);
    expect(least).toBeGreaterThan(0.17);
  }, 120_000);

  it('the hand-open release over every point of the box and round it: the thing rests on the ground beside the cans, in no can, in no solid, and a hand takes it again', () => {
    let opened = 0, overBox = 0, movedAside = 0, inMetal = 0, inVolume = 0, inUpright = 0, overEntry = 0, inASolid = 0, atAFace = 0, taken = 0, farthest = 0, unreachable = 0;
    for (let x = drawn.min[0] - 0.2; x <= drawn.max[0] + 0.2; x += 0.02) for (let z = drawn.min[2] - 0.2; z <= drawn.max[2] + 0.2; z += 0.02) {
      for (const handY of [-0.6, -1.0]) { // a hand held over the cans, and a hand lowered into them
        const d = desktop(CANS[0] + 0.9, CANS[1] + 0.9); // he stands off: the hand is not at his belt
        const tools = d.sim.state.tools;
        holding(d, 'prybar');
        const by: LiveHand = { hand: 'main', at: [x, handY, z] };
        const r = dropHeldLive(d.sim, d.colliders, live, by);
        opened++;
        if (r.action === 'drop_unreachable') { unreachable++; continue; } // the hand was in a solid at its own height (the crate stack): the old rule, unchanged
        expect(r.action).toBe('drop');
        const p = [...tools.positions.prybar];
        const within = inBox([x, THING_Y, z], drawn);
        if (within) overBox++;
        const aside = Math.hypot(p[0] - x, p[2] - z);
        if (aside > 1e-9) movedAside++;
        farthest = Math.max(farthest, aside);
        expect(p[1]).toBeCloseTo(THING_Y, 6);
        if (insideCanMetal(p, tris)) inMetal++;
        if (inCansDrawnVolume(p[0], p[2])) inVolume++;
        if (inBox(p, drawn)) inUpright++;
        if (overCansCollider(p[0], p[2])) overEntry++;
        const touch = resolveHorizontalCollision(p[0], d.w.y, p[2], 0.001, EYE, d.colliders);
        if (touch.collidedWith.length) { if (Math.hypot(touch.x - p[0], touch.z - p[2]) > 0.001) inASolid++; else atAFace++; } // in it, or outside it and nearer its face than 1 mm
        const again = interactLive(d.sim, live, { hand: 'main', at: [p[0], p[1] + 0.1, p[2]] });
        if (again.action !== 'none' && inHand(d, 'prybar')) taken++;
      }
    }
    say(`hand-open release: ${opened} openings over the box and 0.2 m round it (0.02 m apart, the hand at 0.6 m and at 0.2 m over the sand); ${unreachable} with the hand in a solid at its own height (out of reach, the old rule); of the other ${opened - unreachable}: ${overBox} over the box round the drawn cans, ${movedAside} came to rest aside of the hand (farthest ${f3(farthest)} m); resting inside can metal ${inMetal}; within the cans' drawn volume ${inVolume}; in a solid that stops a walker ${inASolid} (outside the crate stack and nearer its face than 1 mm: ${atAFace}, the hand's own old rule, no can in it); taken again by a hand ${taken}`);
    say(`hand-open release, Ruling 538my: resting over the cans' collider entry (turned as drawn) ${overEntry}; inside the upright box round the drawn cans ${inUpright}`);
    expect(overBox).toBeGreaterThan(500);
    expect(inMetal).toBe(0);
    expect(inVolume).toBe(0);
    expect(overEntry).toBe(0);
    expect(inUpright).toBe(0);
    expect(inASolid).toBe(0);
    expect(taken).toBe(opened - unreachable);
    expect(farthest).toBeLessThan(0.6);
  }, 120_000);

  it('away from the cans nothing changes: a hand opened over open sand lets the thing fall straight down, and Q puts it 0.75 m ahead', () => {
    const d = desktop(23.0, 55.5);
    holding(d, 'prybar');
    expect(dropHeldLive(d.sim, d.colliders, live, { hand: 'main', at: [23.4, -0.5, 55.9] }).action).toBe('drop');
    expect(d.sim.state.tools.positions.prybar).toEqual([23.4, THING_Y, 55.9]);
    const q = desktop(23.0, 55.5);
    holding(q, 'prybar');
    q.aim([23.0, 50.0]); q.settle();
    expect(q.press('KeyQ').action).toBe('drop');
    const p = q.sim.state.tools.positions.prybar;
    expect(Math.hypot(p[0] - 23.0, p[2] - 55.5)).toBeCloseTo(0.75, 6);
  });
});

describe('Ruling 538my: the cans\' collider entry is turned as the cans are drawn', () => {
  const entry = buildLayoutColliders().filter((c) => c.name === 'Metal cans (2)');
  /** Whether a point is in a box of the entry's size and place, by the collision code itself. */
  const inEntry = (x: number, z: number, drawnYaw: boolean, margin = 0.001): boolean =>
    resolveHorizontalCollision(x, -1.2, z, margin, EYE, entry.map((c) => ({ ...c, category: 'obstacle' as const, drawnYaw })) as BoxCollider[]).collidedWith.length > 0;

  it('the entry: one, an obstacle again (Ruling 538ne item 3), the layout\'s own place and size, turned as drawn', () => {
    expect(entry.length).toBe(1);
    expect(entry[0].category).toBe('obstacle');
    expect(entry[0].drawnYaw).toBe(true);
    expect(entry[0].centre).toEqual([20.984, -1.025, 51.558]);
    expect(entry[0].size).toEqual([0.6, 0.35, 0.3]);
    expect(entry[0].turnYRad).toBeCloseTo((35 * Math.PI) / 180, 12);
    // Ruling 538nc item 1: the same switch, by name, for the camp's six other turned props; no prop elsewhere.
    const turned = buildLayoutColliders().filter((c) => c.drawnYaw && c.kind === 'prop');
    expect(turned.map((c) => c.name).sort()).toEqual([
      'Canvas ridge tent', 'Closed crate at the right edge', 'Closed crate left of the tent', 'Closed crates, stack of 3 right of the tent',
      'Folding trestle map table', 'Metal cans (2)', 'Open crate lined with straw (holds the torch, the pry bar and the sun disc)']);
    for (const c of turned) { expect(c.areaId, c.name).toBe('1'); expect(c.category, c.name).toBe('obstacle'); }
    // The oil lamp is the camp's one prop with no turn in the layout; every other prop of the camp is in the list.
    expect(buildLayoutColliders().filter((c) => c.areaId === '1' && c.kind === 'prop' && !c.drawnYaw).map((c) => `${c.name}: ${c.turnYRad}`)).toEqual(['Oil lamp on the table, lit: 0']);
  });

  it('every vertex of the model is within the entry as it is turned now; turned the old way a part of them was outside', () => {
    const points = cansTriangles().flat();
    let now = 0, old = 0;
    for (const p of points) { if (inEntry(p[0], p[2], true)) now++; if (inEntry(p[0], p[2], false)) old++; }
    say(`538my, the model against the entry: ${points.length} triangle corners; within the entry turned as drawn ${now} (${((100 * now) / points.length).toFixed(1)}%); within the same box turned the old way ${old} (${((100 * old) / points.length).toFixed(1)}%)`);
    expect(points.length).toBeGreaterThan(1000);
    expect(now).toBe(points.length);
    expect(old).toBeLessThan(points.length * 0.7);
  });

  it('the margin: the upright box round the drawn cans reaches under 0.18 m beyond the turned entry, and the turned entry is the volume the drop treats as solid', () => {
    const drawn = drawnCansBox();
    let farthest = 0;
    for (const x of [drawn.min[0], drawn.max[0]]) for (const z of [drawn.min[2], drawn.max[2]]) {
      // How far the corner is from the turned entry: the least margin at which the collision code finds it.
      let lo = 0, hi = 1;
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (inEntry(x, z, true, mid)) hi = mid; else lo = mid; }
      farthest = Math.max(farthest, hi);
    }
    let differ = 0, n = 0;
    for (let x = CANS[0] - 0.6; x <= CANS[0] + 0.6; x += 0.01) for (let z = CANS[1] - 0.6; z <= CANS[1] + 0.6; z += 0.01) { n++; if (overCansCollider(x, z) !== inCansDrawnVolume(x, z)) differ++; }
    say(`538my, the margin: the upright box round the drawn cans x ${f3(drawn.min[0])}..${f3(drawn.max[0])}, z ${f3(drawn.min[2])}..${f3(drawn.max[2])}; its farthest corner is ${f3(farthest)} m from the turned entry (the rule's margin is 0.18 m); ${n} points round the cans, the entry and the drop's volume differ at ${differ}`);
    expect(farthest).toBeGreaterThan(0.1);
    expect(farthest).toBeLessThan(0.18);
    expect(differ).toBe(0);
  });

  it('the recorded walk still passes through the camp, entry to canyon mouth; what its body meets with the props turned as drawn and turned the old way', () => {
    const script = buildFullRouteScript({ includeTreasury: true, escapeRun: true });
    const upTo = script.findIndex((c) => c.targetStateId === 'front_canyon_entry');
    expect(upTo).toBeGreaterThan(5);
    const sim = new WalkSimulation(config.seed, HZ);
    const places: [number, number, number][] = [];
    sim.onTick = (st) => { places.push([st.walker.x, st.walker.y, st.walker.z]); };
    const summary = sim.runScript(script.slice(0, upTo + 1));
    expect(sim.state.stateId).toBe('front_canyon_entry');
    expect(Math.hypot(sim.state.walker.x - 4.589, sim.state.walker.z - 28.553)).toBeLessThan(0.05);
    const now = buildLayoutColliders() as BoxCollider[];
    const before = now.map((c) => (c.areaId === '1' && c.kind === 'prop' && c.drawnYaw ? { ...c, drawnYaw: false } : c));
    expect(before.filter((c, i) => c !== now[i]).length).toBe(7);
    const met = (list: BoxCollider[], p: [number, number, number]): string => resolveHorizontalCollision(p[0], p[1], p[2], RADIUS, EYE, list).collidedWith.join(' + ');
    let differ = 0, overEntry = 0, nearest = Infinity;
    const contacts = new Map<string, number>(), contactsBefore = new Map<string, number>();
    for (const p of places) {
      const a = met(now, p), b = met(before, p);
      if (a !== b) differ++;
      if (a) contacts.set(a, (contacts.get(a) ?? 0) + 1);
      if (b) contactsBefore.set(b, (contactsBefore.get(b) ?? 0) + 1);
      if (overCansCollider(p[0], p[2])) overEntry++;
      nearest = Math.min(nearest, Math.hypot(p[0] - CANS[0], p[2] - CANS[1]));
    }
    say(`538my, the recorded walk: ${places.length} ticks from the entry to the canyon mouth, ends at ${at2(sim.state.walker)} in ${sim.state.stateId}, set-backs ${summary.setBacks.length}; its body meets a solid at ${[...contacts.values()].reduce((x, y) => x + y, 0)} ticks (${[...contacts].map(([k, v]) => `${k}: ${v}`).join('; ') || 'none'}); with the seven props turned the old way ${[...contactsBefore.values()].reduce((x, y) => x + y, 0)} ticks (${[...contactsBefore].map(([k, v]) => `${k}: ${v}`).join('; ') || 'none'}); ticks where the turn changes what it meets ${differ} (the scripted performer reads no collider: its places are the same either way); ticks over the cans' entry ${overEntry}; nearest to the cans' middle ${f3(nearest)} m`);
    expect(places.length).toBeGreaterThan(1000);
    expect(overEntry).toBe(0);
    expect(nearest).toBeGreaterThan(0.6);
  });
});

/** The two crates' rows in world/layout.json before Ruling 538oe's correction, and how far each was from the drawn crate. */
const CRATE_ROWS_BEFORE_538OE: readonly (readonly [string, number, readonly [number, number, number], number])[] = [
  ['Closed crate left of the tent', 1, [19.042, -0.975, 53.892], 0.241],
  ['Closed crate at the right edge', 2, [24.804, -0.975, 52.38], 0.381],
];

describe('Rulings 538ne item 1 and 538oe: the two closed crates\' boxes stand where the crates are drawn, and the layout\'s rows say so', () => {
  const now = buildLayoutColliders() as BoxCollider[];
  const rows = (layout as any).areas.find((a: any) => a.id === '1').solids as { name: string; centre: number[]; size: number[]; turn_y_deg?: number }[];

  it('each box is its layout row (middle, size, turn); the row\'s middle is the drawn crate\'s (src/world/camp/spec.ts), 0.241 m and 0.381 m from the old row, the height unchanged', () => {
    for (const [name, at, old, apart] of CRATE_ROWS_BEFORE_538OE) {
      const c = now.find((x) => x.name === name)!, row = rows.find((x) => x.name === name)!, spec = CAMP_CLOSED_CRATES[at];
      expect(spec.name).toBe(name);
      expect([row.centre[0], row.centre[2]], `${name}: the layout's row is the drawn place`).toEqual([spec.centre[0], spec.centre[2]]);
      expect(row.centre[1]).toBe(old[1]);
      expect(c.centre, `${name}: the box is its row`).toEqual([row.centre[0], row.centre[1], row.centre[2]]);
      expect(c.size).toEqual(row.size);
      expect(row.size).toEqual([0.8, 0.45, 0.5]);
      expect(c.turnYRad).toBeCloseTo(((row.turn_y_deg ?? 0) * Math.PI) / 180, 12);
      const d = Math.hypot(row.centre[0] - old[0], row.centre[2] - old[2]);
      say(`538oe, ${name}: the layout's row [${row.centre.join(', ')}] (before [${old.join(', ')}], ${f3(d)} m off), the box the walker meets [${c.centre.join(', ')}]`);
      expect(d).toBeCloseTo(apart, 3);
    }
    expect(rows.find((x) => x.name === 'Closed crate left of the tent')!.centre).toEqual([19.12, -0.975, 54.12]);
    expect(rows.find((x) => x.name === 'Closed crate at the right edge')!.centre).toEqual([25.18, -0.975, 52.32]);
    // No prop of the camp is moved in code: each of the camp's eight props' boxes has its layout row's middle. The
    // check is the camp's props only. Solids of other kinds and of other areas are not this candidate's: Ruling 538nw
    // moves some of them by name (SEAM_CLOSURE_OVERRIDES in src/scenes/colliders.ts, the camp's left cliff among them).
    let props = 0;
    const camp = (layout as any).areas.find((a: any) => a.id === '1');
    camp.solids.forEach((row: any, i: number) => {
      if (row.kind !== 'prop') return;
      const c = now.find((x) => x.id === `1:${i}:${row.name}`)!;
      props++;
      expect(c.centre, c.id).toEqual([row.centre[0], row.centre[1], row.centre[2]]);
    });
    expect(props).toBe(8);
  });

  it('the drawn crates against the boxes: the model\'s own vertices within each box (turned as drawn, 0.02 m of trim), where it stands now and at the layout\'s old row', () => {
    const points = cansTriangles('camp_closed_crates.glb').flat();
    const boxes = now.filter((c) => /^Closed crate/.test(c.name));
    expect(boxes.length).toBe(3);
    const within = (c: BoxCollider, p: number[]): boolean => awayFrom(c, p[0], p[2]) <= 0.02;
    for (const c of boxes) {
      // The vertices of this crate: those nearer to its box (where it stands now) than to the other two.
      const mine = points.filter((p) => boxes.every((o) => o === c || awayFrom(o, p[0], p[2]) > awayFrom(c, p[0], p[2])));
      const row = CRATE_ROWS_BEFORE_538OE.find(([n]) => n === c.name)?.[2] ?? rows.find((x) => x.name === c.name)!.centre;
      const atRow = { ...c, centre: [row[0], row[1], row[2]] } as BoxCollider;
      const a = mine.filter((p) => within(c, p)).length, b = mine.filter((p) => within(atRow, p)).length;
      say(`538ne, ${c.name}: ${mine.length} triangle corners of the drawn crate; within the box where it stands now ${a} (${((100 * a) / mine.length).toFixed(1)}%); within the same box at the layout's row before Ruling 538oe ${b} (${((100 * b) / mine.length).toFixed(1)}%)`);
      expect(mine.length).toBeGreaterThan(500);
      expect(a / mine.length).toBeGreaterThan(0.9);
    }
  });
});

describe('Ruling 538ne item 4: the walking gaps between the camp\'s props, by code, before and after', () => {
  it('every pair of the tent, the map table, the crates and the cans: the gap between their boxes in plan, as the walker met them before and as he meets them now', () => {
    const now = (buildLayoutColliders() as BoxCollider[]).filter((c) => c.areaId === '1' && c.kind === 'prop' && c.drawnYaw);
    expect(now.length).toBe(7);
    const rows = (layout as any).areas.find((a: any) => a.id === '1').solids as { name: string; centre: number[] }[];
    // Before (the tree Ruling 538ne's candidate stood on, b1eb21d3): every box at its layout row of then, turned the old way; the cans walk-over.
    const before = now.map((c) => { const row = CRATE_ROWS_BEFORE_538OE.find(([n]) => n === c.name)?.[2] ?? rows.find((x) => x.name === c.name)!.centre; return { ...c, drawnYaw: false, centre: [row[0], row[1], row[2]] } as BoxCollider; });
    const short = (n: string): string => n.replace(/ \(holds.*$/, '').replace(/, stack of 3 right of the tent/, ' (stack of 3)');
    const body = 2 * RADIUS;
    const list: { pair: string; was: number; is: number; cans: boolean }[] = [];
    for (let i = 0; i < now.length; i++) for (let j = i + 1; j < now.length; j++) {
      list.push({ pair: `${short(now[i].name)} and ${short(now[j].name)}`, was: gapBetween(before[i], before[j]), is: gapBetween(now[i], now[j]), cans: /cans/.test(now[i].name) || /cans/.test(now[j].name) });
    }
    expect(list.length).toBe(21);
    for (const g of list.filter((x) => Math.min(x.was, x.is) < 2.0).sort((a, b) => a.is - b.is)) {
      say(`538ne, gap, ${g.pair}: before ${f3(g.was)} m${g.cans ? ' (the cans were walk-over: no gap to pass then)' : ''}, after ${f3(g.is)} m${g.is < body ? ' (narrower than his body of 0.400 m; the walks into it are in the next test)' : ''}`);
    }
    const solidBefore = list.filter((x) => !x.cans);
    const least = (set: { was: number; is: number }[], key: 'was' | 'is', open: boolean): number => Math.min(...set.map((x) => x[key]).filter((v) => (open ? v >= body : true)));
    say(`538ne, the narrowest gap between two of these boxes: before ${f3(least(solidBefore, 'was', false))} m (the cans not counted, walk-over then), after ${f3(least(list, 'is', false))} m; `
      + `the narrowest a body of ${f3(body)} m can walk through: before ${f3(least(solidBefore, 'was', true))} m, after ${f3(least(list, 'is', true))} m`);
    for (const g of list) { expect(Number.isFinite(g.was)).toBe(true); expect(Number.isFinite(g.is)).toBe(true); }
    // The gaps narrower than his body now: the tent's two neighbours (closed corners before) and the cans beside the stack.
    expect(list.filter((x) => x.is > 0 && x.is < body).sort((a, b) => a.is - b.is).map((x) => x.pair)).toEqual([
      'Canvas ridge tent and Closed crates (stack of 3)', 'Canvas ridge tent and Closed crate left of the tent', 'Closed crates (stack of 3) and Metal cans (2)']);
  });

  it('a walk into each gap narrower than his body, both ways, on desktop keys: through or held, and how near his middle comes to each box', () => {
    const all = buildLayoutColliders() as BoxCollider[];
    const box = (name: string): BoxCollider => all.find((c) => c.name === name)!;
    const gaps: { a: string; b: string; one: [number, number]; other: [number, number] }[] = [
      { a: 'Canvas ridge tent', b: 'Closed crates, stack of 3 right of the tent', one: [19.75, 52.35], other: [19.35, 51.2] },
      { a: 'Canvas ridge tent', b: 'Closed crate left of the tent', one: [19.8, 53.5], other: [18.4, 54.0] },
      { a: 'Closed crates, stack of 3 right of the tent', b: 'Metal cans (2)', one: [20.45, 52.0], other: [CANS[0], CANS[1] - 1.0] },
    ];
    for (const g of gaps) {
      for (const [from, to] of [[g.one, g.other], [g.other, g.one]]) {
        const d = desktop(from[0], from[1]);
        expect(resolveHorizontalCollision(from[0], d.w.y, from[1], RADIUS, EYE, d.colliders).collidedWith, `the start [${from.join(', ')}] is free`).toEqual([]);
        expect(resolveHorizontalCollision(to[0], d.w.y, to[1], RADIUS, EYE, d.colliders).collidedWith, `the end [${to.join(', ')}] is free`).toEqual([]);
        d.aim(to); d.down('ShiftLeft'); d.down('KeyW');
        let frames = 0, nearA = Infinity, nearB = Infinity;
        for (; frames < 400 && d.dist(to) > 0.3; frames++) {
          d.aim(to); d.frame();
          nearA = Math.min(nearA, awayFrom(box(g.a), d.w.x, d.w.z));
          nearB = Math.min(nearB, awayFrom(box(g.b), d.w.x, d.w.z));
        }
        d.up('KeyW'); d.up('ShiftLeft');
        const through = d.dist(to) <= 0.3;
        say(`538ne, walk into the gap of ${f3(gapBetween(box(g.a), box(g.b)))} m between ${g.a} and ${g.b}: from ${at2({ x: from[0], z: from[1] })} W + Shift, the mouse on ${at2({ x: to[0], z: to[1] })}: ${through ? `through after ${frames} frames` : `held at ${at2(d.w)} against ${d.touching().join(' and ') || 'nothing'}`}; his middle no nearer ${g.a} than ${f3(nearA)} m, no nearer ${g.b} than ${f3(nearB)} m`);
        expect(nearA, 'his middle is never inside the first box').toBeGreaterThan(0);
        expect(nearB, 'his middle is never inside the second box').toBeGreaterThan(0);
      }
    }
  });
});
