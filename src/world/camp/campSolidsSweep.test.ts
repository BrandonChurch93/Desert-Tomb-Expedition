// Sweeps of the walker against the dig camp's solids, and a search for places he cannot leave by walking.
// Lead's order of Dec 22, 2026, 7:17 PM, item 5: "(c) Sweeps of the walker against the crate, the tent, the map
// table and the canyon wall, walking and running: deepest penetration in metres for each." and "(e) Stuck-spot
// check: any place the walker cannot leave by walking; give coordinates, or say 0 found and how many spots were
// probed."
// Everything is driven through the production listeners of `bindDesktopControls` (W, Shift and the mouse), wired as
// src/main.ts and the engine wire them: the keys held become the live step's input. Run in node: no page, no headset
// and no emulator. Nothing here is a headset's number.
// Two depths are measured at every tick of every sweep:
//   box:   how far his body's round (0.2 m from his middle) reaches into the box the live step stops him at
//          (src/scenes/colliders.ts, turned as the step turns it). 0 or less is clear.
//   drawn: how far the drawn model's own triangles reach into that round, in plan, over the heights the step looks
//          at (0.15 m above the floor to his eyes). The model is the shipped .glb, read by code. 0.2 m is a drawn
//          face at or past his middle.
// A start "placed" is the test's own: the walker is set on free sand at the head of each line, then only keys move him.
// Lead's order of Dec 22, 2026, 9:55 PM, item 4: "Finish the strafing and backward sweeps and the canyon inner
// walls." The same lines are walked again sideways (A, and D) and backward (S), the look turned so that the key
// carries him along the line; and the straight canyon's two walls are swept from its middle line, bend to court.
// Ruling 538rt (same mail): "the six tent guy ropes that are drawn up to 0.80 m beyond the tent's solid box stay
// walk-through. No change to world/layout.json and no new solids." They are drawn by pipeline/camp/build_canvas_tent.py,
// lines 167 to 180 (the rope at line 177, its stake at lines 178 to 180); the tent's drawn depth below is theirs.
// Lead's order of Dec 22, 2026, 10:25 PM: "Add strafe and backward sweeps to the forward ones in all three modes,
// and either prove the 0.12 m2 shut-in gap cannot be entered or close it; say which, with the measured figure."
// The three modes here: desktop keys (above); a headset's two controllers; a headset's tracked hands. The two headset
// modes are driven through `stepSessionFrame` (src/walk/session-input.ts), the session's own frame step: the head, two
// hands, the other hand's stick (pressed for a run), or both arms moved as a tracked hand walks (swung against each
// other: forward; both swept back together: backward; both swept to a side together: sideways). Still node: session
// frames made by this file, no page, no emulator, no headset.
// The shut-in place is not closed (world/ changes only by addendum); it is shown that no walk enters it.
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { bindDesktopControls } from '../../ui/desktop-controls';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from '../../walk/session-input';
import { campSandWorld, keepOnCampSand, CAMP_SAND_HALF_ALONG_M, CAMP_SAND_HALF_OUT_M } from './campSandEdge';

const live = liveNumbers(config);
const session = sessionNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const FLOOR = -1.2;
const START: [number, number] = [25.556, 55.011];
const MOUTH: [number, number] = [4.589, 28.553];
const BEND: [number, number] = [0.0, 22.0];
const f3 = (v: number): string => v.toFixed(3);
const f6 = (v: number): string => v.toFixed(6);
const at2 = (x: number, z: number): string => `[${f3(x)}, ${f3(z)}]`;
const lines: string[] = [];
const say = (line: string): void => { lines.push(line); console.log(`CAMPSWEEP ${line}`); };

const ALL = buildLayoutColliders() as BoxCollider[];
const STOPS = ALL.filter((c) => c.active && !c.stepOver && (c.category === 'wall' || c.category === 'obstacle'));

/** How far a round of RADIUS at [x, z] reaches into a box (respecting rounded / cornerRadius) in plan (0 or less: clear of it). The step's own turn of the box. */
function reachInto(c: BoxCollider, x: number, z: number): number {
  const turn = c.drawnYaw ? -c.turnYRad : c.turnYRad;
  const dx = x - c.centre[0], dz = z - c.centre[2];
  const cos = Math.cos(-turn), sin = Math.sin(-turn);
  const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
  const hx = c.size[0] / 2, hz = c.size[2] / 2;
  const cr = c.rounded ? Math.min(hx, hz) : Math.max(0, Math.min(c.cornerRadius ?? 0, hx, hz));
  const ix = hx - cr, iz = hz - cr;
  const ex = lx - Math.max(-ix, Math.min(ix, lx)), ez = lz - Math.max(-iz, Math.min(iz, lz));
  const d = Math.hypot(ex, ez);
  if (d > 0) return RADIUS + cr - d;
  return RADIUS + cr + Math.min(ix - Math.abs(lx), iz - Math.abs(lz)); // his middle is inside the core
}
/** The boxes that stand in the walker's heights at a floor of `y`. */
const inHisHeights = (c: BoxCollider, y: number): boolean => !(c.centre[1] + c.size[1] / 2 < y + 0.15 || c.centre[1] - c.size[1] / 2 > y + EYE);
/** The deepest reach into any stopping box at a place, and the box. */
function deepestBox(x: number, z: number, among: readonly BoxCollider[] = STOPS): { reach: number; name: string } {
  const y = floorHeightAt(x, z);
  let reach = -Infinity, name = '';
  for (const c of among) { if (!inHisHeights(c, y)) continue; const r = reachInto(c, x, z); if (r > reach) { reach = r; name = c.name; } }
  return { reach, name };
}
/** A place a walker can stand: on the camp's level sand (or behind the cliff line) and in no stopping box. */
function free(x: number, z: number): boolean {
  const k = keepOnCampSand(x, z);
  if (Math.hypot(k[0] - x, k[1] - z) > 1e-9) return false;
  return resolveHorizontalCollision(x, floorHeightAt(x, z), z, RADIUS, EYE, ALL).collidedWith.length === 0;
}

