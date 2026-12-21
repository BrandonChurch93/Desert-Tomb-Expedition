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
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { bindDesktopControls } from '../../ui/desktop-controls';
import { ALL_TOOL_IDS, type ToolId } from '../../hands/tools';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;
const TARGET: [number, number] = [19.0, 50.0];
const OLD_STOP: [number, number] = [20.870, 51.906];
const CANS: [number, number] = [20.984, 51.558];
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
/** Whether a point is over the cans' own collider box (floor now), by the collision code itself. */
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

describe('the trial merge has both changes', () => {
  it('the cans are floor (494ly) and the desktop letting go tests for a solid (494lv)', () => {
    expect(buildLayoutColliders().find((c) => c.name === 'Metal cans (2)')?.category).toBe('floor');
    expect(readFileSync(new URL('../../walk/live-step.ts', import.meta.url), 'utf8')).toContain('0.1 m short of the first solid on the way there');
  });
});

describe('the two corners that stay solid: a walker held there backs out and goes round (desktop keys)', () => {
  const corners: { name: string; from: [number, number]; corner: [number, number]; solids: string[]; round: [number, number][] }[] = [
    { name: 'crate stack with the tent', from: [20.5, 53.9], corner: [19.60, 51.63],
      solids: ['Canvas ridge tent', 'Closed crates, stack of 3 right of the tent'], round: [[21.0, 51.9], TARGET] },
    { name: 'map table with the closed crate', from: [25.5, 53.0], corner: [24.90, 52.99],
      solids: ['Folding trestle map table', 'Closed crate at the right edge'], round: [[24.303, 53.293], [22.6, 53.2], TARGET] },
  ];
  for (const c of corners) {
    it(`${c.name}: held at [${c.corner.join(', ')}], S backs him out, the mouse and W take him round to [19.0, 50.0]`, () => {
      const d = desktop(c.from[0], c.from[1]);
      expect(inSolid(d, c.from[0], c.from[1]), 'the start is on open sand').toEqual([]);
      const a = d.runStraight(TARGET);
      const stop = { x: d.w.x, z: d.w.z };
      expect(a.held, 'the straight walk is held').toBe(true);
      expect(Math.hypot(stop.x - c.corner[0], stop.z - c.corner[1])).toBeLessThan(0.05);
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
      say(`corner ${c.name}: from [${c.from.join(', ')}] W + Shift straight toward [19.0, 50.0]: held at ${at2(stop)} after ${a.frames} frames, against ${c.solids.join(' and ')}; `
        + `S held 60 frames at a walk: backed out ${f3(back)} m to ${at2(backAt)}, touching nothing; then round by ${c.round.slice(0, -1).map((p) => `[${p.join(', ')}]`).join(', ')}: ${legs.join(' > ')}; `
        + `${frames} frames, ${still} without a move; ${f3(d.dist(TARGET))} m from [19.0, 50.0]`);
      expect(still, 'frames without a move on the way round').toBe(0);
      expect(d.dist(TARGET)).toBeLessThanOrEqual(0.3);
    });
  }
});

