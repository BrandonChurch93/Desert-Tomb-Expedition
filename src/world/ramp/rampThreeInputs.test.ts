// The Entry Ramp by three inputs (Lead's orders of Dec 22, 7:12 PM and 7:41 PM MT): tracked hands, controllers,
// desktop keys. Every step is played through the page's own step code: `stepLiveTicks` and `interactLive` for the
// keys, and `stepSessionFrame` (src/walk/session-input.ts) for a session's controllers and tracked hands. Node
// only: no page, no drawing, no software headset session. The walk from the camp to the tomb's door is by the keys
// in every column (it is not the ramp's); from the door on, every step is the column's own input.
// SEEDED where a test's name says so. The steps: both doorways, the descent and the climb, the raised stone by
// foot and by pry bar, the darts, the three wall torches, the brazier, and the escape climb.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { interactLive, liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import {
  newSessionRigState,
  sessionNumbers,
  sessionRigPose,
  stepSessionFrame,
  type SessionHandSample,
  type SessionRigState,
  type SessionSample,
} from '../../walk/session-input';
import { CAMP_OIL_LAMP } from '../camp/spec';
import { CAMP_CRATE_BAR_TOUCH_M } from '../camp/campTouchUse';
import {
  RAMP_BRAZIER,
  RAMP_DARTS,
  RAMP_TRAP_PRYBAR_REACH_M,
  RAMP_TRAP_REARM_WAIT_S,
  RAMP_TRAP_STONE,
  RAMP_WALL_TORCHES,
  isOnRampTrapStone,
  rampDartPose,
} from './spec';

const ROOT = process.cwd() + '/';
const showcaseConfig = JSON.parse(readFileSync(ROOT + 'config/showcase.json', 'utf8'));
const nums = liveNumbers(showcaseConfig);
const sess = sessionNumbers(showcaseConfig);
const HZ = nums.tickHz;
const EYE = nums.eyeHeightM;
const f3 = (v: number) => Math.round(v * 1000) / 1000;

type Kind = 'keys' | 'controller' | 'hand';
const KINDS: readonly Kind[] = ['hand', 'controller', 'keys'];
const KIND_NAME: Record<Kind, string> = { hand: 'tracked hands', controller: 'controllers', keys: 'desktop keys' };

interface W {
  kind: Kind;
  sim: WalkSimulation;
  colliders: BoxCollider[];
  st: SessionRigState;
  /** the session's head, in its own floor space */
  head: [number, number, number];
  /** ticks stepped by this walker's own input (the arm swing's phase runs on it) */
  t: number;
  /** a session's hands, shut (a controller's squeeze, a tracked hand's pinch) unless said: shut on their tools */
  shut?: { left: boolean; right: boolean };
}

/** The page's own collider switch for the tomb door slab and the escape-only solids (src/scenes/blockoutCore.ts). */
function sync(w: W): void {
  const m = w.sim.state.mechanisms;
  for (const c of w.colliders) {
    if (c.escapeOnly) {
      if (/^Heap of boulders where the door was/i.test(c.name)) c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
      else if (/^Fallen king across the aisle/i.test(c.name)) c.active = m.escapeActive && m.escapeKingsToppled >= 1;
      else if (/^King falling from the right/i.test(c.name)) c.active = m.escapeActive && m.escapeKingsToppled >= 2;
      else c.active = m.escapeActive;
    } else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = m.tombDoorOpenProgress < 0.85;
    }
  }
}

const yawQuat = (yaw: number): [number, number, number, number] => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];

interface Move {
  /** where the walker looks and walks, a turn in the world (0 looks along -z) */
  yaw?: number;
  go?: boolean;
  run?: boolean;
  /** tracked hands: the swing, metres each way and seconds a cycle */
  swing?: { amp: number; periodS: number };
  /** a hand put at a place of the world */
  leftAt?: readonly [number, number, number];
  rightAt?: readonly [number, number, number];
  /** a controller's trigger held this tick */
  trigger?: 'left' | 'right';
  /** a hand shut or open this tick, where it differs from the walker's own `shut` */
  leftShut?: boolean;
  rightShut?: boolean;
}

const BRISK = { amp: 0.3, periodS: 0.5 };
const GENTLE = { amp: 0.2, periodS: 1.0 };

