import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import cfg from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { FixedClock } from './clock';
import { Engine, verticalFovFromHorizontal } from './engine';

vi.mock('@iwsdk/core', () => ({ World: class {} }));

type ClaimedCaptureTarget = 'both_lit_carry' | 'right_dropped_left_lit';

interface CaptureFreshness {
  lastMutationSeq: number;
  drawnSeq: number;
}

interface CaptureAssertionResult {
  ok: boolean;
  reasons: string[];
}

function countVisibleVertsInFrame(root: THREE.Object3D, camera: THREE.PerspectiveCamera): { inFrame: number; behindNear: number } {
  camera.updateMatrixWorld(true);
  root.updateMatrixWorld(true);
  const camInv = new THREE.Matrix4().copy(camera.matrixWorld).invert();
  const wp = new THREE.Vector3();
  const cp = new THREE.Vector3();
  const ndc = new THREE.Vector3();
  let inFrame = 0;
  let behindNear = 0;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
    const pos = obj.geometry?.attributes?.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      wp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      cp.copy(wp).applyMatrix4(camInv);
      if (cp.z <= -camera.near) {
        ndc.copy(wp).project(camera);
        if (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && Math.abs(ndc.z) <= 1) inFrame++;
      } else {
        behindNear++;
      }
    }
  });
  return { inFrame, behindNear };
}

/**
 * Narrowly scoped pre-capture assertion for desktop carry proofs.
 * Uses only live simulation inventory, live scene-graph mount/visibility/light state,
 * latched camera projection, and draw-freshness counters — never filenames.
 */
function assertDesktopCarryCaptureState(
  target: ClaimedCaptureTarget,
  walkSim: WalkSimulation,
  blockout: BlockoutScene,
  camera: THREE.PerspectiveCamera,
  freshness: CaptureFreshness,
): CaptureAssertionResult {
  const reasons: string[] = [];
  const inv = walkSim.state.tools.inventory;
  const prybarRoot = blockout.toolMeshes.get('prybar') ?? null;
  const torchRoot = blockout.torchAsset.root;
  const { left, right } = blockout.handsPair;

  if (freshness.drawnSeq <= freshness.lastMutationSeq) {
    reasons.push(`stale_canvas: drawnSeq=${freshness.drawnSeq} <= lastMutationSeq=${freshness.lastMutationSeq}`);
  }

  // Shared requirements for both claimed states: lit left torch mounted and visible in camera
  if (inv.torch.location !== 'other_hand') reasons.push(`torch.location=${inv.torch.location} (expected other_hand)`);
  if (!inv.torch.lit) reasons.push('torch.lit=false (expected true)');
  if (torchRoot.parent !== left.toolMount) reasons.push(`torchRoot.parent=${torchRoot.parent?.name ?? 'null'} (expected left.toolMount)`);
  if (!blockout.handsPair.root.visible || !left.root.visible) reasons.push('left hand not visible');
  if (!blockout.torchAsset.light.visible || blockout.torchAsset.light.intensity <= 0) {
    reasons.push(`torch light off (visible=${blockout.torchAsset.light.visible}, intensity=${blockout.torchAsset.light.intensity})`);
  }
  const torchProj = countVisibleVertsInFrame(torchRoot, camera);
  if (torchProj.inFrame <= 0 || torchProj.behindNear > 0) {
    reasons.push(`torch not cleanly in frame (inFrame=${torchProj.inFrame}, behindNear=${torchProj.behindNear})`);
  }

  if (target === 'both_lit_carry') {
    if (inv.prybar.location !== 'main_hand') reasons.push(`prybar.location=${inv.prybar.location} (expected main_hand)`);
    if (!prybarRoot || prybarRoot.parent !== right.toolMount) {
      reasons.push(`prybarRoot.parent=${prybarRoot?.parent?.name ?? 'null'} (expected right.toolMount)`);
    }
    if (!right.root.visible) reasons.push('right hand not visible');
    if (prybarRoot) {
      const pryProj = countVisibleVertsInFrame(prybarRoot, camera);
      if (pryProj.inFrame <= 0 || pryProj.behindNear > 0) {
        reasons.push(`prybar not cleanly in frame (inFrame=${pryProj.inFrame}, behindNear=${pryProj.behindNear})`);
      }
    }
  } else {
    if (inv.prybar.location !== 'ground') reasons.push(`prybar.location=${inv.prybar.location} (expected ground, not camp_crate)`);
    if (!prybarRoot || prybarRoot.parent !== blockout.toolsGroup) {
      reasons.push(`prybarRoot.parent=${prybarRoot?.parent?.name ?? 'null'} (expected hands-tools)`);
    }
    if (right.root.visible) reasons.push('right hand still visible after drop');
  }

  return { ok: reasons.length === 0, reasons };
}