describe('the old stop [20.870, -1.200, 51.906] with 494ly (desktop keys)', () => {
  it('a walker placed there is not held: W, S, A and D each move him in every frame, and W + Shift takes him to [19.0, 50.0]', () => {
    const moved: string[] = [];
    for (const [key, name] of [['KeyW', 'W forward'], ['KeyS', 'S back'], ['KeyA', 'A left'], ['KeyD', 'D right']]) {
      const d = desktop(OLD_STOP[0], OLD_STOP[1]);
      d.aim(TARGET); d.settle();
      const bx = d.w.x, bz = d.w.z;
      let least = Infinity, slow = 0;
      d.down(key);
      for (let i = 0; i < 60; i++) { const m = d.frame(); least = Math.min(least, m); if (m < 0.99 * config.walk.walkSpeedMps / HZ) slow++; }
      d.up(key);
      const m = Math.hypot(d.w.x - bx, d.w.z - bz);
      moved.push(`${name} ${f3(m)} m (least in a frame ${(least * 1000).toFixed(1)} mm, ${slow} frames slowed by a solid)`);
      expect(least, `${name}: he moves in every frame`).toBeGreaterThan(0.001);
    }
    // W alone, the look left on the waypoint as first aimed: how long the crate stack's end slows him.
    const g = desktop(OLD_STOP[0], OLD_STOP[1]);
    g.aim(TARGET); g.settle();
    g.down('KeyW');
    let slowFrames = 0, frames = 0, against = new Set<string>();
    while (frames < 600 && g.w.z > 50.5) { const m = g.frame(); frames++; if (m < 0.99 * config.walk.walkSpeedMps / HZ) { slowFrames++; for (const n of g.touching()) against.add(n); } }
    g.up('KeyW');
    const d = desktop(OLD_STOP[0], OLD_STOP[1]);
    const nextTo = d.touching(); // within 0.01 m of his body
    expect(resolveHorizontalCollision(d.w.x, d.w.y, d.w.z, RADIUS, EYE, d.colliders).collidedWith, 'his body is in no solid at the old stop').toEqual([]);
    const r = d.runTo(TARGET);
    say(`old stop: within 0.01 m of his body there: ${nextTo.join(', ') || 'nothing'}`);
    say(`old stop: placed at [${OLD_STOP.join(', ')}], looking at [19.0, 50.0], each key held 60 frames at a walk (1.300 m if nothing is in the way): ${moved.join('; ')}`);
    say(`old stop: W alone at a walk, the look left as first aimed: past z 50.5 after ${frames} frames, ${slowFrames} of them slowed, sliding along ${[...against].join(' and ') || 'nothing'}; W + Shift with the mouse on [19.0, 50.0]: ${r.frames} frames to ${at2(d.w)}, ${r.still} without a move, ${f3(d.dist(TARGET))} m short`);
    expect(frames).toBeLessThan(600);
    expect(r.arrived).toBe(true);
    expect(r.still).toBe(0);
  });

  it('the straight walk from the tool crate passes the old stop and arrives', () => {
    for (const from of [[22.9, 54.0], [23.5, 54.5]] as [number, number][]) {
      const d = desktop(from[0], from[1]);
      const r = d.runTo(TARGET);
      say(`old stop: from [${from.join(', ')}] W + Shift, the mouse on [19.0, 50.0]: ${r.frames} frames to ${at2(d.w)}, ${r.still} without a move`);
      expect(r.arrived).toBe(true);
      expect(r.still).toBe(0);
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
      + `Q: "${let1.detail}", it lies at [${p.map(f3).join(', ')}], ${f3(away)} m from him; in a solid: ${inSolid(d, p[0], p[2]).join(', ') || 'none'}; over the cans' collider: ${overCansCollider(p[0], p[2])}; inside the cans as drawn: ${inBox(p, drawn)}; `
      + `E: "${again.detail}", now ${tools.inventory[id!].location}`);
    expect(inSolid(d, p[0], p[2]), 'not in a solid that stops a walker').toEqual([]);
    expect(inHand(d, id!), 'E takes it again').toBe(true);
  });

  it('placed round the cans, 8 ways, at 0.75 m and at 0.45 m, each thing of the crate: Q then E takes it again every time', () => {
    let tried = 0, taken = 0, inASolid = 0, overCans = 0, inDrawn = 0, short = 0, skipped = 0;
    const rows: string[] = [];
    for (const id of ['torch', 'prybar', 'disc'] as ToolId[]) {
      for (const radius of [0.75, 0.45]) {
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const sx = CANS[0] + radius * Math.sin(ang), sz = CANS[1] + radius * Math.cos(ang);
          const d = desktop(sx, sz);
          if (resolveHorizontalCollision(sx, d.w.y, sz, RADIUS, EYE, d.colliders).collidedWith.length > 0) { skipped++; continue; } // his body would be in the crate stack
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
          if (away < 0.749) short++;
          const again = d.press('KeyE');
          if (inHand(d, id)) taken++;
          if (id === 'prybar') rows.push(`${radius} m, way ${k}: stood ${at2(d.w)}, lies [${p.map(f3).join(', ')}] ${f3(away)} m ahead${solid.length ? `, IN ${solid.join(', ')}` : ''}${over ? ', over the cans\' collider' : ''}${within ? ', inside the cans as drawn' : ''}; E: ${again.detail}`);
          expect(solid, `${id} at [${p.map(f3).join(', ')}]`).toEqual([]);
          expect(inHand(d, id), `${id} taken again`).toBe(true);
        }
      }
    }
    say(`placed round the cans: ${tried} lettings go (${skipped} stands left out, his body would be in the crate stack); taken again by E ${taken}; lying in a solid that stops a walker ${inASolid}; over the cans' collider ${overCans}; inside the cans as drawn ${inDrawn}; stopped short of 0.75 m by a solid ahead ${short}`);
    for (const r of rows) say(`pry bar, ${r}`);
    expect(taken).toBe(tried);
    expect(tried).toBeGreaterThan(30);
  });
});