/** A shipped model's triangles, in the world (the camp's models carry world coordinates: one node, no turn). */
function triangles(file: string): number[][][] {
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
    if (node.rotation || node.matrix) throw new Error(`${file}: a node is turned; this reader takes translation and scale only`);
    const t = node.translation ?? [0, 0, 0], sc = node.scale ?? [1, 1, 1];
    for (const p of j.meshes[node.mesh].primitives) {
      const pos = read(p.attributes.POSITION).map((v) => v.map((c, i) => t[i] + sc[i] * c));
      const idx = p.indices === undefined ? pos.map((_, k) => k) : read(p.indices).map((v) => v[0]);
      for (let k = 0; k + 2 < idx.length; k += 3) out.push([pos[idx[k]], pos[idx[k + 1]], pos[idx[k + 2]]]);
    }
  }
  return out;
}
interface Poly { pts: [number, number][]; minX: number; maxX: number; minZ: number; maxZ: number; area: number; yLo: number; yHi: number }
/** The part of each triangle within a band of heights, seen in plan. */
function inBandInPlan(tris: number[][][], yLo: number, yHi: number): Poly[] {
  const cut = (poly: number[][], keep: (p: number[]) => number): number[][] => {
    const out: number[][] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], da = keep(a), db = keep(b);
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
    }
    return out;
  };
  const polys: Poly[] = [];
  for (const tri of tris) {
    let poly = cut(tri, (p) => p[1] - yLo);
    if (poly.length) poly = cut(poly, (p) => yHi - p[1]);
    if (poly.length < 2) continue;
    const pts = poly.map((p) => [p[0], p[2]] as [number, number]);
    let area = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
    polys.push({
      pts, area: Math.abs(area) / 2,
      minX: Math.min(...pts.map((p) => p[0])), maxX: Math.max(...pts.map((p) => p[0])),
      minZ: Math.min(...pts.map((p) => p[1])), maxZ: Math.max(...pts.map((p) => p[1])),
      yLo: Math.min(...tri.map((p) => p[1])), yHi: Math.max(...tri.map((p) => p[1])),
    });
  }
  return polys;
}
/** The distance in plan from a place to a piece (0 inside it). */
function distTo(poly: Poly, x: number, z: number): number {
  let best = Infinity, sign = 0, inside = poly.area > 1e-10;
  const n = poly.pts.length;
  for (let i = 0; i < n; i++) {
    const a = poly.pts[i], b = poly.pts[(i + 1) % n];
    const abx = b[0] - a[0], abz = b[1] - a[1], apx = x - a[0], apz = z - a[1];
    const cross = abx * apz - abz * apx;
    if (Math.abs(cross) > 1e-14) { const s = Math.sign(cross); if (sign === 0) sign = s; else if (s !== sign) inside = false; }
    const len2 = abx * abx + abz * abz;
    const t = len2 > 0 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / len2)) : 0;
    best = Math.min(best, Math.hypot(apx - abx * t, apz - abz * t));
  }
  return inside ? 0 : best;
}
/** How far the drawn pieces reach into his round at a place (negative: none within reach; -Infinity: none within 0.5 m). */
function drawnReach(polys: readonly Poly[], x: number, z: number): { reach: number; yLo: number; yHi: number } {
  let near = Infinity, yLo = 0, yHi = 0;
  const m = 0.5;
  for (const p of polys) {
    if (x < p.minX - m || x > p.maxX + m || z < p.minZ - m || z > p.maxZ + m) continue;
    const d = distTo(p, x, z);
    if (d < near) { near = d; yLo = p.yLo; yHi = p.yHi; }
  }
  return { reach: near === Infinity ? -Infinity : RADIUS - near, yLo, yHi };
}

/** A desktop: the production listeners on fakes, a walker, the layout's solids (as campCornersAndDrop.test.ts). */
function desktop() {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  sim.state.areaId = '1';
  const colliders = buildLayoutColliders() as BoxCollider[];
  const doc = { pointerLockElement: null as EventTarget | null };
  const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: () => {} });
  doc.pointerLockElement = canvas;
  const win = new EventTarget();
  const held = new Set<string>();
  let yawDelta = 0;
  bindDesktopControls(canvas as unknown as HTMLCanvasElement, win as unknown as Window, held, {
    dismissNote: () => {}, use: () => {}, drop: () => {},
    look: (dx) => { yawDelta -= dx * 0.0025; }, // as src/main.ts turns a mouse move into the look
  });
  const fire = (name: string, data: object) => win.dispatchEvent(Object.assign(new Event(name), data));
  const d = {
    sim, w, colliders,
    /** The test's own: the walker set on a place, all keys up. */
    place: (x: number, z: number) => {
      for (const code of [...held]) fire('keyup', { code });
      const y = floorHeightAt(x, z);
      Object.assign(w, { x, y, z, eyeY: y + EYE, pitch: 0 });
      yawDelta = 0;
    },
    down: (code: string) => fire('keydown', { code, repeat: false }),
    up: (code: string) => fire('keyup', { code }),
    /** The mouse moved so that the look is along a heading (0 looks to -z, as the live step has it). */
    lookAlong: (yaw: number) => {
      let turn = yaw - (w.yaw + yawDelta);
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      fire('mousemove', { movementX: -turn / 0.0025, movementY: 0 });
    },
    aim: (p: [number, number]) => d.lookAlong(Math.atan2(-(p[0] - w.x), -(p[1] - w.z))),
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
  };
  return d;
}
/** What a sweep asks of a walker's driver: the desktop's own, or a headset's session frames answering to the same key names. */
interface Desk {
  w: ReturnType<typeof desktop>['w'];
  place(x: number, z: number): void;
  down(code: string): unknown;
  up(code: string): unknown;
  lookAlong(yaw: number): void;
  aim(p: [number, number]): void;
  frame(): number;
}
type MoveKey = 'KeyW' | 'KeyS' | 'KeyA' | 'KeyD';
type Mode = 'desktop' | 'controllers' | 'hands';
type Headset = Exclude<Mode, 'desktop'>;

/** The other (left) hand's stick for each key name: away is -y, as WebXR gives it. */
const STICK: Record<MoveKey, readonly [number, number]> = { KeyW: [0, -1], KeyS: [0, 1], KeyD: [1, 0], KeyA: [-1, 0] };
/**
 * A tracked hand's moves, metres a tick (60 ticks a second) and ticks. Each is what a person's arms can do.
 * Forward: both arms swung against each other, 0.022 m a tick (1.32 m/s), 24 ticks each way; brisk (a run): 0.040 m
 * a tick (2.4 m/s), 16 ticks each way. Backward: both hands swept back 0.36 m in 18 ticks (1.2 m/s), then brought
 * forward again together. Sideways: both hands swept 0.36 m to the side in 18 ticks, then brought back one hand at
 * a time (two hands brought back together would be a sweep the other way).
 */
const ARMS = { walkStepM: 0.022, walkHalf: 24, runStepM: 0.04, runHalf: 16, sweepStepM: 0.02, sweepTicks: 18 };
/** A wave between -1 and 1, 0 and rising at tick 0, `half` ticks from one end to the other. */
const wave = (n: number, half: number): number => {
  const p = (((n + half / 2) % (2 * half)) + 2 * half) % (2 * half);
  return p < half ? -1 + (2 * p) / half : 3 - (2 * p) / half;
};

/**
 * A headset's wearer in one session, by session frames alone (as campLampHandPress.test.ts makes them): the head
 * turned along the look, and either two controllers (the left stick walks him, pressed for a run) or two tracked
 * hands moved as ARMS has them. It answers to the desktop's key names so that one sweep serves all three modes.
 */