function makeRealLiveDesktopEngine() {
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

describe('R33 source diagnosis & narrowly scoped desktop carry capture assertion', () => {
  it('reproduces the exact R32 failure: maxCatchUpTicks=4 slow walk + 2nd KeyE picks up disc instead of prybar + KeyQ drops disc below frustum', () => {
    const { engine, blockout, walkSim, camera } = makeRealLiveDesktopEngine();
    try {
      const w0 = walkSim.state.walker;
      const dist2d = (x: number, z: number) => Math.hypot(x - w0.x, z - w0.z);
      // At spawn, all three crate tools exceed desktop 3.2 m reach, ordered torch < disc < prybar
      expect(dist2d(22.3992, 54.3937)).toBeGreaterThan(3.2);
      expect(dist2d(22.3035, 54.0606)).toBeGreaterThan(3.2);
      expect(dist2d(21.9998, 54.4544)).toBeGreaterThan(3.2);
      expect(dist2d(22.3035, 54.0606)).toBeLessThan(dist2d(21.9998, 54.4544));

      // Simulate ~2.5 FPS SwiftShader (400 ms/frame) for 4 frames (1.6 s wall time):
      // FixedClock.followRealTime caps each frame to maxCatchUpTicks=4 (16 ticks total = 0.267 s sim-time)
      engine.clock.followRealTime(0);
      let totalTicks = 0;
      for (let frame = 1; frame <= 4; frame++) {
        const ticks = engine.clock.followRealTime(frame * 400);
        expect(ticks).toBe(cfg.clock.maxCatchUpTicks);
        totalTicks += ticks;
        engine.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: false }, ticks);
      }
      expect(totalTicks).toBe(16);

      // 1st KeyE -> picks up torch (other_hand, unlit)
      const e1 = engine.interactBlockout();
      expect(e1).toEqual({ action: 'pickup', detail: 'Picked up torch' });
      // 2nd KeyE -> FIRST DIVERGENCE: picks up disc (closer than prybar!), leaving prybar in camp_crate
      const e2 = engine.interactBlockout();
      expect(e2).toEqual({ action: 'pickup', detail: 'Picked up disc' });

      const inv1 = walkSim.state.tools.inventory;
      expect(inv1.torch.location).toBe('other_hand');
      expect(inv1.torch.lit).toBe(false);
      expect(inv1.disc.location).toBe('main_hand');
      expect(inv1.prybar.location).toBe('camp_crate');
      expect(blockout.handsPair.left.root.visible).toBe(true);
      expect(blockout.handsPair.right.root.visible).toBe(false);
      expect(blockout.toolMeshes.get('disc')!.visible).toBe(false);
      expect(blockout.toolMeshes.get('prybar')!.visible).toBe(true);

      engine.placeBlockoutCamera();
      const badBoth = assertDesktopCarryCaptureState('both_lit_carry', walkSim, blockout, camera, {
        lastMutationSeq: 2,
        drawnSeq: 3,
      });
      expect(badBoth.ok).toBe(false);
      expect(badBoth.reasons.some((r) => r.includes('torch.lit=false'))).toBe(true);
      expect(badBoth.reasons.some((r) => r.includes('prybar.location=camp_crate'))).toBe(true);
      expect(badBoth.reasons.some((r) => r.includes('right hand not visible'))).toBe(true);

      // KeyQ drops main_hand (disc, NOT prybar!) 0.75 m ahead — below the camera's bottom frustum edge
      const q1 = engine.dropHeldBlockout();
      expect(q1).toEqual({ action: 'drop', detail: 'Dropped disc' });
      expect(walkSim.state.tools.inventory.torch.location).toBe('other_hand');
      expect(walkSim.state.tools.inventory.prybar.location).toBe('camp_crate');
      const discPos = walkSim.state.tools.positions.disc;
      const discNdc = new THREE.Vector3(discPos[0], discPos[1], discPos[2]).project(camera);
      expect(discNdc.y).toBeLessThan(-1);

      const badDrop = assertDesktopCarryCaptureState('right_dropped_left_lit', walkSim, blockout, camera, {
        lastMutationSeq: 3,
        drawnSeq: 4,
      });
      expect(badDrop.ok).toBe(false);
      expect(badDrop.reasons.some((r) => r.includes('torch.lit=false'))).toBe(true);
      expect(badDrop.reasons.some((r) => r.includes('prybar.location=camp_crate'))).toBe(true);
    } finally {
      blockout.dispose();
    }
  });

  it('passes only on genuine both_lit_carry and right_dropped_left_lit states and rejects stale canvases', () => {
    const { engine, blockout, walkSim, camera } = makeRealLiveDesktopEngine();
    try {
      // Walk within 1.7 m of prybar and pick up all 3 crate tools (torch, disc, prybar)
      for (let i = 0; i < 200; i++) {
        engine.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: false }, 2);
        const w = walkSim.state.walker;
        if (Math.hypot(21.9998 - w.x, 54.4544 - w.z) < 1.7) break;
      }
      for (let i = 0; i < 6; i++) {
        const inv = walkSim.state.tools.inventory;
        if (inv.prybar.location === 'main_hand' && inv.torch.location === 'other_hand') break;
        engine.interactBlockout();
      }
      // Walk to camp oil lamp and light torch
      for (let step = 0; step < 300; step++) {
        const w = walkSim.state.walker;
        const targetYaw = Math.atan2(-(24.36 - w.x), -(52.154 - w.z));
        let dYaw = targetYaw - w.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const turn = Math.abs(dYaw) > 0.06 ? (dYaw > 0 ? -1 : 1) : 0;
        const dist = Math.hypot(24.36 - w.x, 52.154 - w.z);
        engine.stepBlockoutLive({ forward: dist > 1.8 && Math.abs(dYaw) < 0.45 ? 1 : 0, right: 0, turn, run: false }, 2);
        if (dist < 2.8 && engine.interactBlockout().action === 'light_torch') break;
      }
      engine.placeBlockoutCamera();

      // Stale canvas must fail even with valid state
      const stale = assertDesktopCarryCaptureState('both_lit_carry', walkSim, blockout, camera, {
        lastMutationSeq: 10,
        drawnSeq: 10,
      });
      expect(stale.ok).toBe(false);
      expect(stale.reasons).toEqual(['stale_canvas: drawnSeq=10 <= lastMutationSeq=10']);

      // Fresh genuine both_lit_carry passes
      const goodBoth = assertDesktopCarryCaptureState('both_lit_carry', walkSim, blockout, camera, {
        lastMutationSeq: 10,
        drawnSeq: 11,
      });
      expect(goodBoth).toEqual({ ok: true, reasons: [] });

      // Genuine Q drop of prybar -> right_dropped_left_lit passes
      const drop = engine.dropHeldBlockout();
      expect(drop).toEqual({ action: 'drop', detail: 'Dropped prybar' });
      engine.placeBlockoutCamera();
      const goodDrop = assertDesktopCarryCaptureState('right_dropped_left_lit', walkSim, blockout, camera, {
        lastMutationSeq: 11,
        drawnSeq: 12,
      });
      expect(goodDrop).toEqual({ ok: true, reasons: [] });
    } finally {
      blockout.dispose();
    }
  });
});
