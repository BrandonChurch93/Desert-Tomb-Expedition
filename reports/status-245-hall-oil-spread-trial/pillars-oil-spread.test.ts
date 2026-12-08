import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { heldTorchBurningTipInHandLocal } from '../hands/models';
import { buildLayoutColliders } from '../scenes/colliders';
import { createInitialMechanismState, stepMechanisms } from '../scenes/mechanisms';
import {
  buildPillarsUnit,
  oilFireFlameFactor,
  oilFireLightFactor,
  oilFireSpreadDistance,
} from '../world/pillars/index';
import { PILLARS_OIL_TROUGHS, pillarsOilSurfaceBounds } from '../world/pillars/spec';
import { interactLive, liveNumbers } from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';
import { WalkSimulation } from './simulation';

const config = JSON.parse(readFileSync(resolve(process.cwd(), 'config/showcase.json'), 'utf8'));
const N = liveNumbers(config);
const SN = sessionNumbers(config);
const COLLIDERS = buildLayoutColliders();

function makeHallSim(walkerPos: [number, number, number], yaw = 0, pitch = 0): WalkSimulation {
  const sim = new WalkSimulation(245);
  const s = sim.state;
  s.areaId = '4';
  s.walker.x = walkerPos[0];
  s.walker.y = walkerPos[1];
  s.walker.z = walkerPos[2];
  s.walker.eyeY = walkerPos[1] + N.eyeHeightM;
  s.walker.yaw = yaw;
  s.walker.pitch = pitch;
  s.tools.inventory.torch.location = 'main_hand';
  s.tools.inventory.torch.lit = true;
  return sim;
}

function aimAt(eye: [number, number, number], target: [number, number, number]): { yaw: number; pitch: number } {
  const dx = target[0] - eye[0];
  const dy = target[1] - eye[1];
  const dz = target[2] - eye[2];
  const horiz = Math.hypot(dx, dz);
  return {
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(dy, horiz),
  };
}

