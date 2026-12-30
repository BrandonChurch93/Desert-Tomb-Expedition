// Tracked mechanics test for Blade Bridge (Area 5): Rulings 538rs & 538rv on the 104th.
// Covers controllers, tracked hands, and desktop keys across:
// 1. Six crossings per way (3 near->far, 3 far->near) with setbacks, times, and tightest blade margin, plus setback inventory.
// 2. Pull chain reach, instant pull, M15/M16/M17 audio cues, blocked double-pull, and half-way release.
// 3. Pit drops over the shaft for torch, prybar, disc, key, and mask across all 3 ways (8.0 s return; mask -> main_hand).
// 4. Desktop keys prompts and full chain/crossing path.
// 5. Escape return crossing with mask held (3 runs per way).
// All cases start from SEEDED Area 5 states.
import { describe, it, expect } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  liveNumbers,
  stepLiveTicks,
  interactLive,
  dropHeldLive,
  liveInteractionPrompts,
  type LiveMoveInput,
} from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';
import { buildLayoutColliders, BRIDGE_SHAFT, type BoxCollider } from '../scenes/colliders';
import { SoundEventRouter } from '../audio/soundEvents';
import type { ToolId } from '../hands/tools';

const live = liveNumbers(showcaseConfig);
const sn = sessionNumbers(showcaseConfig);
const BLADE_Z = [-57.4, -58.9, -60.4, -61.9];
const CHAIN_LEN_M = 7.45;
const BRONZE_BLADE_RE = /^Bronze blade/i;
const qYaw = (yaw: number): [number, number, number, number] => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];

function makeBridgeSim(seed = 7) {
  const sim = new WalkSimulation(seed);
  const colliders = buildLayoutColliders();
  sim.state.walker.x = 0;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = -55.0;
  sim.state.walker.yaw = 0;
  sim.state.areaId = '5';
  sim.state.stateId = 'bridge_near_ledge';
  sim.state.mechanisms.bridgeOilBasinLit = true;
  sim.state.mechanisms.bridgeGutterFireProgress = 1;
  sim.state.mechanisms.bridgeFarBowlsLit = true;
  sim.state.mechanisms.bridgeChainPulled = true;
  sim.state.mechanisms.bridgeSwingProgress = 1;
  return { sim, colliders };
}

function makeHand(
  kind: 'hand' | 'controller',
  pos: [number, number, number],
  opts: Partial<SessionHandSample> = {},
): SessionHandSample {
  return {
    kind,
    position: pos,
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
    ...opts,
  };
}

function bladeMarginM(
  x: number,
  y: number,
  z: number,
  radius: number,
  eyeHeight: number,
  colliders: readonly BoxCollider[],
): number {
  const footY = y + 0.05;
  const headY = y + eyeHeight;
  let best = Infinity;
  for (const c of colliders) {
    if (!c.active || c.areaId !== '5' || !BRONZE_BLADE_RE.test(c.name)) continue;
    const minY = c.centre[1] - c.size[1] * 0.5;
    const maxY = c.centre[1] + c.size[1] * 0.5;
    if (headY < minY || footY > maxY) continue;
    const dx = Math.max(0, Math.abs(x - c.centre[0]) - (c.size[0] * 0.5 + radius));
    const dz = Math.max(0, Math.abs(z - c.centre[2]) - (c.size[2] * 0.5 + radius));
    const d = Math.hypot(dx, dz);
    if (d < best) best = d;
  }
  return best;
}

