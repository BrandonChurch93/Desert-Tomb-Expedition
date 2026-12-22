// The pocket at the camp's cans (lead Ruling 538mk, Dec 21, 2026).
//  - The judge's headset software session: a straight walk from the tool crate toward [19.0, 50.0] stopped at
//    [20.870, -1.200, 51.906], in the inside corner between "Metal cans (2)" and the east end of "Closed crates,
//    stack of 3 right of the tent" (world/layout.json, area 1). Held, not stuck; reproduced in the emulator.
//  - The ruling: "remove the pocket by a collider-only change. Either make the cans walk-over, as Escape's 494lr did
//    in src/scenes/colliders.ts, or add one unseen filler solid." The cans are made walk-over: their collider is
//    floor, as the gallery's sand cone is. No line of world/layout.json and no drawn thing is changed.
// The walking is the live step against the layout's own solids: the emulator harness's straight walk written out
// (aim, n ticks, aim again), and the desktop's keys and mouse through the production listeners of
// `bindDesktopControls`. Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import layout from '../../../world/layout.json';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { bindDesktopControls } from '../../ui/desktop-controls';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RUN_STEP = config.walk.runSpeedMps / HZ;
const TARGET: [number, number] = [19.0, 50.0];
const JUDGE_STOP: [number, number] = [20.870, 51.906];
const TOOL_CRATE_STARTS: [number, number][] = [[22.9, 54.0], [23.5, 54.5]];
const f3 = (v: number): string => v.toFixed(3);
const say = (line: string): void => console.log(`CAMPCANS ${line}`);
const area1 = (layout as any).areas.find((a: any) => a.id === '1');
const solid = (name: RegExp): any => area1.solids.find((s: any) => name.test(s.name));

function walkerAt(x: number, z: number): { sim: WalkSimulation; colliders: BoxCollider[] } {
  const sim = new WalkSimulation(config.seed, HZ);
  const y = floorHeightAt(x, z);
  Object.assign(sim.state.walker, { x, y, z, eyeY: y + config.walk.eyeHeightM, yaw: 0, pitch: 0 });
  sim.state.areaId = '1';
  return { sim, colliders: buildLayoutColliders() as BoxCollider[] };
}
/** The emulator harness's `walkTo` (tools/lib/emulator.mjs), on the live step: aim, run n ticks, aim again; stop 0.3 m. */
function straightWalk(x: number, z: number, to: [number, number], eachTick?: (w: any, before: { x: number; z: number; yaw: number }) => void): { why: 'arrived' | 'held' | 'loop end'; x: number; z: number; ticks: number } {
  const k = walkerAt(x, z);
  const w = k.sim.state.walker;
  let last = Infinity;
  let ticks = 0;
  let why: 'arrived' | 'held' | 'loop end' = 'loop end';
  for (let i = 0; i < 400; i++) {
    const dx = to[0] - w.x, dz = to[1] - w.z, d = Math.hypot(dx, dz);
    if (d <= 0.3) { why = 'arrived'; break; }
    if (d > last - 1e-4 && i > 0) { why = 'held'; break; }
    last = d;
    const yaw = Math.atan2(-dx, -dz);
    const n = Math.max(1, Math.min(240, Math.floor((d - 0.3) / RUN_STEP)));
    for (let t = 0; t < n; t++) {
      const before = { x: w.x, z: w.z, yaw };
      stepLiveTicks(k.sim, k.colliders, live, { forward: 1, right: 0, turn: 0, run: true, yawDelta: yaw - w.yaw } as any, 1);
      if (eachTick) eachTick(w, before);
    }
    ticks += n;
  }
  return { why, x: w.x, z: w.z, ticks };
}

