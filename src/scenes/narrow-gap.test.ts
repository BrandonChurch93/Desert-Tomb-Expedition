// Ruling 538ng (lead, 6:21 PM, Dec 21, 2026): "fix the squeeze as its own candidate in the shared walker
// (resolveHorizontalCollision) ... failing-first test at the 0.302 m gap; the walker must neither enter nor stick in a
// gap narrower than itself".
// The squeeze, MEASURED on candidate/cans-turned-538my @ a2ba6372: between the camp's crate stack and the two cans as
// they are drawn there is a gap of 0.302 m. W + Shift from south of the cans went through it; his middle came 0.102 m
// from the stack's box, his body (half width 0.200 m) 0.098 m into the drawn crates. The collision code pushed him out
// of one box at a time and stopped, the later box last.
// Everything here is driven through the production listeners of `bindDesktopControls` (W, A, S, D, Shift, the mouse)
// and the live step, in node: no page, no headset, no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision, LAYOUT_AREAS, type BoxCollider } from './colliders';
import { WalkSimulation } from '../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../walk/live-step';
import { bindDesktopControls } from '../ui/desktop-controls';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const f3 = (v: number): string => v.toFixed(3);
const at2 = (p: { x: number; z: number }): string => `[${f3(p.x)}, ${f3(p.z)}]`;
const say = (line: string): void => console.log(`NARROWGAP ${line}`);
type P2 = [number, number];

/** A desktop: the production listeners on fakes, a walker, a list of solids. */
function desktop(x: number, z: number, colliders: BoxCollider[]) {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
  const y = floorHeightAt(x, z);
  Object.assign(w, { x, y, z, eyeY: y + EYE, yaw: 0, pitch: 0 });
  sim.state.areaId = '1';
  const doc = { pointerLockElement: null as EventTarget | null };
  const canvas = Object.assign(new EventTarget(), { ownerDocument: doc, requestPointerLock: () => {} });
  doc.pointerLockElement = canvas; // the pointer is locked: the mouse turns the look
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
    down: (code: string) => fire('keydown', { code, repeat: false }),
    up: (code: string) => fire('keyup', { code }),
    /** The mouse moved so that the look is on a point. */
    aim: (p: P2) => {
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
    dist: (p: P2) => Math.hypot(p[0] - w.x, p[1] - w.z),
    /** One key held for `frames` frames at a walk; returns how far he went. */
    holdKey: (code: string, frames: number): number => {
      const bx = w.x, bz = w.z;
      d.down(code);
      for (let i = 0; i < frames; i++) d.frame();
      d.up(code);
      return Math.hypot(w.x - bx, w.z - bz);
    },
  };
  return d;
}

