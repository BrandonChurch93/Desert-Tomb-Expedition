import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import cfg from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { CAMP_OIL_LAMP } from '../world/camp/spec';
import { FixedClock } from './clock';
import { Engine, verticalFovFromHorizontal } from './engine';

vi.mock('@iwsdk/core', () => ({ World: class {} }));

function wrapPi(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function makeUntouchedDesktopEngine() {
  const blockout = new BlockoutScene(1922);
  const walkSim = new WalkSimulation(1922, cfg.clock.tickHz);
  const w = walkSim.state.walker;
  w.yaw = Math.atan2(-(22.225 - w.x), -(54.381 - w.z));
  w.pitch = -0.1;

  const scene = new THREE.Scene();
  scene.add(blockout.root);
  const aspect = 16 / 9;
  const camera = new THREE.PerspectiveCamera(
    verticalFovFromHorizontal(cfg.formats.captureFovDegrees, aspect),
    aspect,
    0.05,
    360,
  );
  camera.updateProjectionMatrix();

  const engine = Object.assign(Object.create(Engine.prototype) as any, {
    mode: 'live',
    config: cfg,
    options: { mode: 'live', tier: 'rough', scene: 'blockout' },
    blockout,
    walkSim,
    scene,
    camera,
    clock: new FixedClock(cfg.clock),
    sampler: { exposure: 1 },
    mountedToolsInHands: false,
    handsMotionPhaseS: 0,
    carriedTorchActive: false,
    carriedTorchLight: null,
    sessionRig: null,
    performerClip: null,
    readingTestView: false,
    readingTestCamera: null,
    customCamera: null,
    renderer: { xr: { isPresenting: false } },
  });

  engine.syncBlockoutVisuals();
  engine.placeBlockoutCamera();
  return { engine, blockout, walkSim, camera };
}

function walkToCrateAndClearTools(engine: any, walkSim: WalkSimulation): void {
  for (let i = 0; i < 250; i++) {
    const w = walkSim.state.walker;
    if (Math.hypot(21.9998 - w.x, 54.4544 - w.z) < 1.7) break;
    engine.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: false }, 2);
  }
  // 1st interact -> torch (other_hand), 2nd -> disc (main_hand), 3rd -> prybar (main_hand, disc -> rides_at)
  expect(engine.interactBlockout()).toEqual({ action: 'pickup', detail: 'Picked up torch' });
  expect(engine.interactBlockout()).toEqual({ action: 'pickup', detail: 'Picked up disc' });
  expect(engine.interactBlockout()).toEqual({ action: 'pickup', detail: 'Picked up prybar' });
}

function measureLampFromCamera(blockout: BlockoutScene, walkSim: WalkSimulation, camera: THREE.PerspectiveCamera) {
  camera.updateMatrixWorld(true);
  const lampLight = blockout.campUnit.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
  expect(lampLight).toBeDefined();
  lampLight.updateMatrixWorld(true);
  const lampWorld = new THREE.Vector3();
  lampLight.getWorldPosition(lampWorld);

  const w = walkSim.state.walker;
  const dx = lampWorld.x - w.x;
  const dz = lampWorld.z - w.z;
  const horizDistM = Math.hypot(dx, dz);
  const targetYaw = Math.atan2(-dx, -dz);
  const signedYawErrorRad = wrapPi(targetYaw - w.yaw);
  const signedYawErrorDeg = (signedYawErrorRad * 180) / Math.PI;

  const camInv = new THREE.Matrix4().copy(camera.matrixWorld).invert();
  const camPos = lampWorld.clone().applyMatrix4(camInv);
  const inFrontOfNear = camPos.z <= -camera.near;
  const ndc = lampWorld.clone().project(camera);
  const insideFrustum =
    inFrontOfNear && Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && Math.abs(ndc.z) <= 1;

  const r3 = (v: number) => Number(v.toFixed(3));
  return {
    lampWorld: [r3(lampWorld.x), r3(lampWorld.y), r3(lampWorld.z)],
    walker: { x: r3(w.x), z: r3(w.z), yawRad: r3(w.yaw), pitchRad: r3(w.pitch) },
    horizDistM: r3(horizDistM),
    targetYawRad: r3(targetYaw),
    signedYawErrorRad: r3(signedYawErrorRad),
    signedYawErrorDeg: Number(signedYawErrorDeg.toFixed(1)),
    lampCameraSpace: [r3(camPos.x), r3(camPos.y), r3(camPos.z)],
    inFrontOfNear,
    insideFrustum,
    ndc: inFrontOfNear ? [r3(ndc.x), r3(ndc.y), r3(ndc.z)] : null,
  };
}