/** The cans as they are drawn: the shipped model's own box (public/assets/camp/camp_metal_cans.glb), read by code. */
function drawnCansBox(): { min: number[]; max: number[] } {
  const b = readFileSync(new URL('../../../public/assets/camp/camp_metal_cans.glb', import.meta.url));
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const node of j.nodes) {
    if (node.mesh === undefined) continue;
    expect(node.rotation, 'the model is not turned in its file').toBeUndefined();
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
/** How far a point is from a box (0 inside it). */
function awayFromBox(p: number[], box: { min: number[]; max: number[] }): number {
  return Math.hypot(...p.map((v, i) => Math.max(box.min[i] - v, 0, v - box.max[i])));
}
/** Whether a body of `radius` at the walker's place overlaps the cans' own collider box, by the collision code itself. */
function overCans(w: { x: number; y: number; z: number }, radius: number): boolean {
  const cans = buildLayoutColliders().filter((c) => c.name === 'Metal cans (2)').map((c) => ({ ...c, category: 'obstacle' as const }));
  return resolveHorizontalCollision(w.x, w.y, w.z, radius, live.eyeHeightM, cans as BoxCollider[]).collidedWith.length > 0;
}

describe('the camp\'s cans are walk-over (Ruling 538mk)', () => {
  it('the layout has the cans and the crate stack where the stop was measured, and is not changed', () => {
    const cans = solid(/^Metal cans \(2\)$/);
    const stack = solid(/^Closed crates, stack of 3 right of the tent/);
    expect(cans.kind).toBe('prop');
    expect(cans.centre).toEqual([20.984, -1.025, 51.558]);
    expect(cans.size).toEqual([0.6, 0.35, 0.3]);
    expect(stack.centre).toEqual([20.021, -0.75, 51.375]);
    expect(stack.size).toEqual([1.6, 0.9, 0.5]);
  });

  it('only the cans change: their collider is floor; every other solid of the camp is as its kind makes it', () => {
    const colliders = buildLayoutColliders().filter((c) => c.areaId === '1');
    const cans = colliders.filter((c) => c.name === 'Metal cans (2)');
    expect(cans.length).toBe(1);
    expect(cans[0].category).toBe('floor');
    expect(cans[0].centre).toEqual([20.984, -1.025, 51.558]);
    expect(cans[0].size).toEqual([0.6, 0.35, 0.3]);
    const props = colliders.filter((c) => c.kind === 'prop' && c.name !== 'Metal cans (2)');
    expect(props.length).toBeGreaterThan(5);
    for (const c of props) expect(c.category, c.name).toBe('obstacle');
    for (const name of ['Closed crates, stack of 3 right of the tent', 'Canvas ridge tent', 'Folding trestle map table']) {
      expect(colliders.find((c) => c.name === name)?.category, name).toBe('obstacle');
    }
    // No other area has a solid of that name.
    expect(buildLayoutColliders().filter((c) => c.name === 'Metal cans (2)').length).toBe(1);
  });

  it('the straight walk from the tool crate to [19.0, 50.0] arrives (the harness\'s walk on the live step)', () => {
    for (const from of TOOL_CRATE_STARTS) {
      const r = straightWalk(from[0], from[1], TARGET);
      say(`from [${from.join(', ')}] straight to [${TARGET.join(', ')}]: ${r.why} at [${f3(r.x)}, ${f3(r.z)}] after ${r.ticks} ticks, ${f3(Math.hypot(TARGET[0] - r.x, TARGET[1] - r.z))} m short`);
      expect(r.why, `from [${from.join(', ')}]`).toBe('arrived');
    }
  });

  it('on desktop keys: W and Shift held from the tool crate, the mouse on the waypoint, he arrives; with the mouse left alone he is not held', () => {
    for (const from of TOOL_CRATE_STARTS) {
      for (const steer of [true, false]) {
        const k = walkerAt(from[0], from[1]);
        const w = k.sim.state.walker;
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
        const aim = () => { // the mouse moved so that the look is on the waypoint
          const want = Math.atan2(-(TARGET[0] - w.x), -(TARGET[1] - w.z));
          let turn = want - (w.yaw + yawDelta);
          turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          fire('mousemove', { movementX: -turn / 0.0025, movementY: 0 });
        };
        const frame = () => {
          const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
          const run = held.has('ShiftLeft') || held.has('ShiftRight');
          stepLiveTicks(k.sim, k.colliders, live, { forward: f, right: 0, turn: 0, run, yawDelta, pitchDelta: 0 } as any, 1);
          yawDelta = 0;
        };
        aim();
        fire('keydown', { code: 'ShiftLeft', repeat: false });
        fire('keydown', { code: 'KeyW', repeat: false });
        let frames = 0, stillFrames = 0, nearest = Infinity, back = 0, overFrames = 0, eyeMin = Infinity, eyeMax = -Infinity;
        const dist = () => Math.hypot(TARGET[0] - w.x, TARGET[1] - w.z);
        while (frames < 1200 && dist() > 0.3 && w.z > 49.0) {
          if (steer) aim();
          const bx = w.x, bz = w.z;
          frame();
          frames++;
          if (Math.hypot(w.x - bx, w.z - bz) < 1e-6) stillFrames++;
          if ((w.x - bx) * -Math.sin(w.yaw) + (w.z - bz) * -Math.cos(w.yaw) < -1e-9) back++; // moved against his look
          if (overCans(w, live.bodyWidthM * 0.5)) overFrames++;
          eyeMin = Math.min(eyeMin, w.eyeY); eyeMax = Math.max(eyeMax, w.eyeY);
          nearest = Math.min(nearest, dist());
        }
        fire('keyup', { code: 'KeyW' });
        fire('keyup', { code: 'ShiftLeft' });
        say(`desktop keys from [${from.join(', ')}], ${steer ? 'the mouse kept on the waypoint' : 'the mouse left alone after the first aim'}: ${frames} frames to [${f3(w.x)}, ${f3(w.z)}], nearest ${f3(nearest)} m from [${TARGET.join(', ')}], ${stillFrames} frames without a move, ${back} frames with a step back, ${overFrames} frames with his body over the cans' collider, eye y ${f3(eyeMin)} to ${f3(eyeMax)}`);
        expect(stillFrames, 'frames held').toBe(0);
        expect(back, 'frames with a step back').toBe(0);
        expect(overFrames, 'the walk crosses the cans').toBeGreaterThan(0);
        expect(eyeMax - eyeMin, 'the eye\'s height change').toBe(0);
        if (steer) expect(dist()).toBeLessThanOrEqual(0.3);
        else expect(w.z).toBeLessThanOrEqual(50.5); // past the cans and the crate stack, down to the waypoint's line
      }
    }
  });

  it('crossing the cans: no step back, the eye\'s height does not change, and the eye stays far above the cans as they are drawn', () => {
    const drawn = drawnCansBox();
    const near = 0.05; // src/core/engine.ts: the walk's camera
    expect(readFileSync(new URL('../../core/engine.ts', import.meta.url), 'utf8')).toContain('this.camera.near = 0.05; this.camera.far = 360;');
    say(`the cans as drawn (the model's own box): x ${f3(drawn.min[0])} to ${f3(drawn.max[0])}, y ${f3(drawn.min[1])} to ${f3(drawn.max[1])}, z ${f3(drawn.min[2])} to ${f3(drawn.max[2])}; the camera's near plane ${near} m`);
    // The drawn cans stand where the layout's solid is (within 0.1 m of its middle) and are no taller than 0.4 m.
    for (const i of [0, 2]) expect(Math.abs((drawn.min[i] + drawn.max[i]) / 2 - [20.984, -1.025, 51.558][i])).toBeLessThan(0.1);
    expect(drawn.max[1]).toBeLessThan(-0.8);
    for (const from of [...TOOL_CRATE_STARTS, JUDGE_STOP]) {
      let ticks = 0, bodyOver = 0, pointOver = 0, back = 0, farther = 0;
      let yMin = Infinity, yMax = -Infinity, eyeMin = Infinity, eyeMax = -Infinity, eyeToCans = Infinity, eyeOverMin = Infinity, eyeOverMax = -Infinity;
      let lastDist = Math.hypot(TARGET[0] - from[0], TARGET[1] - from[1]);
      const r = straightWalk(from[0], from[1], TARGET, (w, b) => {
        ticks++;
        // A step back: he moved against the way he looks, or ended the tick farther from the waypoint.
        if ((w.x - b.x) * -Math.sin(b.yaw) + (w.z - b.z) * -Math.cos(b.yaw) < -1e-9) back++;
        const d = Math.hypot(TARGET[0] - w.x, TARGET[1] - w.z);
        if (d > lastDist + 1e-9) farther++;
        lastDist = d;
        yMin = Math.min(yMin, w.y); yMax = Math.max(yMax, w.y);
        eyeMin = Math.min(eyeMin, w.eyeY); eyeMax = Math.max(eyeMax, w.eyeY);
        eyeToCans = Math.min(eyeToCans, awayFromBox([w.x, w.eyeY, w.z], drawn));
        if (overCans(w, live.bodyWidthM * 0.5)) { bodyOver++; eyeOverMin = Math.min(eyeOverMin, w.eyeY); eyeOverMax = Math.max(eyeOverMax, w.eyeY); }
        if (overCans(w, 0.001)) pointOver++;
      });
      say(`from [${from.join(', ')}]: ${r.why} after ${ticks} ticks; ticks with a step back ${back}, ticks ending farther from the waypoint ${farther}; `
        + `ticks with his body over the cans' collider ${bodyOver}, with his own point over it ${pointOver}; `
        + `feet y ${f3(yMin)} to ${f3(yMax)}, eye y ${f3(eyeMin)} to ${f3(eyeMax)} over the whole walk (change ${f3(eyeMax - eyeMin)} m), `
        + `eye y over the cans ${bodyOver ? `${f3(eyeOverMin)} to ${f3(eyeOverMax)}` : 'none'}; the eye's least distance from the drawn cans ${f3(eyeToCans)} m`);
      expect(r.why).toBe('arrived');
      expect(back, 'ticks with a step back').toBe(0);
      expect(farther, 'ticks ending farther from the waypoint').toBe(0);
      expect(bodyOver, 'the walk crosses the cans').toBeGreaterThan(0);
      expect(eyeMax - eyeMin, 'the eye\'s height change').toBe(0);
      expect(yMax - yMin, 'the feet\'s height change').toBe(0);
      // The view does not pass through a drawn can: the eye is never within the near plane of the drawn box.
      expect(eyeToCans).toBeGreaterThan(1.0);
      expect(eyeToCans).toBeGreaterThan(near);
    }
  });

  it('the 3,111-start sweep (0.1 m apart, x 20 to 26, z 51 to 56): none is held at the cans any more', () => {
    const stops = new Map<string, number>();
    let starts = 0, held = 0, arrived = 0, atJudgeStop = 0, atCans = 0;
    const cans = solid(/^Metal cans \(2\)$/);
    for (let x = 20.0; x <= 26.01; x += 0.1) for (let z = 51.0; z <= 56.01; z += 0.1) {
      const r = straightWalk(x, z, TARGET);
      starts++;
      if (r.why === 'arrived') { arrived++; continue; }
      held++;
      const key = `[${r.x.toFixed(2)}, ${r.z.toFixed(2)}]`;
      stops.set(key, (stops.get(key) ?? 0) + 1);
      if (Math.hypot(r.x - JUDGE_STOP[0], r.z - JUDGE_STOP[1]) < 0.05) atJudgeStop++;
      if (Math.hypot(r.x - cans.centre[0], r.z - cans.centre[2]) < 0.75) atCans++;
    }
    say(`sweep: ${starts} starts, ${arrived} arrived, ${held} held; at the judge's stop ${atJudgeStop}; within 0.75 m of the cans ${atCans}`);
    for (const [k, n] of [...stops].sort((a, b) => b[1] - a[1])) say(`sweep: held at ${k}: ${n} starts`);
    expect(starts).toBe(3111);
    expect(atJudgeStop).toBe(0);
    expect(atCans).toBe(0);
  }, 60_000);
});