function runCrossing(
  mode: 'hand' | 'controller' | 'desktop',
  direction: 'forward' | 'return',
  seed: number,
  escape = false,
) {
  const { sim, colliders } = makeBridgeSim(seed);
  const st = newSessionRigState();
  const forward = direction === 'forward';
  const startZ = forward ? -55.0 : -64.0;
  const targetZ = forward ? -63.95 : -55.05;
  const yaw = forward ? 0 : Math.PI;
  sim.state.walker.x = 0;
  sim.state.walker.z = startZ;
  sim.state.walker.yaw = yaw;
  sim.state.areaId = '5';
  sim.state.stateId = forward ? 'bridge_near_ledge' : 'bridge_far_ledge';
  if (escape) {
    sim.state.mechanisms.escapeActive = true;
    sim.state.mechanisms.maskLifted = true;
    sim.state.tools.inventory.mask.everPickedUp = true;
    sim.state.tools.inventory.mask.location = 'main_hand';
    sim.state.tools.inventory.mask.lastHand = 'main';
    sim.state.mechanisms.bladeFallen = [false, false, false, false];
    sim.state.mechanisms.escapeBridgeSegmentsBroken = 0;
  }

  const warmupTicks = seed * 37;
  const headQ = qYaw(yaw);
  const restSample = (): SessionSample => ({
    head: { position: [0, 1.6, 0], quaternion: headQ },
    left: makeHand(mode === 'hand' ? 'hand' : 'controller', [-0.25, 1.0, -0.15]),
    right: makeHand(mode === 'hand' ? 'hand' : 'controller', [0.25, 1.0, -0.15]),
  });
  if (mode !== 'desktop') {
    stepSessionFrame(sim, colliders, live, sn, st, restSample(), Math.max(1, warmupTicks));
  } else {
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, Math.max(1, warmupTicks));
  }

  const startTick = sim.state.tick;
  const sbBefore = sim.state.danger.setBackCount;
  const order = forward ? [0, 1, 2, 3] : [3, 2, 1, 0];
  let bladeCursor = 0;
  let phase = 0;
  let minBladeMargin = Infinity;
  const radius = live.bodyWidthM * 0.5;
  const prevX: Record<number, number | null> = { 0: null, 1: null, 2: null, 3: null };

  const stepMove = (move: boolean) => {
    if (mode === 'desktop') {
      const ctrl: LiveMoveInput = { forward: move ? 1 : 0, right: 0, turn: 0, run: escape };
      stepLiveTicks(sim, colliders, live, ctrl, 1);
    } else if (mode === 'controller') {
      const s: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: headQ },
        left: makeHand('controller', [-0.25, 1.0, -0.15], { stick: [0, move ? -1 : 0], stickPressed: escape }),
        right: makeHand('controller', [0.25, 1.0, -0.15]),
      };
      stepSessionFrame(sim, colliders, live, sn, st, s, 1);
    } else {
      let lPos: [number, number, number] = [-0.25, 1.0, -0.15];
      let rPos: [number, number, number] = [0.25, 1.0, -0.15];
      if (move) {
        phase += (2 * Math.PI * (escape ? 2.1 : 1.8)) / 60;
        const amp = escape ? 0.2 : 0.16;
        const d = Math.sin(phase) * amp;
        const sgn = forward ? 1 : -1;
        lPos = [-0.25, 1.0, -0.15 - sgn * d];
        rPos = [0.25, 1.0, -0.15 + sgn * d];
      }
      const s: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: headQ },
        left: makeHand('hand', lPos),
        right: makeHand('hand', rPos),
      };
      stepSessionFrame(sim, colliders, live, sn, st, s, 1);
    }
    const m = bladeMarginM(sim.state.walker.x, sim.state.walker.y, sim.state.walker.z, radius, live.eyeHeightM, colliders);
    if (m < minBladeMargin) minBladeMargin = m;
  };

  for (let tick = 0; tick < 3600; tick++) {
    const z = sim.state.walker.z;
    if ((forward && z <= targetZ) || (!forward && z >= targetZ)) break;
    if (!escape && bladeCursor < 4) {
      const bi = order[bladeCursor]!;
      const bz = BLADE_Z[bi]!;
      const distBefore = forward ? z - bz : bz - z;
      if (distBefore < -0.5) {
        bladeCursor += 1;
        stepMove(true);
        continue;
      }
      if (distBefore <= 0.55 && distBefore > 0.15) {
        const bx = Math.sin(sim.state.mechanisms.bladeAnglesRad[bi]!) * CHAIN_LEN_M;
        const p = prevX[bi];
        const goingOut = p !== null && Math.abs(bx) > Math.abs(p);
        prevX[bi] = bx;
        if (Math.abs(bx) > 1.25 && goingOut) {
          stepMove(true);
        } else {
          stepMove(false);
        }
        continue;
      }
    }
    stepMove(true);
  }

  return {
    reached: forward ? sim.state.walker.z <= targetZ : sim.state.walker.z >= targetZ,
    setbacks: sim.state.danger.setBackCount - sbBefore,
    seconds: Number(((sim.state.tick - startTick) / 60).toFixed(2)),
    minBladeMarginM: Number.isFinite(minBladeMargin) ? Number(minBladeMargin.toFixed(3)) : null,
    finalZ: Number(sim.state.walker.z.toFixed(2)),
    broken: sim.state.mechanisms.escapeBridgeSegmentsBroken,
    maskLoc: sim.state.tools.inventory.mask.location,
  };
}

