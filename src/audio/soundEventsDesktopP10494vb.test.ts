import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SoundEventRouter } from './soundEvents';
import { holsterTool } from '../hands/tools';
import { buildLayoutColliders } from '../scenes/colliders';
import {
  dropHeldLive,
  interactLive,
  liveNumbers,
  stepLiveTicks,
  TREASURY_POT_INTERACT_POS,
} from '../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../walk/session-input';
import { WalkSimulation, type FullWalkState } from '../walk/simulation';

const CONFIG = JSON.parse(readFileSync(resolve('config/showcase.json'), 'utf8'));
const LIVE = liveNumbers(CONFIG);
const SESS = sessionNumbers(CONFIG);
const HZ = CONFIG.clock.tickHz as number;
const Q_ID: readonly [number, number, number, number] = [0, 0, 0, 1];

function walkDesktopTo(
  sim: WalkSimulation,
  colliders: ReturnType<typeof buildLayoutColliders>,
  target: readonly [number, number],
  opts: { stop?: number; run?: boolean; maxTicks?: number } = {},
) {
  const stop = opts.stop ?? 0.25;
  const run = opts.run ?? true;
  const maxTicks = opts.maxTicks ?? 1200;
  for (let i = 0; i < maxTicks; i++) {
    const w = sim.state.walker;
    const dx = target[0] - w.x;
    const dz = target[1] - w.z;
    if (Math.hypot(dx, dz) <= stop) return;
    const desiredYaw = Math.atan2(-dx, -dz);
    let delta = desiredYaw - w.yaw;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta < -Math.PI) delta += 2 * Math.PI;
    stepLiveTicks(sim, colliders, LIVE, { forward: 1, right: 0, turn: 0, run, yawDelta: delta }, 2);
  }
}

/** Real unseeded desktop walk from Dig Camp spawn (Area 1) to the Area 4a Treasury clay pot. */
function walkUnseededToTreasuryPot(holdPrybarInMainHand: boolean) {
  const sim = new WalkSimulation(CONFIG.seed, HZ);
  const colliders = buildLayoutColliders();
  const router = new SoundEventRouter({ onlyPackCues: true });
  let prev = structuredClone(sim.state);
  router.step(null, prev);

  // 1. Walk to open camp crate and take camp tools (torch, disc, brush, prybar) purely via desktop interactLive.
  walkDesktopTo(sim, colliders, [22.65, 54.1]);
  for (let i = 0; i < 6; i++) interactLive(sim, LIVE);
  expect(sim.state.tools.inventory.torch.everPickedUp).toBe(true);
  expect(sim.state.tools.inventory.disc.everPickedUp).toBe(true);
  expect(sim.state.tools.inventory.brush.everPickedUp).toBe(true);
  expect(sim.state.tools.inventory.prybar.everPickedUp).toBe(true);
  if (!holdPrybarInMainHand) {
    holsterTool(sim.state.tools, 'prybar');
  }

  // 2. Light torch at camp oil lamp
  walkDesktopTo(sim, colliders, [24.8, 53.0]);
  interactLive(sim, LIVE);
  expect(sim.state.tools.inventory.torch.lit).toBe(true);

  // 3. Walk out of Dig Camp to Tomb Front door seal (Area 2) and open door
  const campToDoor: Array<[number, number]> = [
    [24.3, 53.3],
    [23.5, 50.5],
    [4.589, 28.553],
    [0, 22.0],
    [0, 10.0],
    [0, 7.0],
    [0.25, 1.3],
  ];
  for (const wp of campToDoor) walkDesktopTo(sim, colliders, wp);
  expect(sim.state.areaId).toBe('2');
  const openRes = interactLive(sim, LIVE);
  expect(openRes.action).toBe('door_open');
  for (let i = 0; i < 490; i++) sim.stepOneTick();
  expect(sim.state.mechanisms.tombDoorOpenProgress).toBeGreaterThanOrEqual(0.99);
  for (const c of colliders) {
    if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = false;
    }
  }

  // 4. Walk down Area 3 Entry Ramp (passing left of dart stone) into Area 4 Hall of Pillars and Area 4a Treasury
  const rampToTreasury: Array<[number, number]> = [
    [-0.9, -6.5],
    [-0.9, -9.2],
    [0, -10.5],
    [-1.1, -15.5],
    [-1.1, -17.5],
    [0, -29.0],
    [0, -39.5],
    [5.0, -39.5],
    [7.8, -38.8],
    [TREASURY_POT_INTERACT_POS[0], TREASURY_POT_INTERACT_POS[2] + 0.55],
  ];
  for (const wp of rampToTreasury) walkDesktopTo(sim, colliders, wp);
  expect(sim.state.areaId).toBe('4a');

  prev = structuredClone(sim.state);
  return { sim, colliders, router, prev };
}