/** One tick of the walker's own input. Returns the actions of that tick (a session's) */
function tick(w: W, mv: Move = {}): string[] {
  const s = w.sim.state;
  const yawWorld = mv.yaw ?? s.walker.yaw;
  if (w.kind === 'keys') {
    stepLiveTicks(w.sim, w.colliders, nums, { forward: mv.go ? 1 : 0, right: 0, turn: 0, run: !!mv.run, yawDelta: yawWorld - s.walker.yaw }, 1);
    sync(w);
    w.t += 1;
    return [];
  }
  const local = w.st.started ? yawWorld - w.st.rigYaw : 0;
  const fx = -Math.sin(local), fz = -Math.cos(local);
  const rx = Math.cos(local), rz = -Math.sin(local);
  const kind = w.kind;
  const headSample = { position: [w.head[0], w.head[1], w.head[2]] as [number, number, number], quaternion: yawQuat(local) };
  const rig = sessionRigPose(w.st, { head: headSample, left: null, right: null }, s.walker);
  const toLocal = (p: readonly [number, number, number]): [number, number, number] => {
    const dx = p[0] - rig.x, dz = p[2] - rig.z;
    const c = Math.cos(rig.yaw), sn = Math.sin(rig.yaw);
    return [dx * c - dz * sn, p[1] - rig.y, dx * sn + dz * c];
  };
  let sw = 0;
  if (kind === 'hand' && mv.go) {
    const g = mv.swing ?? (mv.run ? BRISK : GENTLE);
    sw = g.amp * Math.sin((2 * Math.PI * w.t) / (g.periodS * HZ));
  }
  const rest = (side: -1 | 1, off: number): [number, number, number] => [
    w.head[0] + rx * 0.25 * side + fx * (0.1 + off), 1.0, w.head[2] + rz * 0.25 * side + fz * (0.1 + off),
  ];
  const hand = (side: 'left' | 'right'): SessionHandSample => {
    const at = side === 'left' ? mv.leftAt : mv.rightAt;
    const position = at ? toLocal(at) : rest(side === 'left' ? -1 : 1, side === 'left' ? sw : -sw);
    const stick: [number, number] = kind === 'controller' && side === 'left' && mv.go ? [0, -1] : [0, 0];
    const shut = (side === 'left' ? mv.leftShut : mv.rightShut) ?? (w.shut ? w.shut[side] : true);
    return {
      kind,
      position,
      quaternion: yawQuat(local),
      // a hand that holds its tool: a controller's squeeze, a tracked hand's pinch, held shut
      squeeze: kind === 'controller' && shut ? 1 : 0,
      pinch: kind === 'hand' ? (shut ? 1 : 0) : mv.trigger === side ? 1 : 0,
      stick,
      stickPressed: kind === 'controller' && side === 'left' && !!mv.run && !!mv.go,
    };
  };
  const sample: SessionSample = { head: headSample, left: hand('left'), right: hand('right') };
  const r = stepSessionFrame(w.sim, w.colliders, nums, sess, w.st, sample, 1);
  sync(w);
  w.t += 1;
  return r.actions.map((a) => a.action);
}

function idle(w: W, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * HZ); i++) tick(w);
}

interface Went { ok: boolean; seconds: number; metres: number; setBack: boolean; left: number }

/** Looks toward the point and walks, a tick at a time, by the column's own input; stops within `stop` metres. */
function walkTo(w: W, tx: number, tz: number, o: { run?: boolean; stop?: number; maxSeconds?: number } = {}): Went {
  const s = w.sim.state;
  const stop = o.stop ?? (w.kind === 'hand' ? 0.25 : 0.12);
  const setBacks = s.danger.setBackCount;
  let metres = 0, ticks = 0, best = Infinity, bestTick = 0;
  const max = (o.maxSeconds ?? 120) * HZ;
  for (; ticks < max; ticks++) {
    const dx = tx - s.walker.x, dz = tz - s.walker.z;
    const d = Math.hypot(dx, dz);
    if (d < stop) break;
    const px = s.walker.x, pz = s.walker.z;
    // tracked hands: the brisk swing far off, the gentle one for the last metre
    const run = !!o.run && (w.kind !== 'hand' || d > 1.2);
    tick(w, { yaw: Math.atan2(-dx, -dz), go: true, run });
    if (s.danger.setBackCount !== setBacks) return { ok: false, seconds: f3((ticks + 1) / HZ), metres: f3(metres), setBack: true, left: f3(d) };
    metres += Math.hypot(s.walker.x - px, s.walker.z - pz);
    if (d < best - 0.004) { best = d; bestTick = ticks; }
    if (ticks - bestTick > 2 * HZ) break; // held by a solid
  }
  // let go: the stick to its middle, the arms to the sides, until the walker stands
  for (let i = 0; i < HZ / 2; i++) { const px = s.walker.x, pz = s.walker.z; tick(w); metres += Math.hypot(s.walker.x - px, s.walker.z - pz); }
  const left = Math.hypot(tx - s.walker.x, tz - s.walker.z);
  return { ok: left < Math.max(stop, 0.12) + 0.15, seconds: f3(ticks / HZ), metres: f3(metres), setBack: false, left: f3(left) };
}

/** From the camp's start by the keys: the tools, the lamp, the canyon, to the shut door's seal. */
function toTheDoor(kind: Kind): W {
  const w: W = { kind: 'keys', sim: new WalkSimulation(showcaseConfig.seed, HZ), colliders: buildLayoutColliders() as BoxCollider[], st: newSessionRigState(), head: [0, EYE, 0], t: 0 };
  const press = () => { const r = interactLive(w.sim, nums); sync(w); return r.action; };
  expect(walkTo(w, 22.987, 54.946, { run: true }).ok).toBe(true);
  expect([press(), press(), press()]).toEqual(['pickup', 'pickup', 'pickup']);
  expect(walkTo(w, 24.795, 52.949, { run: true }).ok).toBe(true);
  expect(press()).toBe('light_torch');
  for (const [x, z] of [[4.589, 28.553], [0, 22], [0, 10], [0, 7], [0, 1.1]]) expect(walkTo(w, x, z, { run: true }).ok).toBe(true);
  expect(w.sim.state.danger.setBackCount).toBe(0);
  // from here the column's own input: a session opens looking where the walker looked, its hands shut on their tools
  w.kind = kind;
  w.st = newSessionRigState();
  w.st.closed.main = true;
  w.st.closed.other = true;
  w.t = 0;
  tick(w);
  return w;
}

/** The door's seal turned (by the keys' press in every column: the seal is the Tomb Front's), the slab down. */
function openTheDoor(w: W): void {
  const r = interactLive(w.sim, nums); sync(w);
  expect(r.action).toBe('door_open');
  idle(w, 8.2);
  expect(w.sim.state.mechanisms.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.85);
}

