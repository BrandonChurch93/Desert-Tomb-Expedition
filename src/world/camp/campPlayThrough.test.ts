// The dig camp played start to finish on the desktop's keys, as a person plays it (lead's restart brief of
// Dec 21, 2026: "Game and mechanics first ... until the whole game plays start to finish with no stand-ins left";
// kit/00-RULES.md: "Hand-driven play means only what a person's input can reach: the live step and interact paths
// on desktop keys and headset hands. The scripted performer does not count.").
//
// One walker, one play, nothing seeded: `new WalkSimulation(config.seed, hz)` and from there only the production
// listeners of `bindDesktopControls` (W, S, Shift, E, Q and the mouse), wired as src/main.ts and the engine wire
// them: E to `interactLive`, Q to `dropHeldLive`, the keys held to the live step. No field of the state is written
// by this file. Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
//
// It stands in the suite so that a change to the walk, the tools or the camp that stops a person playing the camp
// through by the keys fails here, at the step it breaks.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { bindDesktopControls } from '../../ui/desktop-controls';
import { WALK_STATE_TABLE } from '../../walk/state-table';
import { CAMP_CRATE_LIDS } from './campCrates';
import { CAMP_MAP_REST } from './campMap';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const EYE = config.walk.eyeHeightM;
const RADIUS = config.walk.bodyWidthM * 0.5;
const f3 = (v: number): string => v.toFixed(3);
const say = (line: string): void => console.log(`CAMPPLAY ${line}`);

/** A desktop: the production listeners on fakes and the walk as it begins. Nothing is placed or set. */
function desktop() {
  const sim = new WalkSimulation(config.seed, HZ);
  const w = sim.state.walker;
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
    use: () => { done.push(interactLive(sim, live, undefined, { canTakeCampCrateTools: () => true })); }, // as engine.interactBlockout, the open crate's model settled
    drop: () => { done.push(dropHeldLive(sim, colliders, live)); }, // as engine.dropHeldBlockout
    look: (dx) => { yawDelta -= dx * 0.0025; }, // as src/main.ts turns a mouse move into the look
  });
  const fire = (name: string, data: object) => win.dispatchEvent(Object.assign(new Event(name), data));
  const d = {
    sim, w, colliders,
    down: (code: string) => fire('keydown', { code, repeat: false }),
    up: (code: string) => fire('keyup', { code }),
    /** A key pressed and let go; returns what the press did. */
    press: (code: string) => { const n = done.length; d.down(code); d.up(code); return done[n] ?? { action: 'none', detail: 'the key did nothing' }; },
    /** The mouse moved so that the look is on a point. */
    aim: (p: readonly [number, number]) => {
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
    /** He stands for so many seconds, no key held. */
    wait: (seconds: number) => { for (let i = 0; i < Math.round(seconds * HZ); i++) d.frame(); },
    dist: (p: readonly [number, number]) => Math.hypot(p[0] - w.x, p[1] - w.z),
    /** W held (Shift too at a run), the mouse kept on the point, until within `stop` of it or held still. */
    walkTo: (p: readonly [number, number], stop = 0.3, run = false, maxFrames = 3000): { frames: number; arrived: boolean } => {
      d.aim(p); if (run) d.down('ShiftLeft'); d.down('KeyW');
      let frames = 0, still = 0;
      while (frames < maxFrames && d.dist(p) > stop && still < 30) { d.aim(p); if (d.frame() < 1e-6) still++; else still = 0; frames++; }
      d.up('KeyW'); if (run) d.up('ShiftLeft');
      return { frames, arrived: d.dist(p) <= stop };
    },
    touching: (): string[] => resolveHorizontalCollision(w.x, w.y, w.z, RADIUS + 0.01, EYE, colliders).collidedWith,
  };
  return d;
}

