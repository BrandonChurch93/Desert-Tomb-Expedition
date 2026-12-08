/**
 * Status 243 — Isolated Hall-oil deliberate-contact trial against origin/main 753884fc87d9d6863f721d810681b8d368031ec1.
 *
 * Tests BOTH modalities independently with fresh WalkSimulation states per case:
 *   1. Ordinary desktop keyboard (KeyE) & canvas click via bindDesktopControls:
 *      requires facing/aim and reach putting the lit torch at the recessed oil surface;
 *      rejects adjacent-but-not-aimed, looking away/opposite, look-drag, beyond reach,
 *      empty/unlit/dropped/wall-holder torch, already lit, and outside room.
 *   2. Tracked raw hands (kind: 'hand', held pinch with NO trigger) & headset controllers
 *      (kind: 'controller', held grip with NO trigger) via stepSessionFrame:
 *      moves the actual held torch burning end (derived from src/hands/models.ts + src/core/engine.ts)
 *      to the recessed oil surface; ignores head facing away; distinguishes hand/wrist or shaft alone
 *      from burning-tip contact; rejects opposite-hand contact, unlit/dropped/already-lit/outside-room;
 *      and verifies per-frame contact never fires generic interactLive (no chest/door trigger, no tool release/relight).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers, stepLiveTicks } from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from './session-input';
import { bindDesktopControls } from '../ui/desktop-controls';
import { dropTool, IRON_TORCH_HOLDERS, lightWalkerTorch, pickUpTool, placeTorchInHolder } from '../hands/tools';
import { buildExplorerHandsPair, buildPitchTorch } from '../hands/models';
import { areaIdAtPosition, buildLayoutColliders, floorHeightAt } from '../scenes/colliders';
import { TREASURY_CHESTS } from '../world/treasury/spec';

const config = JSON.parse(readFileSync(resolve(process.cwd(), 'config/showcase.json'), 'utf8'));
const N = liveNumbers(config);
const SN = sessionNumbers(config);
const COLLIDERS = buildLayoutColliders();
const IDLE = { forward: 0, right: 0, turn: 0, run: false } as const;

type Quat = [number, number, number, number];
type Vec3 = [number, number, number];

interface TraceEntry {
  caseId: string;
  modality: string;
  fixture: Record<string, unknown>;
  inputSummary: string;
  actions: Array<{ action: string; detail: string }>;
  result: Record<string, unknown>;
}

const TRACE: TraceEntry[] = [];

function record(entry: TraceEntry): void {
  TRACE.push(entry);
  const outPath = process.env.STATUS_243_OIL_TRACE_OUT;
  if (!outPath) return;
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        kind: 'status-243-hall-oil-deliberate-contact-trial',
        targetCommit: '753884fc87d9d6863f721d810681b8d368031ec1',
        cases: TRACE,
      },
      null,
      2,
    ),
  );
}

/** Exact burning-tip offset in hand-local space matching src/hands/models.ts + src/core/engine.ts. */
function sceneGraphTorchTipInHandLocal(): Vec3 {
  const pair = buildExplorerHandsPair({ seed: 1 });
  const torch = buildPitchTorch({ seed: 1 });
  pair.left.toolMount.add(torch.root);
  torch.root.position.set(0, -0.02, 0);
  torch.root.rotation.set(-0.2, 0, 0.08);
  pair.left.root.position.set(0, 0, 0);
  pair.left.root.rotation.set(0, 0, 0);
  pair.left.root.updateMatrixWorld(true);
  const tipObj = torch.root.getObjectByName('torch_flame_tip')!;
  const world = new THREE.Vector3();
  tipObj.getWorldPosition(world);
  torch.dispose();
  pair.dispose();
  return [world.x, world.y, world.z];
}

const TIP_IN_HAND_LOCAL = sceneGraphTorchTipInHandLocal();

function quatFromEulerXYZ(rx: number, ry: number, rz: number): Quat {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
  return [q.x, q.y, q.z, q.w];
}

function rotateVecByQuat(v: Vec3, q: Quat): Vec3 {
  const out = new THREE.Vector3(v[0], v[1], v[2]).applyQuaternion(new THREE.Quaternion(q[0], q[1], q[2], q[3]));
  return [out.x, out.y, out.z];
}