/** How far a point is outside a box in plan (negative inside), by the box's own frame as the collision code turns it. */
function awayFrom(c: BoxCollider, x: number, z: number): number {
  const turn = c.drawnYaw ? -c.turnYRad : c.turnYRad;
  const dx = x - c.centre[0], dz = z - c.centre[2];
  const lx = dx * Math.cos(-turn) - dz * Math.sin(-turn), lz = dx * Math.sin(-turn) + dz * Math.cos(-turn);
  const hx = c.size[0] / 2, hz = c.size[2] / 2;
  const r = c.rounded
    ? Math.min(hx, hz)
    : (c.cornerRadius ? Math.max(0, Math.min(c.cornerRadius, hx, hz)) : 0);
  const ex = Math.abs(lx) - (hx - r), ez = Math.abs(lz) - (hz - r);
  return (ex > 0 || ez > 0 ? Math.hypot(Math.max(ex, 0), Math.max(ez, 0)) : Math.max(ex, ez)) - r;
}
/** The gap in plan between two boxes: the least distance from points along the edges of one to the other, both ways. */
function gapBetween(a: BoxCollider, b: BoxCollider): number {
  const edge = (c: BoxCollider): P2[] => {
    const turn = c.drawnYaw ? -c.turnYRad : c.turnYRad;
    const hx = c.size[0] / 2, hz = c.size[2] / 2;
    const out: P2[] = [];
    const put = (lx: number, lz: number): void => { out.push([c.centre[0] + lx * Math.cos(turn) - lz * Math.sin(turn), c.centre[2] + lx * Math.sin(turn) + lz * Math.cos(turn)]); };
    for (let i = 0; i <= 200; i++) { const t = -1 + i / 100; put(t * hx, -hz); put(t * hx, hz); put(-hx, t * hz); put(hx, t * hz); }
    return out;
  };
  let least = Infinity;
  for (const p of edge(a)) least = Math.min(least, awayFrom(b, p[0], p[1]));
  for (const p of edge(b)) least = Math.min(least, awayFrom(a, p[0], p[1]));
  return Math.max(0, least);
}
/** A plain box that stops a walker, standing on the camp's sand. */
function post(name: string, cx: number, cz: number, sx: number, sz: number, turnDeg = 0, drawnYaw = false): BoxCollider {
  return {
    id: `test:${name}`, areaId: '1', unit: 'camp', name, kind: 'prop', category: 'obstacle', shape: 'box',
    centre: [cx, floorHeightAt(cx, cz) + 1, cz], size: [sx, 2, sz], turnYRad: (turnDeg * Math.PI) / 180, drawnYaw,
    tiltXRad: 0, tiltZRad: 0, moves: false, escapeOnly: false, active: true,
  };
}
/** The deepest his body's round reaches into any of the boxes (0 or less: in none). */
const deepest = (boxes: BoxCollider[], x: number, z: number): number => Math.max(...boxes.map((c) => RADIUS - awayFrom(c, x, z)));

interface Walk { through: boolean; crossed: boolean; frames: number; deepest: number; near: number[]; end: { x: number; z: number }; stillAtEnd: number }
/**
 * W (and Shift) held with the mouse kept on a point beyond the gap, for `frames` frames or until he is there.
 * `crossed`: his middle went over the line between the first two boxes' middles, between them: he went through the gap
 * and not round a box's far side. `through`: he reached the point.
 */
function walkInto(d: ReturnType<typeof desktop>, boxes: BoxCollider[], to: P2, run: boolean, frames = 400): Walk {
  d.aim(to); if (run) d.down('ShiftLeft'); d.down('KeyW');
  let n = 0, deep = -Infinity, still = 0, crossed = false;
  const near = boxes.map(() => Infinity);
  const a = boxes[0].centre, b = boxes[1].centre;
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / len, uz = (b[2] - a[2]) / len;
  const along = (): number => (d.w.x - a[0]) * ux + (d.w.z - a[2]) * uz;
  const side = (): number => (d.w.x - a[0]) * -uz + (d.w.z - a[2]) * ux;
  for (; n < frames && d.dist(to) > 0.3; n++) {
    d.aim(to);
    const before = side();
    still = d.frame() < 1e-6 ? still + 1 : 0;
    if (before * side() <= 0 && along() > 0 && along() < len) crossed = true;
    deep = Math.max(deep, deepest(boxes, d.w.x, d.w.z));
    boxes.forEach((c, i) => { near[i] = Math.min(near[i], awayFrom(c, d.w.x, d.w.z)); });
  }
  d.up('KeyW'); if (run) d.up('ShiftLeft');
  return { through: d.dist(to) <= 0.3, crossed, frames: n, deepest: deep, near, end: { x: d.w.x, z: d.w.z }, stillAtEnd: still };
}
/** His body may touch a box; it is "in" one when it reaches more than this into it. */
const TOUCH_M = 0.001;