// One play, told in order: each `it` goes on from where the one before it left the walker.
describe('the dig camp played start to finish on the desktop keys, nothing seeded', () => {
  const d = desktop();
  const s = d.sim.state;
  const inv = s.tools.inventory;
  const m = s.mechanisms;
  const { dropSeconds, dropFarM } = WALK_STATE_TABLE.timing;
  const words = () => [...s.tools.activeMessages, ...s.tools.doorSealMessages];
  const here = (): string => `[${f3(d.w.x)}, ${f3(d.w.z)}]`;
  const E = (): string => { const r = d.press('KeyE'); d.frame(); return r.action; };
  const Q = (): string => { const r = d.press('KeyQ'); d.frame(); return r.action; };
  const lids = (): string => m.campCrateLidsOpen.map((b) => (b ? 1 : 0)).join('');
  const LAMP: readonly [number, number] = [24.36, 52.154];
  const TABLE: readonly [number, number] = [CAMP_MAP_REST[0], CAMP_MAP_REST[2]];
  const MOUTH: readonly [number, number] = [4.589, 28.553];
  /** W held from point to point, as a person steers round the camp's things; each point must be reached. */
  const go = (run: boolean, ...points: (readonly [number, number])[]): number => {
    let frames = 0;
    for (const p of points) { const g = d.walkTo(p, 0.3, run, 6000); expect(g.arrived, `to [${p[0]}, ${p[1]}], held at ${here()}`).toBe(true); frames += g.frames; }
    return frames;
  };
  let n = 0;
  const works = (what: string): void => { n++; say(`${n}. works: ${what}`); };

  it('1. he begins at the camp entry with empty hands; one "Take ..." line floats by each of the three things in the open crate', () => {
    expect([d.w.x, d.w.z]).toEqual([25.556, 55.011]);
    expect([s.areaId, s.stateId]).toEqual(['1', 'camp_arrival']);
    expect([inv.torch.location, inv.prybar.location, inv.disc.location]).toEqual(['camp_crate', 'camp_crate', 'camp_crate']);
    expect([inv.brush.location, m.campMapLocation]).toEqual(['rides_at', 'table']);
    d.frame();
    const take = words();
    expect(take.map((w) => `${w.kind} ${w.thing} ${w.text}`)).toEqual(
      ['take torch Take the torch.', 'take prybar Take the pry bar.', 'take disc Take the sun disc.']);
    for (const w of take) {
      const at = s.tools.positions[w.thing];
      expect(Math.hypot(w.worldPosition[0] - at[0], w.worldPosition[2] - at[2]), w.thing).toBeLessThan(0.5); // beside its thing
      expect(w.worldPosition[1], w.thing).toBeGreaterThan(at[1] + 0.5); // and above it, not on it
    }
    works('the start: three take lines, each within 0.5 m in plan of its thing and over 0.5 m above it');
  });

  it('2. W to the open crate, E three times: torch to the other hand, pry bar to the main hand, disc to where it rides; each line goes with its thing', () => {
    const lie = s.tools.positions.prybar;
    const g = d.walkTo([lie[0], lie[2]], 2.0);
    expect(g.arrived).toBe(true);
    const left: number[] = [];
    for (let i = 0; i < 3; i++) { expect(E()).toBe('pickup'); left.push(words().length); }
    expect(left).toEqual([2, 1, 0]);
    expect([inv.torch.location, inv.prybar.location, inv.disc.location]).toEqual(['other_hand', 'main_hand', 'rides_at']);
    expect(inv.torch.lit).toBe(false);
    expect(s.stateId).toBe('camp_tools_taken');
    works(`the three things taken with E from ${here()} (${g.frames} frames of W): torch other hand, pry bar main hand, disc rides`);
  });

  it('3. W to the lamp on the map table, E: the torch is lit', () => {
    const g = d.walkTo(LAMP, 1.2);
    expect(g.arrived).toBe(true);
    expect(E()).toBe('light_torch');
    expect(inv.torch.lit).toBe(true);
    expect(s.stateId).toBe('camp_torch_lit');
    works(`the torch lit at the lamp with E from ${here()}, ${f3(d.dist(LAMP))} m from it`);
  });

  it('4. E at the table: the map is taken up and read, the pry bar goes to its loop; the map is carried; Q facing the table lays it back in its place', () => {
    expect(m.campMapRead).toBe(false);
    expect(E()).toBe('pickup_map');
    expect([m.campMapLocation, m.campMapRead, inv.prybar.location]).toEqual(['main_hand', true, 'rides_at']);
    d.walkTo([d.w.x + 1.0, d.w.z + 1.2], 0.2);
    expect(Math.hypot(m.campMapPosition[0] - d.w.x, m.campMapPosition[2] - d.w.z)).toBeLessThan(0.7); // it goes with him
    expect(words().length).toBe(0); // the map has no line
    d.walkTo(TABLE, 1.3);
    d.aim(TABLE); d.frame();
    expect(Q()).toBe('place_on_table');
    expect(m.campMapLocation).toBe('table');
    expect(m.campMapPosition).toEqual([CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]]);
    works('the map taken with E (read), carried 1.5 m and back, laid in its place on the table with Q; no line for it');
  });

  it('5. Q again lets the lit torch go; "Pick up your torch." stands above it after the kit\'s 3 s; far off the line comes to him once; E takes it back, still lit', () => {
    expect(Q()).toBe('drop');
    expect([inv.torch.location, inv.torch.lit]).toEqual(['ground', true]);
    const at = [...s.tools.positions.torch];
    expect(resolveHorizontalCollision(at[0], d.w.y, at[2], 0.001, EYE, d.colliders).collidedWith).toEqual([]); // in no solid
    expect(Q()).toBe('none'); // nothing more in a hand: the disc and the pry bar ride
    d.wait(dropSeconds - 0.5);
    expect(words().length).toBe(0);
    d.wait(0.6);
    let w = words();
    expect(w.map((x) => `${x.kind} ${x.thing} ${x.text}`)).toEqual(['dropped_above torch Pick up your torch.']);
    expect(Math.hypot(w[0].worldPosition[0] - at[0], w[0].worldPosition[2] - at[2])).toBeLessThan(0.05);
    expect(w[0].worldPosition[1]).toBeGreaterThan(at[1] + 0.3);
    // away over open sand, farther than the kit's 4 m: the line comes to him once, at reading distance, and fades
    const g = d.walkTo([27.5, 57.5], 0.3);
    expect(g.arrived).toBe(true);
    const far = Math.hypot(at[0] - d.w.x, at[2] - d.w.z);
    expect(far).toBeGreaterThan(dropFarM);
    d.frame();
    w = words();
    expect(w.map((x) => `${x.kind} ${x.thing} ${x.text} ${x.atReadingDistance}`)).toEqual(['dropped_far_once torch Pick up your torch. true']);
    d.wait(20);
    expect(words().length).toBe(0); // come, stood, faded, gone
    // back to it: the line stands above it again; E takes it
    d.walkTo([at[0], at[2]], 1.0);
    d.frame();
    expect(words().map((x) => x.kind)).toEqual(['dropped_above']);
    const took: string[] = [];
    for (let i = 0; i < 3 && inv.torch.location === 'ground'; i++) took.push(E());
    expect(took[took.length - 1]).toBe('pickup');
    expect([inv.torch.location, inv.torch.lit]).toEqual(['other_hand', true]);
    expect(words().length).toBe(0);
    say(`   presses to take the torch back from ${here()}: ${took.join(', ')}; map now ${m.campMapLocation}`);
    if (m.campMapLocation !== 'table') { d.walkTo(TABLE, 1.3); d.aim(TABLE); d.frame(); expect(Q()).toBe('place_on_table'); }
    works(`the lit torch let go with Q, its line above it after ${dropSeconds} s, the far line once at ${f3(far)} m, taken back with E still lit`);
  });

  it('6. with the pry bar on its loop, E at each of the three crates that can be opened levers its lid up; the two under the stack stay shut', () => {
    expect(lids()).toBe('00000');
    // The way to each crate, steered round the things between; each ends on the side away from the map table, so
    // that the crate is the nearest thing to the press.
    const way: Record<string, (readonly [number, number])[]> = {
      right_edge: [[26.4, 52.7]],
      stack_top: [[25.6, 51.0], [20.9, 50.2]],
      left_of_tent: [[21.8, 50.6], [21.6, 52.8], [19.9, 55.2]],
    };
    const told: string[] = [];
    for (const id of ['right_edge', 'stack_top', 'left_of_tent']) {
      const c = CAMP_CRATE_LIDS.find((x) => x.id === id)!;
      go(false, ...way[id]);
      const g = d.walkTo([c.centre[0], c.centre[2]], 1.2);
      const did = E();
      told.push(`${c.id} from ${here()}, ${f3(d.dist([c.centre[0], c.centre[2]]))} m from it${g.arrived ? '' : ' (held short)'}: ${did}`);
    }
    say(`   ${told.join(' ; ')}`);
    expect(told.map((t) => t.split(': ')[1])).toEqual(['pry_camp_crate', 'pry_camp_crate', 'pry_camp_crate']);
    expect(lids()).toBe('00111');
    expect(m.campClosedCratesOpened).toBe(3);
    expect(E()).not.toBe('pry_camp_crate'); // an open crate is not opened again
    expect(lids()).toBe('00111');
    works('three crate lids levered open with E, one press each; the two under the stack stay shut');
  });

  it('7. a solid stops him: W held straight at the tent, he is held at its side', () => {
    const tent: readonly [number, number] = [17.497, 52.397];
    go(false, [20.9, 53.2]); // east of the tent, a clear line to its middle
    const g = d.walkTo(tent, 0.3, false, 1200);
    expect(g.arrived).toBe(false);
    expect(d.touching().join(' ')).toMatch(/Canvas ridge tent/);
    expect(d.dist(tent)).toBeGreaterThan(1.4);
    works(`held at the tent at ${here()}, ${f3(d.dist(tent))} m from its middle, after ${g.frames} frames of W`);
  });

  it('8. Shift and W to the canyon mouth with all three things: the area becomes 2 and the id front_canyon_entry; back 2 m inside the camp the camp ids are his again', () => {
    const frames = go(true, [21.9, 52.6], [22.5, 49.5], MOUTH); // round the crate stack, onto open sand, to the mouth
    go(false, [4.2, 27.5]);
    expect([s.areaId, s.stateId]).toEqual(['2', 'front_canyon_entry']);
    expect([inv.torch.location, inv.torch.lit, inv.prybar.location, inv.disc.location, inv.brush.location])
      .toEqual(['other_hand', true, 'rides_at', 'rides_at', 'rides_at']);
    expect(d.touching()).toEqual([]);
    const out = s.visitedStates.join(' > ');
    go(true, [8.0, 33.0]);
    expect([s.areaId, s.stateId]).toEqual(['1', 'camp_torch_lit']);
    say(`   ids on the way out: ${out}`);
    say(`   ids after the return: ${s.visitedStates.join(' > ')}`);
    expect(out).toBe('camp_arrival > camp_tools_taken > camp_torch_lit > front_canyon_entry');
    expect(s.visitedStates.slice(-4)).toEqual(['camp_arrival', 'camp_map_read', 'camp_tools_taken', 'camp_torch_lit']); // the map was read: its id is written now
    works(`ran from the camp to the canyon mouth in ${frames} frames (${f3(frames / HZ)} s), area 2, front_canyon_entry; back in the camp the ids return`);
    say(`mechanics of the camp played by keys: ${n} of ${n} work; none found that a person cannot do`);
  });
});