/** Solve rig-local hand position so that the torch burning tip lands at `desiredTipRigLocal` under hand orientation `q`. */
function handPosForTip(desiredTipRigLocal: Vec3, q: Quat): Vec3 {
  const rotTip = rotateVecByQuat(TIP_IN_HAND_LOCAL, q);
  return [
    desiredTipRigLocal[0] - rotTip[0],
    desiredTipRigLocal[1] - rotTip[1],
    desiredTipRigLocal[2] - rotTip[2],
  ];
}

function makeFixture(
  x: number,
  z: number,
  opts: {
    yaw?: number;
    pitch?: number;
    torchState: 'none' | 'unlit_other' | 'lit_other' | 'lit_main' | 'lit_dropped' | 'lit_in_holder';
    preLit?: boolean;
  },
): { sim: WalkSimulation; start: Vec3; areaId: string } {
  const sim = new WalkSimulation(config.seed);
  const s = sim.state;
  const y = floorHeightAt(x, z);
  s.walker.x = x;
  s.walker.y = y;
  s.walker.z = z;
  s.walker.eyeY = y + N.eyeHeightM;
  s.walker.yaw = opts.yaw ?? 0;
  s.walker.pitch = opts.pitch ?? 0;
  s.areaId = areaIdAtPosition(x, z);

  if (opts.torchState === 'unlit_other') {
    pickUpTool(s.tools, 'torch', 'other');
  } else if (opts.torchState === 'lit_other') {
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);
  } else if (opts.torchState === 'lit_main') {
    pickUpTool(s.tools, 'torch', 'main');
    lightWalkerTorch(s.tools);
  } else if (opts.torchState === 'lit_dropped') {
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);
    dropTool(s.tools, 'torch', [x, y, z - 4]);
  } else if (opts.torchState === 'lit_in_holder') {
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);
    placeTorchInHolder(s.tools, IRON_TORCH_HOLDERS[0].id);
  }
  if (opts.preLit) {
    s.mechanisms.pillarsOilLit = true;
    s.mechanisms.pillarsOilFireProgress = 0.5;
  }
  return { sim, start: [x, Number(y.toFixed(4)), z], areaId: s.areaId };
}

function makeDesktopStub(sim: WalkSimulation) {
  const canvasListeners = new Map<string, Array<(e: any) => void>>();
  const winListeners = new Map<string, Array<(e: any) => void>>();
  const addTo = (map: Map<string, Array<(e: any) => void>>) => (type: string, fn: (e: any) => void) => {
    const arr = map.get(type) ?? [];
    arr.push(fn);
    map.set(type, arr);
  };
  const emit = (map: Map<string, Array<(e: any) => void>>, type: string, evt: any) => {
    for (const fn of map.get(type) ?? []) fn(evt);
  };
  const canvas = {
    ownerDocument: { pointerLockElement: null },
    addEventListener: addTo(canvasListeners),
    requestPointerLock: () => Promise.resolve(),
  } as unknown as HTMLCanvasElement;
  const win = { addEventListener: addTo(winListeners) } as unknown as Window;
  const held = new Set<string>();
  const actionsLog: Array<{ action: string; detail: string }> = [];

  bindDesktopControls(canvas, win, held, {
    dismissNote: () => {},
    use: () => { actionsLog.push(interactLive(sim, N)); },
    drop: () => {},
    look: () => {},
  });

  return {
    actionsLog,
    pressKeyE: () => {
      emit(winListeners, 'keydown', { code: 'KeyE', repeat: false });
      emit(winListeners, 'keyup', { code: 'KeyE' });
    },
    clickCanvas: () => {
      emit(canvasListeners, 'mousedown', {});
      emit(winListeners, 'mouseup', {});
      emit(canvasListeners, 'click', {});
    },
    dragThenClickCanvas: () => {
      emit(canvasListeners, 'mousedown', {});
      emit(winListeners, 'mousemove', { movementX: 25, movementY: 0 });
      emit(winListeners, 'mouseup', {});
      emit(canvasListeners, 'click', {});
    },
  };
}

