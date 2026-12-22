// What a session tracks becomes the inputs of the tick: the rules, and the proof that the same list of session
// inputs ends in the same state. Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { buildLayoutColliders } from '../scenes/colliders';
import { INITIAL_TOOL_POSITIONS } from '../hands/tools';
import { WalkSimulation } from './simulation';
import { FixedClock } from '../core/clock';
import { HAND_REACH_M, dropHeldLive, interactLive, liveNumbers, stepLiveTicks } from './live-step';
import {
  headYawPitch,
  mapSessionSample,
  newSessionRigState,
  sessionNumbers,
  sessionRigPose,
  sessionToWorld,
  stepSessionFrame,
  type Quat,
  type SessionHandSample,
  type SessionSample,
} from './session-input';

const live = liveNumbers(config);
const numbers = sessionNumbers(config);
const colliders = buildLayoutColliders();

function yawQuat(yaw: number): Quat { return [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; }
function hand(over: Partial<SessionHandSample> = {}): SessionHandSample {
  return { kind: 'controller', position: [0, 1.2, -0.3], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false, ...over };
}
function sample(over: Partial<SessionSample> = {}): SessionSample {
  return { head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] }, left: hand({ position: [-0.2, 1.2, -0.3] }), right: hand({ position: [0.2, 1.2, -0.3] }), ...over };
}
function freshWalk(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  return sim;
}

/** A fixed list of session frames: walk by the left stick, snap turns by the right, a lean, grabs and let-gos. */
function sessionList(): Array<{ sample: SessionSample; ticks: number }> {
  const list: Array<{ sample: SessionSample; ticks: number }> = [];
  for (let i = 0; i < 600; i++) {
    const lean = 0.05 * Math.sin(i / 40);
    const look = 0.3 * Math.sin(i / 90);
    const turn = i % 150 === 100 ? 1 : i % 150 === 130 ? -1 : 0;
    const squeezeRight = i > 200 && i < 320 ? 1 : 0;
    const squeezeLeft = i > 380 && i < 500 ? 1 : 0;
    list.push({
      ticks: 1 + (i % 3 === 0 ? 1 : 0),
      sample: sample({
        head: { position: [lean, 1.6, lean * 0.5], quaternion: yawQuat(look) },
        left: hand({ position: [-0.2 + lean, 1.1, -0.35], stick: [i % 200 < 20 ? 0.6 : 0, i % 400 < 300 ? -1 : 0.8], squeeze: squeezeLeft, stickPressed: i > 500 }),
        right: hand({ position: [0.2 + lean, 1.1, -0.35], stick: [turn, 0], squeeze: squeezeRight, pinch: i === 350 ? 1 : 0 }),
      }),
    });
  }
  return list;
}

function runList(list: Array<{ sample: SessionSample; ticks: number }>): { text: string; sim: WalkSimulation } {
  const sim = freshWalk();
  const st = newSessionRigState();
  for (const f of list) stepSessionFrame(sim, colliders, live, numbers, st, f.sample, f.ticks);
  return { text: JSON.stringify(sim.snapshot()), sim };
}