function intoTheTomb(kind: Kind): W {
  const w = toTheDoor(kind);
  openTheDoor(w);
  expect(walkTo(w, 0, -2.4).ok).toBe(true);
  expect(w.sim.state.areaId).toBe('3');
  return w;
}

const STONE_EDGE: [number, number] = [0.45, -6.549];
const STONE: [number, number] = [RAMP_TRAP_STONE.centre[0], RAMP_TRAP_STONE.centre[2]];
const LEFT_OF_STONE: Array<[number, number]> = [[-0.9, -6.5], [-0.9, -9.2]];
const FOOT: [number, number] = [0, -27.6];
const torchSpot = (i: number): [number, number] => {
  const t = RAMP_WALL_TORCHES[i]!;
  return [t.centre[0] > 0 ? t.centre[0] - 0.7 : t.centre[0] + 0.7, t.centre[2]];
};
const floorY = (z: number) => z * 0.125;

/** The use of the column: the keys' press, a controller's trigger with the hand at the thing, a tracked hand's touch. */
function use(w: W, hand: 'left' | 'right', at?: readonly [number, number, number]): string[] {
  if (w.kind === 'keys') { const r = interactLive(w.sim, nums); sync(w); return [r.action]; }
  const mv: Move = !at ? {} : hand === 'left' ? { leftAt: at } : { rightAt: at };
  if (w.kind === 'controller') { const a = tick(w, { ...mv, trigger: hand }); tick(w, mv); return a; }
  return tick(w, mv);
}

/** The session's hand as near the thing as an arm of `arm` metres from the head lets it be. */
function reachToward(w: W, target: readonly [number, number, number], arm: number, headDrop = 0): [number, number, number] {
  const s = w.sim.state.walker;
  const head: [number, number, number] = [s.x, s.y + EYE - headDrop, s.z];
  const d = Math.hypot(target[0] - head[0], target[1] - head[1], target[2] - head[2]);
  const k = Math.min(1, arm / d);
  return [head[0] + (target[0] - head[0]) * k, head[1] + (target[1] - head[1]) * k, head[2] + (target[2] - head[2]) * k];
}

const rows: Array<{ step: string; kind: Kind; pass: boolean; value: string }> = [];
const row = (step: string, kind: Kind, pass: boolean, value: string) => { rows.push({ step, kind, pass, value }); };