function makeHandSample(
  kind: 'hand' | 'controller',
  position: Vec3,
  quaternion: Quat,
  opts: { squeeze?: number; pinch?: number } = {},
): SessionHandSample {
  return {
    kind,
    position,
    quaternion,
    squeeze: opts.squeeze ?? 0,
    pinch: opts.pinch ?? 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeSample(opts: {
  headQuat?: Quat;
  left?: SessionHandSample | null;
  right?: SessionHandSample | null;
}): SessionSample {
  return {
    head: { position: [0, 1.65, 0], quaternion: opts.headQuat ?? [0, 0, 0, 1] },
    left: opts.left ?? null,
    right: opts.right ?? null,
  };
}

describe('Modality 1 · Ordinary desktop deliberate contact (bindDesktopControls KeyE & click)', () => {
  it('D1. Aimed at left oil surface within reach + KeyE ignites and spreads persistently 0 -> 1 over 6.0 s (360 ticks)', () => {
    // Left oil bed x in [-2.73, -2.37], y in [-2.946, -2.906], z in [-51.87, -29.13]
    // Walker at [-1.85, -3.5, -29.6], eyeY = -1.85; yaw = +PI/2 (-X), pitch = -0.95 rad -> ray hits oil bed at x ~ -2.60
    const { sim, start, areaId } = makeFixture(-1.85, -29.6, { yaw: Math.PI / 2, pitch: -0.95, torchState: 'lit_other' });
    const desk = makeDesktopStub(sim);
    desk.pressKeyE();
    expect(desk.actionsLog).toEqual([{ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (oil_trough_left)' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBe(0);

    stepLiveTicks(sim, COLLIDERS, N, IDLE, 180);
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBeCloseTo(0.5, 4);

    // Walk away toward aisle centre while fire continues spreading to completion
    stepLiveTicks(sim, COLLIDERS, N, { forward: 0, right: 0.5, turn: 0, run: false }, 180);
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBeCloseTo(1, 10);

    stepLiveTicks(sim, COLLIDERS, N, IDLE, 60);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBe(1);

    record({
      caseId: 'D1_desktop_keyE_left_aimed_spread',
      modality: 'desktop-keyboard-KeyE',
      fixture: { start, areaId, yaw: Math.PI / 2, pitch: -0.95, torchState: 'lit_other' },
      inputSummary: 'bindDesktopControls KeyE aimed at left oil surface + 420 ticks (6.0 s spread + clamp)',
      actions: desk.actionsLog,
      result: { lit: sim.state.mechanisms.pillarsOilLit, progress: sim.state.mechanisms.pillarsOilFireProgress, tick: sim.state.tick },
    });
  });

  it('D2. Aimed at right-near oil surface + canvas click ignites with lit torch in main hand', () => {
    const { sim, start, areaId } = makeFixture(1.85, -34.0, { yaw: -Math.PI / 2, pitch: -0.95, torchState: 'lit_main' });
    const desk = makeDesktopStub(sim);
    desk.clickCanvas();
    expect(desk.actionsLog).toEqual([{ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (oil_trough_right_near)' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    record({
      caseId: 'D2_desktop_click_right_near_aimed',
      modality: 'desktop-canvas-click',
      fixture: { start, areaId, yaw: -Math.PI / 2, pitch: -0.95, torchState: 'lit_main' },
      inputSummary: 'bindDesktopControls canvas click aimed at right-near oil surface',
      actions: desk.actionsLog,
      result: { lit: sim.state.mechanisms.pillarsOilLit },
    });
  });

  it('D3. Aimed at right-far oil surface + KeyE ignites', () => {
    const { sim, start, areaId } = makeFixture(1.85, -46.0, { yaw: -Math.PI / 2, pitch: -0.95, torchState: 'lit_other' });
    const desk = makeDesktopStub(sim);
    desk.pressKeyE();
    expect(desk.actionsLog).toEqual([{ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (oil_trough_right_far)' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    record({
      caseId: 'D3_desktop_keyE_right_far_aimed',
      modality: 'desktop-keyboard-KeyE',
      fixture: { start, areaId, yaw: -Math.PI / 2, pitch: -0.95, torchState: 'lit_other' },
      inputSummary: 'bindDesktopControls KeyE aimed at right-far oil surface',
      actions: desk.actionsLog,
      result: { lit: sim.state.mechanisms.pillarsOilLit },
    });
  });

  it('D4. Adjacent-but-not-aimed (straight ahead along aisle OR level horizontally over trough) does NOT ignite', () => {
    for (const [label, yaw, pitch] of [
      ['adjacent_looking_ahead', 0, 0],
      ['adjacent_looking_level_over_trough', Math.PI / 2, 0],
    ] as const) {
      const { sim, start, areaId } = makeFixture(-1.85, -29.6, { yaw, pitch, torchState: 'lit_other' });
      const desk = makeDesktopStub(sim);
      desk.pressKeyE();
      expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
      expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
      record({
        caseId: `D4_${label}`,
        modality: 'desktop-keyboard-KeyE',
        fixture: { start, areaId, yaw, pitch, torchState: 'lit_other' },
        inputSummary: `bindDesktopControls KeyE (${label})`,
        actions: desk.actionsLog,
        result: { lit: sim.state.mechanisms.pillarsOilLit },
      });
    }
  });

  it('D5. Looking away / aiming toward opposite side or upward does NOT ignite', () => {
    for (const [label, yaw, pitch] of [
      ['looking_away_opposite_trough', -Math.PI / 2, -0.24],
      ['looking_upward', Math.PI / 2, 0.45],
    ] as const) {
      const { sim, start, areaId } = makeFixture(-1.85, -29.6, { yaw, pitch, torchState: 'lit_other' });
      const desk = makeDesktopStub(sim);
      desk.pressKeyE();
      expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
      expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
      record({
        caseId: `D5_${label}`,
        modality: 'desktop-keyboard-KeyE',
        fixture: { start, areaId, yaw, pitch, torchState: 'lit_other' },
        inputSummary: `bindDesktopControls KeyE (${label})`,
        actions: desk.actionsLog,
        result: { lit: sim.state.mechanisms.pillarsOilLit },
      });
    }
  });

  it('D6. Look-drag trailing click while aimed directly at oil surface is suppressed and does NOT ignite', () => {
    const { sim, start, areaId } = makeFixture(-1.85, -29.6, { yaw: Math.PI / 2, pitch: -0.95, torchState: 'lit_other' });
    const desk = makeDesktopStub(sim);
    desk.dragThenClickCanvas();
    expect(desk.actionsLog).toEqual([]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
    record({
      caseId: 'D6_desktop_drag_suppressed',
      modality: 'desktop-drag-suppressed',
      fixture: { start, areaId, yaw: Math.PI / 2, pitch: -0.95, torchState: 'lit_other' },
      inputSummary: 'bindDesktopControls mousedown + mousemove(25,0) + mouseup + click',
      actions: desk.actionsLog,
      result: { lit: sim.state.mechanisms.pillarsOilLit },
    });
  });

  it('D7. Aimed directly at oil surface from beyond reach (aisle centre x=0) does NOT ignite', () => {
    // From [0, -1.85, -34] aimed at [-2.55, -2.92, -34]: pitch = atan2(-1.07, 2.55) = -0.397 rad
    const { sim, start, areaId } = makeFixture(0, -34.0, { yaw: Math.PI / 2, pitch: -0.397, torchState: 'lit_other' });
    const desk = makeDesktopStub(sim);
    desk.pressKeyE();
    expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
    record({
      caseId: 'D7_desktop_beyond_reach',
      modality: 'desktop-keyboard-KeyE',
      fixture: { start, areaId, yaw: Math.PI / 2, pitch: -0.397, torchState: 'lit_other' },
      inputSummary: 'bindDesktopControls KeyE from aisle centre aimed at left oil bed',
      actions: desk.actionsLog,
      result: { lit: sim.state.mechanisms.pillarsOilLit },
    });
  });

  it('D8. Empty hand, unlit torch, dropped lit torch, and wall-holder lit torch aimed at oil do NOT ignite', () => {
    for (const torchState of ['none', 'unlit_other', 'lit_dropped', 'lit_in_holder'] as const) {
      const { sim, start, areaId } = makeFixture(-1.85, -29.6, { yaw: Math.PI / 2, pitch: -0.95, torchState });
      const desk = makeDesktopStub(sim);
      desk.pressKeyE();
      expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
      expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
      record({
        caseId: `D8_desktop_${torchState}`,
        modality: 'desktop-keyboard-KeyE',
        fixture: { start, areaId, torchState },
        inputSummary: `bindDesktopControls KeyE aimed at oil (${torchState})`,
        actions: desk.actionsLog,
        result: { lit: sim.state.mechanisms.pillarsOilLit },
      });
    }
  });

  it('D9. Already lit does not re-trigger/reset progress; outside room (ramp & treasury) does not ignite', () => {
    const fLit = makeFixture(-1.85, -29.6, { yaw: Math.PI / 2, pitch: -0.95, torchState: 'lit_other', preLit: true });
    const dLit = makeDesktopStub(fLit.sim);
    dLit.pressKeyE();
    expect(dLit.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
    expect(fLit.sim.state.mechanisms.pillarsOilFireProgress).toBe(0.5);

    for (const [label, x, z, yaw, pitch] of [
      ['ramp_outside', -1.85, -27.8, 0.4, -0.6],
      ['treasury_outside', 5.2, -39.75, Math.PI / 2, -0.5],
    ] as const) {
      const { sim, start, areaId } = makeFixture(x, z, { yaw, pitch, torchState: 'lit_other' });
      const desk = makeDesktopStub(sim);
      desk.pressKeyE();
      expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
      expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
      record({
        caseId: `D9_${label}`,
        modality: 'desktop-keyboard-KeyE',
        fixture: { start, areaId, yaw, pitch, torchState: 'lit_other' },
        inputSummary: `bindDesktopControls KeyE outside Area 4 (${label})`,
        actions: desk.actionsLog,
        result: { lit: sim.state.mechanisms.pillarsOilLit },
      });
    }
  });
});

describe('Modality 2 · Tracked raw hands & controllers per-frame burning-tip contact (stepSessionFrame)', () => {
  it('H1. Raw tracked hand (kind: hand, held pinch, NO trigger) dips burning tip to left oil surface -> ignites and spreads 6.0 s', () => {
    // Walker at [-1.85, -3.5, -29.6]; left oil bed centre in rig-local: [-0.70, +0.594, 0] (world [-2.55, -2.906, -29.6])
    const { sim, start, areaId } = makeFixture(-1.85, -29.6, { torchState: 'lit_other' });
    const rig = newSessionRigState();
    const dipQuat = quatFromEulerXYZ(0, 0, Math.PI * 0.65); // tilted down-left so burning end leads into trough

    // Frame 1: raw hand holds torch at carry height (pinch=1 held, no trigger)
    const carrySample = makeSample({
      left: makeHandSample('hand', [-0.35, 1.35, -0.45], [0, 0, 0, 1], { pinch: 1 }),
    });
    const out1 = stepSessionFrame(sim, COLLIDERS, N, SN, rig, carrySample, 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');

    // Frame 2: same held pinch (pinch=1, NO trigger, NO release) dips burning tip onto left oil surface
    const tipAtOilHandPos = handPosForTip([-0.70, 0.594, 0], dipQuat);
    const dipSample = makeSample({
      left: makeHandSample('hand', tipAtOilHandPos, dipQuat, { pinch: 1 }),
    });
    const out2 = stepSessionFrame(sim, COLLIDERS, N, SN, rig, dipSample, 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    expect(out2.actions.some((a) => a.action === 'light_pillars_oil')).toBe(true);

    // Step 360 ticks via normal session frames -> progress reaches 1.0 persistently
    stepSessionFrame(sim, COLLIDERS, N, SN, rig, carrySample, 360);
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBeCloseTo(1, 10);
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');

    record({
      caseId: 'H1_raw_tracked_hand_pinch_no_trigger_tip_contact',
      modality: 'tracked-raw-hand-session',
      fixture: { start, areaId, torchState: 'lit_other', tipInHandLocal: TIP_IN_HAND_LOCAL },
      inputSummary: 'stepSessionFrame(kind=hand, pinch=1 held, no trigger) dips burning tip to [-2.55,-2.906,-29.6]',
      actions: [...out1.actions, ...out2.actions].map(({ action, detail }) => ({ action, detail })),
      result: { lit: sim.state.mechanisms.pillarsOilLit, progress: sim.state.mechanisms.pillarsOilFireProgress, torchLoc: sim.state.tools.inventory.torch.location },
    });
  });

  it('H2. Controller (kind: controller, grip held, NO trigger) dips burning tip to right-near oil surface -> ignites', () => {
    const { sim, start, areaId } = makeFixture(1.85, -34.0, { torchState: 'lit_main' });
    const rig = newSessionRigState();
    const dipQuat = quatFromEulerXYZ(0, 0, -Math.PI * 0.65);

    stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeSample({
      right: makeHandSample('controller', [0.35, 1.35, -0.45], [0, 0, 0, 1], { squeeze: 1, pinch: 0 }),
    }), 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);

    const tipAtRightOil = handPosForTip([0.70, 0.594, 0], dipQuat);
    const out2 = stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeSample({
      right: makeHandSample('controller', tipAtRightOil, dipQuat, { squeeze: 1, pinch: 0 }),
    }), 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(out2.actions.some((a) => a.action === 'light_pillars_oil')).toBe(true);
    expect(sim.state.tools.inventory.torch.location).toBe('main_hand');

    record({
      caseId: 'H2_controller_no_trigger_right_near_tip_contact',
      modality: 'headset-controller-session',
      fixture: { start, areaId, torchState: 'lit_main' },
      inputSummary: 'stepSessionFrame(kind=controller, squeeze=1, pinch=0) dips burning tip to [2.55,-2.906,-34.0]',
      actions: out2.actions.map(({ action, detail }) => ({ action, detail })),
      result: { lit: sim.state.mechanisms.pillarsOilLit, torchLoc: sim.state.tools.inventory.torch.location },
    });
  });

  it('H3. Facing away with the head alone does NOT preclude real tracked burning-tip contact', () => {
    const { sim, start, areaId } = makeFixture(-1.85, -29.6, { torchState: 'lit_other' });
    const rig = newSessionRigState();
    const dipQuat = quatFromEulerXYZ(0, 0, Math.PI * 0.65);

    // Frame 1: head looking straight ahead, hand up
    stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeSample({
      headQuat: [0, 0, 0, 1],
      left: makeHandSample('hand', [-0.35, 1.35, -0.45], [0, 0, 0, 1], { pinch: 1 }),
    }), 1);

    // Frame 2: head turns 90 deg right (facing AWAY from left trough) while left hand dips burning tip into left oil
    const headFacingRight = quatFromEulerXYZ(0, -Math.PI / 2, 0);
    const tipAtOil = handPosForTip([-0.70, 0.594, 0], dipQuat);
    const out2 = stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeSample({
      headQuat: headFacingRight,
      left: makeHandSample('hand', tipAtOil, dipQuat, { pinch: 1 }),
    }), 1);

    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(out2.actions.some((a) => a.action === 'light_pillars_oil')).toBe(true);

    record({
      caseId: 'H3_head_facing_away_tracked_tip_still_ignites',
      modality: 'tracked-raw-hand-session',
      fixture: { start, areaId, torchState: 'lit_other' },
      inputSummary: 'Head yaw -90 deg (away from left trough) while raw left hand dips burning tip into oil',
      actions: out2.actions.map(({ action, detail }) => ({ action, detail })),
      result: { lit: sim.state.mechanisms.pillarsOilLit, walkerYaw: sim.state.walker.yaw },
    });
  });

  it('H4. Hand/wrist or lower shaft alone at the oil surface (burning tip above/away) does NOT ignite', () => {
    // 4a. Wrist/grip directly at oil surface [-0.70, 0.594, 0] with upright hand [0,0,0,1] -> burning tip is ~0.25 m ABOVE oil
    const fWrist = makeFixture(-1.85, -29.6, { torchState: 'lit_other' });
    const rigW = newSessionRigState();
    stepSessionFrame(fWrist.sim, COLLIDERS, N, SN, rigW, makeSample({
      left: makeHandSample('hand', [-0.35, 1.35, -0.45], [0, 0, 0, 1], { pinch: 1 }),
    }), 1);
    const outW = stepSessionFrame(fWrist.sim, COLLIDERS, N, SN, rigW, makeSample({
      left: makeHandSample('hand', [-0.70, 0.594, 0], [0, 0, 0, 1], { pinch: 1 }),
    }), 1);
    expect(fWrist.sim.state.mechanisms.pillarsOilLit).toBe(false);

    // 4b. Torch butt/shaft dipped into oil while burning tip points upward (+0.30 m above oil)
    const fShaft = makeFixture(-1.85, -29.6, { torchState: 'lit_other' });
    const rigS = newSessionRigState();
    stepSessionFrame(fShaft.sim, COLLIDERS, N, SN, rigS, makeSample({
      left: makeHandSample('hand', [-0.35, 1.35, -0.45], [0, 0, 0, 1], { pinch: 1 }),
    }), 1);
    const slightTilt = quatFromEulerXYZ(0, 0, 0.25);
    const outS = stepSessionFrame(fShaft.sim, COLLIDERS, N, SN, rigS, makeSample({
      left: makeHandSample('hand', [-0.70, 0.72, 0], slightTilt, { pinch: 1 }),
    }), 1);
    expect(fShaft.sim.state.mechanisms.pillarsOilLit).toBe(false);

    record({
      caseId: 'H4_wrist_or_shaft_alone_does_not_ignite',
      modality: 'tracked-raw-hand-session',
      fixture: { start: fWrist.start, areaId: fWrist.areaId, torchState: 'lit_other' },
      inputSummary: '4a upright wrist at oil surface (tip +0.25 m above); 4b lower shaft at oil surface (tip +0.35 m above)',
      actions: [...outW.actions, ...outS.actions].map(({ action, detail }) => ({ action, detail })),
      result: { wristLit: fWrist.sim.state.mechanisms.pillarsOilLit, shaftLit: fShaft.sim.state.mechanisms.pillarsOilLit },
    });
  });

  it('H5. Torch held in OPPOSITE hand while empty hand touches oil does NOT ignite', () => {
    const { sim, start, areaId } = makeFixture(-1.85, -29.6, { torchState: 'lit_other' });
    const rig = newSessionRigState();
    const dipQuat = quatFromEulerXYZ(0, 0, Math.PI * 0.65);
    const tipAtOil = handPosForTip([-0.70, 0.594, 0], dipQuat);

    stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeSample({
      left: makeHandSample('hand', [-0.35, 1.35, -0.45], [0, 0, 0, 1], { pinch: 1 }),
      right: makeHandSample('hand', tipAtOil, dipQuat, { pinch: 1 }),
    }), 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);

    record({
      caseId: 'H5_opposite_hand_empty_touch_does_not_ignite',
      modality: 'tracked-raw-hand-session',
      fixture: { start, areaId, torchState: 'lit_other' },
      inputSummary: 'Lit torch held in left(other_hand) up high while empty right(main) hand reaches oil surface',
      actions: [],
      result: { lit: sim.state.mechanisms.pillarsOilLit },
    });
  });

  it('H6. Unlit torch, already lit, and outside room in tracked mode do NOT ignite or reset progress', () => {
    const dipQuat = quatFromEulerXYZ(0, 0, Math.PI * 0.65);

    const fUnlit = makeFixture(-1.85, -29.6, { torchState: 'unlit_other' });
    const rigU = newSessionRigState();
    stepSessionFrame(fUnlit.sim, COLLIDERS, N, SN, rigU, makeSample({
      left: makeHandSample('hand', handPosForTip([-0.70, 0.594, 0], dipQuat), dipQuat, { pinch: 1 }),
    }), 1);
    expect(fUnlit.sim.state.mechanisms.pillarsOilLit).toBe(false);

    const fLit = makeFixture(-1.85, -29.6, { torchState: 'lit_other', preLit: true });
    const rigL = newSessionRigState();
    const outL = stepSessionFrame(fLit.sim, COLLIDERS, N, SN, rigL, makeSample({
      left: makeHandSample('hand', handPosForTip([-0.70, 0.594, 0], dipQuat), dipQuat, { pinch: 1 }),
    }), 1);
    expect(outL.actions.some((a) => a.action === 'light_pillars_oil')).toBe(false);
    expect(fLit.sim.state.mechanisms.pillarsOilFireProgress).toBeGreaterThanOrEqual(0.5);

    const fOut = makeFixture(-1.85, -27.8, { torchState: 'lit_other' });
    const rigO = newSessionRigState();
    stepSessionFrame(fOut.sim, COLLIDERS, N, SN, rigO, makeSample({
      left: makeHandSample('hand', handPosForTip([-0.70, 0.594, -1.4], dipQuat), dipQuat, { pinch: 1 }),
    }), 1);
    expect(fOut.sim.state.mechanisms.pillarsOilLit).toBe(false);

    record({
      caseId: 'H6_tracked_unlit_already_lit_outside',
      modality: 'tracked-raw-hand-session',
      fixture: { cases: ['unlit_other', 'preLit', 'ramp_outside'] },
      inputSummary: 'stepSessionFrame burning-tip dip in unlit, pre-lit, and outside-room states',
      actions: outL.actions.map(({ action, detail }) => ({ action, detail })),
      result: { unlitLit: fUnlit.sim.state.mechanisms.pillarsOilLit, preLitProg: fLit.sim.state.mechanisms.pillarsOilFireProgress, outLit: fOut.sim.state.mechanisms.pillarsOilLit },
    });
  });

  it('H7. Per-frame contact is NOT a generic interact call: never triggers treasury chest, tomb door seal, tool drop, or relight', () => {
    // 7a. Treasury hero chest proximity with lit torch in main hand (prime pinch away from chest, then sweep past chest)
    const heroChest = TREASURY_CHESTS.find((c) => c.isHeroOpenable)!;
    const fChest = makeFixture(heroChest.centre[0] - 0.8, heroChest.centre[2], { torchState: 'lit_main' });
    const rigC = newSessionRigState();
    stepSessionFrame(fChest.sim, COLLIDERS, N, SN, rigC, makeSample({
      right: makeHandSample('hand', [-0.35, 1.35, -0.45], [0, 0, 0, 1], { pinch: 1 }),
    }), 1);
    for (let i = 0; i < 5; i++) {
      stepSessionFrame(fChest.sim, COLLIDERS, N, SN, rigC, makeSample({
        right: makeHandSample('hand', [0.8, 0.6, 0], [0, 0, 0, 1], { pinch: 1 }),
      }), 1);
    }
    expect(fChest.sim.state.mechanisms.treasuryChestOpened).toBe(false);
    expect(fChest.sim.state.mechanisms.treasuryJewelTaken).toBe(false);
    expect(fChest.sim.state.tools.inventory.torch.location).toBe('main_hand');

    // 7b. Area 2 tomb door seal proximity with lit torch in other hand (prime pinch outside door range, then step to door with held pinch)
    const fDoor = makeFixture(0, 5.0, { torchState: 'lit_other' });
    const rigD = newSessionRigState();
    stepSessionFrame(fDoor.sim, COLLIDERS, N, SN, rigD, makeSample({
      left: makeHandSample('hand', [-0.35, 1.35, -0.45], [0, 0, 0, 1], { pinch: 1 }),
    }), 1);
    fDoor.sim.state.walker.z = 2.0;
    for (let i = 0; i < 5; i++) {
      stepSessionFrame(fDoor.sim, COLLIDERS, N, SN, rigD, makeSample({
        left: makeHandSample('hand', [0, 1.2, -0.8], [0, 0, 0, 1], { pinch: 1 }),
      }), 1);
    }
    expect(fDoor.sim.state.lastDoorSealCheck).toBeNull();
    expect(fDoor.sim.state.tools.inventory.torch.location).toBe('other_hand');

    record({
      caseId: 'H7_no_generic_interact_side_effects',
      modality: 'tracked-raw-hand-session',
      fixture: { chest: heroChest.centre, door: [0, 0, 2.0] },
      inputSummary: '5 frames of held-pinch hand sweeps near Treasury hero chest and Area 2 tomb door',
      actions: [],
      result: {
        chestOpened: fChest.sim.state.mechanisms.treasuryChestOpened,
        jewelTaken: fChest.sim.state.mechanisms.treasuryJewelTaken,
        chestTorchLoc: fChest.sim.state.tools.inventory.torch.location,
        doorSealCheck: fDoor.sim.state.lastDoorSealCheck,
        doorTorchLoc: fDoor.sim.state.tools.inventory.torch.location,
      },
    });
  });
});