describe('a session’s inputs as the inputs of the tick', () => {
  it('the same list of session inputs ends in the same state', () => {
    const a = runList(sessionList());
    const b = runList(sessionList());
    expect(a.text).toBe(b.text);
    expect(a.sim.state.tick).toBe(sessionList().reduce((n, f) => n + f.ticks, 0));
    // The list does move the walker: the proof is not of a still world.
    const start = freshWalk().state.walker;
    expect(Math.hypot(a.sim.state.walker.x - start.x, a.sim.state.walker.z - start.z)).toBeGreaterThan(1);
  });

  it('the draw between ticks does not touch the state: a frame read before its last tick ends in the same state', () => {
    const plain = runList(sessionList());
    const sim = freshWalk();
    const st = newSessionRigState();
    let reads = 0;
    for (const f of sessionList()) stepSessionFrame(sim, colliders, live, numbers, st, f.sample, f.ticks, () => { reads++; });
    expect(JSON.stringify(sim.snapshot())).toBe(plain.text);
    // It is read once in each frame of more than one tick, and in no other.
    expect(reads).toBe(sessionList().filter((f) => f.ticks > 1).length);
  });

  it('the part of a tick the draw blends by: the clock’s time past its last whole tick, and 1 once a test holds the clock', () => {
    const clock = new FixedClock(config.clock);
    clock.followRealTime(0);
    // A display of 72 Hz: frame k stands at k / 72 s. The whole ticks and the part left over make up that time.
    let ticks = 0;
    for (let k = 1; k <= 72; k++) {
      ticks += clock.followRealTime((k * 1000) / 72);
      expect(ticks + clock.owedFraction).toBeCloseTo((k * config.clock.tickHz) / 72, 6);
      expect(clock.owedFraction).toBeGreaterThanOrEqual(0);
      expect(clock.owedFraction).toBeLessThanOrEqual(1);
    }
    // By the end of the second every tick is stepped or stands whole in the part left over.
    expect(ticks + clock.owedFraction).toBeCloseTo(config.clock.tickHz, 6);
    clock.takeOver();
    expect(clock.owedFraction).toBe(1);
  });

  it('a frame of no ticks changes nothing and its sample is not read', () => {
    const sim = freshWalk();
    const st = newSessionRigState();
    const before = JSON.stringify(sim.snapshot());
    const r = stepSessionFrame(sim, colliders, live, numbers, st, sample({ left: hand({ stick: [0, -1], squeeze: 1 }) }), 0);
    expect(r.ticks).toBe(0);
    expect(JSON.stringify(sim.snapshot())).toBe(before);
    expect(st.started).toBe(false);
  });

  it('the other hand’s stick walks through the live tick, as the W key does', () => {
    const byStick = freshWalk();
    const st = newSessionRigState();
    for (let i = 0; i < 120; i++) stepSessionFrame(byStick, colliders, live, numbers, st, sample({ left: hand({ stick: [0, -1] }) }), 1);
    const byKey = freshWalk();
    stepLiveTicks(byKey, colliders, live, { forward: 1, right: 0, turn: 0, run: false }, 120);
    expect(byStick.state.walker.x).toBeCloseTo(byKey.state.walker.x, 9);
    expect(byStick.state.walker.z).toBeCloseTo(byKey.state.walker.z, 9);
    expect(byStick.state.tick).toBe(byKey.state.tick);
    const start = freshWalk().state.walker;
    const went = Math.hypot(byStick.state.walker.x - start.x, byStick.state.walker.z - start.z);
    expect(went).toBeGreaterThan(0.5);
    expect(went).toBeLessThanOrEqual(config.walk.walkSpeedMps * 2 + 1e-9);
  });

  it('the main hand’s stick turns by walk.turn: one snap of snapDegrees for one push, and no more while it is held', () => {
    expect(config.walk.turn.headset).toBe('snap');
    const sim = freshWalk();
    const st = newSessionRigState();
    const yaw0 = sim.state.walker.yaw;
    stepSessionFrame(sim, colliders, live, numbers, st, sample(), 1);
    for (let i = 0; i < 30; i++) stepSessionFrame(sim, colliders, live, numbers, st, sample({ right: hand({ stick: [1, 0] }) }), 1);
    const snap = (config.walk.turn.snapDegrees * Math.PI) / 180;
    expect(sim.state.walker.yaw).toBeCloseTo(yaw0 - snap, 9);
    stepSessionFrame(sim, colliders, live, numbers, st, sample(), 1);
    stepSessionFrame(sim, colliders, live, numbers, st, sample({ right: hand({ stick: [-1, 0] }) }), 1);
    expect(sim.state.walker.yaw).toBeCloseTo(yaw0, 9);
  });

  it('smooth turning, when walk.turn is switched to it, turns smoothDegreesPerSecond', () => {
    const sim = freshWalk();
    const st = newSessionRigState();
    const yaw0 = sim.state.walker.yaw;
    const smooth = { ...numbers, turn: 'smooth' as const };
    for (let i = 0; i < 60; i++) stepSessionFrame(sim, colliders, live, smooth, st, sample({ right: hand({ stick: [1, 0] }) }), 1);
    expect(sim.state.walker.yaw).toBeCloseTo(yaw0 - (config.walk.turn.smoothDegreesPerSecond * Math.PI) / 180, 6);
  });

  it('the head’s turn and tilt are the walker’s, and the head’s step across the floor moves the walker', () => {
    const sim = freshWalk();
    const st = newSessionRigState();
    const w0 = { ...sim.state.walker };
    stepSessionFrame(sim, colliders, live, numbers, st, sample(), 1);
    expect(sim.state.walker.yaw).toBeCloseTo(w0.yaw, 9);
    stepSessionFrame(sim, colliders, live, numbers, st, sample({ head: { position: [0, 1.6, 0], quaternion: yawQuat(0.4) } }), 1);
    expect(sim.state.walker.yaw).toBeCloseTo(w0.yaw + 0.4, 9);
    expect(headYawPitch(yawQuat(0.4)).yaw).toBeCloseTo(0.4, 9);
    expect(headYawPitch([Math.sin(0.15), 0, 0, Math.cos(0.15)]).pitch).toBeCloseTo(0.3, 9);
    // A step of 0.2 m of the head, straight ahead in the session's space, is 0.2 m of the walker along his first heading.
    const before = { ...sim.state.walker };
    stepSessionFrame(sim, colliders, live, numbers, st, sample({ head: { position: [0, 1.6, -0.2], quaternion: yawQuat(0.4) } }), 1);
    const moved = [sim.state.walker.x - before.x, sim.state.walker.z - before.z];
    expect(moved[0]).toBeCloseTo(-Math.sin(w0.yaw) * 0.2, 6);
    expect(moved[1]).toBeCloseTo(-Math.cos(w0.yaw) * 0.2, 6);
    // The session's floor space stands so that the head is over the walker.
    const s = sample({ head: { position: [0, 1.6, -0.2], quaternion: yawQuat(0.4) } });
    const eye = sessionToWorld(st, s, sim.state.walker, s.head.position);
    expect(eye[0]).toBeCloseTo(sim.state.walker.x, 9);
    expect(eye[2]).toBeCloseTo(sim.state.walker.z, 9);
    expect(sessionRigPose(st, s, sim.state.walker).y).toBe(sim.state.walker.y);
  });

  it('a squeeze or a pinch closes a hand once; a controller’s trigger uses and does not close', () => {
    const st = newSessionRigState();
    const walker = { yaw: 0, pitch: 0 };
    expect(mapSessionSample(st, sample({ right: hand({ squeeze: 1 }) }), walker, numbers, 1).events.map((e) => `${e.hand}:${e.kind}`)).toEqual(['main:grab']);
    expect(mapSessionSample(st, sample({ right: hand({ squeeze: 1 }) }), walker, numbers, 1).events).toEqual([]);
    expect(mapSessionSample(st, sample({ right: hand({ squeeze: 0.4 }) }), walker, numbers, 1).events).toEqual([]);
    expect(mapSessionSample(st, sample({ right: hand({ squeeze: 0 }) }), walker, numbers, 1).events.map((e) => `${e.hand}:${e.kind}`)).toEqual(['main:release']);
    expect(mapSessionSample(st, sample({ left: hand({ kind: 'hand', pinch: 1 }) }), walker, numbers, 1).events.map((e) => `${e.hand}:${e.kind}`)).toEqual(['other:grab']);
    expect(mapSessionSample(st, sample({ right: hand({ pinch: 1 }), left: hand({ kind: 'hand', pinch: 1 }) }), walker, numbers, 1).events.map((e) => `${e.hand}:${e.kind}`)).toEqual(['main:use']);
    // A hand that is not tracked keeps what it holds.
    expect(mapSessionSample(st, sample({ left: null }), walker, numbers, 1).events).toEqual([]);
    expect(st.closed.other).toBe(true);
  });

  it('a hand takes the thing it closes on, into that hand, through the desktop’s pick-up code, and lets go where it is', () => {
    const sim = freshWalk();
    const w = sim.state.walker;
    const p = INITIAL_TOOL_POSITIONS.prybar;
    // Out of a hand's reach nothing is taken.
    expect(interactLive(sim, live, { hand: 'main', at: [p[0], p[1] + HAND_REACH_M + 0.1, p[2]] }).action).not.toBe('pickup');
    expect(interactLive(sim, live, { hand: 'main', at: [p[0], p[1] + 0.05, p[2]] })).toEqual({ action: 'pickup', detail: 'Picked up prybar' });
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    // Let go at the place where it rides: it rides.
    expect(dropHeldLive(sim, colliders, live, { hand: 'main', at: [w.x, w.y + 0.9, w.z] }).action).toBe('holster');
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
    // Taken back from where it rides, by the other hand, and let go beside the walker: it lies on the floor there.
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1);
    expect(interactLive(sim, live, { hand: 'other', at: [w.x, w.y + 0.9, w.z] }).action).toBe('pickup');
    expect(sim.state.tools.inventory.prybar.location).toBe('other_hand');
    expect(dropHeldLive(sim, colliders, live, { hand: 'main', at: [w.x, w.y + 1.3, w.z - 0.4] }).action).toBe('none');
    expect(dropHeldLive(sim, colliders, live, { hand: 'other', at: [w.x, w.y + 1.3, w.z - 0.4] }).action).toBe('drop');
    expect(sim.state.tools.inventory.prybar.location).toBe('ground');
    expect(sim.state.tools.positions.prybar[0]).toBe(w.x);
    expect(sim.state.tools.positions.prybar[2]).toBe(w.z - 0.4);
  });

  it('the desktop’s press with no hand does what it did: the nearest thing within 3.2 m, dropped 0.75 m ahead', () => {
    const sim = freshWalk();
    const w = sim.state.walker;
    w.x = INITIAL_TOOL_POSITIONS.prybar[0]; w.z = INITIAL_TOOL_POSITIONS.prybar[2] + 0.05;
    expect(interactLive(sim, live)).toEqual({ action: 'pickup', detail: 'Picked up prybar' });
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    expect(dropHeldLive(sim, colliders, live)).toEqual({ action: 'drop', detail: 'Dropped prybar' });
    expect(sim.state.tools.positions.prybar[0]).toBeCloseTo(w.x - Math.sin(w.yaw) * 0.75, 9);
    expect(sim.state.tools.positions.prybar[2]).toBeCloseTo(w.z - Math.cos(w.yaw) * 0.75, 9);
  });

  it('tracked hands walk by arm-swing (even while pinching both hands), run on a brisk swing, and ignore one-way reaches or 1-tick jumps (Ruling 538ps)', () => {
    // 1. Opposing arm-swing walks smoothly in gaze direction even with both hands pinched (holding tools)
    const walkSim = freshWalk();
    const walkSt = newSessionRigState();
    const startX = walkSim.state.walker.x;
    const startZ = walkSim.state.walker.z;
    for (let i = 0; i < 120; i++) {
      const phase = (i / 60) * 2 * Math.PI * 1.1; // 1.1 Hz gentle walk swing (~1.1 m/s peak)
      const swing = 0.16 * Math.sin(phase);
      stepSessionFrame(
        walkSim,
        colliders,
        live,
        numbers,
        walkSt,
        sample({
          left: hand({ kind: 'hand', position: [-0.22, 1.1, -0.35 + swing], pinch: 1 }),
          right: hand({ kind: 'hand', position: [0.22, 1.1, -0.35 - swing], pinch: 1 }),
        }),
        1,
      );
    }
    const walkDist = Math.hypot(walkSim.state.walker.x - startX, walkSim.state.walker.z - startZ);
    expect(walkDist).toBeGreaterThan(2.0);
    expect(walkSim.state.walker.running).toBe(false);

    // 2. Brisk arm-swing triggers running (needed to outrun escape sand while carrying the golden mask)
    const runSim = freshWalk();
    const runSt = newSessionRigState();
    let sawRunning = false;
    for (let i = 0; i < 120; i++) {
      const phase = (i / 60) * 2 * Math.PI * 1.7; // 1.7 Hz brisk swing (~2.35 m/s peak)
      const swing = 0.22 * Math.sin(phase);
      stepSessionFrame(
        runSim,
        colliders,
        live,
        numbers,
        runSt,
        sample({
          left: hand({ kind: 'hand', position: [-0.22, 1.1, -0.35 + swing], pinch: 1 }),
          right: hand({ kind: 'hand', position: [0.22, 1.1, -0.35 - swing], pinch: 1 }),
        }),
        1,
      );
      if (runSim.state.walker.running) sawRunning = true;
    }
    const runDist = Math.hypot(runSim.state.walker.x - startX, runSim.state.walker.z - startZ);
    expect(sawRunning).toBe(true);
    expect(runDist).toBeGreaterThan(walkDist * 1.3);

    // 3. One-way reach (e.g. reaching out to touch the lamp) and 1-tick hand teleport cause 0 movement
    const reachSim = freshWalk();
    const reachSt = newSessionRigState();
    for (let i = 0; i < 30; i++) {
      const z = -0.25 - (0.35 * i) / 30; // smooth one-way forward reach of left hand
      stepSessionFrame(
        reachSim,
        colliders,
        live,
        numbers,
        reachSt,
        sample({
          left: hand({ kind: 'hand', position: [-0.2, 1.1, z], pinch: 0 }),
          right: hand({ kind: 'hand', position: [0.2, 1.1, -0.3], pinch: 0 }),
        }),
        1,
      );
    }
    // 1-tick jump (like w.hand(side, point) in emulator-hands.mjs)
    stepSessionFrame(
      reachSim,
      colliders,
      live,
      numbers,
      reachSt,
      sample({
        left: hand({ kind: 'hand', position: [-0.2, 0.8, -0.95], pinch: 0 }),
        right: hand({ kind: 'hand', position: [0.2, 1.1, -0.3], pinch: 0 }),
      }),
      1,
    );
    expect(Math.hypot(reachSim.state.walker.x - startX, reachSim.state.walker.z - startZ)).toBe(0);
  });

  it('Ruling 538pz item 2: walker moves 0.000 m during every single-hand use gesture (each with other hand empty and with other hand holding a tool steady)', () => {
    // Seven single-hand use gestures performed across the game, each tested twice (14 cases):
    // once with the other hand empty (pinch 0) and once with the other hand holding a tool steady (pinch 1).
    type GestureSpec = {
      name: string;
      activeSide: 'left' | 'right';
      activePinch: number;
      /** Active hand position in session floor space at tick i (0..ticks-1). */
      posAt: (i: number) => [number, number, number];
      ticks: number;
    };

    const gestures: GestureSpec[] = [
      {
        name: 'pry-bar swings at scorpion',
        activeSide: 'right',
        activePinch: 1,
        ticks: 120,
        // Repeated back-and-forth strike arc (1.5 Hz, 0.25 m forward/back + 0.15 m chop)
        posAt: (i) => {
          const ph = (i / 60) * 2 * Math.PI * 1.5;
          return [0.22, 1.15 + 0.12 * Math.cos(ph), -0.45 + 0.25 * Math.sin(ph)];
        },
      },
      {
        name: 'crate-lid lever',
        activeSide: 'right',
        activePinch: 1,
        ticks: 90,
        // Pry-bar levering back-and-forth / up-and-down on a shut crate lid
        posAt: (i) => {
          const ph = (i / 60) * 2 * Math.PI * 1.2;
          return [0.2, 0.85 + 0.18 * Math.sin(ph), -0.5 + 0.16 * Math.sin(ph)];
        },
      },
      {
        name: 'torch dip at camp oil lamp',
        activeSide: 'left',
        activePinch: 1,
        ticks: 90,
        // Unlit torch dipped forward to lamp flame and drawn back
        posAt: (i) => {
          const ph = (i / 60) * Math.PI * 2;
          const dip = Math.sin(ph);
          return [-0.2, 1.05 - 0.15 * Math.max(0, dip), -0.35 - 0.28 * Math.max(0, dip)];
        },
      },
      {
        name: 'torch dip at oil trough',
        activeSide: 'left',
        activePinch: 1,
        ticks: 90,
        // Lit torch dipped forward/down to pillars or burial oil trough and pulled back
        posAt: (i) => {
          const ph = (i / 60) * Math.PI * 2;
          const dip = Math.sin(ph);
          return [-0.2, 0.95 - 0.22 * Math.max(0, dip), -0.35 - 0.26 * Math.max(0, dip)];
        },
      },
      {
        name: 'mirror turn',
        activeSide: 'right',
        activePinch: 1,
        ticks: 90,
        // Reaching to Pillars mirror rim and turning it back and forth
        posAt: (i) => {
          const ph = (i / 60) * 2 * Math.PI * 1.0;
          return [0.25 + 0.18 * Math.sin(ph), 1.25, -0.55 + 0.14 * Math.cos(ph)];
        },
      },
      {
        name: 'sarcophagus lid slide',
        activeSide: 'right',
        activePinch: 1,
        ticks: 90,
        // Pushing/sliding sarcophagus lid forward and resetting hand back
        posAt: (i) => {
          const ph = (i / 60) * 2 * Math.PI * 0.9;
          return [0.22, 1.0, -0.45 - 0.24 * Math.sin(ph)];
        },
      },
      {
        name: 'golden mask lift',
        activeSide: 'right',
        activePinch: 1,
        ticks: 90,
        // Reaching forward/down into sarcophagus and lifting mask up and back toward chest
        posAt: (i) => {
          const ph = (i / 60) * Math.PI * 2;
          return [0.18, 0.95 + 0.25 * (1 - Math.cos(ph)) * 0.5, -0.62 + 0.22 * (1 - Math.cos(ph)) * 0.5];
        },
      },
    ];

    for (const g of gestures) {
      for (const otherHoldingTool of [false, true]) {
        const sim = freshWalk();
        const st = newSessionRigState();
        const startX = sim.state.walker.x;
        const startZ = sim.state.walker.z;
        const startYaw = sim.state.walker.yaw;
        const steadyPos: [number, number, number] =
          g.activeSide === 'right' ? [-0.22, 1.15, -0.42] : [0.22, 1.15, -0.42];
        const otherPinch = otherHoldingTool ? 1 : 0;

        for (let i = 0; i < g.ticks; i++) {
          const activeP = g.posAt(i);
          const left =
            g.activeSide === 'left'
              ? hand({ kind: 'hand', position: activeP, pinch: g.activePinch })
              : hand({ kind: 'hand', position: steadyPos, pinch: otherPinch });
          const right =
            g.activeSide === 'right'
              ? hand({ kind: 'hand', position: activeP, pinch: g.activePinch })
              : hand({ kind: 'hand', position: steadyPos, pinch: otherPinch });
          stepSessionFrame(sim, colliders, live, numbers, st, sample({ left, right }), 1);
        }
        const movedM = Math.hypot(sim.state.walker.x - startX, sim.state.walker.z - startZ);
        expect(
          movedM,
          `${g.name} (other hand ${otherHoldingTool ? 'holding tool steady' : 'empty'}) moved ${movedM.toFixed(4)} m`,
        ).toBe(0);
        expect(
          sim.state.walker.yaw - startYaw,
          `${g.name} (other hand ${otherHoldingTool ? 'holding tool steady' : 'empty'}) turned ${(((sim.state.walker.yaw - startYaw) * 180) / Math.PI).toFixed(2)} deg`,
        ).toBe(0);
      }
    }
  });

  it('tracked hands: thumb-to-middle pinch turns a full 360 deg left and right, repeats while held, and defaults to 30 deg when snapDegrees is unset (Ruling 538qd)', () => {
    const raisedL: [number, number, number] = [-0.22, 1.25, -0.40];
    const raisedR: [number, number, number] = [0.22, 1.25, -0.40];

    // Full circle left with configured snapDegrees (45 deg -> 8 snaps = 360 deg)
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      // Prime 2 ticks steady open hand so velocity is 0
      for (let i = 0; i < 2; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          left: hand({ kind: 'hand', position: raisedL, middlePinch: 0 }),
          right: hand({ kind: 'hand', position: raisedR, middlePinch: 0 }),
        }), 1);
      }
      // Hold left middlePinch for 1 + 7 * 24 = 169 ticks -> 8 snaps * 45 deg = +360 deg
      for (let i = 0; i < 169; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          left: hand({ kind: 'hand', position: raisedL, middlePinch: 1 }),
          right: hand({ kind: 'hand', position: raisedR, middlePinch: 0 }),
        }), 1);
      }
      const degL = ((sim.state.walker.yaw - yaw0) * 180) / Math.PI;
      expect(degL).toBeCloseTo(360, 4);
    }

    // Full circle right with configured snapDegrees (45 deg -> 8 snaps = -360 deg)
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 2; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          left: hand({ kind: 'hand', position: raisedL, middlePinch: 0 }),
          right: hand({ kind: 'hand', position: raisedR, middlePinch: 0 }),
        }), 1);
      }
      for (let i = 0; i < 169; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          left: hand({ kind: 'hand', position: raisedL, middlePinch: 0 }),
          right: hand({ kind: 'hand', position: raisedR, middlePinch: 1 }),
        }), 1);
      }
      const degR = ((sim.state.walker.yaw - yaw0) * 180) / Math.PI;
      expect(degR).toBeCloseTo(-360, 4);
    }

    // Fallback to 30 deg when snapDegrees is unset (0 / undefined) -> 12 snaps = 360 deg
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const fallbackNums = { ...numbers, snapDegrees: 0 };
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 2; i++) {
        stepSessionFrame(sim, colliders, live, fallbackNums, st, sample({
          left: hand({ kind: 'hand', position: raisedL, middlePinch: 0 }),
          right: null,
        }), 1);
      }
      // 1 + 11 * 24 = 265 ticks -> 12 snaps * 30 deg = 360 deg
      for (let i = 0; i < 265; i++) {
        stepSessionFrame(sim, colliders, live, fallbackNums, st, sample({
          left: hand({ kind: 'hand', position: raisedL, middlePinch: 1 }),
          right: null,
        }), 1);
      }
      expect(((sim.state.walker.yaw - yaw0) * 180) / Math.PI).toBeCloseTo(360, 4);
    }

    // Smooth turn mode follows smoothDegreesPerSecond
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const smoothNums = { ...numbers, turn: 'smooth' as const, smoothDegreesPerSecond: 90 };
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 2; i++) {
        stepSessionFrame(sim, colliders, live, smoothNums, st, sample({
          left: null,
          right: hand({ kind: 'hand', position: raisedR, middlePinch: 0 }),
        }), 1);
      }
      for (let i = 0; i < 60; i++) {
        stepSessionFrame(sim, colliders, live, smoothNums, st, sample({
          left: null,
          right: hand({ kind: 'hand', position: raisedR, middlePinch: 1 }),
        }), 1);
      }
      expect(((sim.state.walker.yaw - yaw0) * 180) / Math.PI).toBeCloseTo(-90, 4);
    }

    // Both hands pinching middle simultaneously cancels out
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 30; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          left: hand({ kind: 'hand', position: raisedL, middlePinch: 1 }),
          right: hand({ kind: 'hand', position: raisedR, middlePinch: 1 }),
        }), 1);
      }
      expect(sim.state.walker.yaw).toBe(yaw0);
    }
  });

  it('tracked hands: view, speed, palm-to-face, index-wins, and already-holding rules hold (Ruling 538qd)', () => {
    const raisedR: [number, number, number] = [0.22, 1.25, -0.40];

    // Out-of-view positions (at waist/low, behind head, too close, too far, too wide) do not fire
    const badPositions: Array<[number, number, number]> = [
      [0.22, 0.80, -0.40], // dy = -0.80 < -0.65 (at waist)
      [0.22, 1.25, 0.25],  // behind head
      [0.05, 1.50, -0.08], // too close (< 0.15 m)
      [0.22, 1.25, -0.90], // too far (> 0.75 m)
      [0.65, 1.25, -0.30], // too wide laterally
    ];
    for (const pos of badPositions) {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 10; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          right: hand({ kind: 'hand', position: pos, middlePinch: 1 }),
        }), 1);
      }
      expect(sim.state.walker.yaw).toBe(yaw0);
    }

    // Fast-moving hand (> 0.35 m/s) does not fire
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 20; i++) {
        const z = -0.40 + 0.12 * Math.sin(i * 0.5); // peak ~3.6 m/s
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          right: hand({ kind: 'hand', position: [0.22, 1.25, z], middlePinch: 1 }),
        }), 1);
      }
      expect(sim.state.walker.yaw).toBe(yaw0);
    }

    // Palm-toward-face system gesture (local (0,-1,0) rotated +90 deg around X points +Z toward head) is blocked
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      // Rotate -90 deg around X: (0, -1, 0) -> (0, 0, +1), pointing directly back toward head at (0, 1.6, 0)
      const qPalmToFace: [number, number, number, number] = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2];
      for (let i = 0; i < 15; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          right: hand({ kind: 'hand', position: [0.05, 1.55, -0.40], quaternion: qPalmToFace, middlePinch: 1 }),
        }), 1);
      }
      expect(sim.state.walker.yaw).toBe(yaw0);
    }

    // Simultaneous index + middle pinch (tripod): index pinch wins and turn is blocked
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 3; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          right: hand({ kind: 'hand', position: raisedR, pinch: 0, middlePinch: 0 }),
        }), 1);
      }
      for (let i = 0; i < 20; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          right: hand({ kind: 'hand', position: raisedR, pinch: 1, middlePinch: 1 }),
        }), 1);
      }
      expect(sim.state.walker.yaw).toBe(yaw0);
    }

    // Hand already holding an object (index pinch active beforehand) CAN still turn via middle pinch
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 5; i++) {
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          right: hand({ kind: 'hand', position: raisedR, pinch: 1, middlePinch: 0 }),
        }), 1);
      }
      stepSessionFrame(sim, colliders, live, numbers, st, sample({
        right: hand({ kind: 'hand', position: raisedR, pinch: 1, middlePinch: 1 }),
      }), 1);
      expect(((sim.state.walker.yaw - yaw0) * 180) / Math.PI).toBeCloseTo(-45, 4);
    }

    // Arm-swing walk fires 0 turns even if middlePinch momentarily touches
    {
      const sim = freshWalk();
      const st = newSessionRigState();
      const yaw0 = sim.state.walker.yaw;
      for (let i = 0; i < 60; i++) {
        const ph = (i / 60) * 2 * Math.PI * 1.4;
        const swing = 0.22 * Math.sin(ph);
        stepSessionFrame(sim, colliders, live, numbers, st, sample({
          left: hand({ kind: 'hand', position: [-0.25, 1.05, -0.35 + swing], middlePinch: 1 }),
          right: hand({ kind: 'hand', position: [0.25, 1.05, -0.35 - swing], middlePinch: 1 }),
        }), 1);
      }
      expect(sim.state.walker.yaw).toBe(yaw0);
    }
  });

  it('Ruling 538qz Gap 1: tracked hand holding the sun disc opens the Area 2 door seal by touching the socket without releasing pinch', () => {
    const sim = freshWalk();
    const st = newSessionRigState();
    // Place walker in Area 2 right before the shut tomb door with torch (lit, in other_hand), prybar (riding), brush (riding), and disc (held in main_hand)
    sim.state.walker.x = 0;
    sim.state.walker.y = 0;
    sim.state.walker.z = 1.05;
    sim.state.walker.yaw = 0; // faces -Z toward the door slab at z = 0.32
    sim.state.areaId = '2';
    const inv = sim.state.tools.inventory;
    inv.torch.location = 'other_hand';
    inv.torch.lit = true;
    inv.prybar.location = 'rides_at';
    inv.brush.location = 'rides_at';
    inv.disc.location = 'main_hand';
    // Hands arrived at the door already pinched holding the torch and sun disc (no new pinch-close event)
    st.closed.main = true;
    st.closed.other = true;

    // Frame 1: tracked hands already pinched (holding torch + disc), far from socket -> door stays shut
    const farRes = stepSessionFrame(sim, colliders, live, numbers, st, sample({
      left: hand({ kind: 'hand', position: [-0.25, 1.0, -0.20], pinch: 1 }),
      right: hand({ kind: 'hand', position: [0.25, 1.0, -0.20], pinch: 1 }),
    }), 1);
    expect(sim.state.mechanisms.doorSunDiscTurned).toBe(false);
    expect(farRes.actions.some((a) => a.action === 'door_open')).toBe(false);

    // Frame 2: right hand (still pinched, holding sun disc) reaches forward to the socket at world [0, 0.9, 0.32]
    // Walker is at [0, 0, 1.05] facing -Z, so local [0, 0.9, -0.73] maps to world [0, 0.9, 0.32]
    const touchRes = stepSessionFrame(sim, colliders, live, numbers, st, sample({
      left: hand({ kind: 'hand', position: [-0.25, 1.0, -0.20], pinch: 1 }),
      right: hand({ kind: 'hand', position: [0, 0.9, -0.73], pinch: 1 }),
    }), 1);
    expect(sim.state.mechanisms.doorSunDiscTurned).toBe(true);
    expect(sim.state.mechanisms.doorSunDiscFitted).toBe(true);
    expect(touchRes.actions.some((a) => a.action === 'door_open' && a.hand === 'main')).toBe(true);
  });
});
