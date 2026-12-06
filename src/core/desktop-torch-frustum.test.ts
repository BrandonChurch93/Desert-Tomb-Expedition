import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import cfg from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { FixedClock } from './clock';
import { Engine, verticalFovFromHorizontal } from './engine';

vi.mock('@iwsdk/core', () => ({ World: class {} }));

interface MeshFrustumStats {
  verts: number;
  inFrontOfNear: number;
  behindNear: number;
  insideFrame: number;
  offLeft: number;
  offRight: number;
  offBottom: number;
  offTop: number;
  camZMin: number | null;
  camZMax: number | null;
  ndcXMin: number | null;
  ndcXMax: number | null;
  ndcYMin: number | null;
  ndcYMax: number | null;
}

function makeRealLiveDesktopEngine() {
  const blockout = new BlockoutScene(1922);
  const walkSim = new WalkSimulation(1922, cfg.clock.tickHz);
  // Exact camp_arrival start from Engine.initBlockout()
  const w = walkSim.state.walker;
  const dx = 22.225 - w.x;
  const dz = 54.381 - w.z;
  w.yaw = Math.atan2(-dx, -dz);
  w.pitch = -0.1;

  const scene = new THREE.Scene();
  scene.add(blockout.root);
  const aspect = 16 / 9;
  const vfov = verticalFovFromHorizontal(cfg.formats.captureFovDegrees, aspect);
  const camera = new THREE.PerspectiveCamera(vfov, aspect, 0.05, 360);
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

function measureMeshesInCamera(
  root: THREE.Object3D,
  camera: THREE.PerspectiveCamera,
  filter?: (m: THREE.Mesh) => boolean,
): MeshFrustumStats {
  camera.updateMatrixWorld(true);
  root.updateMatrixWorld(true);
  const camInv = new THREE.Matrix4().copy(camera.matrixWorld).invert();
  const worldP = new THREE.Vector3();
  const camP = new THREE.Vector3();
  const ndcP = new THREE.Vector3();

  let verts = 0;
  let inFrontOfNear = 0;
  let behindNear = 0;
  let insideFrame = 0;
  let offLeft = 0;
  let offRight = 0;
  let offBottom = 0;
  let offTop = 0;
  let camZMin = Infinity;
  let camZMax = -Infinity;
  let ndcXMin = Infinity;
  let ndcXMax = -Infinity;
  let ndcYMin = Infinity;
  let ndcYMax = -Infinity;

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
    if (filter && !filter(obj)) return;
    const pos = obj.geometry?.attributes?.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      worldP.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      camP.copy(worldP).applyMatrix4(camInv);
      verts++;
      if (camP.z < camZMin) camZMin = camP.z;
      if (camP.z > camZMax) camZMax = camP.z;
      if (camP.z <= -camera.near) {
        inFrontOfNear++;
        ndcP.copy(worldP).project(camera);
        if (ndcP.x < ndcXMin) ndcXMin = ndcP.x;
        if (ndcP.x > ndcXMax) ndcXMax = ndcP.x;
        if (ndcP.y < ndcYMin) ndcYMin = ndcP.y;
        if (ndcP.y > ndcYMax) ndcYMax = ndcP.y;
        const inX = ndcP.x >= -1 && ndcP.x <= 1;
        const inY = ndcP.y >= -1 && ndcP.y <= 1;
        const inZ = ndcP.z >= -1 && ndcP.z <= 1;
        if (inX && inY && inZ) insideFrame++;
        if (ndcP.x < -1) offLeft++;
        if (ndcP.x > 1) offRight++;
        if (ndcP.y < -1) offBottom++;
        if (ndcP.y > 1) offTop++;
      } else {
        behindNear++;
      }
    }
  });

  const r3 = (v: number) => (Number.isFinite(v) ? Number(v.toFixed(3)) : null);
  return {
    verts,
    inFrontOfNear,
    behindNear,
    insideFrame,
    offLeft,
    offRight,
    offBottom,
    offTop,
    camZMin: r3(camZMin),
    camZMax: r3(camZMax),
    ndcXMin: r3(ndcXMin),
    ndcXMax: r3(ndcXMax),
    ndcYMin: r3(ndcYMin),
    ndcYMax: r3(ndcYMax),
  };
}

