/**
 * Status 242 follow-up — Isolated Hall-oil ignition regression suite against main 2081411151dfce502414d89ea6c6616c2fbeb4a5.
 *
 * Tests BOTH modalities independently with fresh WalkSimulation states per case:
 *   1. Ordinary desktop keyboard (`KeyE`) and canvas `click` wiring via `bindDesktopControls` (plus drag suppression).
 *   2. Tracked-hand / headset controller interaction via `stepSessionFrame` (controller trigger `use`) and `interactLive(..., by)`.
 *
 * Covers: left trough, right near trough, right far trough; near edge vs beyond reach;
 * torch carried in opposite hand vs contacting hand; no torch / holstered / unlit torch;
 * already lit; outside the room (ramp & treasury); and `pillarsOilFireProgress` over time (0 -> 1 in 6.0 s / 360 ticks).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WalkSimulation } from './simulation';
import {
  interactLive,
  liveNumbers,
  PILLARS_OIL_DESKTOP_REACH_M,
  PILLARS_OIL_HAND_REACH_M,
  stepLiveTicks,
  type LiveHand,
} from './live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from './session-input';
import { bindDesktopControls } from '../ui/desktop-controls';
import { dropTool, IRON_TORCH_HOLDERS, lightWalkerTorch, pickUpTool, placeTorchInHolder } from '../hands/tools';
import { areaIdAtPosition, buildLayoutColliders, floorHeightAt } from '../scenes/colliders';
import type { HandSlot } from './state-table';

const config = JSON.parse(readFileSync(resolve(process.cwd(), 'config/showcase.json'), 'utf8'));
const N = liveNumbers(config);
const SN = sessionNumbers(config);
const COLLIDERS = buildLayoutColliders();
const IDLE = { forward: 0, right: 0, turn: 0, run: false } as const;

interface TraceEntry {
  caseId: string;
  modality: 'desktop-keyboard-KeyE' | 'desktop-canvas-click' | 'desktop-drag-suppressed' | 'headset-controller-session' | 'tracked-hand-interactLive';
  fixture: {
    walkerStart: [number, number, number];
    areaId: string;
    torchState: string;
    preLit?: boolean;
  };
  inputSummary: string;
  actualActions: Array<{ action: string; detail: string }>;
  result: {
    tick: number;
    pillarsOilLit: boolean;
    pillarsOilFireProgress: number;
  };
}

const TRACE: TraceEntry[] = [];

function makeFixture(
  x: number,
  z: number,
  torchState: 'none' | 'unlit_other' | 'lit_other' | 'lit_main' | 'lit_dropped' | 'lit_in_holder',
  preLit = false,
): { sim: WalkSimulation; start: [number, number, number]; areaId: string } {
  const sim = new WalkSimulation(config.seed);
  const s = sim.state;
  const y = floorHeightAt(x, z);
  s.walker.x = x;
  s.walker.y = y;
  s.walker.z = z;
  s.walker.eyeY = y + N.eyeHeightM;
  s.walker.yaw = 0;
  s.walker.pitch = 0;
  s.areaId = areaIdAtPosition(x, z);

  if (torchState === 'unlit_other') {
    pickUpTool(s.tools, 'torch', 'other');
  } else if (torchState === 'lit_other') {
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);
  } else if (torchState === 'lit_main') {
    pickUpTool(s.tools, 'torch', 'main');
    lightWalkerTorch(s.tools);
  } else if (torchState === 'lit_dropped') {
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);
    dropTool(s.tools, 'torch', [x, y, z - 4]);
  } else if (torchState === 'lit_in_holder') {
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);
    placeTorchInHolder(s.tools, IRON_TORCH_HOLDERS[0].id);
  }
  if (preLit) {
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

function record(entry: TraceEntry): void {
  TRACE.push(entry);
  const outPath = process.env.STATUS_242_OIL_TRACE_OUT;
  if (!outPath) return;
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        kind: 'isolated-hall-oil-ignition-trial',
        targetCommit: '2081411151dfce502414d89ea6c6616c2fbeb4a5',
        desktopReachM: PILLARS_OIL_DESKTOP_REACH_M,
        handReachM: PILLARS_OIL_HAND_REACH_M,
        cases: TRACE,
      },
      null,
      2,
    ),
  );
}

function makeControllerSample(handSide: 'left' | 'right', handLocal: [number, number, number], trigger: number): SessionSample {
  const zeroQuat: [number, number, number, number] = [0, 0, 0, 1];
  const idleHand = {
    kind: 'controller' as const,
    position: [0, 1.0, -0.3] as [number, number, number],
    quaternion: zeroQuat,
    squeeze: 0,
    pinch: 0,
    stick: [0, 0] as [number, number],
    stickPressed: false,
  };
  const activeHand = {
    kind: 'controller' as const,
    position: handLocal,
    quaternion: zeroQuat,
    squeeze: 1,
    pinch: trigger,
    stick: [0, 0] as [number, number],
    stickPressed: false,
  };
  return {
    head: { position: [0, 1.65, 0], quaternion: zeroQuat },
    left: handSide === 'left' ? activeHand : idleHand,
    right: handSide === 'right' ? activeHand : idleHand,
  };
}

describe('Modality 1 · Ordinary desktop keyboard (KeyE) & canvas click wiring via bindDesktopControls', () => {
  it('D1. KeyE near left oil trough edge with lit carried torch lights oil and progresses 0 -> 1 over 6.0 s (360 ticks)', () => {
    // Left trough inner edge x = -2.25; walker at x = -1.20 is 1.05 m <= 1.1 m
    const { sim, start, areaId } = makeFixture(-1.2, -29.6, 'lit_other');
    const desk = makeDesktopStub(sim);
    desk.pressKeyE();
    expect(desk.actionsLog).toEqual([{ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (oil_trough_left)' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBe(0);

    stepLiveTicks(sim, COLLIDERS, N, IDLE, 180); // 3.0 s -> 0.5
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBeCloseTo(0.5, 4);

    stepLiveTicks(sim, COLLIDERS, N, IDLE, 180); // 6.0 s -> ~1.0 (float sum of 360 * dt/6)
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBeCloseTo(1, 10);

    stepLiveTicks(sim, COLLIDERS, N, IDLE, 60); // clamped at exact 1.0
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBe(1);

    record({
      caseId: 'desktop_keyE_left_trough_near_edge_and_progress',
      modality: 'desktop-keyboard-KeyE',
      fixture: { walkerStart: start, areaId, torchState: 'lit_other' },
      inputSummary: 'bindDesktopControls KeyE + stepLiveTicks(idle, 180 + 180 + 60)',
      actualActions: desk.actionsLog,
      result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('D2. Canvas click near right-near oil trough with lit carried torch in main hand lights oil', () => {
    // Right near trough inner edge x = 2.25, z in [-39.05, -29.0]; walker at [1.5, -34.0] is 0.75 m <= 1.1 m
    const { sim, start, areaId } = makeFixture(1.5, -34.0, 'lit_main');
    const desk = makeDesktopStub(sim);
    desk.clickCanvas();
    expect(desk.actionsLog).toEqual([{ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (oil_trough_right_near)' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    record({
      caseId: 'desktop_click_right_near_trough',
      modality: 'desktop-canvas-click',
      fixture: { walkerStart: start, areaId, torchState: 'lit_main' },
      inputSummary: 'bindDesktopControls canvas click',
      actualActions: desk.actionsLog,
      result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('D3. KeyE near right-far oil trough lights oil', () => {
    // Right far trough inner edge x = 2.25, z in [-52.0, -40.45]; walker at [1.5, -46.0] is 0.75 m <= 1.1 m
    const { sim, start, areaId } = makeFixture(1.5, -46.0, 'lit_other');
    const desk = makeDesktopStub(sim);
    desk.pressKeyE();
    expect(desk.actionsLog).toEqual([{ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (oil_trough_right_far)' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    record({
      caseId: 'desktop_keyE_right_far_trough',
      modality: 'desktop-keyboard-KeyE',
      fixture: { walkerStart: start, areaId, torchState: 'lit_other' },
      inputSummary: 'bindDesktopControls KeyE',
      actualActions: desk.actionsLog,
      result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('D4. Look-drag trailing click is suppressed by bindDesktopControls and does NOT light oil', () => {
    const { sim, start, areaId } = makeFixture(-1.9, -29.6, 'lit_other');
    const desk = makeDesktopStub(sim);
    desk.dragThenClickCanvas();
    expect(desk.actionsLog).toEqual([]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
    record({
      caseId: 'desktop_drag_suppressed_does_not_light',
      modality: 'desktop-drag-suppressed',
      fixture: { walkerStart: start, areaId, torchState: 'lit_other' },
      inputSummary: 'bindDesktopControls mousedown + mousemove(25,0) + mouseup + click',
      actualActions: desk.actionsLog,
      result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('D5. Beyond desktop reach (1.15 m from left trough edge) does NOT light oil', () => {
    // Left trough inner edge x = -2.25; walker at x = -1.10 is 1.15 m > 1.1 m
    const { sim, start, areaId } = makeFixture(-1.1, -34.0, 'lit_other');
    const desk = makeDesktopStub(sim);
    desk.pressKeyE();
    expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
    record({
      caseId: 'desktop_keyE_beyond_reach',
      modality: 'desktop-keyboard-KeyE',
      fixture: { walkerStart: start, areaId, torchState: 'lit_other' },
      inputSummary: 'bindDesktopControls KeyE at 1.15 m from left trough',
      actualActions: desk.actionsLog,
      result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('D6. No torch, unlit torch, dropped lit torch, and lit torch in wall holder do NOT light oil', () => {
    for (const torchState of ['none', 'unlit_other', 'lit_dropped', 'lit_in_holder'] as const) {
      const { sim, start, areaId } = makeFixture(-1.9, -29.6, torchState);
      const desk = makeDesktopStub(sim);
      desk.pressKeyE();
      expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
      expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
      record({
        caseId: `desktop_keyE_${torchState}`,
        modality: 'desktop-keyboard-KeyE',
        fixture: { walkerStart: start, areaId, torchState },
        inputSummary: `bindDesktopControls KeyE (${torchState})`,
        actualActions: desk.actionsLog,
        result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
      });
    }
  });

  it('D7. Already lit oil trough does NOT re-trigger or reset pillarsOilFireProgress', () => {
    const { sim, start, areaId } = makeFixture(-1.9, -29.6, 'lit_other', true);
    const desk = makeDesktopStub(sim);
    desk.pressKeyE();
    expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBe(0.5);
    record({
      caseId: 'desktop_keyE_already_lit',
      modality: 'desktop-keyboard-KeyE',
      fixture: { walkerStart: start, areaId, torchState: 'lit_other', preLit: true },
      inputSummary: 'bindDesktopControls KeyE when already lit (progress=0.5)',
      actualActions: desk.actionsLog,
      result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('D8. Outside the room (in ramp at z=-27.8 and in treasury at x=5.2) does NOT light oil', () => {
    for (const [label, x, z] of [
      ['ramp_outside_pillars', -1.9, -27.8],
      ['treasury_outside_pillars', 5.2, -39.75],
    ] as const) {
      const { sim, start, areaId } = makeFixture(x, z, 'lit_other');
      const desk = makeDesktopStub(sim);
      desk.pressKeyE();
      expect(desk.actionsLog).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
      expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
      record({
        caseId: `desktop_keyE_${label}`,
        modality: 'desktop-keyboard-KeyE',
        fixture: { walkerStart: start, areaId, torchState: 'lit_other' },
        inputSummary: `bindDesktopControls KeyE outside Area 4 (${label})`,
        actualActions: desk.actionsLog,
        result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
      });
    }
  });
});

describe('Modality 2 · Tracked-hand / headset controller interaction (independent fresh states)', () => {
  it('H1. Headset controller trigger on contacting hand (left/other holding lit torch) touching left trough lights oil via stepSessionFrame', () => {
    // Walker at [-1.9, -3.5, -29.6]; left trough box x in [-2.85,-2.25], y in [-3.5,-2.8], z in [-52,-29]
    // Frame 1: controller holds torch away from trough (squeeze=1, trigger=0).
    // Frame 2: contacting hand reaches trough at local [-0.55, 0.55, 0] -> world [-2.45, -2.95, -29.6] and pulls trigger=1.
    const { sim, start, areaId } = makeFixture(-1.9, -29.6, 'lit_other');
    const rig = newSessionRigState();
    stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeControllerSample('left', [-0.35, 1.35, -0.45], 0), 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    const out = stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeControllerSample('left', [-0.55, 0.55, 0], 1), 1);
    const useActions = out.actions.filter((a) => a.kind === 'use').map(({ action, detail }) => ({ action, detail }));
    expect(useActions).toEqual([{ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (oil_trough_left)' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    record({
      caseId: 'headset_controller_contacting_hand_left_trough',
      modality: 'headset-controller-session',
      fixture: { walkerStart: start, areaId, torchState: 'lit_other' },
      inputSummary: 'stepSessionFrame left controller grip held + trigger=1 at world [-2.45,-2.95,-29.6]',
      actualActions: useActions,
      result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('H2. Torch carried in OPPOSITE hand (other_hand) while contacting hand (main) touches trough does NOT light oil', () => {
    const { sim, start, areaId } = makeFixture(-1.9, -29.6, 'lit_other');
    const rig = newSessionRigState();
    // Prime right/main hand grip at normal carry height, then touch left trough with trigger=1 while lit torch is in other_hand
    stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeControllerSample('right', [0.35, 1.35, -0.45], 0), 1);
    expect(sim.state.tools.inventory.torch.location).toBe('other_hand');
    const out = stepSessionFrame(sim, COLLIDERS, N, SN, rig, makeControllerSample('right', [-0.55, 0.55, 0], 1), 1);
    const useActions = out.actions.filter((a) => a.kind === 'use').map(({ action, detail }) => ({ action, detail }));
    expect(useActions).toEqual([{ action: 'none', detail: 'Nothing within reach' }]);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);
    record({
      caseId: 'headset_controller_opposite_hand_does_not_light',
      modality: 'headset-controller-session',
      fixture: { walkerStart: start, areaId, torchState: 'lit_other' },
      inputSummary: 'stepSessionFrame right(main) controller trigger=1 at trough while lit torch is in other_hand',
      actualActions: useActions,
      result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('H3. Tracked hand near edge (0.30 m <= 0.35 m) of right-near trough lights oil; beyond reach (0.45 m > 0.35 m) does NOT', () => {
    // Right near trough inner edge x = 2.25, y in [-3.5, -2.8], z in [-39.05, -29.0]
    const fBeyond = makeFixture(1.5, -34.0, 'lit_main');
    const handBeyond: LiveHand = { hand: 'main', at: [1.8, -2.9, -34.0], useOnly: true }; // 0.45 m from x=2.25
    const aBeyond = interactLive(fBeyond.sim, N, handBeyond);
    expect(aBeyond).toEqual({ action: 'none', detail: 'Nothing within reach' });
    expect(fBeyond.sim.state.mechanisms.pillarsOilLit).toBe(false);
    record({
      caseId: 'tracked_hand_beyond_reach_right_near',
      modality: 'tracked-hand-interactLive',
      fixture: { walkerStart: fBeyond.start, areaId: fBeyond.areaId, torchState: 'lit_main' },
      inputSummary: 'interactLive(main hand at [1.8,-2.9,-34.0], 0.45 m > 0.35 m)',
      actualActions: [aBeyond],
      result: { tick: fBeyond.sim.state.tick, pillarsOilLit: fBeyond.sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: fBeyond.sim.state.mechanisms.pillarsOilFireProgress },
    });

    const fNear = makeFixture(1.5, -34.0, 'lit_main');
    const handNear: LiveHand = { hand: 'main', at: [1.95, -2.9, -34.0], useOnly: true }; // 0.30 m from x=2.25
    const aNear = interactLive(fNear.sim, N, handNear);
    expect(aNear).toEqual({ action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil trough (oil_trough_right_near)' });
    expect(fNear.sim.state.mechanisms.pillarsOilLit).toBe(true);
    record({
      caseId: 'tracked_hand_near_edge_right_near',
      modality: 'tracked-hand-interactLive',
      fixture: { walkerStart: fNear.start, areaId: fNear.areaId, torchState: 'lit_main' },
      inputSummary: 'interactLive(main hand at [1.95,-2.9,-34.0], 0.30 m <= 0.35 m)',
      actualActions: [aNear],
      result: { tick: fNear.sim.state.tick, pillarsOilLit: fNear.sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: fNear.sim.state.mechanisms.pillarsOilFireProgress },
    });
  });

  it('H4. Tracked hand unlit torch, already lit, and outside room do NOT light oil', () => {
    const cases: Array<{ id: string; x: number; z: number; hand: HandSlot; at: [number, number, number]; torchState: 'unlit_other' | 'lit_other'; preLit: boolean }> = [
      { id: 'tracked_hand_unlit', x: -1.9, z: -29.6, hand: 'other', at: [-2.35, -2.9, -29.6], torchState: 'unlit_other', preLit: false },
      { id: 'tracked_hand_already_lit', x: -1.9, z: -29.6, hand: 'other', at: [-2.35, -2.9, -29.6], torchState: 'lit_other', preLit: true },
      { id: 'tracked_hand_outside_room', x: -1.9, z: -27.8, hand: 'other', at: [-2.35, -2.9, -29.0], torchState: 'lit_other', preLit: false },
    ];
    for (const c of cases) {
      const { sim, start, areaId } = makeFixture(c.x, c.z, c.torchState, c.preLit);
      const act = interactLive(sim, N, { hand: c.hand, at: c.at, useOnly: true });
      expect(act).toEqual({ action: 'none', detail: 'Nothing within reach' });
      expect(sim.state.mechanisms.pillarsOilLit).toBe(c.preLit);
      record({
        caseId: c.id,
        modality: 'tracked-hand-interactLive',
        fixture: { walkerStart: start, areaId, torchState: c.torchState, preLit: c.preLit },
        inputSummary: `interactLive(${c.hand} hand @ [${c.at.join(',')}])`,
        actualActions: [act],
        result: { tick: sim.state.tick, pillarsOilLit: sim.state.mechanisms.pillarsOilLit, pillarsOilFireProgress: sim.state.mechanisms.pillarsOilFireProgress },
      });
    }
  });
});
