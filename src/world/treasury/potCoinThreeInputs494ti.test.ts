// Job 494ti: proof that P11 (treasury_shards_scatter) and P18 (treasury_coin_single_drop)
// fire once per event via SoundEventRouter in all three input modes:
// desktop keys, controllers (session-input), and tracked hands (session-input).

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { SoundEventRouter } from '../../audio/soundEvents';
import { holsterTool, pickUpTool } from '../../hands/tools';
import { buildLayoutColliders } from '../../scenes/colliders';
import {
  interactLive,
  liveNumbers,
  stepLiveTicks,
  TREASURY_COINS_INTERACT_POS,
  TREASURY_POT_INTERACT_POS,
} from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { WalkSimulation, type FullWalkState } from '../../walk/simulation';
import { TREASURY_AMPHORAE, TREASURY_AREA_ID } from './spec';

const LIVE = liveNumbers(showcaseConfig);
const SESSION = sessionNumbers(showcaseConfig);
const COLLIDERS = buildLayoutColliders();
const EYE_H = LIVE.eyeHeightM;
const FLOOR_Y = -3.5;
const IDENTITY_Q = [0, 0, 0, 1] as const;

function placeInTreasury(sim: WalkSimulation, x: number, z: number): void {
  sim.state.walker.x = x;
  sim.state.walker.y = FLOOR_Y;
  sim.state.walker.z = z;
  sim.state.walker.eyeY = FLOOR_Y + EYE_H;
  sim.state.walker.yaw = 0;
  sim.state.areaId = TREASURY_AREA_ID;
}

function givePrybar(sim: WalkSimulation): void {
  pickUpTool(sim.state.tools, 'prybar', 'main');
  holsterTool(sim.state.tools, 'prybar');
}

