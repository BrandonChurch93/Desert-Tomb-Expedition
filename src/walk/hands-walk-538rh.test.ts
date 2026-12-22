// Ruling 538rh — 494ra: walking with tracked hands.
// (a) Feedback on every arm-swing step from cues that exist in sound/cues.json today.
// (b) Every closed door and every held door holds against a room-scale head step.
// (c) Stepping back and sideways by arm swing without loosening 8ad8f312 forward numbers.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import { liveNumbers, stepLiveTicks } from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';
import { buildLayoutColliders as buildSceneColliders, keyRoomSlabCentreY, KEY_ROOM_SLABS } from '../scenes/colliders';
import { SoundEventRouter } from '../audio/soundEvents';

const CUE_IDS = new Set<string>(
  (JSON.parse(readFileSync(resolve(process.cwd(), 'sound/cues.json'), 'utf8')) as { cues: Array<{ id: string }> }).cues.map(
    (c) => c.id,
  ),
);

function makeHand(pos: [number, number, number]): SessionHandSample {
  return {
    kind: 'hand',
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeSample(
  headPos: [number, number, number],
  leftPos: [number, number, number],
  rightPos: [number, number, number],
): SessionSample {
  return {
    head: { position: headPos, quaternion: [0, 0, 0, 1] },
    left: makeHand(leftPos),
    right: makeHand(rightPos),
  };
}

function cloneForAudio<T>(v: T): T {
  return structuredClone(v);
}

describe('494ra (a): arm-swing step audio feedback from existing sound/cues.json cues', () => {
  it('emits an existing sound/cues.json footstep cue on a single short arm-swing step (< 0.75 m)', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();
    const router = new SoundEventRouter({ seed: 42, onlyPackCues: false });

    // Place walker on open camp sand (Area 1 -> F01)
    sim.state.walker.x = 20;
    sim.state.walker.z = 58;
    sim.state.walker.yaw = 0;
    sim.state.areaId = '1';

    const head: [number, number, number] = [0, 1.6, 0];
    // Establish initial hand poses
    stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25, 1.0, -0.15], [0.25, 1.0, -0.15]), 1);

    const startZ = sim.state.walker.z;
    const stepCues: string[] = [];
    const audioFootsteps: string[] = [];

    // Short opposing arm-swing burst (6 ticks @ 1/60 s = 0.10 s, ~0.8 m/s -> ~0.08–0.20 m travel, well under 0.75 m)
    for (let i = 1; i <= 6; i++) {
      const prev = cloneForAudio(sim.state);
      const dz = i * 0.014; // ~0.84 m/s
      const out = stepSessionFrame(
        sim,
        colliders,
        live,
        sn,
        st,
        makeSample(head, [-0.25, 1.0, -0.15 - dz], [0.25, 1.0, -0.15 + dz]),
        1,
      );
      if (out.stepCue) stepCues.push(out.stepCue);
      const res = router.step(prev, sim.state);
      for (const p of res.plays) {
        if (p.reason === 'footstep') audioFootsteps.push(p.cue);
      }
    }

    const movedM = Math.abs(sim.state.walker.z - startZ);
    expect(movedM).toBeGreaterThan(0.03);
    expect(movedM).toBeLessThan(0.75);
    expect(stepCues.length).toBeGreaterThanOrEqual(1);
    expect(audioFootsteps.length).toBeGreaterThanOrEqual(1);
    for (const cue of [...stepCues, ...audioFootsteps]) {
      expect(CUE_IDS.has(cue)).toBe(true);
    }
  });

  it('emits zero step cues when standing still or performing a single-hand reach', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();
    const router = new SoundEventRouter({ seed: 42, onlyPackCues: false });

    sim.state.walker.x = 20;
    sim.state.walker.z = 58;
    sim.state.walker.yaw = 0;
    sim.state.areaId = '1';

    const head: [number, number, number] = [0, 1.6, 0];
    stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25, 1.0, -0.15], [0.25, 1.0, -0.15]), 1);

    const stepCues: string[] = [];
    const audioFootsteps: string[] = [];
    for (let i = 1; i <= 10; i++) {
      const prev = cloneForAudio(sim.state);
      // Only right hand reaches forward; left stays still
      const out = stepSessionFrame(
        sim,
        colliders,
        live,
        sn,
        st,
        makeSample(head, [-0.25, 1.0, -0.15], [0.25, 1.0, -0.15 - i * 0.02]),
        1,
      );
      if (out.stepCue) stepCues.push(out.stepCue);
      const res = router.step(prev, sim.state);
      for (const p of res.plays) {
        if (p.reason === 'footstep') audioFootsteps.push(p.cue);
      }
    }

    expect(stepCues).toHaveLength(0);
    expect(audioFootsteps).toHaveLength(0);
  });
});