function headset(mode: Headset): Desk {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  sim.state.areaId = '1';
  const colliders = buildLayoutColliders() as BoxCollider[];
  const rig = newSessionRigState();
  const held = new Set<string>();
  let headYaw = 0;
  let n = 0; // frames since a move key went down
  /** The two hands in the head's own frame: [to his right, ahead], metres from where they hang. */
  const arms = (): { left: [number, number]; right: [number, number] } => {
    const key = (['KeyW', 'KeyS', 'KeyD', 'KeyA'] as MoveKey[]).find((k) => held.has(k));
    if (mode !== 'hands' || !key || n === 0) return { left: [0, 0], right: [0, 0] };
    if (key === 'KeyW') {
      const run = held.has('ShiftLeft');
      const half = run ? ARMS.runHalf : ARMS.walkHalf, amp = ((run ? ARMS.runStepM : ARMS.walkStepM) * half) / 2;
      const f = wave(n, half) * amp;
      return { left: [0, f], right: [0, -f] };
    }
    const T = ARMS.sweepTicks, far = ARMS.sweepStepM * T;
    if (key === 'KeyS') {
      const k = n % (2 * T);
      const f = -ARMS.sweepStepM * (k <= T ? k : 2 * T - k);
      return { left: [0, f], right: [0, f] };
    }
    const k = n % (3 * T), sign = key === 'KeyD' ? 1 : -1;
    const first = k <= T ? ARMS.sweepStepM * k : k <= 2 * T ? far - ARMS.sweepStepM * (k - T) : 0;
    const second = k <= 2 * T ? Math.min(far, ARMS.sweepStepM * k) : far - ARMS.sweepStepM * (k - 2 * T);
    // The hand on the side he goes to comes back last.
    return key === 'KeyD' ? { left: [sign * first, 0], right: [sign * second, 0] } : { left: [sign * second, 0], right: [sign * first, 0] };
  };
  const sample = (): SessionSample => {
    const a = arms();
    const c = Math.cos(headYaw), s = Math.sin(headYaw);
    const hand = (side: 'left' | 'right'): SessionHandSample => {
      const right = (side === 'left' ? -0.25 : 0.25) + a[side][0], ahead = 0.1 + a[side][1];
      const key = (['KeyW', 'KeyS', 'KeyD', 'KeyA'] as MoveKey[]).find((k) => held.has(k));
      return {
        kind: mode === 'hands' ? 'hand' : 'controller',
        position: [right * c - ahead * s, 1.0, -right * s - ahead * c], quaternion: [0, 0, 0, 1],
        squeeze: 0, pinch: 0,
        stick: mode === 'controllers' && side === 'left' && key ? STICK[key] : [0, 0],
        stickPressed: mode === 'controllers' && side === 'left' && held.has('ShiftLeft'),
      };
    };
    return { head: { position: [0, 1.6, 0], quaternion: [0, Math.sin(headYaw / 2), 0, Math.cos(headYaw / 2)] }, left: hand('left'), right: hand('right') };
  };
  const step = (): void => { stepSessionFrame(sim, colliders, live, session, rig, sample(), 1); };
  step(); // the session opens looking where the walker looked
  const d: Desk = {
    w,
    /** The test's own: the walker set on a place, the stick let go and the hands hanging (12 frames: a swing's hold has run out). */
    place: (x: number, z: number) => {
      held.clear();
      n = 0;
      for (let i = 0; i < 12; i++) step();
      const y = floorHeightAt(x, z);
      Object.assign(w, { x, y, z, eyeY: y + EYE });
    },
    down: (code: string) => { held.add(code); },
    up: (code: string) => { held.delete(code); if (code !== 'ShiftLeft') n = 0; },
    /** The head turned so that the look is along a heading. */
    lookAlong: (yaw: number) => { headYaw = yaw - rig.rigYaw; },
    aim: (p: [number, number]) => d.lookAlong(Math.atan2(-(p[0] - w.x), -(p[1] - w.z))),
    frame: (): number => {
      if ((['KeyW', 'KeyS', 'KeyD', 'KeyA'] as MoveKey[]).some((k) => held.has(k))) n++;
      const bx = w.x, bz = w.z;
      step();
      return Math.hypot(w.x - bx, w.z - bz);
    },
  };
  return d;
}
const DRIVER: Record<Mode, () => Desk> = { desktop, controllers: () => headset('controllers'), hands: () => headset('hands') };
/** A tracked hand has no run sideways or backward (src/walk/session-input.ts: `handRun = forwardWalk && ...`). */
const hasRun = (mode: Mode, key: MoveKey): boolean => mode !== 'hands' || key === 'KeyW';
/** The turn of the look from the line he is to move along, for each key: S carries him backward, D to his right, A to his left. */
const LOOK_OFF: Record<MoveKey, number> = { KeyW: 0, KeyS: Math.PI, KeyD: Math.PI / 2, KeyA: -Math.PI / 2 };
const OPEN: [number, number] = [22.5, 49.5]; // open sand south of the crate stack; the way to the canyon mouth is clear from here
/**
 * A key held on open sand for 1.5 s, the look turned for it: the way he went against the line asked, and his speed over the last half second.
 * A tracked hand's sweep backward or sideways moves him in bursts: there the speed is the mean over 9 s (540 ticks: whole cycles of both), after 108 ticks.
 */
function keyOnOpenSand(key: MoveKey, run: boolean, mode: Mode = 'desktop'): { off: number; speed: number } {
  if (mode === 'hands' && key !== 'KeyW') {
    const d = DRIVER[mode]();
    const heading = Math.atan2(-(MOUTH[0] - OPEN[0]), -(MOUTH[1] - OPEN[1]));
    d.place(OPEN[0], OPEN[1]);
    d.lookAlong(heading + LOOK_OFF[key]);
    d.down(key);
    let far = 0;
    for (let i = 0; i < 648; i++) { const m = d.frame(); if (i >= 108) far += m; }
    d.up(key);
    const went = Math.atan2(-(d.w.x - OPEN[0]), -(d.w.z - OPEN[1]));
    return { off: Math.atan2(Math.sin(went - heading), Math.cos(went - heading)), speed: far / 9 };
  }
  const d = DRIVER[mode]();
  const heading = Math.atan2(-(MOUTH[0] - OPEN[0]), -(MOUTH[1] - OPEN[1]));
  d.place(OPEN[0], OPEN[1]);
  d.lookAlong(heading + LOOK_OFF[key]);
  if (run) d.down('ShiftLeft');
  d.down(key);
  let last = 0;
  for (let i = 0; i < 1.5 * HZ; i++) { const m = d.frame(); if (i >= HZ) last += m; }
  d.up(key);
  if (run) d.up('ShiftLeft');
  const went = Math.atan2(-(d.w.x - OPEN[0]), -(d.w.z - OPEN[1]));
  const off = Math.atan2(Math.sin(went - heading), Math.cos(went - heading));
  return { off, speed: last / 0.5 };
}
const speedsOf = (mode: Mode): Record<MoveKey, { walk: number; run: number }> => ({
  KeyW: { walk: keyOnOpenSand('KeyW', false, mode).speed, run: keyOnOpenSand('KeyW', true, mode).speed },
  KeyS: { walk: keyOnOpenSand('KeyS', false, mode).speed, run: keyOnOpenSand('KeyS', hasRun(mode, 'KeyS'), mode).speed },
  KeyA: { walk: keyOnOpenSand('KeyA', false, mode).speed, run: keyOnOpenSand('KeyA', hasRun(mode, 'KeyA'), mode).speed },
  KeyD: { walk: keyOnOpenSand('KeyD', false, mode).speed, run: keyOnOpenSand('KeyD', hasRun(mode, 'KeyD'), mode).speed },
});
const SPEED: Record<Mode, Record<MoveKey, { walk: number; run: number }>> = { desktop: speedsOf('desktop'), controllers: speedsOf('controllers'), hands: speedsOf('hands') };
const KEY_SPEED = SPEED.desktop;
/** The ticks a key needs to carry him `metres` at its own measured speed. */
const ticksFor = (key: MoveKey, run: boolean, metres: number, mode: Mode = 'desktop'): number => Math.ceil((metres / Math.max(0.1, run ? SPEED[mode][key].run : SPEED[mode][key].walk)) * HZ);

/**
 * Whether he can walk away from where he stands: W held along each of 16 headings, 2 s each; away is 1 m from the
 * spot. A place W does not free is tried again with S, A and D, 16 looks each.
 */
function canLeave(d: Desk, x: number, z: number): { left: boolean; best: number } {
  let best = 0;
  for (const key of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) {
    for (let k = 0; k < 16; k++) {
      d.place(x, z);
      d.lookAlong((k * Math.PI) / 8);
      d.down(key);
      for (let i = 0; i < 2 * HZ; i++) {
        d.frame();
        const far = Math.hypot(d.w.x - x, d.w.z - z);
        if (far > best) best = far;
        if (far >= 1.0) { d.up(key); return { left: true, best }; }
      }
      d.up(key);
    }
  }
  return { left: false, best };
}

interface Worst { key?: MoveKey; reach: number; at: [number, number]; from: [number, number]; yaw: number; yawDeg: number; run: boolean; ticks: number; keepOn?: [number, number]; end?: [number, number]; box: string; tick: number; yLo?: number; yHi?: number }
interface Tally { sweeps: number; ticks: number; skipped: number; heldAtEnd: number; box: Worst; drawn: Worst; ends: [number, number][]; cases: { from: [number, number]; yaw: number; run: boolean; reach: number; drawn: number }[] }
const newTally = (): Tally => ({ sweeps: 0, ticks: 0, skipped: 0, heldAtEnd: 0, ends: [], cases: [],
  box: { reach: -Infinity, at: [0, 0], from: [0, 0], yaw: 0, yawDeg: 0, run: false, ticks: 0, box: '', tick: 0 }, drawn: { reach: -Infinity, at: [0, 0], from: [0, 0], yaw: 0, yawDeg: 0, run: false, ticks: 0, box: '', tick: 0 } });