describe('Ruling 538ng: the 0.302 m gap between the camp\'s crate stack and the two cans, as they are drawn', () => {
  // The two boxes as candidate/cans-turned-538my (494nb) makes them, built here from the layout's own rows so that the
  // test stands on any tree: turned as the models are drawn, both stopping the walker.
  const STACK = 'Closed crates, stack of 3 right of the tent', CANS = 'Metal cans (2)';
  const colliders = (buildLayoutColliders() as BoxCollider[]).map((c) =>
    c.areaId === '1' && (c.name === STACK || c.name === CANS) ? { ...c, drawnYaw: true, category: 'obstacle' as const, active: true } : c);
  const stack = colliders.find((c) => c.name === STACK)!, cans = colliders.find((c) => c.name === CANS)!;
  const SOUTH: P2 = [20.984, 50.558], NORTH: P2 = [20.45, 52.0];

  it('the gap is 0.302 m, narrower than his body of 0.400 m', () => {
    const gap = gapBetween(stack, cans);
    say(`the gap in plan between the stack's box and the cans' box as drawn: ${f3(gap)} m; his body ${f3(2 * RADIUS)} m`);
    expect(gap).toBeGreaterThan(0.295);
    expect(gap).toBeLessThan(0.31);
  });

  it('he does not enter it: from the south and from the north, at a walk and at a run, his body is in neither box and he does not go through', () => {
    for (const [from, to, name] of [[SOUTH, NORTH, 'from the south'], [NORTH, SOUTH, 'from the north']] as [P2, P2, string][]) {
      for (const run of [true, false]) {
        const d = desktop(from[0], from[1], colliders);
        const r = walkInto(d, [stack, cans], to, run);
        say(`${name}, ${run ? 'W + Shift' : 'W'} from ${at2({ x: from[0], z: from[1] })} with the mouse on ${at2({ x: to[0], z: to[1] })}: ${r.crossed ? `THROUGH the gap, ${r.frames} frames` : `not through, held at ${at2(r.end)} (${r.stillAtEnd} frames without a move)`}; `
          + `his middle no nearer the stack's box than ${f3(r.near[0])} m, no nearer the cans' box than ${f3(r.near[1])} m (his half width ${f3(RADIUS)} m); his body's deepest reach into a box ${f3(Math.max(0, r.deepest))} m`);
        expect(r.deepest, `${name}, run ${run}: his body is in neither box`).toBeLessThanOrEqual(TOUCH_M);
        expect(r.crossed, `${name}, run ${run}: he does not go through the gap`).toBe(false);
        expect(r.through, `${name}, run ${run}: he does not reach the far side`).toBe(false);
      }
    }
  });

  it('he does not stick in it: held at its mouth he backs out with S, steps aside with A and with D, and walks round', () => {
    for (const [from, to, name, round] of [
      [SOUTH, NORTH, 'from the south', [[21.7, 51.0], [21.9, 52.2], [20.9, 52.6]]],
      [NORTH, SOUTH, 'from the north', [[21.4, 52.6], [21.9, 51.4], [21.3, 50.6]]],
    ] as [P2, P2, string, P2[]][]) {
      const d = desktop(from[0], from[1], colliders);
      const r = walkInto(d, [stack, cans], to, true);
      const held = { x: d.w.x, z: d.w.z };
      const back = d.holdKey('KeyS', 60);
      const afterBack = { x: d.w.x, z: d.w.z };
      // Again at the mouth, then a step to each side.
      const sides: string[] = [];
      for (const key of ['KeyA', 'KeyD']) {
        const e = desktop(held.x, held.z, colliders);
        e.aim(to); e.frame();
        const moved = e.holdKey(key, 60);
        sides.push(`${key === 'KeyA' ? 'A' : 'D'} ${f3(moved)} m`);
        expect(moved, `${name}: ${key} moves him from the mouth`).toBeGreaterThan(0.2);
        expect(deepest([stack, cans], e.w.x, e.w.z)).toBeLessThanOrEqual(TOUCH_M);
      }
      // Round the cans to the far side, by keys.
      let frames = 0, still = 0;
      for (const p of round) {
        d.aim(p); d.down('ShiftLeft'); d.down('KeyW');
        for (let i = 0; i < 400 && d.dist(p) > 0.3; i++) { d.aim(p); if (d.frame() < 1e-6) still++; frames++; }
        d.up('KeyW'); d.up('ShiftLeft');
        expect(d.dist(p), `${name}: the way round reaches ${at2({ x: p[0], z: p[1] })}`).toBeLessThanOrEqual(0.3);
      }
      say(`${name}: held at ${at2(held)} (${r.frames} frames of W + Shift, the last ${r.stillAtEnd} without a move); S held 60 frames: back ${f3(back)} m to ${at2(afterBack)}; from the mouth ${sides.join(', ')} in 60 frames; `
        + `round the cans by ${round.map((p) => at2({ x: p[0], z: p[1] })).join(', ')}: ${frames} frames, ${still} without a move`);
      expect(r.crossed).toBe(false);
      expect(back).toBeGreaterThan(1.0);
    }
  });
});