describe('494ra (b): closed and held doors hold against room-scale head steps', () => {
  it('blocks a 1.0 m room-scale head step through the closed Area 2 tomb door (reproduces z=-0.350 failure)', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    // Stand in front of the closed tomb door slab (slab at z=0.15, size z=0.30 -> [+0.00, +0.30])
    sim.state.walker.x = 0;
    sim.state.walker.z = 0.65;
    sim.state.walker.y = 0;
    sim.state.walker.yaw = 0;
    sim.state.areaId = '2';
    sim.state.mechanisms.tombDoorOpenProgress = 0;

    // Seed initial head at z=0
    stepSessionFrame(sim, colliders, live, sn, st, makeSample([0, 1.6, 0], [-0.25, 1.0, -0.15], [0.25, 1.0, -0.15]), 1);
    // Room-scale head step straight forward -1.0 m (would land at z = -0.350 without substepping!)
    stepSessionFrame(sim, colliders, live, sn, st, makeSample([0, 1.6, -1.0], [-0.25, 1.0, -1.15], [0.25, 1.0, -1.15]), 1);

    expect(sim.state.walker.z).toBeGreaterThanOrEqual(0.45);
  });

  it('blocks a room-scale head step through the closed Area 4 Hall of Pillars far door', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);

    sim.state.walker.x = 0;
    sim.state.walker.z = -52.2;
    sim.state.walker.y = -3.5;
    sim.state.walker.yaw = 0;
    sim.state.areaId = '4';

    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, headShift: [0, -1.8] }, 1);
    expect(sim.state.walker.z).toBeGreaterThan(-52.95);
  });

  it('blocks room-scale head steps through both dropped Area 6 Key Room slabs', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);

    // Drop both Key Room slabs to shut (dropProgress = 1)
    for (const spec of KEY_ROOM_SLABS) {
      const c = colliders.find((b) => b.areaId === '6' && spec.name.test(b.name))!;
      const restCentreY = c.centre[1];
      c.centre = [c.centre[0], keyRoomSlabCentreY({ restCentreY, travelM: spec.travelM }, 1), c.centre[2]];
    }

    // Try stepping back (+Z) through entry slab at z=-65.85
    sim.state.walker.x = 0;
    sim.state.walker.z = -67.5;
    sim.state.walker.y = -3.5;
    sim.state.areaId = '6';
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, headShift: [0, 2.5] }, 1);
    expect(sim.state.walker.z).toBeLessThan(-65.9);

    // Try stepping forward (-Z) through far slab at z=-70.15
    sim.state.walker.z = -68.5;
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, headShift: [0, -2.5] }, 1);
    expect(sim.state.walker.z).toBeGreaterThan(-70.05);
  });

  it('allows a room-scale head step through the Area 2 tomb doorway once the door is open', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);

    // Open the tomb door collider as the scene does when tombDoorOpenProgress = 1
    for (const c of colliders) {
      if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
        c.active = false;
      }
    }

    sim.state.walker.x = 0;
    sim.state.walker.z = 0.65;
    sim.state.walker.y = 0;
    sim.state.areaId = '2';
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false, headShift: [0, -1.0] }, 1);
    expect(sim.state.walker.z).toBeLessThan(0);
  });
});