function pointInCamera(obj: THREE.Object3D, camera: THREE.PerspectiveCamera) {
  camera.updateMatrixWorld(true);
  obj.updateMatrixWorld(true);
  const camInv = new THREE.Matrix4().copy(camera.matrixWorld).invert();
  const wp = new THREE.Vector3();
  obj.getWorldPosition(wp);
  const cp = wp.clone().applyMatrix4(camInv);
  const ndc = wp.clone().project(camera);
  return {
    cam: cp.toArray().map((n) => Number(n.toFixed(3))),
    ndc: ndc.toArray().map((n) => Number(n.toFixed(3))),
    inFrontOfNear: cp.z <= -camera.near,
    insideFrame: cp.z <= -camera.near && Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && Math.abs(ndc.z) <= 1,
  };
}

describe('desktop live held-torch and left-hand camera frustum trace (R30)', () => {
  it('traces real keyboard carry, camp-lamp approach, lit carry, drop, and lit-ground retake into camera space', () => {
    const { engine, blockout, walkSim, camera } = makeRealLiveDesktopEngine();
    try {
      const log: Record<string, unknown> = {};

      const captureState = (label: string) => {
        engine.placeBlockoutCamera();
        const leftRoot = blockout.handsPair.left.root;
        const torchRoot = blockout.torchAsset.root;
        const flameGroup = blockout.torchAsset.flameGroup;

        const fingers = measureMeshesInCamera(leftRoot, camera, (m) => m.name.startsWith('finger_left_'));
        const palm = measureMeshesInCamera(leftRoot, camera, (m) => m.name === 'explorer_palm_mesh_left');
        const wrist = measureMeshesInCamera(leftRoot, camera, (m) => m.name === 'explorer_wrist_wrap_left');
        const cuff = measureMeshesInCamera(leftRoot, camera, (m) => m.name === 'explorer_cuff_left');
        const shaft = measureMeshesInCamera(
          torchRoot,
          camera,
          (m) => m.name === 'torch_wood_shaft' || m.name === 'torch_leather_grip',
        );
        const headAndCage = measureMeshesInCamera(
          torchRoot,
          camera,
          (m) =>
            m.name === 'torch_brass_collars' ||
            m.name === 'torch_oil_linen_head' ||
            m.name === 'torch_iron_cage' ||
            m.name === 'torch_ember_bed',
        );
        const flameCoreOuter = measureMeshesInCamera(
          flameGroup,
          camera,
          (m) => m.name === 'torch_flame_outer' || m.name === 'torch_flame_core',
        );

        log[label] = {
          walker: [
            Number(walkSim.state.walker.x.toFixed(3)),
            Number(walkSim.state.walker.y.toFixed(3)),
            Number(walkSim.state.walker.z.toFixed(3)),
          ],
          yaw: Number(walkSim.state.walker.yaw.toFixed(3)),
          pitch: Number(walkSim.state.walker.pitch.toFixed(3)),
          torchLoc: walkSim.state.tools.inventory.torch.location,
          torchLit: walkSim.state.tools.inventory.torch.lit,
          handsRootVisible: blockout.handsPair.root.visible,
          torchParent: torchRoot.parent === blockout.handsPair.left.toolMount ? 'left.toolMount' : torchRoot.parent?.name,
          wristAnchor: pointInCamera(leftRoot, camera),
          toolMountAnchor: pointInCamera(blockout.handsPair.left.toolMount, camera),
          flameTipAnchor: pointInCamera(blockout.torchAsset.flameTipAnchor, camera),
          fingers,
          palm,
          wrist,
          cuff,
          shaft,
          headAndCage,
          flameCoreOuter,
        };
      };

      // 1. Walk forward with real keyboard input toward the open crate, then press E to pick up torch
      let pickupAction = { action: 'none', detail: '' };
      for (let i = 0; i < 180; i++) {
        pickupAction = engine.interactBlockout();
        if (walkSim.state.tools.inventory.torch.location !== 'camp_crate') break;
        engine.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: false }, 2);
      }
      expect(walkSim.state.tools.inventory.torch.location).toBe('other_hand');
      log.pickupAction = pickupAction;
      captureState('1_ordinary_carry_unlit');

      // 2. Turn with real keyboard input toward camp oil lamp [24.36, *, 52.154] and walk toward it
      const lampX = 24.36;
      const lampZ = 52.154;
      let lightAction = { action: 'none', detail: '' };
      let approachSampled = false;
      for (let step = 0; step < 300; step++) {
        const w = walkSim.state.walker;
        const targetYaw = Math.atan2(-(lampX - w.x), -(lampZ - w.z));
        let dYaw = targetYaw - w.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        // In stepLiveTicks, positive turn turns right (decreases yaw), negative turn turns left (increases yaw)
        const turn = Math.abs(dYaw) > 0.06 ? (dYaw > 0 ? -1 : 1) : 0;
        const dist = Math.hypot(lampX - w.x, lampZ - w.z);
        engine.stepBlockoutLive({ forward: dist > 1.8 && Math.abs(dYaw) < 0.45 ? 1 : 0, right: 0, turn, run: false }, 2);
        if (!approachSampled && Math.abs(dYaw) < 0.3 && dist < 3.4) {
          captureState('2a_approach_camp_lamp_mid');
          approachSampled = true;
        }
        if (dist < 2.8) {
          lightAction = engine.interactBlockout();
          if (lightAction.action === 'light_torch') break;
        }
      }
      expect(lightAction.action).toBe('light_torch');
      expect(walkSim.state.tools.inventory.torch.lit).toBe(true);
      log.lightAction = lightAction;
      captureState('2b_at_camp_lamp_lit');

      // 3. Walk forward across a stride cycle in ordinary lit carry
      engine.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: false }, 16);
      captureState('3_lit_carry_stride');

      // 4. Normal Q drop of lit torch onto ground (if main_hand also holds a crate item, drop it first so Q drops torch)
      let dropAction = engine.dropHeldBlockout();
      if (walkSim.state.tools.inventory.torch.location !== 'ground') {
        dropAction = engine.dropHeldBlockout();
      }
      expect(dropAction.action).toBe('drop');
      expect(walkSim.state.tools.inventory.torch.location).toBe('ground');
      expect(walkSim.state.tools.inventory.torch.lit).toBe(true);
      log.dropAction = dropAction;
      captureState('4a_dropped_lit_ground_normal_pitch');

      // 5. Normal E retake of lit torch from ground
      let retakeAction = engine.interactBlockout();
      for (let i = 0; i < 3 && walkSim.state.tools.inventory.torch.location === 'ground'; i++) {
        retakeAction = engine.interactBlockout();
      }
      expect(retakeAction.action).toBe('pickup');
      expect(walkSim.state.tools.inventory.torch.location).toBe('other_hand');
      expect(walkSim.state.tools.inventory.torch.lit).toBe(true);
      log.retakeAction = retakeAction;
      captureState('5_retaken_lit_from_ground');

      // Assert core frustum invariants: held left fingers, palm, wrist, torch linen head/cage, and flameTipAnchor
      // are all in front of the near plane and inside the live desktop 16:9 frame.
      for (const key of ['1_ordinary_carry_unlit', '2a_approach_camp_lamp_mid', '2b_at_camp_lamp_lit', '3_lit_carry_stride', '5_retaken_lit_from_ground'] as const) {
        const st = log[key] as any;
        expect(st.handsRootVisible).toBe(true);
        expect(st.torchParent).toBe('left.toolMount');
        expect(st.wristAnchor.inFrontOfNear).toBe(true);
        expect(st.wristAnchor.insideFrame).toBe(true);
        expect(st.toolMountAnchor.inFrontOfNear).toBe(true);
        expect(st.toolMountAnchor.insideFrame).toBe(true);
        expect(st.flameTipAnchor.inFrontOfNear).toBe(true);
        expect(st.flameTipAnchor.insideFrame).toBe(true);
        expect(st.fingers.behindNear).toBe(0);
        expect(st.fingers.insideFrame).toBe(st.fingers.verts);
        expect(st.palm.behindNear).toBe(0);
        expect(st.palm.insideFrame).toBe(st.palm.verts);
        expect(st.wrist.behindNear).toBe(0);
        expect(st.wrist.insideFrame).toBe(st.wrist.verts);
        expect(st.headAndCage.behindNear).toBe(0);
        expect(st.headAndCage.insideFrame).toBeGreaterThan(st.headAndCage.verts * 0.9);
      }
      // Dropped lit torch on ground: in front of near plane, unmounted into world toolsGroup, hands hidden,
      // and lies below the bottom of the frame at normal walking pitch (-0.1 rad).
      const stDrop = log['4a_dropped_lit_ground_normal_pitch'] as any;
      expect(stDrop.handsRootVisible).toBe(false);
      expect(stDrop.torchParent).toBe('hands-tools');
      expect(stDrop.headAndCage.behindNear).toBe(0);
      expect(stDrop.headAndCage.offBottom).toBe(stDrop.headAndCage.verts);
      expect(stDrop.flameCoreOuter.behindNear).toBe(0);
      expect(stDrop.flameCoreOuter.offBottom).toBe(stDrop.flameCoreOuter.verts);
    } finally {
      blockout.dispose();
    }
  });
});