describe('Ruling 538ng: a gap narrower than his body, of any width and any turn', () => {
  // Two posts on open sand south of the camp's props, a gap between their facing sides; he walks at it from the south.
  const MID: P2 = [23.0, 48.5];
  const pair = (gap: number, turnDeg: number, drawnYaw: boolean): BoxCollider[] => {
    // The posts are 1.0 m by 0.6 m; the gap opens along the line turned `turnDeg` from x.
    const t = (turnDeg * Math.PI) / 180, s = drawnYaw ? -1 : 1;
    const off = 0.5 + gap / 2;
    return [
      post('west post', MID[0] - off * Math.cos(t), MID[1] - s * off * Math.sin(t), 1.0, 0.6, turnDeg, drawnYaw),
      post('east post', MID[0] + off * Math.cos(t), MID[1] + s * off * Math.sin(t), 1.0, 0.6, turnDeg, drawnYaw),
    ];
  };
  const STARTS: P2[] = [[23.0, 50.0], [22.6, 50.0], [23.4, 50.0], [22.0, 49.6], [24.0, 49.6]];
  const BEYOND: P2 = [23.0, 47.0];

  it('gaps of 0.10 m to 0.39 m: he is in neither post and does not go through the gap, from five starts, at a walk and at a run, the posts square and turned', () => {
    let walks = 0, worst = -Infinity, through = 0, round = 0, backed = 0;
    for (const gap of [0.1, 0.2, 0.302, 0.35, 0.38, 0.39]) {
      for (const [turnDeg, drawnYaw] of [[0, false], [20, false], [20, true], [-35, true]] as [number, boolean][]) {
        const boxes = pair(gap, turnDeg, drawnYaw);
        expect(gapBetween(boxes[0], boxes[1])).toBeCloseTo(gap, 2);
        for (const from of STARTS) for (const run of [true, false]) {
          const d = desktop(from[0], from[1], boxes);
          const r = walkInto(d, boxes, BEYOND, run, 300);
          walks++;
          worst = Math.max(worst, r.deepest);
          if (r.crossed) through++;
          expect(r.deepest, `gap ${gap}, turn ${turnDeg}${drawnYaw ? ' as drawn' : ''}, from ${at2({ x: from[0], z: from[1] })}, run ${run}: his body is in neither post`).toBeLessThanOrEqual(TOUCH_M);
          expect(r.crossed, `gap ${gap}, turn ${turnDeg}${drawnYaw ? ' as drawn' : ''}, from ${at2({ x: from[0], z: from[1] })}, run ${run}: not through the gap`).toBe(false);
          // He may slide round a post's far side and reach the point; if he was held, S takes him back.
          if (r.through) { round++; continue; }
          backed++;
          expect(d.holdKey('KeyS', 30), `gap ${gap}: S backs him out`).toBeGreaterThan(0.5);
        }
      }
    }
    say(`gaps of 0.10 m to 0.39 m between two posts: ${walks} walks; through the gap ${through}; round a post's far side to the point ${round}; held ${backed}, and S backed him out each time; his body's deepest reach into a post ${f3(Math.max(0, worst))} m`);
  });

  it('gaps of 0.45 m to 0.80 m: he walks through, his body in neither post', () => {
    let walks = 0, through = 0, worst = -Infinity;
    for (const gap of [0.45, 0.5, 0.6, 0.8]) {
      for (const [turnDeg, drawnYaw] of [[0, false], [20, true]] as [number, boolean][]) {
        const boxes = pair(gap, turnDeg, drawnYaw);
        for (const from of STARTS.slice(0, 3)) for (const run of [true, false]) {
          const d = desktop(from[0], from[1], boxes);
          const r = walkInto(d, boxes, BEYOND, run, 600);
          walks++;
          if (r.crossed) through++;
          worst = Math.max(worst, r.deepest);
          expect(r.crossed && r.through, `gap ${gap}, turn ${turnDeg}, from ${at2({ x: from[0], z: from[1] })}, run ${run}: through`).toBe(true);
          expect(r.deepest).toBeLessThanOrEqual(TOUCH_M);
        }
      }
    }
    say(`gaps of 0.45 m to 0.80 m between two posts: ${walks} walks; through the gap ${through}; his body's deepest reach into a post ${f3(Math.max(0, worst))} m`);
  });

  it('put inside a gap narrower than himself he is not stuck: W along it brings him out', () => {
    for (const gap of [0.2, 0.302, 0.39]) {
      const boxes = pair(gap, 0, false);
      const d = desktop(MID[0], MID[1], boxes); // his middle in the gap's middle, his body in both posts
      expect(deepest(boxes, d.w.x, d.w.z)).toBeGreaterThan(TOUCH_M);
      const r = walkInto(d, boxes, BEYOND, false, 300);
      say(`put in the middle of a gap of ${f3(gap)} m, W with the mouse on ${at2({ x: BEYOND[0], z: BEYOND[1] })}: ${r.through ? `out and there after ${r.frames} frames` : `at ${at2(r.end)} after ${r.frames} frames`}`);
      expect(r.through).toBe(true);
      expect(deepest(boxes, d.w.x, d.w.z)).toBeLessThanOrEqual(TOUCH_M);
    }
  });

  it('corners: walked into a square corner and into a sharp one he is in neither wall, slides along a wall, and backs out', () => {
    for (const [name, turnDeg] of [['a square corner', 90], ['a corner of 50 degrees', 50]] as [string, number][]) {
      // Two long walls meeting at a point north-west of him; the second turned `turnDeg` from the first.
      const t = (turnDeg * Math.PI) / 180;
      const a = post('wall along x', 23.0, 47.0 - 0.1, 6.0, 0.2, 0, false);
      const b = post('second wall', 20.0 + 3.0 * Math.cos(t), 47.0 + 3.0 * Math.sin(t), 6.0, 0.2, turnDeg, false);
      const boxes = [a, b];
      const d = desktop(22.5, 48.2, boxes);
      const r = walkInto(d, boxes, [19.0, 46.5], true, 300); // into the corner's point
      const inCorner = { x: d.w.x, z: d.w.z };
      const back = d.holdKey('KeyS', 60);
      // Along the first wall from afar: W with the mouse on a point behind the wall slides him along it.
      const e = desktop(24.5, 47.6, boxes);
      const slide = walkInto(e, boxes, [22.0, 46.0], true, 60);
      say(`${name}: W + Shift into its point: held at ${at2(inCorner)} after ${r.frames} frames, his body's deepest reach into a wall ${f3(Math.max(0, r.deepest))} m; S 60 frames: back ${f3(back)} m; `
        + `along the first wall, the mouse on a point behind it: from [24.500, 47.600] to ${at2(slide.end)} in ${slide.frames} frames, deepest ${f3(Math.max(0, slide.deepest))} m`);
      expect(r.deepest).toBeLessThanOrEqual(TOUCH_M);
      expect(slide.deepest).toBeLessThanOrEqual(TOUCH_M);
      expect(back).toBeGreaterThan(1.0);
      expect(24.5 - slide.end.x, 'he slides along the wall').toBeGreaterThan(1.0);
    }
  });
});