describe('the entry ramp by three inputs: tracked hands, controllers, desktop keys', () => {
  for (const kind of KINDS) {
    const K = KIND_NAME[kind];

    it(`${K}: the upper doorway holds while the door is shut, and lets the walker in once it is open`, () => {
      const w = toTheDoor(kind);
      const s = w.sim.state;
      // shut: the walker walks at the slab for 3 s
      for (let i = 0; i < 3 * HZ; i++) tick(w, { yaw: 0, go: true, run: true });
      idle(w, 0.5);
      const heldAtZ = s.walker.z;
      let stepZ = heldAtZ;
      if (kind !== 'keys') {
        // a session's walker also steps 1.0 m across the room toward the slab, head and hands together
        for (let i = 1; i <= 30; i++) { w.head = [0, EYE, -i / 30]; tick(w, { yaw: 0 }); }
        stepZ = s.walker.z;
      }
      const shutOk = heldAtZ > 0.3 && stepZ > 0.3 && s.areaId === '2';
      openTheDoor(w);
      const went = walkTo(w, 0, -2.4);
      const inOk = went.ok && s.areaId === '3' && s.danger.setBackCount === 0;
      row('upper doorway, door shut: held', kind, shutOk, `walked at the slab 3 s: stands at z ${f3(heldAtZ)}${kind !== 'keys' ? `; after a 1.0 m step of the head: z ${f3(stepZ)}` : ''} (slab face z 0.30)`);
      row('upper doorway, door open: in', kind, inOk, `in ${went.seconds} s to z ${f3(s.walker.z)}, area ${s.areaId}`);
      expect(shutOk).toBe(true);
      expect(inOk).toBe(true);
    });

    it(`${K}: the descent past the stone on its left, the lower doorway both ways, and the climb`, () => {
      const w = intoTheTomb(kind);
      const s = w.sim.state;
      const from = { z: s.walker.z, y: s.walker.y, tick: w.t };
      let metres = 0;
      for (const [x, z] of [...LEFT_OF_STONE, FOOT]) { const g = walkTo(w, x, z); expect(g.ok).toBe(true); metres += g.metres; }
      const downS = (w.t - from.tick) / HZ;
      const downOk = s.danger.setBackCount === 0 && !s.mechanisms.dartStonePressed && Math.abs(s.walker.y - floorY(s.walker.z)) < 0.05;
      row('descent (walk pace), stone passed on its left', kind, downOk, `${f3(metres)} m in ${f3(downS)} s (${f3(metres / downS)} m/s), down ${f3(from.y - s.walker.y)} m, 0 set-backs`);
      expect(downOk).toBe(true);

      const a = walkTo(w, 0, -28.9);
      const inHall = s.areaId;
      const b = walkTo(w, FOOT[0], FOOT[1]);
      const doorOk = a.ok && inHall === '4' && b.ok && s.areaId === '3';
      row('lower doorway: into the hall and back', kind, doorOk, `to z -28.9 in ${a.seconds} s (area ${inHall}); back to z ${f3(s.walker.z)} in ${b.seconds} s (area ${s.areaId})`);
      expect(doorOk).toBe(true);

      const up0 = { y: s.walker.y, tick: w.t };
      let upM = 0;
      for (const [x, z] of [[-0.9, -9.2], [-0.9, -6.5], [0, -2.4]] as Array<[number, number]>) { const g = walkTo(w, x, z); expect(g.ok).toBe(true); upM += g.metres; }
      const upS = (w.t - up0.tick) / HZ;
      const upOk = s.danger.setBackCount === 0 && s.areaId === '3';
      row('climb (walk pace)', kind, upOk, `${f3(upM)} m in ${f3(upS)} s (${f3(upM / upS)} m/s), up ${f3(s.walker.y - up0.y)} m, 0 set-backs`);
      expect(upOk).toBe(true);

      // the same down and up at the run
      const r0 = w.t; let rm = 0;
      for (const [x, z] of [...LEFT_OF_STONE, FOOT]) { const g = walkTo(w, x, z, { run: true }); expect(g.ok).toBe(true); rm += g.metres; }
      const rd = (w.t - r0) / HZ;
      const r1 = w.t; let rum = 0;
      for (const [x, z] of [[-0.9, -9.2], [-0.9, -6.5], [0, -2.4]] as Array<[number, number]>) { const g = walkTo(w, x, z, { run: true }); expect(g.ok).toBe(true); rum += g.metres; }
      const ru = (w.t - r1) / HZ;
      const runOk = s.danger.setBackCount === 0;
      row('descent and climb (run pace)', kind, runOk, `down ${f3(rm)} m in ${f3(rd)} s (${f3(rm / rd)} m/s); up ${f3(rum)} m in ${f3(ru)} s (${f3(rum / ru)} m/s), 0 set-backs`);
      expect(runOk).toBe(true);
    });

    it(`${K}: the raised stone by foot fires the darts and sets the walker back to the top; the trap stands ready again and fires again`, () => {
      const w = intoTheTomb(kind);
      const s = w.sim.state;
      const m = s.mechanisms;
      expect(walkTo(w, ...STONE_EDGE).setBack).toBe(false);
      const g = walkTo(w, ...STONE, { stop: 0.05 });
      const stoneOk = g.setBack && s.danger.setBackCount === 1 && s.danger.lastSetBack?.id === 'sb_ramp_dart'
        && s.walker.x === 0 && s.walker.y === 0 && s.walker.z === 0 && s.stateId === 'ramp_top';
      row('pressure stone by foot', kind, stoneOk, `set-back ${s.danger.lastSetBack?.id} after ${g.seconds} s on the way to the stone; walker at [${s.walker.x}, ${s.walker.y}, ${s.walker.z}], state ${s.stateId}`);
      expect(stoneOk).toBe(true);

      const firedAt = m.rampDartsFiredAtS;
      const fired = m.dartStonePressed && m.dartsFired && firedAt !== null && s.events.some((e) => e.type === 'setback' && e.cue === 'U03');
      idle(w, 1);
      const struck = RAMP_DARTS.every((d) => rampDartPose(d, s.elapsedSeconds, firedAt).progress === 1);
      idle(w, RAMP_TRAP_REARM_WAIT_S - 1 + 0.05);
      const ready = !m.dartStonePressed && !m.dartsFired && m.rampDartsFiredAtS === null && m.rampTrapRearmAtS === null;
      expect(walkTo(w, ...STONE_EDGE).setBack).toBe(false);
      const again = walkTo(w, ...STONE, { stop: 0.05 });
      const dartsOk = fired && struck && ready && again.setBack && s.danger.setBackCount === 2 && m.rampDartsFiredAtS! > firedAt!;
      row('darts', kind, dartsOk, `${RAMP_DARTS.length} darts fired with cue U03, all struck within 1 s, trap ready again after ${RAMP_TRAP_REARM_WAIT_S} s, fired again on the second step (set-backs ${s.danger.setBackCount})`);
      expect(dartsOk).toBe(true);
    });

    it(`${K}: the raised stone pressed with the pry bar from beside it spends the darts; the walker then crosses it`, () => {
      const w = intoTheTomb(kind);
      const s = w.sim.state;
      const m = s.mechanisms;
      const barHand = s.tools.inventory.prybar.location === 'main_hand' ? 'right' : 'left';
      let how = '';
      let acts: string[] = [];
      let stood = 0;
      if (kind === 'hand') {
        // beside the stone, off it; the hand that holds the bar lowered over the stone's near edge, a step at a time
        expect(walkTo(w, -0.9, -6.5).setBack).toBe(false);
        expect(walkTo(w, -0.75, -7.8).setBack).toBe(false);
        expect(isOnRampTrapStone(s.walker.x, s.walker.z)).toBe(false);
        stood = Math.hypot(s.walker.x - STONE[0], s.walker.z - STONE[1]);
        const edgeX = RAMP_TRAP_STONE.centre[0] - RAMP_TRAP_STONE.size[0] / 2 + 0.05;
        const tried: string[] = [];
        const top = RAMP_TRAP_STONE.centre[1] + RAMP_TRAP_STONE.size[1] / 2;
        const floorHere = floorY(s.walker.z);
        for (const over of [0.9, 0.7, 0.6, 0.5, 0.47, 0.45]) {
          const at: [number, number, number] = [edgeX, top + over, s.walker.z];
          // the head comes down with the hand once the hand is lower than a 0.75 m arm hangs from a shoulder 0.25 m under the eye
          const drop = Math.max(0, f3(0.65 - (at[1] - floorHere)));
          w.head = [w.head[0], EYE - drop, w.head[2]];
          acts = use(w, barHand, at);
          tried.push(`${over} m (${f3(at[1] - floorHere)} m over the floor where the walker stands${drop > 0 ? `, head down ${drop} m` : ''}): ${acts.includes('press_dart_stone_prybar') ? 'pressed' : 'nothing'}`);
          if (m.dartStonePressed) break;
        }
        w.head = [w.head[0], EYE, w.head[2]];
        how = `hand with the bar held over the stone's near edge, height over the stone's top -> ${tried.join('; ')}; `;
      } else {
        expect(walkTo(w, ...STONE_EDGE).setBack).toBe(false);
        stood = Math.hypot(s.walker.x - STONE[0], s.walker.z - STONE[1]);
        acts = use(w, barHand);
        how = kind === 'controller' ? `trigger of the ${barHand} controller, the hand at the walker's side -> ${acts.join(',')}; ` : `the use key -> ${acts.join(',')}; `;
      }
      const pressed = m.dartStonePressed && m.dartsFired && s.danger.setBackCount === 0 && m.rampTrapRearmAtS === null;
      const cross = walkTo(w, ...STONE, { stop: 0.2 });
      idle(w, 2);
      const on = isOnRampTrapStone(s.walker.x, s.walker.z);
      const past = walkTo(w, 0.45, -9.2);
      const ok = pressed && cross.ok && on && past.ok && s.danger.setBackCount === 0;
      row('pressure stone by pry bar', kind, ok, `${how}stood ${f3(stood)} m from the stone's centre, off it; darts spent, no set-back; then stood on the stone 2 s and crossed it, set-backs ${s.danger.setBackCount}`);
      expect(ok).toBe(true);
    });

    it(`${K}: the three wall torches, each lit from its own place by the walker's lit torch`, () => {
      const w = intoTheTomb(kind);
      const s = w.sim.state;
      const m = s.mechanisms;
      for (const [x, z] of LEFT_OF_STONE) expect(walkTo(w, x, z).ok).toBe(true);
      const torchHand = s.tools.inventory.torch.location === 'main_hand' ? 'right' : 'left';
      const seen: string[] = [];
      const notes: string[] = [];
      for (let i = 0; i < 3; i++) {
        // tracked hands swing the lit torch as they walk: is the torch lit before the walker has stopped at it?
        const g = walkTo(w, ...torchSpot(i));
        expect(g.ok).toBe(true);
        const before = m.rampWallTorchesLit[i];
        const fire = RAMP_WALL_TORCHES[i]!.firePoint;
        let note = before ? 'lit in passing by the swung torch' : '';
        if (!before) {
          if (kind === 'hand') {
            for (const arm of [0.45, 0.6, 0.75, 1.0]) {
              const at = reachToward(w, fire, arm);
              use(w, torchHand, at);
              if (m.rampWallTorchesLit[i]) { note = `touch with the arm out ${arm} m (hand ${f3(Math.hypot(at[0] - fire[0], at[1] - fire[1], at[2] - fire[2]))} m from the fire point)`; break; }
            }
          } else {
            const acts = use(w, torchHand);
            note = `${kind === 'controller' ? `trigger, the hand at the walker's side` : 'use key'} -> ${acts.filter((a) => a !== 'none').join(',')}, ${f3(Math.hypot(s.walker.x - fire[0], s.walker.z - fire[2]))} m from it on the floor`;
          }
        }
        seen.push(m.rampWallTorchesLit.map((b) => (b ? '1' : '0')).join(''));
        notes.push(`torch ${i + 1}: ${note}, fire point ${f3(fire[1] - floorY(fire[2]))} m over the floor`);
      }
      const ok = m.rampWallTorchesLit.every(Boolean) && s.danger.setBackCount === 0;
      row('three wall torches', kind, ok, `${notes.join('; ')}; lit after each stop: ${seen.join(' ')}`);
      expect(ok).toBe(true);
    });

    it(`${K}: the brazier (not in the order's list), lit by the walker's lit torch`, () => {
      const w = intoTheTomb(kind);
      const s = w.sim.state;
      const m = s.mechanisms;
      const fire = RAMP_BRAZIER.firePoint;
      const g = walkTo(w, fire[0] - 0.85, fire[2]);
      expect(g.ok).toBe(true);
      const torchHand = s.tools.inventory.torch.location === 'main_hand' ? 'right' : 'left';
      let note = m.rampBrazierLit ? 'lit in passing by the swung torch' : '';
      if (!m.rampBrazierLit) {
        if (kind === 'hand') {
          for (const arm of [0.3, 0.45, 0.6, 0.75]) {
            const at = reachToward(w, fire, arm);
            use(w, torchHand, at);
            if (m.rampBrazierLit) { note = `touch with the arm out ${arm} m (hand ${f3(Math.hypot(at[0] - fire[0], at[1] - fire[1], at[2] - fire[2]))} m from the fire point)`; break; }
          }
        } else {
          const acts = use(w, torchHand);
          note = `${kind === 'controller' ? `trigger, the hand at the walker's side` : 'use key'} -> ${acts.filter((a) => a !== 'none').join(',')}, ${f3(Math.hypot(s.walker.x - fire[0], s.walker.z - fire[2]))} m from it on the floor`;
        }
      }
      const ok = m.rampBrazierLit && s.stateId === 'ramp_brazier_lit' && s.danger.setBackCount === 0;
      row('brazier (extra, not in the list)', kind, ok, `${note}; fire point ${f3(fire[1] - floorY(fire[2]))} m over the floor; state ${s.stateId}`);
      expect(ok).toBe(true);
    });

    it(`${K}: SEEDED (the escape begun, the walker at the ramp's foot with the mask): the climb out through both doorways`, () => {
      for (const pace of ['run', 'walk'] as const) {
        const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
        const idx = full.findIndex((c) => c.targetStateId === 'escape_ramp_start');
        const w: W = { kind, sim: new WalkSimulation(showcaseConfig.seed, HZ), colliders: buildLayoutColliders() as BoxCollider[], st: newSessionRigState(), head: [0, EYE, 0], t: 0 };
        w.sim.runScript(full.slice(0, idx + 1));
        const s = w.sim.state;
        const m = s.mechanisms;
        sync(w);
        expect(s.stateId).toBe('escape_ramp_start');
        // SEEDED too: the raised stone stood up and ready, as if never pressed on the way in
        m.dartStonePressed = false; m.dartsFired = false; m.rampDartsFiredAtS = null; m.rampTrapRearmAtS = null;
        w.st.closed.main = true; w.st.closed.other = true;
        tick(w);
        const t0 = w.t; let metres = 0; let sandMax = 0; let overStone = false;
        const legs: Array<[number, number]> = [[0.45, -14], [STONE[0], STONE[1]], [0, 0], [0, 5.5]];
        let ok = true;
        for (const [x, z] of legs) {
          const g = walkTo(w, x, z, { run: pace === 'run', stop: 0.3 });
          metres += g.metres; sandMax = Math.max(sandMax, m.escapeSandLevelM.ramp);
          if (x === STONE[0] && z === STONE[1]) overStone = isOnRampTrapStone(s.walker.x, s.walker.z);
          if (!g.ok) { ok = false; break; }
        }
        const secs = (w.t - t0) / HZ;
        const out = ok && overStone && !m.dartsFired && s.walker.z > 5 && s.danger.setBackCount === 0 && s.tools.inventory.mask.location === 'main_hand';
        row(`escape climb (${pace} pace), SEEDED at the foot`, kind, out, `${f3(metres)} m in ${f3(secs)} s (${f3(metres / secs)} m/s) from [0, -3.5, -28] to z ${f3(s.walker.z)} outside the door; set-backs ${s.danger.setBackCount}; sand on the ramp at most ${f3(sandMax)} m (it catches at ${EYE} m); crossed the raised stone (made ready, SEEDED): ${overStone}, darts fired ${m.dartsFired}; door heap fallen ${f3(m.escapeTombFrontCollapseProgress)}; state ${s.stateId}`);
        expect(out).toBe(true);
      }
    });
  }

  for (const kind of KINDS) {
    it(`${KIND_NAME[kind]}: SEEDED (the escape begun, at the ramp's foot): a walker who stands still is caught by the sand, set back, and can still climb out`, () => {
      const full = buildFullRouteScript({ includeTreasury: false, escapeRun: true });
      const idx = full.findIndex((c) => c.targetStateId === 'escape_ramp_start');
      const w: W = { kind, sim: new WalkSimulation(showcaseConfig.seed, HZ), colliders: buildLayoutColliders() as BoxCollider[], st: newSessionRigState(), head: [0, EYE, 0], t: 0 };
      w.sim.runScript(full.slice(0, idx + 1));
      const s = w.sim.state;
      sync(w);
      w.st.closed.main = true; w.st.closed.other = true;
      const before = s.danger.setBackCount;
      let secs = 0;
      while (s.danger.setBackCount === before && secs < 300) { idle(w, 1); secs += 1; }
      const caught = s.danger.setBackCount === before + 1;
      const id = s.danger.lastSetBack?.id;
      const at = [f3(s.walker.x), f3(s.walker.y), f3(s.walker.z)];
      const sandAfter = f3(s.mechanisms.escapeSandLevelM.ramp);
      let ok = caught;
      for (const [x, z] of [[0, -14], [0, 0], [0, 5.5]] as Array<[number, number]>) { if (!walkTo(w, x, z, { run: true, stop: 0.3 }).ok) { ok = false; break; } }
      ok = ok && s.walker.z > 5 && s.danger.setBackCount === before + 1;
      row('escape climb, the walker stands still at the foot (SEEDED)', kind, ok, `caught after ${secs} s (set-back ${id}), put at [${at.join(', ')}], sand on the ramp then ${sandAfter} m; then ran out to z ${f3(s.walker.z)}, set-backs ${s.danger.setBackCount - before}`);
      expect(ok).toBe(true);
    });
  }

  it('every step is recorded once for each of the three inputs, and none is recorded as failed', () => {
    const steps = [...new Set(rows.map((r) => r.step))];
    expect(steps.length).toBe(14);
    const lines: string[] = [];
    for (const st of steps) for (const k of KINDS) {
      const found = rows.filter((x) => x.step === st && x.kind === k);
      expect(found.length, `${st} / ${KIND_NAME[k]}`).toBe(1);
      expect(found[0]!.pass, `${st} / ${KIND_NAME[k]}`).toBe(true);
      lines.push(`TABLE | ${st} | ${KIND_NAME[k]} | PASS | ${found[0]!.value}`);
    }
    expect(lines.length).toBe(42);
    // the table itself, for a report: RAMP_THREE_TABLE=1 npx vitest run src/world/ramp/rampThreeInputs.test.ts
    if (process.env.RAMP_THREE_TABLE) console.log(lines.join('\n'));
  });
});