/**
 * One sweep: from a free place, W (and Shift on a run) held along one heading for `ticks` ticks. With `keepOn` the
 * mouse is kept on a point instead, as a person who walks at a thing does.
 */
function sweep(d: Desk, t: Tally, among: readonly BoxCollider[], polys: readonly Poly[], from: [number, number], yaw: number, run: boolean, ticks: number, keepOn?: [number, number], key: MoveKey = 'KeyW'): void {
  if (!free(from[0], from[1])) { t.skipped++; return; }
  d.place(from[0], from[1]);
  if (keepOn) d.aim(keepOn); else d.lookAlong(yaw + LOOK_OFF[key]);
  if (run) d.down('ShiftLeft');
  d.down(key);
  let worstBox = -Infinity, worstDrawn = -Infinity, moved = 0, setBox = false, setDrawn = false;
  const line = { key, from, yaw, yawDeg: (yaw * 180) / Math.PI, run, ticks, keepOn };
  for (let i = 0; i < ticks; i++) {
    if (keepOn) d.aim(keepOn);
    moved = d.frame();
    t.ticks++;
    const b = deepestBox(d.w.x, d.w.z, among);
    if (b.reach > worstBox) worstBox = b.reach;
    if (b.reach > t.box.reach) { t.box = { ...line, reach: b.reach, at: [d.w.x, d.w.z], box: b.name, tick: i + 1 }; setBox = true; }
    if (b.reach > -0.6) { // near the solid: the drawn model is measured too
      const g = drawnReach(polys, d.w.x, d.w.z);
      if (g.reach > worstDrawn) worstDrawn = g.reach;
      if (g.reach > t.drawn.reach) { t.drawn = { ...line, reach: g.reach, at: [d.w.x, d.w.z], box: b.name, tick: i + 1, yLo: g.yLo, yHi: g.yHi }; setDrawn = true; }
    }
  }
  d.up(key);
  if (run) d.up('ShiftLeft');
  t.sweeps++;
  if (setBox) t.box.end = [d.w.x, d.w.z];
  if (setDrawn) t.drawn.end = [d.w.x, d.w.z];
  if (moved < 1e-6) t.heldAtEnd++;
  t.ends.push([d.w.x, d.w.z]);
  t.cases.push({ from, yaw, run, reach: worstBox, drawn: worstDrawn });
}

/** The four corners of a box in plan, as the step turns it. */
function cornersOf(c: BoxCollider): [number, number][] {
  const turn = c.drawnYaw ? -c.turnYRad : c.turnYRad;
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([sx, sz]) => {
    const lx = (sx * c.size[0]) / 2, lz = (sz * c.size[2]) / 2;
    return [c.centre[0] + lx * Math.cos(turn) - lz * Math.sin(turn), c.centre[2] + lx * Math.sin(turn) + lz * Math.cos(turn)] as [number, number];
  });
}

const box = (name: string): BoxCollider => { const c = ALL.find((x) => x.areaId === '1' && x.name === name); if (!c) throw new Error(`no camp solid named ${name}`); return c; };
const PROPS: { key: string; names: string[]; glb: string }[] = [
  { key: 'the open tool crate', names: ['Open crate lined with straw (holds the torch, the pry bar and the sun disc)'], glb: 'camp_open_crate.glb' },
  { key: 'the closed crates (the stack of three, the one left of the tent, the one at the right edge)', names: ['Closed crates, stack of 3 right of the tent', 'Closed crate left of the tent', 'Closed crate at the right edge'], glb: 'camp_closed_crates.glb' },
  { key: 'the tent', names: ['Canvas ridge tent'], glb: 'camp_canvas_tent.glb' },
  { key: 'the map table', names: ['Folding trestle map table'], glb: 'camp_map_table.glb' },
];
/** For each solid: W walking and running (`walk`, `run`), A and D (`sideWalk`, `sideRun`), S (`backWalk`, `backRun`). */
interface Paces { walk: Tally; run: Tally; sideWalk: Tally; sideRun: Tally; backWalk: Tally; backRun: Tally }
const newPaces = (): Paces => ({ walk: newTally(), run: newTally(), sideWalk: newTally(), sideRun: newTally(), backWalk: newTally(), backRun: newTally() });
const PACES: [keyof Paces, string][] = [['walk', 'walking'], ['run', 'running'], ['sideWalk', 'sideways (A and D), walking'], ['sideRun', 'sideways (A and D), Shift held'], ['backWalk', 'backward (S), walking'], ['backRun', 'backward (S), Shift held']];
/** The same six in a headset, by what moves him. A tracked hand has no run sideways or backward: those two are not made. */
const HEADSET_PACES: Record<Headset, [keyof Paces, string][]> = {
  controllers: [['walk', 'forward, the stick pushed away'], ['run', 'forward, the stick pushed away and pressed'], ['sideWalk', 'sideways, the stick to the left and to the right'], ['sideRun', 'sideways, the stick to the left and to the right, pressed'], ['backWalk', 'backward, the stick pulled back'], ['backRun', 'backward, the stick pulled back, pressed']],
  hands: [['walk', 'forward, both arms swung'], ['run', 'forward, both arms swung briskly (a run)'], ['sideWalk', 'sideways, both hands swept to the left and to the right'], ['backWalk', 'backward, both hands swept back']],
};
const pacesOf = (mode: Mode): [keyof Paces, string][] => (mode === 'desktop' ? PACES : HEADSET_PACES[mode]);
const MODE_WORDS: Record<Mode, string> = { desktop: 'desktop keys', controllers: 'two controllers', hands: 'tracked hands' };
const results: Record<string, Paces> = {};
const resultMode: Record<string, Mode> = {};
const keep = (mode: Mode, key: string, out: Paces): string => { const k = mode === 'desktop' ? key : `${MODE_WORDS[mode]} | ${key}`; results[k] = out; resultMode[k] = mode; return k; };
const reportAll = (key: string, out: Paces, mode: Mode = 'desktop'): void => { for (const [k, words] of pacesOf(mode)) report(key, words, out[k], mode); };
const boundAll = (out: Paces, atLeast: number, mode: Mode = 'desktop'): void => {
  for (const [k, words] of pacesOf(mode)) {
    expect(out[k].sweeps, `${words}: sweeps made`).toBeGreaterThan(atLeast);
    expect(out[k].box.reach, `${words}: his round is in no box by more than the step's own 0.1 mm`).toBeLessThanOrEqual(1e-4);
  }
};
const MOVE_WORDS: Record<MoveKey, string> = { KeyW: 'forward', KeyS: 'backward', KeyA: 'to his left', KeyD: 'to his right' };
const report = (key: string, pace: string, t: Tally, mode: Mode = 'desktop'): void => {
  say(`${key}, ${pace}: ${t.sweeps} sweeps, ${t.ticks} ticks, ${t.skipped} starts not on free sand and left out; ${mode === 'hands' ? 'not moving' : 'held against it'} at the last tick in ${t.heldAtEnd}`);
  say(`${key}, ${pace}: deepest into a BOX ${f6(Math.max(0, t.box.reach))} m (raw ${t.box.reach.toExponential(3)}) into "${t.box.box}" at ${at2(...t.box.at)}, tick ${t.box.tick} of the line from ${at2(...t.box.from)} heading ${t.box.yawDeg.toFixed(1)} deg${t.box.key && t.box.key !== 'KeyW' ? (mode === 'desktop' ? `, key ${t.box.key.slice(3)}` : `, ${MOVE_WORDS[t.box.key]}`) : ''}`);
  say(`${key}, ${pace}: deepest of the DRAWN model into his round ${t.drawn.reach === -Infinity ? 'none within 0.5 m' : t.drawn.reach < 0 ? `0.000 m (it comes no nearer than ${f3(RADIUS - t.drawn.reach)} m to his middle)` : `${f3(t.drawn.reach)} m`} at ${at2(...t.drawn.at)}, tick ${t.drawn.tick} of the line from ${at2(...t.drawn.from)} heading ${t.drawn.yawDeg.toFixed(1)} deg; the drawn piece nearest there spans heights ${f3(t.drawn.yLo ?? 0)} to ${f3(t.drawn.yHi ?? 0)} (floor ${f3(FLOOR)})`);
};

