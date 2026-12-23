import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SoundEventRouter } from './soundEvents';
import { buildLayoutColliders, floorHeightAt } from '../scenes/colliders';
import { liveNumbers, TREASURY_POT_INTERACT_POS } from '../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../walk/session-input';
import { WalkSimulation, type FullWalkState } from '../walk/simulation';

const CONFIG = JSON.parse(readFileSync(resolve('config/showcase.json'), 'utf8'));
const LIVE_NUMS = liveNumbers(CONFIG);
const SESS_NUMS = sessionNumbers(CONFIG);
const TICK_HZ = CONFIG.clock.tickHz as number;
const Q_ID: readonly [number, number, number, number] = [0, 0, 0, 1];

function worldToLocal(s: FullWalkState, wx: number, wy: number, wz: number): [number, number, number] {
  const dx = wx - s.walker.x;
  const dy = wy - s.walker.y;
  const dz = wz - s.walker.z;
  const c = Math.cos(-s.walker.yaw);
  const sn = Math.sin(-s.walker.yaw);
  return [dx * c - dz * sn, dy, dx * sn + dz * c];
}

function makeHand(
  kind: 'controller' | 'hand',
  pos: [number, number, number],
  opts: { grab?: boolean; use?: boolean } = {},
): SessionHandSample {
  return {
    kind,
    position: pos,
    quaternion: Q_ID,
    squeeze: kind === 'controller' ? (opts.grab ? 1 : 0) : 0,
    pinch: kind === 'controller' ? (opts.use ? 1 : 0) : opts.grab || opts.use ? 1 : 0,
    middlePinch: 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

describe('Job 494ut: Area 4a clay pot P10 (treasury_pot_prybar_break) headset parity', () => {
  it('fires P10 + P11 when tracked hands touch the intact clay pot while holding the pry bar', () => {
    const sim = new WalkSimulation(CONFIG.seed, TICK_HZ);
    const colliders = buildLayoutColliders();
    const rig = newSessionRigState();
    const router = new SoundEventRouter({ onlyPackCues: true });

    const s = sim.state;
    s.areaId = '4a';
    s.walker.x = TREASURY_POT_INTERACT_POS[0];
    s.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.6;
    s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
    s.walker.yaw = 0;
    s.tools.inventory.prybar.everPickedUp = true;
    s.tools.inventory.prybar.location = 'main_hand';

    const fired: string[] = [];
    let prev = structuredClone(s);
    const stepSample = (sample: SessionSample) => {
      const out = stepSessionFrame(sim, colliders, LIVE_NUMS, SESS_NUMS, rig, sample, 1);
      const res = router.step(prev, sim.state);
      for (const p of res.plays) fired.push(p.cue);
      prev = structuredClone(sim.state);
      return out;
    };

    // Sync right tracked hand closed on pry bar away from the pot
    stepSample({
      head: { position: [0, 1.6, 0], quaternion: Q_ID },
      left: makeHand('hand', [-0.25, 1.15, -0.3]),
      right: makeHand('hand', [0.25, 1.15, -0.3], { grab: true }),
    });

    // Touch the intact clay pot with the held pry bar (tracked hand stays closed)
    const potLocal = worldToLocal(
      sim.state,
      TREASURY_POT_INTERACT_POS[0],
      TREASURY_POT_INTERACT_POS[1],
      TREASURY_POT_INTERACT_POS[2],
    );
    const out = stepSample({
      head: { position: [0, 1.6, 0], quaternion: Q_ID },
      left: makeHand('hand', [-0.25, 1.15, -0.3]),
      right: makeHand('hand', potLocal, { grab: true }),
    });

    expect(out.actions.some((a) => a.action === 'break_treasury_pot_prybar')).toBe(true);
    expect(fired).toContain('P10');
    expect(fired).toContain('P11');
    expect(fired).not.toContain('P07');
    expect(fired).not.toContain('P09');
  });

  it('preserves empty-hand tracked-hand clay pot pickup (P07) and smash (P09 + P11) when pry bar is stowed', () => {
    const sim = new WalkSimulation(CONFIG.seed, TICK_HZ);
    const colliders = buildLayoutColliders();
    const rig = newSessionRigState();
    const router = new SoundEventRouter({ onlyPackCues: true });

    const s = sim.state;
    s.areaId = '4a';
    s.walker.x = TREASURY_POT_INTERACT_POS[0];
    s.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.6;
    s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
    s.walker.yaw = 0;
    s.tools.inventory.prybar.everPickedUp = true;
    s.tools.inventory.prybar.location = 'rides_at';

    const fired: string[] = [];
    let prev = structuredClone(s);
    const stepSample = (sample: SessionSample) => {
      stepSessionFrame(sim, colliders, LIVE_NUMS, SESS_NUMS, rig, sample, 1);
      const res = router.step(prev, sim.state);
      for (const p of res.plays) fired.push(p.cue);
      prev = structuredClone(sim.state);
    };

    const potLocal = worldToLocal(
      sim.state,
      TREASURY_POT_INTERACT_POS[0],
      TREASURY_POT_INTERACT_POS[1],
      TREASURY_POT_INTERACT_POS[2],
    );
    const mk = (grab: boolean): SessionSample => ({
      head: { position: [0, 1.6, 0], quaternion: Q_ID },
      left: makeHand('hand', [-0.25, 1.15, -0.3]),
      right: makeHand('hand', potLocal, { grab }),
    });

    // First pinch: pickup (P07)
    stepSample(mk(false));
    stepSample(mk(true));
    stepSample(mk(false));
    // Second pinch: smash (P09 + P11)
    stepSample(mk(true));
    stepSample(mk(false));

    expect(fired).toContain('P07');
    expect(fired).toContain('P09');
    expect(fired).toContain('P11');
    expect(fired).not.toContain('P10');
  });

  it('preserves controller trigger P10 + P11 on the intact clay pot', () => {
    const sim = new WalkSimulation(CONFIG.seed, TICK_HZ);
    const colliders = buildLayoutColliders();
    const rig = newSessionRigState();
    const router = new SoundEventRouter({ onlyPackCues: true });

    const s = sim.state;
    s.areaId = '4a';
    s.walker.x = TREASURY_POT_INTERACT_POS[0];
    s.walker.z = TREASURY_POT_INTERACT_POS[2] + 0.6;
    s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
    s.walker.yaw = 0;
    s.tools.inventory.prybar.everPickedUp = true;
    s.tools.inventory.prybar.location = 'rides_at';

    const fired: string[] = [];
    let prev = structuredClone(s);
    const stepSample = (sample: SessionSample) => {
      stepSessionFrame(sim, colliders, LIVE_NUMS, SESS_NUMS, rig, sample, 1);
      const res = router.step(prev, sim.state);
      for (const p of res.plays) fired.push(p.cue);
      prev = structuredClone(sim.state);
    };

    const potLocal = worldToLocal(
      sim.state,
      TREASURY_POT_INTERACT_POS[0],
      TREASURY_POT_INTERACT_POS[1],
      TREASURY_POT_INTERACT_POS[2],
    );
    const mk = (use: boolean): SessionSample => ({
      head: { position: [0, 1.6, 0], quaternion: Q_ID },
      left: makeHand('controller', [-0.25, 1.15, -0.3]),
      right: makeHand('controller', potLocal, { use }),
    });

    stepSample(mk(false));
    stepSample(mk(true));
    stepSample(mk(false));

    expect(fired).toContain('P10');
    expect(fired).toContain('P11');
  });
});