function turnWalkerTowardYaw(engine: any, walkSim: WalkSimulation, desiredYaw: number): void {
  for (let i = 0; i < 200; i++) {
    const err = wrapPi(desiredYaw - walkSim.state.walker.yaw);
    if (Math.abs(err) < 0.03) break;
    const turn = err > 0 ? -1 : 1;
    engine.stepBlockoutLive({ forward: 0, right: 0, turn, run: false }, 1);
  }
}

describe('R35 camp oil lamp facing check & real target-selection rule', () => {
  it('measures R34 lighting pose (proving R34 did NOT face the lamp) and proves interactLive is yaw-blind within 3.0 m and fails outside 3.0 m', () => {
    // 1. Reproduce R34 exact pose when its 4th interact succeeded (1 turn step of 2 ticks after clearing crate)
    const r34 = makeUntouchedDesktopEngine();
    try {
      walkToCrateAndClearTools(r34.engine, r34.walkSim);
      const w = r34.walkSim.state.walker;
      const lampTargetYaw = Math.atan2(-(CAMP_OIL_LAMP.firePoint[0] - w.x), -(CAMP_OIL_LAMP.firePoint[2] - w.z));
      const dYaw0 = wrapPi(lampTargetYaw - w.yaw);
      const turn0 = Math.abs(dYaw0) > 0.06 ? (dYaw0 > 0 ? -1 : 1) : 0;
      r34.engine.stepBlockoutLive({ forward: 0, right: 0, turn: turn0, run: false }, 2);
      r34.engine.placeBlockoutCamera();

      const r34Lamp = measureLampFromCamera(r34.blockout, r34.walkSim, r34.camera);
      const r34Interact = r34.engine.interactBlockout();
      expect(r34Interact).toEqual({ action: 'light_torch', detail: 'Lit torch at camp oil lamp' });
      // R34 did NOT face the lamp: >90 deg off-axis and slightly behind the camera plane (camZ > 0)!
      expect(Math.abs(r34Lamp.signedYawErrorDeg)).toBeGreaterThan(85);
      expect(r34Lamp.insideFrustum).toBe(false);
      expect(r34Lamp.inFrontOfNear).toBe(false);
      console.info('[R35 R34-RECORDED-POSE]', JSON.stringify({ ...r34Lamp, interact: r34Interact }));
    } finally {
      r34.blockout.dispose();
    }

    // 2. Same spot (23.683, 54.657), looking DIRECTLY AT the lamp
    const facing = makeUntouchedDesktopEngine();
    try {
      walkToCrateAndClearTools(facing.engine, facing.walkSim);
      const w = facing.walkSim.state.walker;
      const lampYaw = Math.atan2(-(CAMP_OIL_LAMP.firePoint[0] - w.x), -(CAMP_OIL_LAMP.firePoint[2] - w.z));
      turnWalkerTowardYaw(facing.engine, facing.walkSim, lampYaw);
      facing.engine.placeBlockoutCamera();

      const m = measureLampFromCamera(facing.blockout, facing.walkSim, facing.camera);
      const res = facing.engine.interactBlockout();
      expect(Math.abs(m.signedYawErrorDeg)).toBeLessThan(2.0);
      expect(m.inFrontOfNear).toBe(true);
      expect(m.insideFrustum).toBe(true);
      expect(res).toEqual({ action: 'light_torch', detail: 'Lit torch at camp oil lamp' });
      console.info('[R35 FACING-LAMP]', JSON.stringify({ ...m, interact: res }));
    } finally {
      facing.blockout.dispose();
    }

    // 3. Same spot (23.683, 54.657), deliberately facing ~180 deg AWAY from the lamp
    const away = makeUntouchedDesktopEngine();
    try {
      walkToCrateAndClearTools(away.engine, away.walkSim);
      const w = away.walkSim.state.walker;
      const lampYaw = Math.atan2(-(CAMP_OIL_LAMP.firePoint[0] - w.x), -(CAMP_OIL_LAMP.firePoint[2] - w.z));
      turnWalkerTowardYaw(away.engine, away.walkSim, wrapPi(lampYaw + Math.PI));
      away.engine.placeBlockoutCamera();

      const m = measureLampFromCamera(away.blockout, away.walkSim, away.camera);
      const res = away.engine.interactBlockout();
      expect(Math.abs(m.signedYawErrorDeg)).toBeGreaterThan(175);
      expect(m.inFrontOfNear).toBe(false);
      expect(m.insideFrustum).toBe(false);
      // Real target-selection rule is pure 2D distance (< 3.0 m), yaw-blind: still lights!
      expect(res).toEqual({ action: 'light_torch', detail: 'Lit torch at camp oil lamp' });
      console.info('[R35 FACING-AWAY-SAME-SPOT]', JSON.stringify({ ...m, interact: res }));
    } finally {
      away.blockout.dispose();
    }

    // 4. Facing DIRECTLY AT the lamp, after backing up outside 3.0 m horizontal reach
    const outOfReach = makeUntouchedDesktopEngine();
    try {
      walkToCrateAndClearTools(outOfReach.engine, outOfReach.walkSim);
      const w = outOfReach.walkSim.state.walker;
      const lampYaw = Math.atan2(-(CAMP_OIL_LAMP.firePoint[0] - w.x), -(CAMP_OIL_LAMP.firePoint[2] - w.z));
      turnWalkerTowardYaw(outOfReach.engine, outOfReach.walkSim, lampYaw);
      // Walk backward (forward: -1) until horizontal distance to lamp exceeds 3.0 m
      for (let i = 0; i < 120; i++) {
        const d = Math.hypot(CAMP_OIL_LAMP.firePoint[0] - w.x, CAMP_OIL_LAMP.firePoint[2] - w.z);
        if (d > 3.2) break;
        outOfReach.engine.stepBlockoutLive({ forward: -1, right: 0, turn: 0, run: false }, 2);
      }
      outOfReach.engine.placeBlockoutCamera();

      const m = measureLampFromCamera(outOfReach.blockout, outOfReach.walkSim, outOfReach.camera);
      const res = outOfReach.engine.interactBlockout();
      expect(m.horizDistM).toBeGreaterThan(3.0);
      expect(Math.abs(m.signedYawErrorDeg)).toBeLessThan(2.0);
      expect(m.insideFrustum).toBe(true);
      expect(res).toEqual({ action: 'none', detail: 'Nothing within reach' });
      expect(outOfReach.walkSim.state.tools.inventory.torch.lit).toBe(false);
      console.info('[R35 FACING-LAMP-OUT-OF-REACH]', JSON.stringify({ ...m, interact: res }));
    } finally {
      outOfReach.blockout.dispose();
    }
  });

  it('completes the truthful state-driven desktop path turning fully toward the lamp before lighting, then dropping pry bar and looking down', () => {
    const { engine, blockout, walkSim, camera } = makeUntouchedDesktopEngine();
    try {
      walkToCrateAndClearTools(engine, walkSim);
      const w = walkSim.state.walker;
      const lampYaw = Math.atan2(-(CAMP_OIL_LAMP.firePoint[0] - w.x), -(CAMP_OIL_LAMP.firePoint[2] - w.z));
      turnWalkerTowardYaw(engine, walkSim, lampYaw);
      engine.placeBlockoutCamera();

      const beforeLight = measureLampFromCamera(blockout, walkSim, camera);
      expect(Math.abs(beforeLight.signedYawErrorDeg)).toBeLessThan(2.0);
      expect(beforeLight.insideFrustum).toBe(true);
      expect(engine.interactBlockout()).toEqual({ action: 'light_torch', detail: 'Lit torch at camp oil lamp' });
      expect(walkSim.state.tools.inventory.torch.lit).toBe(true);
      expect(walkSim.state.tools.inventory.prybar.location).toBe('main_hand');

      expect(engine.dropHeldBlockout()).toEqual({ action: 'drop', detail: 'Dropped prybar' });
      expect(walkSim.state.tools.inventory.prybar.location).toBe('ground');
      for (let i = 0; i < 40; i++) {
        engine.stepBlockoutLive({ forward: 0, right: 0, turn: 0, run: false, pitchDelta: -0.05 }, 0);
        engine.placeBlockoutCamera();
        const pryPos = walkSim.state.tools.positions.prybar;
        const ndc = new THREE.Vector3(pryPos[0], pryPos[1], pryPos[2]).project(camera);
        if (Math.abs(ndc.x) <= 0.8 && ndc.y >= -0.8 && ndc.y <= 0.8) break;
      }
      expect(walkSim.state.tools.inventory.torch.location).toBe('other_hand');
      expect(walkSim.state.tools.inventory.torch.lit).toBe(true);
      expect(blockout.handsPair.left.root.visible).toBe(true);
      expect(blockout.handsPair.right.root.visible).toBe(false);
    } finally {
      blockout.dispose();
    }
  });
});