/**
 * The lines at a prop's boxes: from 24 places round each (every other one in a headset), forward at its middle, at
 * each corner and with the look kept on its middle, walking and running; sideways and backward from every other of
 * those places, at its middle and at each corner.
 */
function propSweeps(mode: Mode, out: Paces, targets: readonly BoxCollider[], polys: readonly Poly[]): void {
  const d = DRIVER[mode]();
  const thin = mode === 'desktop' ? 1 : 2;
  for (const c of targets) {
    const ring = Math.hypot(c.size[0], c.size[2]) / 2 + RADIUS + 1.0;
    const aims: [number, number][] = [[c.centre[0], c.centre[2]], ...cornersOf(c)];
    for (let k = 0; k < 24; k += thin) {
      const a = (k * Math.PI) / 12;
      const from: [number, number] = [c.centre[0] + ring * Math.sin(a), c.centre[2] + ring * Math.cos(a)];
      for (const run of [false, true]) {
        const t = run ? out.run : out.walk;
        const ticks = Math.ceil(((ring + 2.5) / (run ? live.runSpeedMps : live.walkSpeedMps)) * HZ);
        for (const aim of aims) sweep(d, t, STOPS, polys, from, Math.atan2(-(aim[0] - from[0]), -(aim[1] - from[1])), run, ticks);
        sweep(d, t, STOPS, polys, from, Math.atan2(-(c.centre[0] - from[0]), -(c.centre[2] - from[1])), run, ticks, [c.centre[0], c.centre[2]]);
        if (k % (2 * thin)) continue; // sideways and backward: from every other place of those, at its middle and at each corner
        for (const key of ['KeyA', 'KeyD', 'KeyS'] as MoveKey[]) {
          if (run && !hasRun(mode, key)) continue;
          const tk = key === 'KeyS' ? (run ? out.backRun : out.backWalk) : (run ? out.sideRun : out.sideWalk);
          for (const aim of aims) sweep(d, tk, STOPS, polys, from, Math.atan2(-(aim[0] - from[0]), -(aim[1] - from[1])), run, ticksFor(key, run, ring + 2.5, mode), undefined, key);
        }
      }
    }
  }
}
/** Places on the line from 4 m out on the camp's side of the gap, through the gap, to the bend, 0.5 m apart; and along the cliff face on the camp's side, 2 m out from it, 8 m to each side of the gap, 1 m apart. */
function canyonWallPlaces(): [number, number][] {
  const places: [number, number][] = [];
  const len = Math.hypot(MOUTH[0] - BEND[0], MOUTH[1] - BEND[1]);
  const ux = (MOUTH[0] - BEND[0]) / len, uz = (MOUTH[1] - BEND[1]) / len;
  for (let s = -len; s <= 4.0 + 1e-9; s += 0.5) places.push([MOUTH[0] + ux * s, MOUTH[1] + uz * s]);
  const gapAlong = alongOfMouth();
  for (let a = -8; a <= 8; a += 1) places.push(campSandWorld(gapAlong + a, -CAMP_SAND_HALF_OUT_M + 2.0));
  return places;
}
/** The straight canyon's middle line, x 0, from 0.5 m past the bend (z 21.5) to where its walls end at the court (z 10.0), 0.5 m apart. */
function innerWallPlaces(): [number, number][] {
  const places: [number, number][] = [];
  for (let z = BEND[1] - 0.5; z >= 10.0 - 1e-9; z -= 0.5) places.push([BEND[0], z]);
  return places;
}
const camRocks = (): BoxCollider[] => STOPS.filter((c) => c.kind === 'rock' && (c.areaId === '1' || c.areaId === '2'));
const cliffPolys = (): Poly[] => inBandInPlan(triangles('camp_red_rock_cliffs.glb'), FLOOR + 0.15, FLOOR + EYE);

describe('5(c): the walker swept against the camp\'s solids on desktop keys, walking and running', () => {
  for (const prop of PROPS) {
    it(`${prop.key}: lines from all round, at its middle and at each corner, and with the mouse kept on its middle`, () => {
      const targets = prop.names.map(box);
      const polys = inBandInPlan(triangles(prop.glb), FLOOR + 0.15, FLOOR + EYE);
      expect(polys.length, 'the drawn model has pieces in his heights').toBeGreaterThan(10);
      const out = newPaces();
      propSweeps('desktop', out, targets, polys);
      keep('desktop', prop.key, out);
      reportAll(prop.key, out);
      boundAll(out, 30);
    }, 600_000);
  }

  it('the canyon wall: from the sand before the gap and from the canyon\'s middle line to the bend, 24 headings from each place', () => {
    const rocks = camRocks();
    expect(rocks.length).toBeGreaterThan(6);
    const polys = cliffPolys();
    expect(polys.length).toBeGreaterThan(10);
    const out = newPaces();
    canyonSweeps('desktop', out, rocks, polys, canyonWallPlaces());
    keep('desktop', 'the canyon wall', out);
    reportAll('the canyon wall', out);
    boundAll(out, 100);
  }, 600_000);

  it('the canyon\'s inner walls: from the straight canyon\'s middle line, bend to the court\'s edge, 24 headings from each place', () => {
    const out = newPaces();
    canyonSweeps('desktop', out, camRocks(), cliffPolys(), innerWallPlaces());
    keep('desktop', 'the canyon inner walls', out);
    reportAll('the canyon inner walls', out);
    boundAll(out, 100);
  }, 600_000);
});

/**
 * From each place: forward on 24 headings (4 s walking, 2 s running); sideways and backward on 8 headings, as far
 * as forward goes in that time. In a headset: from every other place, 12 headings forward and 4 sideways and backward.
 */
function canyonSweeps(mode: Mode, out: Paces, rocks: readonly BoxCollider[], polys: readonly Poly[], all: readonly [number, number][]): void {
  const d = DRIVER[mode]();
  const thin = mode === 'desktop' ? 1 : 2;
  const places = all.filter((_, i) => i % thin === 0);
  for (const from of places) {
    for (let k = 0; k < 24; k += thin) {
      const yaw = (k * Math.PI) / 12;
      sweep(d, out.walk, rocks, polys, from, yaw, false, 4 * HZ);
      sweep(d, out.run, rocks, polys, from, yaw, true, 2 * HZ);
      if (k % 3) continue;
      for (const key of ['KeyA', 'KeyD', 'KeyS'] as MoveKey[]) {
        sweep(d, key === 'KeyS' ? out.backWalk : out.sideWalk, rocks, polys, from, yaw, false, ticksFor(key, false, 4 * live.walkSpeedMps, mode), undefined, key);
        if (hasRun(mode, key)) sweep(d, key === 'KeyS' ? out.backRun : out.sideRun, rocks, polys, from, yaw, true, ticksFor(key, true, 2 * live.runSpeedMps, mode), undefined, key);
      }
    }
  }
}