describe('494ra (c): stepping back and sideways by arm swing without loosening 8ad8f312 forward numbers', () => {
  it('steps backward when both hands sweep backward together, and stops cleanly when hands stop', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.walker.x = 20;
    sim.state.walker.z = 58;
    sim.state.walker.yaw = 0; // facing -Z; backward is +Z
    sim.state.areaId = '1';

    const head: [number, number, number] = [0, 1.6, 0];
    stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25, 1.0, -0.30], [0.25, 1.0, -0.30]), 1);

    let sawCue = false;
    for (let i = 1; i <= 10; i++) {
      const z = -0.30 + i * 0.015; // +Z in head-local = backward at 0.90 m/s
      const out = stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25, 1.0, z], [0.25, 1.0, z]), 1);
      if (out.stepCue) sawCue = true;
    }

    const afterStepZ = sim.state.walker.z;
    expect(afterStepZ - 58).toBeGreaterThan(0.05); // stepped backward (+Z)
    expect(sawCue).toBe(true);

    // Hold hands still and verify clean stop (<= 0.035 m coast)
    for (let i = 0; i < 20; i++) {
      stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25, 1.0, -0.15], [0.25, 1.0, -0.15]), 1);
    }
    expect(Math.abs(sim.state.walker.z - afterStepZ)).toBeLessThanOrEqual(0.035);
  });

  it('steps left and right when both hands sweep laterally together', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.walker.x = 20;
    sim.state.walker.z = 58;
    sim.state.walker.yaw = 0; // facing -Z; right is +X, left is -X
    sim.state.areaId = '1';

    const head: [number, number, number] = [0, 1.6, 0];
    stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25, 1.0, -0.20], [0.25, 1.0, -0.20]), 1);

    // Sweep both hands RIGHT (+X at 0.90 m/s)
    for (let i = 1; i <= 10; i++) {
      const dx = i * 0.015;
      stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25 + dx, 1.0, -0.20], [0.25 + dx, 1.0, -0.20]), 1);
    }
    const rightX = sim.state.walker.x;
    expect(rightX - 20).toBeGreaterThan(0.05);

    // Pause briefly to reset
    for (let i = 0; i < 10; i++) {
      stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.10, 1.0, -0.20], [0.40, 1.0, -0.20]), 1);
    }
    const midX = sim.state.walker.x;

    // Sweep both hands LEFT (-X at 0.90 m/s)
    for (let i = 1; i <= 10; i++) {
      const dx = i * 0.015;
      stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.10 - dx, 1.0, -0.20], [0.40 - dx, 1.0, -0.20]), 1);
    }
    expect(midX - sim.state.walker.x).toBeGreaterThan(0.05);
  });

  it('does NOT move on a two-hand forward reach (e.g. pushing sarcophagus lid or turning door seal)', () => {
    const sim = new WalkSimulation(42);
    const colliders = buildSceneColliders();
    const live = liveNumbers(showcaseConfig);
    const sn = sessionNumbers(showcaseConfig);
    const st = newSessionRigState();

    sim.state.walker.x = 20;
    sim.state.walker.z = 58;
    sim.state.walker.yaw = 0;
    sim.state.areaId = '1';

    const head: [number, number, number] = [0, 1.6, 0];
    stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25, 1.0, -0.15], [0.25, 1.0, -0.15]), 1);

    for (let i = 1; i <= 12; i++) {
      const z = -0.15 - i * 0.015; // both hands reaching forward (-Z)
      stepSessionFrame(sim, colliders, live, sn, st, makeSample(head, [-0.25, 1.0, z], [0.25, 1.0, z]), 1);
    }
    expect(sim.state.walker.x).toBe(20);
    expect(sim.state.walker.z).toBe(58);
  });
});