// ---- nothing set, nothing patched: a session's whole way by its own input alone ---------------------------------------
// From the camp's first tick the session is the column's own: both hands open and empty. The tools are taken by the
// hand (a controller's squeeze, a tracked hand's pinch), the bar and the disc let go at the waist where they ride,
// the torch lit at the lamp, the canyon walked by the stick or by the arm swing, the seal turned by the empty right
// hand, the stone pressed standing, and the ramp walked whole into the hall. No number of the walk is set by the test.
const SESSION_KINDS: readonly Kind[] = ['hand', 'controller'];
const wholeRows: Array<{ kind: Kind; value: string }> = [];

describe('nothing set: the whole way from the camp to the hall by one input alone', () => {
  for (const kind of SESSION_KINDS) {
    it(`${KIND_NAME[kind]}: tools, lamp, canyon, the seal, the stone pressed standing, and the whole descent into the hall`, () => {
      const w: W = { kind, sim: new WalkSimulation(showcaseConfig.seed, HZ), colliders: buildLayoutColliders() as BoxCollider[], st: newSessionRigState(), head: [0, EYE, 0], t: 0, shut: { left: false, right: false } };
      const s = w.sim.state;
      const m = s.mechanisms;
      const inv = s.tools.inventory;
      tick(w);
      expect(s.tick).toBe(1);
      const waist = (): [number, number, number] => [s.walker.x, s.walker.y + 0.9, s.walker.z];
      // the camp: by the hand
      expect(walkTo(w, 22.987, 54.946, { run: true }).ok).toBe(true);
      for (const tool of ['prybar', 'disc'] as const) {
        const at = s.tools.positions[tool] as [number, number, number];
        expect(tick(w, { rightAt: at, rightShut: true })).toContain('pickup');
        expect(inv[tool].location).toBe('main_hand');
        expect(tick(w, { rightAt: waist(), rightShut: false })).toContain('holster');
        expect(inv[tool].location).toBe('rides_at');
      }
      expect(tick(w, { leftAt: s.tools.positions.torch as [number, number, number], leftShut: true })).toContain('pickup');
      expect(inv.torch.location).toBe('other_hand');
      w.shut = { left: true, right: false };
      expect(walkTo(w, 24.795, 52.949, { run: true }).ok).toBe(true);
      const flame = CAMP_OIL_LAMP.firePoint as [number, number, number];
      const lit = kind === 'controller' ? [...tick(w, { leftAt: flame, trigger: 'left' }), ...tick(w, { leftAt: flame })] : tick(w, { leftAt: flame });
      expect(lit).toContain('light_torch');
      expect(inv.torch.lit).toBe(true);
      // the canyon, by the stick or by the arm swing
      const t0 = w.t; let canyonM = 0;
      for (const [x, z] of [[4.589, 28.553], [0, 22], [0, 10], [0, 7], [0, 1.1]] as Array<[number, number]>) {
        const g = walkTo(w, x, z, { run: true, stop: 0.3 });
        expect(g.ok, `to ${x}, ${z}`).toBe(true);
        canyonM += g.metres;
      }
      const canyonS = (w.t - t0) / HZ;
      expect(s.areaId).toBe('2');
      // the seal: the empty right hand's pinch or trigger at the socket, the disc on the belt
      const emptyHandUse = (at: [number, number, number], yaw?: number): string[] => {
        // a tracked hand's pinch shuts the empty hand; a controller's trigger alone (no squeeze)
        const mv: Move = kind === 'controller' ? { rightAt: at, trigger: 'right' } : { rightAt: at, rightShut: true };
        const acts = tick(w, yaw === undefined ? mv : { ...mv, yaw });
        tick(w, yaw === undefined ? { rightAt: at } : { rightAt: at, yaw });
        return acts;
      };
      const seal = emptyHandUse([0, 0.9, 0.5], 0);
      tick(w, { yaw: 0 });
      expect(seal).toContain('door_open');
      expect(m.doorSunDiscTurned).toBe(true);
      let slabTicks = 0;
      while (m.tombDoorOpenProgress < 0.85 && slabTicks < 12 * HZ) { tick(w, { yaw: 0 }); slabTicks += 1; }
      expect(m.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.85);
      // in, and the stone pressed standing: the empty right hand's trigger or pinch, the bar on the belt
      const d0 = w.t; let downM = 0;
      const gIn = walkTo(w, STONE_EDGE[0], STONE_EDGE[1], { stop: 0.3 });
      expect(gIn.ok).toBe(true);
      downM += gIn.metres;
      expect(s.areaId).toBe('3');
      const stood = Math.hypot(s.walker.x - STONE[0], s.walker.z - STONE[1]);
      const chest: [number, number, number] = [s.walker.x + 0.25, s.walker.y + 1.3, s.walker.z - 0.4];
      let press: string[] = [];
      // an unlit brazier nearer than the stone takes the first press (the walker's torch is lit): press until the stone's
      for (let i = 0; i < 3 && !m.dartStonePressed; i++) press = [...press, ...emptyHandUse(chest)];
      expect(press).toContain('press_dart_stone_prybar');
      expect(inv.prybar.location).toBe('rides_at');
      expect(m.dartsFired).toBe(true);
      // the whole descent down the middle, over the pressed stone, through the lower doorway into the hall
      for (const [x, z] of [[STONE[0], STONE[1]], [0, -14], FOOT, [0, -28.9]] as Array<[number, number]>) {
        const g = walkTo(w, x, z, { stop: 0.3 });
        expect(g.ok, `to ${x}, ${z}`).toBe(true);
        downM += g.metres;
      }
      const downS = (w.t - d0) / HZ;
      const ok = s.areaId === '4' && s.walker.z < -28.5 && s.danger.setBackCount === 0 && inv.torch.location === 'other_hand' && inv.torch.lit;
      wholeRows.push({ kind, value: `camp to the door ${f3(canyonM)} m in ${f3(canyonS)} s; seal by the empty right hand (${seal.join(',')}), slab down in ${f3(slabTicks / HZ)} s; stone pressed standing ${f3(stood)} m from its centre (${press.join(',')}); door to the hall ${f3(downM)} m in ${f3(downS)} s, down ${f3(-s.walker.y)} m to z ${f3(s.walker.z)} (area ${s.areaId}); set-backs ${s.danger.setBackCount}; ticks ${s.tick}` });
      expect(ok).toBe(true);
    });
  }

  it('both session inputs made the whole way with nothing set', () => {
    expect(wholeRows.map((r) => r.kind)).toEqual([...SESSION_KINDS]);
    if (process.env.RAMP_THREE_TABLE) console.log(wholeRows.map((r) => `WHOLE | nothing set: camp to the hall | ${KIND_NAME[r.kind]} | PASS | ${r.value}`).join('\n'));
  });
});