function makeHand(
  kind: 'hand' | 'controller',
  pos: readonly [number, number, number],
  opts: Partial<Pick<SessionHandSample, 'squeeze' | 'pinch'>> = {},
): SessionHandSample {
  return {
    kind,
    position: [pos[0], pos[1], pos[2]],
    quaternion: IDENTITY_Q,
    squeeze: opts.squeeze ?? 0,
    pinch: opts.pinch ?? 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

function localOffset(
  wx: number,
  wy: number,
  wz: number,
  target: readonly [number, number, number],
): [number, number, number] {
  return [target[0] - wx, target[1] - wy, target[2] - wz];
}

function stepSound(router: SoundEventRouter, prev: FullWalkState, sim: WalkSimulation): {
  next: FullWalkState;
  cues: string[];
} {
  sim.state.tick += 1;
  sim.state.elapsedSeconds += 1 / 60;
  const next = sim.snapshot();
  const res = router.step(prev, next);
  return { next, cues: res.plays.map((p) => p.cue) };
}

function countCue(cues: readonly string[], cue: string): number {
  let n = 0;
  for (const c of cues) if (c === cue) n++;
  return n;
}

describe('Job 494ti: P11 (shards scatter) and P18 (single coin drop) in three inputs, once per event', () => {
  it('desktop keys: jar break, pot smash, and coin drop each fire P11 / P18 once per event', () => {
    const sim = new WalkSimulation(42);
    const router = new SoundEventRouter({ onlyPackCues: true });
    // 1. Clay pot pickup (P07, 0 P11) -> smash (P09 once + P11 once) -> repeat (0 P11)
    placeInTreasury(sim, TREASURY_POT_INTERACT_POS[0] - 0.35, TREASURY_POT_INTERACT_POS[2] - 0.35);
    let prev = sim.snapshot();
    router.step(null, prev);

    const rPick = interactLive(sim, LIVE);
    expect(rPick.action).toBe('pickup_treasury_pot');
    let step = stepSound(router, prev, sim);
    prev = step.next;
    expect(countCue(step.cues, 'P07')).toBe(1);
    expect(countCue(step.cues, 'P11')).toBe(0);

    const rSmash = interactLive(sim, LIVE);
    expect(rSmash.action).toBe('smash_treasury_pot');
    step = stepSound(router, prev, sim);
    prev = step.next;
    expect(countCue(step.cues, 'P09')).toBe(1);
    expect(countCue(step.cues, 'P11')).toBe(1);

    const rSmashAgain = interactLive(sim, LIVE);
    expect(rSmashAgain.action).toBe('none');
    step = stepSound(router, prev, sim);
    prev = step.next;
    expect(countCue(step.cues, 'P11')).toBe(0);

    // 2. Jar break -> P12 once + P11 once; repeat press on already-broken jar -> 0 P11
    const jar0 = TREASURY_AMPHORAE[0];
    placeInTreasury(sim, jar0.centre[0] - 0.5, jar0.centre[2]);
    const rJar = interactLive(sim, LIVE);
    expect(rJar.action).toBe('break_treasury_jar');
    step = stepSound(router, prev, sim);
    prev = step.next;
    expect(countCue(step.cues, 'P12')).toBe(1);
    expect(countCue(step.cues, 'P11')).toBe(1);

    const rJarAgain = interactLive(sim, LIVE);
    expect(rJarAgain.action).toBe('none');
    step = stepSound(router, prev, sim);
    prev = step.next;
    expect(countCue(step.cues, 'P11')).toBe(0);

    // 3. Coin drop -> P17 once + P18 once per drop event
    placeInTreasury(sim, TREASURY_COINS_INTERACT_POS[0], -40.15);
    const rCoins = interactLive(sim, LIVE);
    expect(rCoins.action).toBe('drop_treasury_coins');
    step = stepSound(router, prev, sim);
    prev = step.next;
    expect(countCue(step.cues, 'P17')).toBe(1);
    expect(countCue(step.cues, 'P18')).toBe(1);

    // Idle tick with no press -> 0 P18
    step = stepSound(router, prev, sim);
    expect(countCue(step.cues, 'P18')).toBe(0);
  });

  it('controllers (session-input): jar break, pot prybar break, and coin drop each fire P11 / P18 once per event', () => {
    const sim = new WalkSimulation(42);
    givePrybar(sim);
    const router = new SoundEventRouter({ onlyPackCues: true });
    const jar0 = TREASURY_AMPHORAE[0];
    const jarTarget: [number, number, number] = [jar0.centre[0], -2.95, jar0.centre[2]];
    placeInTreasury(sim, jar0.centre[0] - 0.5, jar0.centre[2]);
    let prev = sim.snapshot();
    router.step(null, prev);

    const pressController = (target: readonly [number, number, number]): { actions: string[]; cues: string[] } => {
      const rig = newSessionRigState();
      const handAt = localOffset(sim.state.walker.x, FLOOR_Y, sim.state.walker.z, target);
      const rest: SessionSample = {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.25, 1.0, 0]),
        right: makeHand('controller', handAt, { pinch: 0, squeeze: 0 }),
      };
      stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, rest, 1);
      prev = sim.snapshot();
      router.step(prev, prev);

      const press: SessionSample = {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('controller', [-0.25, 1.0, 0]),
        right: makeHand('controller', handAt, { pinch: 1, squeeze: 0 }),
      };
      const frame = stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, press, 1);
      const next = sim.snapshot();
      const res = router.step(prev, next);
      prev = next;
      return { actions: frame.actions.map((a) => a.action), cues: res.plays.map((p) => p.cue) };
    };

    // 1. Jar break -> P12 once + P11 once; repeat -> 0 P11
    const jar1 = pressController(jarTarget);
    expect(jar1.actions).toContain('break_treasury_jar');
    expect(countCue(jar1.cues, 'P12')).toBe(1);
    expect(countCue(jar1.cues, 'P11')).toBe(1);

    const jarAgain = pressController(jarTarget);
    expect(countCue(jarAgain.cues, 'P11')).toBe(0);

    // 2. Clay pot prybar break -> P10 once + P11 once; repeat -> 0 P11
    placeInTreasury(sim, TREASURY_POT_INTERACT_POS[0], TREASURY_POT_INTERACT_POS[2] + 0.35);
    const pot1 = pressController(TREASURY_POT_INTERACT_POS);
    expect(pot1.actions).toContain('break_treasury_pot_prybar');
    expect(countCue(pot1.cues, 'P10')).toBe(1);
    expect(countCue(pot1.cues, 'P11')).toBe(1);

    const potAgain = pressController(TREASURY_POT_INTERACT_POS);
    expect(countCue(potAgain.cues, 'P11')).toBe(0);

    // 3. Coin drop -> P17 once + P18 once
    placeInTreasury(sim, TREASURY_COINS_INTERACT_POS[0], TREASURY_COINS_INTERACT_POS[2] + 0.35);
    const coins1 = pressController(TREASURY_COINS_INTERACT_POS);
    expect(coins1.actions).toContain('drop_treasury_coins');
    expect(countCue(coins1.cues, 'P17')).toBe(1);
    expect(countCue(coins1.cues, 'P18')).toBe(1);
  });

  it('tracked hands (session-input): jar break, pot smash, and coin drop each fire P11 / P18 once per event', () => {
    const sim = new WalkSimulation(42);
    const router = new SoundEventRouter({ onlyPackCues: true });
    const jar0 = TREASURY_AMPHORAE[0];
    const jarTarget: [number, number, number] = [jar0.centre[0], -2.95, jar0.centre[2]];
    placeInTreasury(sim, jar0.centre[0] - 0.5, jar0.centre[2]);
    let prev = sim.snapshot();
    router.step(null, prev);

    const pinchHand = (target: readonly [number, number, number]): { actions: string[]; cues: string[] } => {
      const rig = newSessionRigState();
      const handAt = localOffset(sim.state.walker.x, FLOOR_Y, sim.state.walker.z, target);
      const rest: SessionSample = {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.25, 1.0, 0]),
        right: makeHand('hand', handAt, { pinch: 0, squeeze: 0 }),
      };
      stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, rest, 1);
      prev = sim.snapshot();
      router.step(prev, prev);

      const press: SessionSample = {
        head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
        left: makeHand('hand', [-0.25, 1.0, 0]),
        right: makeHand('hand', handAt, { pinch: 1, squeeze: 1 }),
      };
      const frame = stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, press, 1);
      const next = sim.snapshot();
      const res = router.step(prev, next);
      prev = next;
      return { actions: frame.actions.map((a) => a.action), cues: res.plays.map((p) => p.cue) };
    };

    // 1. Jar break -> P12 once + P11 once; repeat -> 0 P11
    const jar1 = pinchHand(jarTarget);
    expect(jar1.actions).toContain('break_treasury_jar');
    expect(countCue(jar1.cues, 'P12')).toBe(1);
    expect(countCue(jar1.cues, 'P11')).toBe(1);

    const jarAgain = pinchHand(jarTarget);
    expect(countCue(jarAgain.cues, 'P11')).toBe(0);

    // 2. Clay pot pickup (P07, 0 P11) -> smash (P09 once + P11 once) -> repeat (0 P11)
    placeInTreasury(sim, TREASURY_POT_INTERACT_POS[0], TREASURY_POT_INTERACT_POS[2] + 0.35);
    const potPick = pinchHand(TREASURY_POT_INTERACT_POS);
    expect(potPick.actions).toContain('pickup_treasury_pot');
    expect(countCue(potPick.cues, 'P07')).toBe(1);
    expect(countCue(potPick.cues, 'P11')).toBe(0);

    const potSmash = pinchHand(TREASURY_POT_INTERACT_POS);
    expect(potSmash.actions).toContain('smash_treasury_pot');
    expect(countCue(potSmash.cues, 'P09')).toBe(1);
    expect(countCue(potSmash.cues, 'P11')).toBe(1);

    const potAgain = pinchHand(TREASURY_POT_INTERACT_POS);
    expect(countCue(potAgain.cues, 'P11')).toBe(0);

    // 3. Coin drop -> P17 once + P18 once
    placeInTreasury(sim, TREASURY_COINS_INTERACT_POS[0], TREASURY_COINS_INTERACT_POS[2] + 0.35);
    const coins1 = pinchHand(TREASURY_COINS_INTERACT_POS);
    expect(coins1.actions).toContain('drop_treasury_coins');
    expect(countCue(coins1.cues, 'P17')).toBe(1);
    expect(countCue(coins1.cues, 'P18')).toBe(1);
  });

  it('never fires P11 or P18 on a walk-by past jars, pot, and coins in desktop keys, controllers, or tracked hands', () => {
    // Walk through the Treasury aisle (south of gold heap, past coins, pot, and storage jars)
    const startX = 5.0;
    const startZ = -39.75;
    const FACE_EAST_Q = [0, -Math.SQRT1_2, 0, Math.SQRT1_2] as const;

    // 1. Desktop keys walk-by (KeyW forward across Treasury floor past coins, pot, jars)
    {
      const sim = new WalkSimulation(42);
      const router = new SoundEventRouter({ onlyPackCues: true });
      placeInTreasury(sim, startX, startZ);
      sim.state.walker.yaw = -Math.PI / 2;
      let prev = sim.snapshot();
      router.step(null, prev);
      const fired: string[] = [];
      for (let i = 0; i < 120; i++) {
        stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 1, right: 0, turn: 0, run: false }, 1);
        const cur = sim.snapshot();
        for (const p of router.step(prev, cur).plays) fired.push(p.cue);
        prev = cur;
      }
      expect(sim.state.walker.x).toBeGreaterThan(startX + 1.0);
      expect(countCue(fired, 'P11')).toBe(0);
      expect(countCue(fired, 'P18')).toBe(0);
    }

    // 2. Controllers walk-by (thumbstick forward, no trigger/squeeze)
    {
      const sim = new WalkSimulation(42);
      const rig = newSessionRigState();
      const router = new SoundEventRouter({ onlyPackCues: true });
      placeInTreasury(sim, startX, startZ);
      sim.state.walker.yaw = -Math.PI / 2;
      let prev = sim.snapshot();
      router.step(null, prev);
      const fired: string[] = [];
      for (let i = 0; i < 120; i++) {
        const sample: SessionSample = {
          head: { position: [0, EYE_H, 0], quaternion: FACE_EAST_Q },
          left: { ...makeHand('controller', [-0.25, 1.0, 0]), stick: [0, -1] },
          right: makeHand('controller', [0.25, 1.0, 0]),
        };
        stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, sample, 1);
        const cur = sim.snapshot();
        for (const p of router.step(prev, cur).plays) fired.push(p.cue);
        prev = cur;
      }
      expect(sim.state.walker.x).toBeGreaterThan(startX + 1.0);
      expect(countCue(fired, 'P11')).toBe(0);
      expect(countCue(fired, 'P18')).toBe(0);
    }

    // 3. Tracked hands walk-by (arm-swing forward, no pinch/squeeze)
    {
      const sim = new WalkSimulation(42);
      const rig = newSessionRigState();
      const router = new SoundEventRouter({ onlyPackCues: true });
      placeInTreasury(sim, startX, startZ);
      sim.state.walker.yaw = -Math.PI / 2;
      let prev = sim.snapshot();
      router.step(null, prev);
      const fired: string[] = [];
      for (let i = 0; i < 120; i++) {
        const swing = Math.sin(i * 0.12) * 0.22;
        const sample: SessionSample = {
          head: { position: [0, EYE_H, 0], quaternion: FACE_EAST_Q },
          left: makeHand('hand', [0.25 + swing, 1.05, -0.25]),
          right: makeHand('hand', [0.25 - swing, 1.05, 0.25]),
        };
        stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, sample, 1);
        const cur = sim.snapshot();
        for (const p of router.step(prev, cur).plays) fired.push(p.cue);
        prev = cur;
      }
      expect(sim.state.walker.x).toBeGreaterThan(startX + 1.0);
      expect(countCue(fired, 'P11')).toBe(0);
      expect(countCue(fired, 'P18')).toBe(0);
    }
  });
});