describe('Blade Bridge mechanics audit (Rulings 538rs & 538rv, SEEDED)', () => {
  it('1. Six crossings per way (desktop, controllers, tracked hands) + setback inventory', () => {
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      const fwd = [1, 2, 3].map((s) => runCrossing(mode, 'forward', s));
      const ret = [1, 2, 3].map((s) => runCrossing(mode, 'return', s));
      const tightestM = Math.min(...[...fwd, ...ret].map((r) => r.minBladeMarginM ?? Infinity));
      console.log(`CROSS_${mode.toUpperCase()} | tightestMarginM=${tightestM.toFixed(3)} fwd=${JSON.stringify(fwd)} ret=${JSON.stringify(ret)}`);
      for (const r of [...fwd, ...ret]) {
        expect(r.reached).toBe(true);
        expect(r.setbacks).toBe(0);
        expect(r.minBladeMarginM).toBeGreaterThan(0);
      }
    }

    const checkSetback = (sb: 'sb_bridge_blade' | 'sb_bridge_fall', torchLit: boolean, extraMain: ToolId) => {
      const { sim } = makeBridgeSim(7);
      sim.state.walker.z = -58.0;
      sim.state.tools.inventory.torch.everPickedUp = true;
      sim.state.tools.inventory.torch.location = 'other_hand';
      sim.state.tools.inventory.torch.lit = torchLit;
      sim.state.tools.inventory[extraMain].everPickedUp = true;
      sim.state.tools.inventory[extraMain].location = 'main_hand';
      if (extraMain === 'key') sim.state.mechanisms.keyTaken = true;
      if (extraMain === 'mask') sim.state.mechanisms.maskLifted = true;
      sim.triggerSetBack(sb);
      return {
        sb,
        pos: [sim.state.walker.x, sim.state.walker.y, sim.state.walker.z],
        torch: { loc: sim.state.tools.inventory.torch.location, lit: sim.state.tools.inventory.torch.lit },
        main: { id: extraMain, loc: sim.state.tools.inventory[extraMain].location },
      };
    };
    const sb1 = checkSetback('sb_bridge_blade', true, 'prybar');
    const sb2 = checkSetback('sb_bridge_blade', false, 'key');
    const sb3 = checkSetback('sb_bridge_fall', true, 'mask');
    expect(sb1.pos).toEqual([0, -3.5, -55]);
    expect(sb1.torch).toEqual({ loc: 'other_hand', lit: true });
    expect(sb1.main.loc).toBe('main_hand');
    expect(sb2.torch).toEqual({ loc: 'other_hand', lit: false });
    expect(sb2.main.loc).toBe('rides_at');
    expect(sb3.main.loc).toBe('main_hand');
  });

  it('2. Pull chain across all 3 ways: reach, instant pull, M15/M16/M17 audio, no double-pull, half-way release', () => {
    const testReach = (distM: number, kind: 'hand' | 'controller' | 'desktop') => {
      const { sim, colliders } = makeBridgeSim(7);
      sim.state.mechanisms.bridgeChainPulled = false;
      sim.state.mechanisms.bridgeSwingProgress = 0;
      sim.state.walker.x = 1.8 - distM;
      sim.state.walker.z = -55.4;
      if (kind === 'desktop') return interactLive(sim, live).action;
      const st = newSessionRigState();
      const base: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: makeHand(kind, [-0.25, 1.0, -0.25]),
        right: makeHand(kind, [0.25, 1.0, -0.25]),
      };
      stepSessionFrame(sim, colliders, live, sn, st, base, 1);
      const act: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: makeHand(kind, [-0.25, 1.0, -0.25]),
        right: makeHand(kind, [0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
      };
      return stepSessionFrame(sim, colliders, live, sn, st, act, 1).actions.map((a) => a.action).join('+') || 'none';
    };

    expect(testReach(3.45, 'desktop')).toBe('pull_bridge_chain');
    expect(testReach(3.55, 'desktop')).toBe('none');
    // Job 494yd: in headset (controllers & tracked hands), a press at range does nothing; the hand must be at the chain.
    for (const kind of ['controller', 'hand'] as const) {
      expect(testReach(3.45, kind)).toBe('none');
      expect(testReach(3.55, kind)).toBe('none');
      expect(testReach(0.1, kind)).toBe('pull_bridge_chain');
    }

    const { sim, colliders } = makeBridgeSim(7);
    sim.state.mechanisms.bridgeChainPulled = false;
    sim.state.mechanisms.bridgeSwingProgress = 0;
    sim.state.walker.x = 1.8;
    sim.state.walker.z = -55.4;
    const router = new SoundEventRouter({ seed: 7, onlyPackCues: false });
    const st = newSessionRigState();
    const cues: string[] = [];
    const stepAudio = (pinch: number, ticks: number) => {
      for (let i = 0; i < ticks; i++) {
        const prev = structuredClone(sim.state);
        const s: SessionSample = {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: makeHand('hand', [-0.25, 1.0, -0.25]),
          right: makeHand('hand', [0.25, 1.0, -0.25], { pinch }),
        };
        stepSessionFrame(sim, colliders, live, sn, st, s, 1);
        for (const p of router.step(prev, sim.state).plays) cues.push(p.cue);
      }
    };
    stepAudio(0, 1);
    stepAudio(1, 1);
    stepAudio(0, 180);
    expect(sim.state.mechanisms.bridgeSwingProgress).toBeCloseTo(0.5, 1);
    stepAudio(1, 2); // second pull blocked
    stepAudio(0, 200);
    expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);
    expect(cues.filter((c) => c === 'M15').length).toBe(1);
    expect(cues).toContain('M16');
    expect(cues).toContain('M17');
  });

  it('3. Pit drops over shaft (torch, prybar, key, mask, disc) across all 3 ways (Ruling 538rv)', () => {
    const items: ToolId[] = ['torch', 'prybar', 'key', 'mask', 'disc'];
    const summary: Array<Record<string, unknown>> = [];
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      for (const id of items) {
        const { sim, colliders } = makeBridgeSim(7);
        sim.state.walker.x = mode === 'desktop' ? 0.25 : 0.0;
        sim.state.walker.z = -58.0;
        sim.state.walker.yaw = mode === 'desktop' ? -Math.PI / 2 : 0;
        sim.state.tools.inventory[id].everPickedUp = true;
        sim.state.tools.inventory[id].location = 'main_hand';
        sim.state.tools.inventory[id].lastHand = 'main';
        if (id === 'torch') sim.state.tools.inventory.torch.lit = true;
        if (id === 'key') sim.state.mechanisms.keyTaken = true;
        if (id === 'mask') sim.state.mechanisms.maskLifted = true;

        const dropRes =
          mode === 'desktop'
            ? dropHeldLive(sim, colliders, live)
            : dropHeldLive(sim, colliders, live, { hand: 'main', at: [1.1, -2.5, -58.0] });
        expect(dropRes.action).toBe('drop_unreachable');
        expect(sim.state.tools.inventory[id].location).toBe('unreachable');
        expect(sim.state.tools.positions[id][1]).toBeCloseTo(BRIDGE_SHAFT.floorY + 0.08, 2);

        let returnedAtS: number | null = null;
        for (let t = 1; t <= 600; t++) {
          stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1);
          if ((sim.state.tools.inventory[id].location as string) !== 'unreachable') {
            returnedAtS = Number((t / 60).toFixed(2));
            break;
          }
        }
        const expectedLoc = id === 'torch' || id === 'mask' ? 'main_hand' : 'rides_at';
        expect(returnedAtS).toBeGreaterThanOrEqual(8.0);
        expect(returnedAtS).toBeLessThanOrEqual(8.05);
        expect(sim.state.tools.inventory[id].location).toBe(expectedLoc);
        summary.push({ mode, id, returnedAtS, loc: sim.state.tools.inventory[id].location });
      }
    }
    console.log(`PIT_DROP_3WAYS | ${JSON.stringify(summary)}`);
  });

  it('4. Desktop keys prompts for oil basin and pull chain', () => {
    const { sim } = makeBridgeSim(7);
    sim.state.mechanisms.bridgeOilBasinLit = false;
    sim.state.mechanisms.bridgeChainPulled = false;
    sim.state.mechanisms.bridgeSwingProgress = 0;
    sim.state.tools.inventory.torch.everPickedUp = true;
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;
    sim.state.walker.x = -1.75;
    sim.state.walker.z = -55.2;
    const basinPrompts = liveInteractionPrompts(sim.state, live.eyeHeightM, false).map((p) => p.text);
    expect(basinPrompts).toContain('E: Light oil basin');
    expect(interactLive(sim, live).action).toBe('light_bridge_oil');
    sim.state.walker.x = 1.8;
    sim.state.walker.z = -55.4;
    const chainPrompts = liveInteractionPrompts(sim.state, live.eyeHeightM, false).map((p) => p.text);
    expect(chainPrompts).toContain('E: Pull bridge chain');
    expect(interactLive(sim, live).action).toBe('pull_bridge_chain');
  });

  it('4b. Desktop player standing at the pull chain while oil basin is unlit gets Pull bridge chain, not Light oil basin (Order 378)', () => {
    const { sim } = makeBridgeSim(7);
    sim.state.mechanisms.bridgeOilBasinLit = false;
    sim.state.mechanisms.bridgeChainPulled = false;
    sim.state.mechanisms.bridgeSwingProgress = 0;
    sim.state.tools.inventory.torch.everPickedUp = true;
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;
    // Standing right in front of the golden pull chain (within 3.5 m of both chain and opposite-wall basin)
    sim.state.walker.x = 1.05;
    sim.state.walker.z = -55.22;
    const prompts = liveInteractionPrompts(sim.state, live.eyeHeightM, false).map((p) => p.text);
    expect(prompts[0]).toBe('E: Pull bridge chain');
    expect(interactLive(sim, live).action).toBe('pull_bridge_chain');
    expect(sim.state.mechanisms.bridgeChainPulled).toBe(true);
    expect(sim.state.mechanisms.bridgeOilBasinLit).toBe(false);
  });

  it('5. Escape return crossing with mask held, 3 runs per way (desktop, controllers, tracked hands)', () => {
    for (const mode of ['desktop', 'controller', 'hand'] as const) {
      const runs = [1, 2, 3].map((s) => runCrossing(mode, 'return', s, true));
      const tightestM = Math.min(...runs.map((r) => r.minBladeMarginM ?? Infinity));
      console.log(`ESCAPE_${mode.toUpperCase()} | tightestMarginM=${Number.isFinite(tightestM) ? tightestM.toFixed(3) : 'none'} runs=${JSON.stringify(runs)}`);
      for (const r of runs) {
        expect(r.reached).toBe(true);
        expect(r.setbacks).toBe(0);
        expect(r.maskLoc).toBe('main_hand');
      }
    }
  });
});