// ---- the raised stone's reach, from one origin (Lead's order of Dec 22, 9:55 PM MT, item 6) ---------------------------
// A: the walker's feet to the stone's centre on the floor plan. B: the hand that holds the bar to the stone's box.
// SEEDED: the walker is set at each place (in the tomb, torch lit, brazier lit first so that the press is the stone's).
describe("the raised stone's pry-bar reach from one origin (SEEDED places)", () => {
  const C = RAMP_TRAP_STONE.centre;
  const TOP = C[1] + RAMP_TRAP_STONE.size[1] / 2;
  const at = (kind: Kind, d: number): W => {
    const w = intoTheTomb(kind);
    const s = w.sim.state;
    const b = RAMP_BRAZIER.centre;
    s.walker.x = b[0] > 0 ? b[0] - 0.8 : b[0] + 0.8; s.walker.z = b[2]; s.walker.y = floorY(b[2]);
    expect(interactLive(w.sim, nums).action).toBe('light_ramp_brazier');
    s.walker.x = C[0]; s.walker.z = C[2] + d; s.walker.y = floorY(s.walker.z); s.walker.yaw = 0;
    if (kind !== 'keys') { w.st = newSessionRigState(); w.st.closed.main = true; w.st.closed.other = true; tick(w); }
    return w;
  };
  const pressed = (w: W) => w.sim.state.mechanisms.dartStonePressed;

  it(`desktop keys and a controller's trigger: pressed with the feet ${RAMP_TRAP_PRYBAR_REACH_M} m from the stone's centre, not at 2.001 m`, () => {
    expect(RAMP_TRAP_PRYBAR_REACH_M).toBe(2);
    for (const [d, want] of [[2.0, true], [2.001, false]] as Array<[number, boolean]>) {
      const k = at('keys', d);
      interactLive(k.sim, nums);
      expect(pressed(k), `keys at ${d} m`).toBe(want);
      const c = at('controller', d);
      use(c, 'right');
      expect(pressed(c), `trigger at ${d} m`).toBe(want);
    }
  });

  it('tracked hands: both hands kept shut on torch and bar press nothing from where the walker stands', () => {
    const w = at('hand', 1.5);
    for (let i = 0; i < 2 * HZ; i++) tick(w);
    expect(pressed(w)).toBe(false);
  });

  it(`tracked hands: the bar let go at the waist rides on the belt, and that empty hand's pinch presses with the feet ${RAMP_TRAP_PRYBAR_REACH_M} m off, not at 2.001 m`, () => {
    for (const [d, want] of [[2.0, true], [2.001, false]] as Array<[number, boolean]>) {
      const w = at('hand', d);
      const s = w.sim.state;
      expect(tick(w, { rightAt: [s.walker.x + 0.25, s.walker.y + 0.9, s.walker.z], rightShut: false })).toContain('holster');
      expect(s.tools.inventory.prybar.location).toBe('rides_at');
      const acts = tick(w, { rightAt: [s.walker.x + 0.25, s.walker.y + 1.3, s.walker.z - 0.4], rightShut: true });
      expect(pressed(w), `pinch at ${d} m: ${acts.join(',')}`).toBe(want);
    }
  });

  it(`the held-bar touch, controllers and tracked hands: pressed with the hand ${CAMP_CRATE_BAR_TOUCH_M} m from the stone's box, not at 0.461 m`, () => {
    expect(CAMP_CRATE_BAR_TOUCH_M).toBe(0.46);
    for (const kind of SESSION_KINDS) {
      for (const [h, want] of [[0.46, true], [0.461, false]] as Array<[number, boolean]>) {
        const over = at(kind, 0); // set beside the stone below
        over.sim.state.walker.x = -0.9; tick(over);
        tick(over, { rightAt: [C[0] - 0.6, TOP + h, C[2]] });
        expect(pressed(over), `${KIND_NAME[kind]}, hand ${h} m over the top`).toBe(want);
        const beside = at(kind, 0);
        beside.sim.state.walker.x = -0.9; tick(beside);
        tick(beside, { rightAt: [C[0] - RAMP_TRAP_STONE.size[0] / 2 - h, TOP, C[2]] });
        expect(pressed(beside), `${KIND_NAME[kind]}, hand ${h} m beside the edge`).toBe(want);
      }
    }
  });
});