/** The collision code as it stood before Ruling 538ng (join/candidate-494lb @ c7079b60): one pass, one box at a time. */
function onePass(x: number, y: number, z: number, bodyRadius: number, bodyHeight: number, colliders: readonly BoxCollider[]): { x: number; z: number; collidedWith: string[] } {
  let rx = x, rz = z;
  const collidedWith: string[] = [];
  const yMin = y + 0.15, yMax = y + bodyHeight;
  for (const c of colliders) {
    if (!c.active) continue;
    if (c.category !== 'wall' && c.category !== 'obstacle') continue;
    if (c.stepOver && bodyRadius >= 0.05) continue;
    const cMinY = c.centre[1] - c.size[1] / 2, cMaxY = c.centre[1] + c.size[1] / 2;
    if (cMaxY < yMin || cMinY > yMax) continue;
    const dx = rx - c.centre[0], dz = rz - c.centre[2];
    const turn = c.drawnYaw ? -c.turnYRad : c.turnYRad;
    const cos = Math.cos(-turn), sin = Math.sin(-turn);
    const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
    const hx = c.size[0] / 2, hz = c.size[2] / 2;
    const cornerR = (c.rounded && bodyRadius >= 0.05)
      ? Math.min(hx, hz)
      : (c.cornerRadius ? Math.max(0, Math.min(c.cornerRadius, hx, hz)) : 0);
    const ihx = hx - cornerR, ihz = hz - cornerR;
    const cx = Math.max(-ihx, Math.min(ihx, lx)), cz = Math.max(-ihz, Math.min(ihz, lz));
    const ex = lx - cx, ez = lz - cz;
    const distSq = ex * ex + ez * ez;
    const effRadius = bodyRadius + cornerR;
    if (distSq < effRadius * effRadius) {
      collidedWith.push(c.name);
      let pushX = 0, pushZ = 0;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq), overlap = effRadius - dist;
        pushX = (ex / dist) * overlap; pushZ = (ez / dist) * overlap;
      } else {
        const penX = hx - Math.abs(lx) + bodyRadius, penZ = hz - Math.abs(lz) + bodyRadius;
        if (penX < penZ) pushX = lx >= 0 ? penX : -penX; else pushZ = lz >= 0 ? penZ : -penZ;
      }
      const wCos = Math.cos(turn), wSin = Math.sin(turn);
      rx += pushX * wCos - pushZ * wSin;
      rz += pushX * wSin + pushZ * wCos;
    }
  }
  return { x: rx, z: rz, collidedWith };
}