function w2l(s: FullWalkState, wx: number, wy: number, wz: number): [number, number, number] {
  const dx = wx - s.walker.x;
  const dy = wy - s.walker.y;
  const dz = wz - s.walker.z;
  const c = Math.cos(-s.walker.yaw);
  const sn = Math.sin(-s.walker.yaw);
  return [dx * c - dz * sn, dy, dx * sn + dz * c];
}

function mkHand(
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

describe('Job 494vb / Ruling 538tj: desktop P10 clay-pot pry-bar break from real unseeded walk', () => {
  it('breaks the intact Area 4a clay pot with P10 + P11 when desktop walker holds the pry bar in main_hand', () => {
    const { sim, router, prev } = walkUnseededToTreasuryPot(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');

    const res = interactLive(sim, LIVE);
    const cues = router.step(prev, sim.state).plays.map((p) => p.cue);

    expect(res.action).toBe('break_treasury_pot_prybar');
    expect(cues).toContain('P10');
    expect(cues).toContain('P11');
    expect(cues).not.toContain('P07');
  });

  it('still picks up (P07) and smashes (P09 + P11) the clay pot when desktop walker has pry bar stowed (rides_at)', () => {
    const { sim, router, prev: prev0 } = walkUnseededToTreasuryPot(false);
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');

    const r1 = interactLive(sim, LIVE);
    const cues1 = router.step(prev0, sim.state).plays.map((p) => p.cue);
    expect(r1.action).toBe('pickup_treasury_pot');
    expect(cues1).toContain('P07');
    expect(cues1).not.toContain('P10');

    const prev1 = structuredClone(sim.state);
    const r2 = interactLive(sim, LIVE);
    const cues2 = router.step(prev1, sim.state).plays.map((p) => p.cue);
    expect(r2.action).toBe('smash_treasury_pot');
    expect(cues2).toContain('P09');
    expect(cues2).toContain('P11');
  });

  it('picks up (P07) the clay pot after desktop Q key (dropHeldLive) puts the pry bar down', () => {
    const { sim, colliders, router } = walkUnseededToTreasuryPot(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('main_hand');
    // Step > 3.2 m away (open floor in Hall of Pillars), press Q (dropHeldLive), then return to pot
    walkDesktopTo(sim, colliders, [3.0, -39.5]);
    const dropRes = dropHeldLive(sim, colliders, LIVE);
    expect(dropRes.action).toBe('drop');
    expect(sim.state.tools.inventory.prybar.location).toBe('ground');
    walkDesktopTo(sim, colliders, [7.8, -38.8]);
    walkDesktopTo(sim, colliders, [TREASURY_POT_INTERACT_POS[0], TREASURY_POT_INTERACT_POS[2] + 0.55]);
    const prev0 = structuredClone(sim.state);
    const r1 = interactLive(sim, LIVE);
    const cues1 = router.step(prev0, sim.state).plays.map((p) => p.cue);
    expect(r1.action).toBe('pickup_treasury_pot');
    expect(cues1).toContain('P07');
    expect(cues1).not.toContain('P10');
  });

  it('keeps controllers (trigger -> P10) and tracked hands (held prybar touch -> P10) unchanged', () => {
    for (const kind of ['controller', 'hand'] as const) {
      const { sim, colliders, router, prev } = walkUnseededToTreasuryPot(true);
      const rig = newSessionRigState();
      rig.started = true;
      rig.rigYaw = sim.state.walker.yaw;
      rig.closed.other = true;
      rig.closed.main = true;
      const local = w2l(
        sim.state,
        TREASURY_POT_INTERACT_POS[0],
        TREASURY_POT_INTERACT_POS[1],
        TREASURY_POT_INTERACT_POS[2],
      );
      const sample: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: Q_ID },
        left: mkHand(kind, [-0.25, 1.15, -0.15], { grab: true }),
        right: mkHand(kind, local, { grab: true, use: kind === 'controller' }),
      };
      const out = stepSessionFrame(sim, colliders, LIVE, SESS, rig, sample, 1);
      const cues = router.step(prev, sim.state).plays.map((p) => p.cue);
      expect(out.actions.some((a) => a.action === 'break_treasury_pot_prybar')).toBe(true);
      expect(cues).toContain('P10');
      expect(cues).toContain('P11');
    }
  });
});