for (const mode of ['controllers', 'hands'] as Headset[]) {
  describe(`the same sweeps by a headset session's frames, ${MODE_WORDS[mode]}: forward, sideways and backward`, () => {
    it('his moves on open sand: each goes along the line asked; its speed', () => {
      for (const key of ['KeyW', 'KeyS', 'KeyA', 'KeyD'] as MoveKey[]) {
        for (const run of [false, true]) {
          if (run && !hasRun(mode, key)) continue;
          const r = keyOnOpenSand(key, run, mode);
          const how = mode === 'controllers'
            ? `the stick [${STICK[key].join(', ')}]${run ? ', pressed' : ''}`
            : key === 'KeyW' ? `both arms swung against each other at ${f3((run ? ARMS.runStepM : ARMS.walkStepM) * HZ)} m/s` : `both hands swept ${MOVE_WORDS[key]} at ${f3(ARMS.sweepStepM * HZ)} m/s, ${f3(ARMS.sweepStepM * ARMS.sweepTicks)} m a sweep`;
          say(`${MODE_WORDS[mode]}, ${MOVE_WORDS[key]}${run ? ', a run' : ''}: ${how}, on open sand from ${at2(...OPEN)}, the head turned ${((LOOK_OFF[key] * 180) / Math.PI).toFixed(0)} deg from the line: he went ${((r.off * 180) / Math.PI).toFixed(4)} deg off the line at ${f3(r.speed)} m/s${mode === 'hands' && key !== 'KeyW' ? ' (the mean over 9 s: he moves in bursts)' : ''}`);
          expect(Math.abs(r.off), `${key}: he goes along the line asked`).toBeLessThan(1e-6);
          expect(r.speed).toBeGreaterThan(0.3);
          expect(r.speed).toBeLessThanOrEqual((run ? live.runSpeedMps : live.walkSpeedMps) + 1e-6);
        }
      }
    });

    for (const prop of PROPS) {
      it(`${prop.key}: lines from all round, at its middle and at each corner, and with the head kept on its middle`, () => {
        const out = newPaces();
        propSweeps(mode, out, prop.names.map(box), inBandInPlan(triangles(prop.glb), FLOOR + 0.15, FLOOR + EYE));
        const k = keep(mode, prop.key, out);
        reportAll(k, out, mode);
        boundAll(out, 10, mode);
      }, 600_000);
    }

    it('the canyon wall: from the sand before the gap and from the canyon\'s middle line to the bend', () => {
      const out = newPaces();
      canyonSweeps(mode, out, camRocks(), cliffPolys(), canyonWallPlaces());
      const k = keep(mode, 'the canyon wall', out);
      reportAll(k, out, mode);
      boundAll(out, 30, mode);
    }, 600_000);

    it('the canyon\'s inner walls: from the straight canyon\'s middle line, bend to the court\'s edge', () => {
      const out = newPaces();
      canyonSweeps(mode, out, camRocks(), cliffPolys(), innerWallPlaces());
      const k = keep(mode, 'the canyon inner walls', out);
      reportAll(k, out, mode);
      boundAll(out, 30, mode);
    }, 600_000);
  });
}

describe('the keys the sweeps hold', () => {
  it('W carries him along his look, S against it, D to his right and A to his left; each key\'s speed walking and with Shift held', () => {
    for (const key of ['KeyW', 'KeyS', 'KeyA', 'KeyD'] as MoveKey[]) {
      for (const run of [false, true]) {
        const r = keyOnOpenSand(key, run);
        say(`key ${key.slice(3)}${run ? ' with Shift' : ''} on open sand from ${at2(...OPEN)}, the look turned ${((LOOK_OFF[key] * 180) / Math.PI).toFixed(0)} deg from the line: he went ${((r.off * 180) / Math.PI).toFixed(4)} deg off the line at ${f3(r.speed)} m/s`);
        expect(Math.abs(r.off), `${key}: he goes along the line asked`).toBeLessThan(1e-6);
        expect(r.speed).toBeGreaterThan(0.3);
      }
    }
    expect(KEY_SPEED.KeyW.walk).toBeCloseTo(live.walkSpeedMps, 6);
    expect(KEY_SPEED.KeyW.run).toBeCloseTo(live.runSpeedMps, 6);
  });
});

/** Where the canyon gap lies along the cliff, in the sand slab's own frame. */
function alongOfMouth(): number {
  // campSandWorld(along, -half) is the cliff line; the gap's middle is the point of it nearest to MOUTH.
  let best = 0, near = Infinity;
  for (let a = -CAMP_SAND_HALF_ALONG_M; a <= CAMP_SAND_HALF_ALONG_M; a += 0.01) {
    const p = campSandWorld(a, -CAMP_SAND_HALF_OUT_M);
    const dd = Math.hypot(p[0] - MOUTH[0], p[1] - MOUTH[1]);
    if (dd < near) { near = dd; best = a; }
  }
  return best;
}

/**
 * The free places joined to a place: a flood over a grid of 0.025 m, eight neighbours, up to `cap` places
 * (62 m2). Closed: the flood ran out before the cap, so the free sand round the place is shut in on every side.
 */
function pocket(x0: number, z0: number, cap = 100_000): { cells: number; closed: boolean; minX: number; maxX: number; minZ: number; maxZ: number } {
  const step = 0.025;
  const seen = new Set<number>([0]);
  const todo: [number, number][] = [[0, 0]];
  let minX = x0, maxX = x0, minZ = z0, maxZ = z0;
  while (todo.length && seen.size < cap) {
    const [i, j] = todo.pop()!;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj, key = (ni + 20000) * 40001 + (nj + 20000);
      if (seen.has(key)) continue;
      const x = x0 + ni * step, z = z0 + nj * step;
      if (!free(x, z)) continue;
      seen.add(key);
      todo.push([ni, nj]);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
  }
  return { cells: seen.size, closed: seen.size < cap, minX, maxX, minZ, maxZ };
}

/** The free places joined to a place, kept, on a grid of `step` (eight neighbours); closed: the flood ran out before `cap`. */
function pocketCells(x0: number, z0: number, step: number, cap = 60_000): { cells: [number, number][]; closed: boolean; minX: number; maxX: number; minZ: number; maxZ: number } {
  const seen = new Set<number>([0]);
  const todo: [number, number][] = [[0, 0]];
  const cells: [number, number][] = [[x0, z0]];
  let minX = x0, maxX = x0, minZ = z0, maxZ = z0;
  while (todo.length && seen.size < cap) {
    const [i, j] = todo.pop()!;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj, key = (ni + 20000) * 40001 + (nj + 20000);
      if (seen.has(key)) continue;
      const x = x0 + ni * step, z = z0 + nj * step;
      if (!free(x, z)) continue;
      seen.add(key);
      todo.push([ni, nj]);
      cells.push([x, z]);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
  }
  return { cells, closed: seen.size < cap, minX, maxX, minZ, maxZ };
}

/** What the stuck check found, for the test after it. */
const STUCK: { x: number; z: number; best: number; set: string }[] = [];
const REACHABLE: string[] = [];
const SHUT_IN: object[] = [];