describe('Ruling 538ng: the rest of the tomb, the walker being shared', () => {
  it('every step he can take from every free place in the layout, 0.1 m apart, eight ways, at a walk and at a run: where the old one pass left his body in no solid the new code gives the same place to the last bit; where the old pass left it in a solid the new code leaves it in none', () => {
    const all = buildLayoutColliders() as BoxCollider[];
    const reachOf = all.map((c) => Math.hypot(c.size[0], c.size[2]) / 2 + 1.5);
    const steps = [live.walkSpeedMps / HZ, live.runSpeedMps / HZ];
    const bounds = LAYOUT_AREAS.map((a) => (a as unknown as { bounds: { min: number[]; max: number[] } }).bounds);
    let places = 0, free = 0, moves = 0, same = 0, differs = 0, heldBack = 0, oldLeftIn = 0, newLeftIn = 0, differsButOldWasClear = 0, namesDiffer = 0, oldDeepest = 0, newDeepest = 0;
    const where = new Map<string, number>();
    LAYOUT_AREAS.forEach((area, ai) => {
      const b = bounds[ai];
      for (let x = b.min[0] + 0.013; x <= b.max[0]; x += 0.1) for (let z = b.min[2] + 0.017; z <= b.max[2]; z += 0.1) {
        // The way out lies over the other areas: a place is taken once, with the first area whose bounds hold it.
        if (bounds.some((o, oi) => oi < ai && x >= o.min[0] && x <= o.max[0] && z >= o.min[2] && z <= o.max[2])) continue;
        places++;
        const y = floorHeightAt(x, z);
        const near = all.filter((c, i) => Math.abs(c.centre[0] - x) < reachOf[i] && Math.abs(c.centre[2] - z) < reachOf[i]);
        if (onePass(x, y, z, RADIUS - 1e-6, EYE, near).collidedWith.length > 0) continue; // his body cannot stand here
        free++;
        for (const step of steps) for (let k = 0; k < 8; k++) {
          const tx = x + step * Math.cos((k * Math.PI) / 4 + 0.1), tz = z + step * Math.sin((k * Math.PI) / 4 + 0.1);
          const was = onePass(tx, y, tz, RADIUS, EYE, near);
          const is = resolveHorizontalCollision(tx, y, tz, RADIUS, EYE, near, { x, z });
          moves++;
          const wasDeep = Math.max(0, ...near.filter((c) => c.active && !c.stepOver && (c.category === 'wall' || c.category === 'obstacle') && c.centre[1] + c.size[1] / 2 >= y + 0.15 && c.centre[1] - c.size[1] / 2 <= y + EYE).map((c) => RADIUS - awayFrom(c, was.x, was.z)));
          const isDeep = Math.max(0, ...near.filter((c) => c.active && !c.stepOver && (c.category === 'wall' || c.category === 'obstacle') && c.centre[1] + c.size[1] / 2 >= y + 0.15 && c.centre[1] - c.size[1] / 2 <= y + EYE).map((c) => RADIUS - awayFrom(c, is.x, is.z)));
          oldDeepest = Math.max(oldDeepest, wasDeep); newDeepest = Math.max(newDeepest, isDeep);
          if (wasDeep > TOUCH_M) oldLeftIn++;
          if (isDeep > TOUCH_M) newLeftIn++;
          if (was.x === is.x && was.z === is.z) { same++; if (was.collidedWith.join('|') !== is.collidedWith.join('|')) namesDiffer++; continue; }
          differs++;
          if (is.x === x && is.z === z) heldBack++;
          if (wasDeep <= 1e-6) differsButOldWasClear++;
          const key = `area ${area.id}: ${[...new Set(was.collidedWith)].sort().join(' + ')}`;
          where.set(key, (where.get(key) ?? 0) + 1);
        }
      }
    });
    say(`${places} places over ${LAYOUT_AREAS.length} areas; his body of ${f3(2 * RADIUS)} m can stand at ${free}; ${moves} steps from them (8 ways, ${f3(steps[0])} m and ${f3(steps[1])} m): the same place as the old one pass, to the last bit, after ${same} (the solids named differ after ${namesDiffer}); `
      + `a different place after ${differs}, of which held where he stood ${heldBack}; the old pass left his body more than ${TOUCH_M} m in a solid after ${oldLeftIn} (deepest ${f3(oldDeepest)} m); the new code after ${newLeftIn} (deepest ${f3(newDeepest)} m)`);
    for (const [k, n] of [...where.entries()].sort((p, q) => q[1] - p[1]).slice(0, 60)) say(`  differs after ${n} steps: ${k}`);
    say(`  ${where.size} groups of solids in all where a step's end differs`);
    expect(differsButOldWasClear, 'a step ends elsewhere only where the old pass had left his body in a solid').toBe(0);
    expect(namesDiffer).toBe(0);
    expect(newLeftIn, 'from a free place no step leaves his body in a solid').toBe(0);
  }, 120_000);
});
