import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import cfg from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { FixedClock } from './clock';
import { Engine, verticalFovFromHorizontal } from './engine';

vi.mock('@iwsdk/core', () => ({ World: class {} }));

function makeRealLiveDesktopEngine() {
  const blockout = new BlockoutScene(1922);
  const walkSim = new WalkSimulation(1922, cfg.clock.tickHz);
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
) {
  camera.updateMatrixWorld(true);
  root.updateMatrixWorld(true);
  const camInv = new THREE.Matrix4().copy(camera.matrixWorld).invert();
  const wp = new THREE.Vector3();
  const cp = new THREE.Vector3();
  const ndc = new THREE.Vector3();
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
      wp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      cp.copy(wp).applyMatrix4(camInv);
      verts++;
      if (cp.z < camZMin) camZMin = cp.z;
      if (cp.z > camZMax) camZMax = cp.z;
      if (cp.z <= -camera.near) {
        inFrontOfNear++;
        ndc.copy(wp).project(camera);
        if (ndc.x < ndcXMin) ndcXMin = ndc.x;
        if (ndc.x > ndcXMax) ndcXMax = ndc.x;
        if (ndc.y < ndcYMin) ndcYMin = ndc.y;
        if (ndc.y > ndcYMax) ndcYMax = ndc.y;
        if (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && Math.abs(ndc.z) <= 1) insideFrame++;
        if (ndc.x < -1) offLeft++;
        if (ndc.x > 1) offRight++;
        if (ndc.y < -1) offBottom++;
        if (ndc.y > 1) offTop++;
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

function worldPosOf(obj: THREE.Object3D): [number, number, number] {
  obj.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  obj.getWorldPosition(v);
  return [Number(v.x.toFixed(4)), Number(v.y.toFixed(4)), Number(v.z.toFixed(4))];
}

describe('desktop live right-hand pry-bar mounting (R31)', () => {
  it('mounts pry bar at crate, carries alongside lit left torch, drops one without moving the other, and retakes', () => {
    const { engine, blockout, walkSim, camera } = makeRealLiveDesktopEngine();
    try {
      const prybarRoot = blockout.toolMeshes.get('prybar')!;
      const torchRoot = blockout.torchAsset.root;
      const rightRoot = blockout.handsPair.right.root;
      const leftRoot = blockout.handsPair.left.root;
      expect(prybarRoot).toBeDefined();

      const snap = () => {
        engine.placeBlockoutCamera();
        const prybarProj = measureMeshesInCamera(prybarRoot, camera);
        const rightFingers = measureMeshesInCamera(rightRoot, camera, (m) => m.name.startsWith('finger_right_'));
        const rightPalm = measureMeshesInCamera(rightRoot, camera, (m) => m.name === 'explorer_palm_mesh_right');
        const rightWrist = measureMeshesInCamera(rightRoot, camera, (m) => m.name === 'explorer_wrist_wrap_right');
        const rightCuff = measureMeshesInCamera(rightRoot, camera, (m) => m.name === 'explorer_cuff_right');
        return {
          prybarLoc: walkSim.state.tools.inventory.prybar.location,
          torchLoc: walkSim.state.tools.inventory.torch.location,
          torchLit: walkSim.state.tools.inventory.torch.lit,
          prybarParent: prybarRoot.parent === blockout.handsPair.right.toolMount ? 'right.toolMount' : prybarRoot.parent?.name,
          torchParent: torchRoot.parent === blockout.handsPair.left.toolMount ? 'left.toolMount' : torchRoot.parent?.name,
          handsRootVis: blockout.handsPair.root.visible,
          leftHandVis: leftRoot.visible,
          rightHandVis: rightRoot.visible,
          prybarVis: prybarRoot.visible,
          torchVis: torchRoot.visible,
          prybarWorldPos: worldPosOf(prybarRoot),
          torchWorldPos: worldPosOf(torchRoot),
          prybarProj,
          rightFingers,
          rightPalm,
          rightWrist,
          rightCuff,
        };
      };

      // 1. Walk with real keyboard input to the open crate and pick up torch + pry bar
      for (let i = 0; i < 200; i++) {
        engine.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: false }, 2);
        const w = walkSim.state.walker;
        const dPry = Math.hypot(21.9998 - w.x, 54.4544 - w.z);
        if (dPry < 1.7) break;
      }
      // Pick up crate tools via real interactBlockout() until prybar is in main_hand and torch is in other_hand
      for (let i = 0; i < 6; i++) {
        const inv = walkSim.state.tools.inventory;
        if (inv.prybar.location === 'main_hand' && inv.torch.location === 'other_hand') break;
        engine.interactBlockout();
      }
      expect(walkSim.state.tools.inventory.prybar.location).toBe('main_hand');
      expect(walkSim.state.tools.inventory.torch.location).toBe('other_hand');
      const sCrateCarry = snap();
      expect(sCrateCarry.prybarParent).toBe('right.toolMount');
      expect(sCrateCarry.torchParent).toBe('left.toolMount');
      expect(sCrateCarry.handsRootVis).toBe(true);
      expect(sCrateCarry.leftHandVis).toBe(true);
      expect(sCrateCarry.rightHandVis).toBe(true);

      // 2. Turn & walk with real keyboard input to the camp oil lamp and light the left torch while carrying pry bar
      const lampX = 24.36;
      const lampZ = 52.154;
      let lightAction = { action: 'none', detail: '' };
      for (let step = 0; step < 300; step++) {
        const w = walkSim.state.walker;
        const targetYaw = Math.atan2(-(lampX - w.x), -(lampZ - w.z));
        let dYaw = targetYaw - w.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const turn = Math.abs(dYaw) > 0.06 ? (dYaw > 0 ? -1 : 1) : 0;
        const dist = Math.hypot(lampX - w.x, lampZ - w.z);
        engine.stepBlockoutLive({ forward: dist > 1.8 && Math.abs(dYaw) < 0.45 ? 1 : 0, right: 0, turn, run: false }, 2);
        if (dist < 2.8) {
          lightAction = engine.interactBlockout();
          if (lightAction.action === 'light_torch') break;
        }
      }
      expect(lightAction.action).toBe('light_torch');
      const sBothLit = snap();
      expect(sBothLit.torchLit).toBe(true);
      expect(sBothLit.prybarParent).toBe('right.toolMount');
      expect(sBothLit.torchParent).toBe('left.toolMount');
      expect(sBothLit.leftHandVis).toBe(true);
      expect(sBothLit.rightHandVis).toBe(true);
      expect(sBothLit.prybarProj.behindNear).toBe(0);
      expect(sBothLit.prybarProj.insideFrame).toBeGreaterThan(0);
      expect(sBothLit.rightFingers.behindNear).toBe(0);
      expect(sBothLit.rightFingers.insideFrame).toBe(sBothLit.rightFingers.verts);

      // 3. Drop right-hand pry bar (normal Q drop) WITHOUT moving the lit left torch
      const torchPosBeforePryDrop = [...sBothLit.torchWorldPos];
      const dropPry = engine.dropHeldBlockout();
      expect(dropPry.action).toBe('drop');
      expect(dropPry.detail).toBe('Dropped prybar');
      const sPryDropped = snap();
      expect(sPryDropped.prybarLoc).toBe('ground');
      expect(sPryDropped.prybarParent).toBe('hands-tools');
      expect(sPryDropped.prybarVis).toBe(true);
      expect(sPryDropped.rightHandVis).toBe(false);
      // Left lit torch stayed mounted and unmoved at the exact same world coordinates
      expect(sPryDropped.torchParent).toBe('left.toolMount');
      expect(sPryDropped.leftHandVis).toBe(true);
      expect(sPryDropped.torchLit).toBe(true);
      expect(sPryDropped.torchWorldPos).toEqual(torchPosBeforePryDrop);

      // 4. Retake pry bar from ground (normal E) -> both tools back in hands
      const retakePry = engine.interactBlockout();
      expect(retakePry.action).toBe('pickup');
      expect(retakePry.detail).toBe('Picked up prybar');
      const sPryRetaken = snap();
      expect(sPryRetaken.prybarParent).toBe('right.toolMount');
      expect(sPryRetaken.torchParent).toBe('left.toolMount');
      expect(sPryRetaken.leftHandVis).toBe(true);
      expect(sPryRetaken.rightHandVis).toBe(true);
      expect(sPryRetaken.prybarWorldPos).toEqual(sBothLit.prybarWorldPos);
      expect(sPryRetaken.prybarProj).toEqual(sBothLit.prybarProj);
      expect(sPryRetaken.torchWorldPos).toEqual(torchPosBeforePryDrop);

      // 5. Drop left-hand lit torch WITHOUT moving the right-hand pry bar
      const pryPosBeforeTorchDrop = [...sPryRetaken.prybarWorldPos];
      const wNow = walkSim.state.walker;
      const dropTorch = engine.dropHeldBlockout({ hand: 'other', at: [wNow.x - Math.sin(wNow.yaw) * 0.7, wNow.y, wNow.z - Math.cos(wNow.yaw) * 0.7] });
      expect(dropTorch.action).toBe('drop');
      expect(dropTorch.detail).toBe('Dropped torch');
      const sTorchDropped = snap();
      expect(sTorchDropped.torchLoc).toBe('ground');
      expect(sTorchDropped.torchParent).toBe('hands-tools');
      expect(sTorchDropped.torchVis).toBe(true);
      expect(sTorchDropped.torchLit).toBe(true);
      expect(blockout.torchAsset.light.visible).toBe(true);
      expect(blockout.torchAsset.light.intensity).toBeGreaterThan(0);
      expect(sTorchDropped.leftHandVis).toBe(false);
      // Right-hand pry bar stayed mounted and unmoved at the exact same world coordinates
      expect(sTorchDropped.prybarParent).toBe('right.toolMount');
      expect(sTorchDropped.rightHandVis).toBe(true);
      expect(sTorchDropped.prybarWorldPos).toEqual(pryPosBeforeTorchDrop);

      // 6. Retake lit torch from ground (normal E) -> both tools carried again
      const retakeTorch = engine.interactBlockout();
      expect(retakeTorch.action).toBe('pickup');
      expect(retakeTorch.detail).toBe('Picked up torch');
      const sTorchRetaken = snap();
      expect(sTorchRetaken.torchParent).toBe('left.toolMount');
      expect(sTorchRetaken.prybarParent).toBe('right.toolMount');
      expect(sTorchRetaken.leftHandVis).toBe(true);
      expect(sTorchRetaken.rightHandVis).toBe(true);
      expect(sTorchRetaken.prybarWorldPos).toEqual(pryPosBeforeTorchDrop);
    } finally {
      blockout.dispose();
    }
  });
});