describe('5(e): places the walker cannot leave by walking', () => {
  it('every free place on a grid over the camp\'s sand, the gap and the bent canyon, the straight canyon, and every place a sweep ended: W (then S, A and D) along 16 headings, away is 1 m', () => {
    const d0 = { d: desktop(), used: 0 };
    const desk = (): Desk => { if (++d0.used > 2000) { d0.d = desktop(); d0.used = 0; } return d0.d; };
    const stuck: { x: number; z: number; best: number; set: string }[] = [];
    let probed = 0, notFree = 0, least = Infinity, leastAt: [number, number] = [0, 0];
    const seen = new Set<string>();
    const probe = (x: number, z: number, set: string, mustBeFree: boolean): void => {
      const key = `${Math.round(x * 1000)},${Math.round(z * 1000)}`;
      if (seen.has(key)) return;
      seen.add(key);
      if (mustBeFree && !free(x, z)) { notFree++; return; }
      const r = canLeave(desk(), x, z);
      probed++;
      if (!r.left) { stuck.push({ x, z, best: r.best, set }); if (r.best < least) { least = r.best; leastAt = [x, z]; } }
    };
    const count = (set: string, run: () => void): void => { const p0 = probed, n0 = notFree, s0 = stuck.length; run(); say(`stuck check, ${set}: ${probed - p0} free places probed (${notFree - n0} grid points not free and left out), ${stuck.length - s0} he cannot leave`); };
    // 1. The whole slab of sand and 10 m behind the cliff line (the gap and the bent canyon), 0.25 m apart.
    count('the sand slab and 10 m behind the cliff line, 0.25 m grid', () => {
      for (let o = -CAMP_SAND_HALF_OUT_M - 10; o <= CAMP_SAND_HALF_OUT_M + 1e-9; o += 0.25) {
        for (let a = -CAMP_SAND_HALF_ALONG_M; a <= CAMP_SAND_HALF_ALONG_M + 1e-9; a += 0.25) { const p = campSandWorld(a, o); probe(p[0], p[1], 'slab grid', true); }
      }
    });
    // 2. Round the camp's props, 0.1 m apart.
    count('round the camp\'s props, x 14.0 to 27.5, z 49.0 to 56.5, 0.1 m grid', () => {
      for (let x = 14.0; x <= 27.5 + 1e-9; x += 0.1) for (let z = 49.0; z <= 56.5 + 1e-9; z += 0.1) probe(x, z, 'camp grid', true);
    });
    // 3. Within 3 m of the gap, 0.1 m apart.
    count('within 3 m of the canyon gap, 0.1 m grid', () => {
      for (let x = MOUTH[0] - 3; x <= MOUTH[0] + 3 + 1e-9; x += 0.1) for (let z = MOUTH[1] - 3; z <= MOUTH[1] + 3 + 1e-9; z += 0.1) {
        if (Math.hypot(x - MOUTH[0], z - MOUTH[1]) <= 3) probe(x, z, 'gap grid', true);
      }
    });
    // 4. The straight canyon between its two walls, 0.1 m apart.
    count('the straight canyon, x -1.6 to 1.6, z 9.5 to 22.5, 0.1 m grid', () => {
      for (let x = -1.6; x <= 1.6 + 1e-9; x += 0.1) for (let z = 9.5; z <= 22.5 + 1e-9; z += 0.1) probe(x, z, 'straight canyon grid', true);
    });
    // 5. Where each sweep of 5(c) ended: places reached by walking, many of them pressed against a solid.
    count('the places the sweeps ended, forward, sideways and backward, in all three modes (reached by keys, a stick or moved arms, not placed)', () => {
      for (const r of Object.values(results)) for (const [k] of PACES) for (const e of r[k].ends) probe(e[0], e[1], 'sweep end', false);
    });
    const made: Record<Mode, { sweeps: number; ticks: number }> = { desktop: { sweeps: 0, ticks: 0 }, controllers: { sweeps: 0, ticks: 0 }, hands: { sweeps: 0, ticks: 0 } };
    for (const [key, r] of Object.entries(results)) for (const [k] of PACES) { made[resultMode[key]].sweeps += r[k].sweeps; made[resultMode[key]].ticks += r[k].ticks; }
    const sweepsInAll = made.desktop.sweeps + made.controllers.sweeps + made.hands.sweeps;
    say(`sweeps in all: ${sweepsInAll} (forward, sideways and backward): ${(['desktop', 'controllers', 'hands'] as Mode[]).map((m) => `${MODE_WORDS[m]} ${made[m].sweeps} sweeps, ${made[m].ticks} ticks`).join('; ')}`);
    let worstReach = -Infinity, worstWhere = '';
    for (const [key, r] of Object.entries(results)) for (const [k] of PACES) if (r[k].box.reach > worstReach) { worstReach = r[k].box.reach; worstWhere = `${key}, ${k}, at ${at2(...r[k].box.at)}`; }
    say(`sweeps in all: the deepest his round came into any box ${f6(Math.max(0, worstReach))} m (${worstWhere}); bound 0.000100 m`);
    // 6. The start.
    count('the start', () => probe(START[0], START[1], 'start', true));
    say(`stuck check: ${probed} places probed in all, ${stuck.length} the walker cannot leave by walking${stuck.length ? `; the least he could move from one: ${f3(least)} m at ${at2(...leastAt)}` : ''}`);
    // Is a place he cannot leave one he can get to? The free sand joined to it, by flood: shut in on every side, or open.
    const open = pocket(START[0], START[1]);
    say(`stuck check, the flood from the start ${at2(...START)}: ${open.closed ? `CLOSED after ${open.cells} places` : `open (over ${open.cells} places of 0.025 m, the cap)`}`);
    expect(open.closed, 'the start stands on open sand').toBe(false);
    const reachable: string[] = [];
    for (const s of stuck.slice(0, 40)) {
      const p = pocket(s.x, s.z);
      if (!p.closed) reachable.push(at2(s.x, s.z));
      say(`stuck check, cannot leave: ${at2(s.x, s.z)} (${s.set}); the farthest he got in 2 s on any of 16 headings with W, S, A or D: ${f3(s.best)} m; box nearest: ${deepestBox(s.x, s.z).name}; `
        + (p.closed ? `the free sand joined to it is SHUT IN: ${p.cells} places of 0.025 m (${(p.cells * 0.025 * 0.025).toFixed(2)} m2), x ${f3(p.minX)} to ${f3(p.maxX)}, z ${f3(p.minZ)} to ${f3(p.maxZ)}, ${f3(Math.hypot(s.x - MOUTH[0], s.z - MOUTH[1]))} m from the canyon gap; no walk leads into it`
          : `the free sand joined to it is OPEN: a walker can get there`));
    }
    say(`stuck check: of the ${stuck.length} places he cannot leave, ${reachable.length} can be reached by walking`);
    STUCK.push(...stuck);
    REACHABLE.push(...reachable);
    expect(probed).toBeGreaterThan(5000);
    expect(stuck.length).toBeLessThanOrEqual(40);
    expect(reachable, 'no place a walker can get to holds him').toEqual([]);
  }, 1_200_000);

  it('a shut-in place cannot be walked into: solid lies between it and every free place outside it, and walkers of all three modes sent at it stay out', () => {
    const LONGEST_STEP_M = live.runSpeedMps / HZ;
    /** The shut-in places, each flooded on a grid of 0.01 m. Places he cannot leave that lie in one already flooded are that one. */
    const pockets: ReturnType<typeof pocketCells>[] = [];
    const farFrom = (p: ReturnType<typeof pocketCells>, x: number, z: number): number => {
      let best = Infinity;
      for (const c of p.cells) { const dd = Math.hypot(c[0] - x, c[1] - z); if (dd < best) best = dd; }
      return best;
    };
    for (const sp of STUCK) {
      if (pockets.some((p) => farFrom(p, sp.x, sp.z) <= 0.03)) continue;
      const p = pocketCells(sp.x, sp.z, 0.01);
      expect(p.closed, `the free sand joined to ${at2(sp.x, sp.z)} is shut in`).toBe(true);
      pockets.push(p);
    }
    say(`shut-in places: ${pockets.length} (the ${STUCK.length} places he cannot leave lie in ${pockets.length === 1 ? 'it' : 'them'}); nothing is closed or changed: world/ changes only by addendum`);
    pockets.forEach((p, index) => {
      const name = `shut-in place ${index + 1}`;
      const mid: [number, number] = [p.cells.reduce((a, c) => a + c[0], 0) / p.cells.length, p.cells.reduce((a, c) => a + c[1], 0) / p.cells.length];
      const area = p.cells.length * 0.01 * 0.01;
      say(`${name}: ${p.cells.length} free places on a 0.01 m grid (${area.toFixed(3)} m2 where his middle can stand), x ${f3(p.minX)} to ${f3(p.maxX)}, z ${f3(p.minZ)} to ${f3(p.maxZ)}; its middle ${at2(...mid)}, ${f3(Math.hypot(mid[0] - MOUTH[0], mid[1] - MOUTH[1]))} m from the canyon gap and ${f3(Math.hypot(mid[0] - START[0], mid[1] - START[1]))} m from the start`);
      // The free places outside it, nearest first: rings round its box, 0.05 m apart out to 2 m and 0.1 m apart from
      // there out to 60 m, or to 0.5 m past the nearest found.
      const outside: { x: number; z: number; far: number }[] = [];
      let nearest = Infinity, rings = 0;
      const tryAt = (x: number, z: number): void => {
        if (!free(x, z)) return;
        const far = farFrom(p, x, z);
        if (far <= 0.03) return; // in the shut-in place itself
        outside.push({ x, z, far });
        if (far < nearest) nearest = far;
      };
      for (let x = p.minX; x <= p.maxX + 1e-9; x += 0.01) for (let z = p.minZ; z <= p.maxZ + 1e-9; z += 0.01) tryAt(x, z);
      for (let r = 0.05; r <= 60.0 + 1e-9 && r <= nearest + 0.5; r += r < 2.0 - 1e-9 ? 0.05 : 0.1) {
        rings++;
        const gap = r <= 2.0 + 1e-9 ? 0.05 : 0.1;
        const x0 = p.minX - r, x1 = p.maxX + r, z0 = p.minZ - r, z1 = p.maxZ + r;
        for (let x = x0; x <= x1 + 1e-9; x += gap) { tryAt(x, z0); tryAt(x, z1); }
        for (let z = z0 + gap; z <= z1 - gap + 1e-9; z += gap) { tryAt(x0, z); tryAt(x1, z); }
      }
      if (outside.length === 0) {
        say(`${name}: no free place within 60.000 m of its box on any side (${rings} rings): solid all round; the longest step in one tick is ${f3(LONGEST_STEP_M)} m. No walk can enter it; no walker was sent at it, there being no free place to send one from`);
        SHUT_IN.push({ name, cells: p.cells.length, areaM2: area, box: [p.minX, p.maxX, p.minZ, p.maxZ], middle: mid, nearestFreeOutsideM: null });
        return;
      }
      outside.sort((a, b) => a.far - b.far);
      // The nearest, on a grid of 0.01 m within 0.3 m of each of the five nearest found.
      let wall = outside[0].far, wallAt: [number, number] = [outside[0].x, outside[0].z];
      for (const o of outside.slice(0, 5)) {
        for (let x = o.x - 0.3; x <= o.x + 0.3 + 1e-9; x += 0.01) for (let z = o.z - 0.3; z <= o.z + 0.3 + 1e-9; z += 0.01) {
          if (!free(x, z)) continue;
          const far = farFrom(p, x, z);
          if (far > 0.03 && far < wall) { wall = far; wallAt = [x, z]; }
        }
      }
      const joined = pocket(wallAt[0], wallAt[1], 4000);
      say(`${name}: the nearest free place outside it is ${at2(...wallAt)}, ${f3(wall)} m from it (${rings} rings round its box, then a 0.01 m grid round the nearest), ${joined.closed ? `itself shut in (${(joined.cells * 0.025 * 0.025).toFixed(2)} m2)` : 'joined to more than 2.5 m2 of free sand'}; between the two his middle cannot stand; the longest step in one tick is ${f3(LONGEST_STEP_M)} m (${f3(live.runSpeedMps)} m/s at ${HZ} ticks a second)`);
      expect(wall, 'the solid between is wider than the longest step of a tick').toBeGreaterThan(LONGEST_STEP_M);
      // Walkers sent at its middle from the 16 nearest free places outside it (0.2 m apart at least), TEST-placed there.
      const starts: { x: number; z: number; far: number }[] = [];
      for (const o of outside) { if (starts.length >= 16) break; if (starts.every((q) => Math.hypot(q.x - o.x, q.z - o.z) >= 0.2)) starts.push(o); }
      let sent = 0, ticksAll = 0, entered = 0, came = Infinity, cameHow = '';
      for (const mode of ['desktop', 'controllers', 'hands'] as Mode[]) {
        const d = DRIVER[mode]();
        for (const from of starts) {
          const heading = Math.atan2(-(mid[0] - from.x), -(mid[1] - from.z));
          for (const [key, run] of [['KeyW', false], ['KeyW', true], ['KeyS', false], ['KeyA', false], ['KeyD', false]] as [MoveKey, boolean][]) {
            d.place(from.x, from.z);
            d.lookAlong(heading + LOOK_OFF[key]);
            if (run) d.down('ShiftLeft');
            d.down(key);
            const ticks = Math.min(1500, ticksFor(key, run, Math.hypot(mid[0] - from.x, mid[1] - from.z) + 1.0, mode));
            for (let i = 0; i < ticks; i++) {
              d.frame();
              ticksAll++;
              // Farther than 1 m from its box the distance to the box stands for the distance to it (never more than the true one).
              const toBox = Math.hypot(Math.max(p.minX - d.w.x, 0, d.w.x - p.maxX), Math.max(p.minZ - d.w.z, 0, d.w.z - p.maxZ));
              const far = toBox > 1 ? toBox : farFrom(p, d.w.x, d.w.z);
              if (far < came) { came = far; cameHow = `${MODE_WORDS[mode]}, ${MOVE_WORDS[key]}${run ? ', a run' : ''}, from ${at2(from.x, from.z)}, at ${at2(d.w.x, d.w.z)}`; }
              if (far <= 0.03) entered++;
            }
            d.up(key);
            if (run) d.up('ShiftLeft');
            sent++;
          }
        }
      }
      say(`${name}: walkers sent at its middle from the ${starts.length} nearest free places outside it (TEST-placed there; ${f3(starts[0].far)} to ${f3(starts[starts.length - 1].far)} m from it), desktop keys, two controllers and tracked hands, forward walking and running, backward, to the left and to the right: ${sent} lines, ${ticksAll} ticks; the nearest any came to it ${f3(came)} m (${cameHow}); ticks inside it: ${entered}`);
      SHUT_IN.push({ name, cells: p.cells.length, areaM2: area, box: [p.minX, p.maxX, p.minZ, p.maxZ], middle: mid, nearestFreeOutsideM: wall, nearestFreeOutsideAt: wallAt, starts, lines: sent, ticks: ticksAll, nearestCameM: came, ticksInside: entered });
      expect(entered, 'no tick of any line stands in the shut-in place').toBe(0);
    });
    if (process.env.CAMPSWEEP_OUT) {
      writeFileSync(process.env.CAMPSWEEP_OUT, JSON.stringify({
        radius: RADIUS, eye: EYE,
        boxes: STOPS.filter((c) => c.areaId === '1' || c.areaId === '2').map((c) => ({ name: c.name, areaId: c.areaId, kind: c.kind, centre: c.centre, size: c.size, turn: c.drawnYaw ? -c.turnYRad : c.turnYRad })),
        worst: Object.fromEntries(Object.entries(results).map(([k, r]) => [k, Object.fromEntries(PACES.map(([pk]) => [pk, { box: r[pk].box, drawn: r[pk].drawn }]))])),
        modes: resultMode, arms: ARMS, speeds: SPEED,
        stuck: STUCK, reachable: REACHABLE, shutIn: SHUT_IN, lines,
      }, null, 1));
    }
  }, 1_200_000);
});