function makeTrackedHandSample(
  kind: 'hand' | 'controller',
  wristWorld: [number, number, number],
  held: boolean,
): SessionHandSample {
  return {
    kind,
    position: wristWorld,
    quaternion: [0, 0, 0, 1],
    squeeze: kind === 'controller' && held ? 1 : 0,
    pinch: kind === 'hand' && held ? 1 : 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

function readFlameInstances(unit: ReturnType<typeof buildPillarsUnit>): {
  coreVisible: boolean;
  outerVisible: boolean;
  total: number;
  activeCount: number;
  instances: Array<{ x: number; y: number; z: number; scaleY: number }>;
} {
  const coreMesh = unit.meshes.find((m) => m.name === 'pillars_flames_core') as THREE.InstancedMesh;
  const outerMesh = unit.meshes.find((m) => m.name === 'pillars_flames_outer') as THREE.InstancedMesh;
  const mat = new THREE.Matrix4();
  const instances: Array<{ x: number; y: number; z: number; scaleY: number }> = [];
  let activeCount = 0;
  for (let i = 0; i < coreMesh.count; i++) {
    coreMesh.getMatrixAt(i, mat);
    const e = mat.elements;
    const scaleY = Math.hypot(e[4], e[5], e[6]);
    const active = coreMesh.visible && scaleY > 0.001;
    if (active) activeCount++;
    instances.push({ x: e[12], y: e[13], z: e[14], scaleY: coreMesh.visible ? scaleY : 0 });
  }
  return {
    coreVisible: coreMesh.visible,
    outerVisible: outerMesh.visible,
    total: coreMesh.count,
    activeCount,
    instances,
  };
}

function readTroughLights(unit: ReturnType<typeof buildPillarsUnit>): Record<string, { visible: boolean; intensity: number }> {
  const out: Record<string, { visible: boolean; intensity: number }> = {};
  for (const l of unit.lights) {
    if (l.name.startsWith('trough_light_')) {
      out[l.name] = { visible: l.visible, intensity: l.intensity };
    }
  }
  return out;
}

describe('Status 245 · Hall of Pillars contact-origin progressive oil ignition', () => {
  it('actual scene objects progress from onset -> middle -> end -> clean reset from left-near origin', () => {
    const unit = buildPillarsUnit({ seed: 245, tier: 'rough', troughsLit: false, blenderAssets: false });
    const origin: [number, number, number] = [-2.55, -2.92, -29.6];

    // 0. Dark start
    const darkFlames = readFlameInstances(unit);
    const darkLights = readTroughLights(unit);
    expect(darkFlames.coreVisible).toBe(false);
    expect(darkFlames.outerVisible).toBe(false);
    expect(darkFlames.activeCount).toBe(0);
    for (const l of Object.values(darkLights)) {
      expect(l.visible).toBe(false);
      expect(l.intensity).toBe(0);
    }

    // 1. Onset (progress = 0.08): only near-left flames & left-near light active; far & right stay dark
    unit.setOilFireProgress(0.08, origin);
    unit.update(0.48);
    const onsetFlames = readFlameInstances(unit);
    const onsetLights = readTroughLights(unit);
    expect(onsetFlames.coreVisible).toBe(true);
    expect(onsetFlames.activeCount).toBeGreaterThan(0);
    expect(onsetFlames.activeCount).toBeLessThan(onsetFlames.total * 0.25);
    const onsetActive = onsetFlames.instances.filter((f) => f.scaleY > 0.001);
    expect(onsetActive.every((f) => f.x < 0 && f.z > -35.0)).toBe(true);
    expect(onsetLights.trough_light_left_near.visible).toBe(true);
    expect(onsetLights.trough_light_left_near.intensity).toBeGreaterThan(0);
    expect(onsetLights.trough_light_left_far.intensity).toBe(0);
    expect(onsetLights.trough_light_right_near.intensity).toBe(0);
    expect(onsetLights.trough_light_right_far.intensity).toBe(0);

    // 2. Middle (progress = 0.45): expanded down left & caught right-near, far end still dark
    unit.setOilFireProgress(0.45, origin);
    unit.update(2.7);
    const midFlames = readFlameInstances(unit);
    const midLights = readTroughLights(unit);
    expect(midFlames.activeCount).toBeGreaterThan(onsetFlames.activeCount);
    expect(midFlames.activeCount).toBeLessThan(midFlames.total);
    expect(midLights.trough_light_left_near.intensity).toBeGreaterThan(onsetLights.trough_light_left_near.intensity);
    expect(midLights.trough_light_right_near.intensity).toBeGreaterThan(0);
    expect(midLights.trough_light_left_far.intensity).toBe(0);
    expect(midLights.trough_light_right_far.intensity).toBe(0);

    // 3. End (progress = 1.0): all flames and all 4 trough lights at full steady burning
    unit.setOilFireProgress(1.0, origin);
    unit.update(6.0);
    const endFlames = readFlameInstances(unit);
    const endLights = readTroughLights(unit);
    expect(endFlames.activeCount).toBe(endFlames.total);
    for (const l of Object.values(endLights)) {
      expect(l.visible).toBe(true);
      expect(l.intensity).toBeGreaterThan(2.5);
    }

    // 4. After reset: completely dark again with zero-scaled flame instances
    unit.setOilFireProgress(0, null);
    unit.update(6.5);
    const resetFlames = readFlameInstances(unit);
    const resetLights = readTroughLights(unit);
    expect(resetFlames.coreVisible).toBe(false);
    expect(resetFlames.outerVisible).toBe(false);
    expect(resetFlames.activeCount).toBe(0);
    for (const l of Object.values(resetLights)) {
      expect(l.visible).toBe(false);
      expect(l.intensity).toBe(0);
    }

    unit.dispose();
  });

  it('contact origin controls spread direction (right-far origin lights far-right first, not near-left)', () => {
    const unit = buildPillarsUnit({ seed: 245, tier: 'rough', troughsLit: false, blenderAssets: false });
    const farRightOrigin: [number, number, number] = [2.55, -2.92, -50.5];

    unit.setOilFireProgress(0.08, farRightOrigin);
    unit.update(0.48);
    const flames = readFlameInstances(unit);
    const lights = readTroughLights(unit);

    expect(flames.activeCount).toBeGreaterThan(0);
    expect(flames.activeCount).toBeLessThan(flames.total * 0.25);
    const active = flames.instances.filter((f) => f.scaleY > 0.001);
    expect(active.every((f) => f.x > 0 && f.z < -46.0)).toBe(true);
    expect(lights.trough_light_right_far.visible).toBe(true);
    expect(lights.trough_light_right_far.intensity).toBeGreaterThan(0);
    expect(lights.trough_light_left_near.intensity).toBe(0);
    expect(lights.trough_light_right_near.intensity).toBe(0);
    expect(lights.trough_light_left_far.intensity).toBe(0);

    unit.dispose();
  });

  it('aimed desktop contact records exact oil-surface origin and advances mechanisms over 6 s', () => {
    const walker: [number, number, number] = [-1.6, -3.5, -29.8];
    const target: [number, number, number] = [-2.55, -2.92, -29.8];
    const { yaw, pitch } = aimAt([walker[0], walker[1] + N.eyeHeightM, walker[2]], target);
    const sim = makeHallSim(walker, yaw, pitch);

    const res = interactLive(sim, N);
    expect(res.action).toBe('light_pillars_oil');
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.mechanisms.pillarsOilOrigin).not.toBeNull();
    const origin = sim.state.mechanisms.pillarsOilOrigin!;
    const leftBounds = pillarsOilSurfaceBounds(PILLARS_OIL_TROUGHS[0]);
    expect(origin[0]).toBeGreaterThanOrEqual(leftBounds.min[0] - 1e-4);
    expect(origin[0]).toBeLessThanOrEqual(leftBounds.max[0] + 1e-4);
    expect(origin[2]).toBeGreaterThanOrEqual(-30.5);
    expect(origin[2]).toBeLessThanOrEqual(-29.1);

    // Step 3 s -> progress ~0.5, step another 3 s -> progress 1.0
    for (let i = 0; i < 180; i++) sim.stepOneTick();
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBeCloseTo(0.5, 2);
    for (let i = 0; i < 181; i++) sim.stepOneTick();
    expect(sim.state.mechanisms.pillarsOilFireProgress).toBe(1);
  });

  it('tracked raw-hand held-pinch burning-tip contact records origin at right-far trough', () => {
    const walker: [number, number, number] = [1.8, -3.5, -50.2];
    const sim = makeHallSim(walker, 0, 0);
    const rig = newSessionRigState();
    const tipOffset = heldTorchBurningTipInHandLocal();
    const targetTip: [number, number, number] = [2.55, -2.92, -50.2];
    const wristLocal: [number, number, number] = [
      targetTip[0] - tipOffset[0] - walker[0],
      targetTip[1] - tipOffset[1] - walker[1],
      targetTip[2] - tipOffset[2] - walker[2],
    ];

    const sampleAway: SessionSample = {
      head: { position: [0, N.eyeHeightM, 0], quaternion: [0, 0, 0, 1] },
      left: null,
      right: makeTrackedHandSample('hand', [0, 1.35, -0.45], true),
    };
    stepSessionFrame(sim, COLLIDERS, N, SN, rig, sampleAway, 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(false);

    const sampleTouch: SessionSample = {
      head: { position: [0, N.eyeHeightM, 0], quaternion: [0, 0, 0, 1] },
      left: null,
      right: makeTrackedHandSample('hand', wristLocal, true),
    };
    stepSessionFrame(sim, COLLIDERS, N, SN, rig, sampleTouch, 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.mechanisms.pillarsOilOrigin).not.toBeNull();
    const origin = sim.state.mechanisms.pillarsOilOrigin!;
    expect(origin[0]).toBeGreaterThan(2.0);
    expect(origin[2]).toBeLessThan(-49.0);
  });

  it('tracked controller burning-tip contact records origin at right-near trough', () => {
    const walker: [number, number, number] = [1.8, -3.5, -31.5];
    const sim = makeHallSim(walker, 0, 0);
    const rig = newSessionRigState();
    const tipOffset = heldTorchBurningTipInHandLocal();
    const targetTip: [number, number, number] = [2.55, -2.906, -31.5];
    const wristLocal: [number, number, number] = [
      targetTip[0] - tipOffset[0] - walker[0],
      targetTip[1] - tipOffset[1] - walker[1],
      targetTip[2] - tipOffset[2] - walker[2],
    ];

    const sampleCarry: SessionSample = {
      head: { position: [0, N.eyeHeightM, 0], quaternion: [0, 0, 0, 1] },
      left: null,
      right: makeTrackedHandSample('controller', [0, 1.35, -0.45], true),
    };
    stepSessionFrame(sim, COLLIDERS, N, SN, rig, sampleCarry, 1);

    const sampleTouch: SessionSample = {
      head: { position: [0, N.eyeHeightM, 0], quaternion: [0, 0, 0, 1] },
      left: null,
      right: makeTrackedHandSample('controller', wristLocal, true),
    };
    stepSessionFrame(sim, COLLIDERS, N, SN, rig, sampleTouch, 1);
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.mechanisms.pillarsOilOrigin).not.toBeNull();
    const origin = sim.state.mechanisms.pillarsOilOrigin!;
    expect(origin[0]).toBeGreaterThan(2.0);
    expect(origin[2]).toBeGreaterThan(-32.5);
    expect(origin[2]).toBeLessThan(-30.5);
  });

  it('mechanism reset clears pillarsOilFireProgress and pillarsOilOrigin cleanly', () => {
    const m = createInitialMechanismState(245);
    m.pillarsOilLit = true;
    m.pillarsOilOrigin = [-2.55, -2.92, -29.6];
    stepMechanisms(m, 3.0, 3.0, [0, -3.5, -35], false, false);
    expect(m.pillarsOilFireProgress).toBeCloseTo(0.5, 5);

    m.pillarsOilLit = false;
    stepMechanisms(m, 0.016, 3.016, [0, -3.5, -35], false, false);
    expect(m.pillarsOilFireProgress).toBe(0);
    expect(m.pillarsOilOrigin).toBeNull();
  });

  it('spread distance and factors enforce same-side lead and cross-aisle lag', () => {
    const origin: [number, number, number] = [-2.55, -2.92, -29.6];
    const dSame = oilFireSpreadDistance(-2.55, -34.6, origin);
    const dCross = oilFireSpreadDistance(2.55, -29.6, origin);
    expect(dSame).toBeCloseTo(5.0, 3);
    expect(dCross).toBeGreaterThan(dSame);
    expect(oilFireFlameFactor(-2.55, -29.6, 0, origin)).toBe(0);
    expect(oilFireFlameFactor(-2.55, -29.6, 1, origin)).toBe(1);
    expect(oilFireLightFactor(-2.55, -34.5, 0, origin)).toBe(0);
    expect(oilFireLightFactor(-2.55, -34.5, 1, origin)).toBe(1);
  });
});
