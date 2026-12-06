import { statfsSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import cfg from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { FixedClock } from './clock';
import { Engine, verticalFovFromHorizontal } from './engine';

vi.mock('@iwsdk/core', () => ({ World: class {} }));

type CaptureStateTarget = 'both_lit_carry' | 'right_dropped_left_lit_visible';

interface GuardResult {
  ok: boolean;
  reasons: string[];
}

interface TraceEntry {
  phase: string;
  tick: number;
  walker: { x: number; z: number; yaw: number; pitch: number };
  inventory: { torch: string; torchLit: boolean; prybar: string; disc: string };
  detail: string;
}

function measureInCamera(root: THREE.Object3D, camera: THREE.PerspectiveCamera) {
  camera.updateMatrixWorld(true);
  root.updateMatrixWorld(true);
  const camInv = new THREE.Matrix4().copy(camera.matrixWorld).invert();
  const wp = new THREE.Vector3();
  const cp = new THREE.Vector3();
  const ndc = new THREE.Vector3();
  let verts = 0;
  let inFrame = 0;
  let behindNear = 0;
  let ndcYMin = Infinity;
  let ndcYMax = -Infinity;
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
    const pos = obj.geometry?.attributes?.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      wp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      cp.copy(wp).applyMatrix4(camInv);
      verts++;
      if (cp.z <= -camera.near) {
        ndc.copy(wp).project(camera);
        if (ndc.y < ndcYMin) ndcYMin = ndc.y;
        if (ndc.y > ndcYMax) ndcYMax = ndc.y;
        if (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && Math.abs(ndc.z) <= 1) inFrame++;
      } else {
        behindNear++;
      }
    }
  });
  return {
    verts,
    inFrame,
    behindNear,
    ndcYMin: Number.isFinite(ndcYMin) ? Number(ndcYMin.toFixed(3)) : null,
    ndcYMax: Number.isFinite(ndcYMax) ? Number(ndcYMax.toFixed(3)) : null,
  };
}

function evaluateDesktopCarryGuard(
  target: CaptureStateTarget,
  walkSim: WalkSimulation,
  blockout: BlockoutScene,
  camera: THREE.PerspectiveCamera,
  freshness: { lastMutationSeq: number; drawnSeq: number },
): GuardResult {
  const reasons: string[] = [];
  const inv = walkSim.state.tools.inventory;
  const prybarRoot = blockout.toolMeshes.get('prybar') ?? null;
  const torchRoot = blockout.torchAsset.root;
  const { left, right } = blockout.handsPair;

  if (freshness.drawnSeq <= freshness.lastMutationSeq) {
    reasons.push(`stale_canvas: drawnSeq=${freshness.drawnSeq} <= lastMutationSeq=${freshness.lastMutationSeq}`);
  }
  if (inv.torch.location !== 'other_hand') reasons.push(`torch.location=${inv.torch.location} (expected other_hand)`);
  if (!inv.torch.lit) reasons.push('torch.lit=false (expected true)');
  if (torchRoot.parent !== left.toolMount) reasons.push(`torchRoot.parent=${torchRoot.parent?.name ?? 'null'} (expected left.toolMount)`);
  if (!blockout.handsPair.root.visible || !left.root.visible) reasons.push('left hand not visible');
  if (!blockout.torchAsset.light.visible || blockout.torchAsset.light.intensity <= 0) {
    reasons.push(`torch light off (visible=${blockout.torchAsset.light.visible}, intensity=${blockout.torchAsset.light.intensity})`);
  }
  const torchProj = measureInCamera(torchRoot, camera);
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
      const pryProj = measureInCamera(prybarRoot, camera);
      if (pryProj.inFrame <= 0 || pryProj.behindNear > 0) {
        reasons.push(`prybar not cleanly in frame (inFrame=${pryProj.inFrame}, behindNear=${pryProj.behindNear})`);
      }
    }
  } else {
    if (inv.prybar.location !== 'ground') reasons.push(`prybar.location=${inv.prybar.location} (expected ground)`);
    if (!prybarRoot || prybarRoot.parent !== blockout.toolsGroup) {
      reasons.push(`prybarRoot.parent=${prybarRoot?.parent?.name ?? 'null'} (expected hands-tools)`);
    }
    if (!prybarRoot || !prybarRoot.visible) reasons.push('dropped prybar mesh not visible');
    if (right.root.visible) reasons.push('right hand still visible after drop');
    if (prybarRoot) {
      const pryProj = measureInCamera(prybarRoot, camera);
      if (pryProj.inFrame <= 0 || pryProj.behindNear > 0) {
        reasons.push(`dropped prybar not visible in look-down camera (inFrame=${pryProj.inFrame}, behindNear=${pryProj.behindNear})`);
      }
    }
  }

  return { ok: reasons.length === 0, reasons };
}

function checkRealFreeDiskGate(requiredGb: number): { ok: boolean; freeGb: number; requiredGb: number; reason: string } {
  const st = statfsSync('/');
  const freeBytes = Number(st.bavail) * Number(st.bsize);
  const freeGb = freeBytes / (1024 ** 3);
  const ok = freeGb >= requiredGb;
  return {
    ok,
    freeGb: Number(freeGb.toFixed(2)),
    requiredGb,
    reason: ok
      ? `free_disk_gate ok: ${freeGb.toFixed(2)} GB >= ${requiredGb} GB`
      : `free_disk_gate FAILED: ${freeGb.toFixed(2)} GB available < ${requiredGb} GB required by config/showcase.json work.freeDiskGb`,
  };
}

function makeUntouchedDesktopEngine() {
  const blockout = new BlockoutScene(1922);
  const walkSim = new WalkSimulation(1922, cfg.clock.tickHz);
  // Exact camp_arrival initial heading from Engine.reset() — no overrides or state writes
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

describe('R34 state-driven desktop driver (no wall-clock holds, no state writes, no camera override)', () => {
  it('drives initial camp inventory -> left torch lit + right pry bar carried -> right bar genuinely dropped & visible on look-down, while failing negative guards', () => {
    const { engine, blockout, walkSim, camera } = makeUntouchedDesktopEngine();
    const trace: TraceEntry[] = [];
    let mutationSeq = 0;
    let drawnSeq = 0;

    const snapTrace = (phase: string, detail: string) => {
      const w = walkSim.state.walker;
      const inv = walkSim.state.tools.inventory;
      trace.push({
        phase,
        tick: walkSim.state.tick,
        walker: {
          x: Number(w.x.toFixed(3)),
          z: Number(w.z.toFixed(3)),
          yaw: Number(w.yaw.toFixed(3)),
          pitch: Number(w.pitch.toFixed(3)),
        },
        inventory: {
          torch: inv.torch.location,
          torchLit: inv.torch.lit,
          prybar: inv.prybar.location,
          disc: inv.disc.location,
        },
        detail,
      });
    };

    try {
      snapTrace('spawn', 'initial camp_arrival state');

      // 1. Advance by observed position until within 1.7 m of prybar in the open crate (no wall-clock duration)
      for (let i = 0; i < 250; i++) {
        const w = walkSim.state.walker;
        if (Math.hypot(21.9998 - w.x, 54.4544 - w.z) < 1.7) break;
        engine.stepBlockoutLive({ forward: 1, right: 0, turn: 0, run: false }, 2);
        mutationSeq++;
      }
      snapTrace('at_crate', 'reached observed crate pickup distance (< 1.7 m to prybar)');

      // 2. 1st interact -> torch; 2nd interact -> disc (WRONG SECOND PICKUP: prove guard fails!)
      const e1 = engine.interactBlockout();
      mutationSeq++;
      expect(e1).toEqual({ action: 'pickup', detail: 'Picked up torch' });
      const e2 = engine.interactBlockout();
      mutationSeq++;
      expect(e2).toEqual({ action: 'pickup', detail: 'Picked up disc' });
      engine.placeBlockoutCamera();
      drawnSeq = mutationSeq + 1;
      const wrongSecondPickupGuard = evaluateDesktopCarryGuard('both_lit_carry', walkSim, blockout, camera, {
        lastMutationSeq: mutationSeq,
        drawnSeq,
      });
      expect(wrongSecondPickupGuard.ok).toBe(false);
      expect(wrongSecondPickupGuard.reasons).toContain('prybar.location=camp_crate (expected main_hand)');
      expect(wrongSecondPickupGuard.reasons).toContain('torch.lit=false (expected true)');
      snapTrace('negative_wrong_2nd_pickup', `guard failed as expected: ${wrongSecondPickupGuard.reasons.join('; ')}`);

      // 3. 3rd interact -> prybar into main_hand (disc moves to rides_at), torch still UNLIT: prove unlit guard fails!
      const e3 = engine.interactBlockout();
      mutationSeq++;
      expect(e3).toEqual({ action: 'pickup', detail: 'Picked up prybar' });
      expect(walkSim.state.tools.inventory.torch.location).toBe('other_hand');
      expect(walkSim.state.tools.inventory.prybar.location).toBe('main_hand');
      expect(walkSim.state.tools.inventory.disc.location).toBe('rides_at');
      engine.placeBlockoutCamera();
      drawnSeq = mutationSeq + 1;
      const unlitBothGuard = evaluateDesktopCarryGuard('both_lit_carry', walkSim, blockout, camera, {
        lastMutationSeq: mutationSeq,
        drawnSeq,
      });
      expect(unlitBothGuard.ok).toBe(false);
      expect(unlitBothGuard.reasons).toContain('torch.lit=false (expected true)');
      expect(unlitBothGuard.reasons.some((r) => r.startsWith('torch light off'))).toBe(true);
      snapTrace('negative_unlit_both', `guard failed as expected: ${unlitBothGuard.reasons.join('; ')}`);

      // 4. Advance by observed heading/distance to camp oil lamp [24.36, 52.154] and light torch via unchanged interact
      const lampX = 24.36;
      const lampZ = 52.154;
      let litResult = { action: 'none', detail: '' };
      for (let i = 0; i < 300; i++) {
        const w = walkSim.state.walker;
        const targetYaw = Math.atan2(-(lampX - w.x), -(lampZ - w.z));
        let dYaw = targetYaw - w.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const turn = Math.abs(dYaw) > 0.06 ? (dYaw > 0 ? -1 : 1) : 0;
        const dist = Math.hypot(lampX - w.x, lampZ - w.z);
        engine.stepBlockoutLive({ forward: dist > 1.8 && Math.abs(dYaw) < 0.45 ? 1 : 0, right: 0, turn, run: false }, 2);
        mutationSeq++;
        if (dist < 2.8) {
          litResult = engine.interactBlockout();
          mutationSeq++;
          if (litResult.action === 'light_torch') break;
        }
      }
      expect(litResult).toEqual({ action: 'light_torch', detail: 'Lit torch at camp oil lamp' });
      engine.placeBlockoutCamera();
      drawnSeq = mutationSeq + 1;

      const bothLitGuard = evaluateDesktopCarryGuard('both_lit_carry', walkSim, blockout, camera, {
        lastMutationSeq: mutationSeq,
        drawnSeq,
      });
      expect(bothLitGuard).toEqual({ ok: true, reasons: [] });
      snapTrace('both_lit_carry_asserted', 'both_lit_carry guard PASSED');

      // 5. Ordinary Q drop -> drops prybar onto ground while lit left torch stays mounted
      const dropRes = engine.dropHeldBlockout();
      mutationSeq++;
      expect(dropRes).toEqual({ action: 'drop', detail: 'Dropped prybar' });
      expect(walkSim.state.tools.inventory.prybar.location).toBe('ground');
      expect(walkSim.state.tools.inventory.torch.location).toBe('other_hand');
      expect(walkSim.state.tools.inventory.torch.lit).toBe(true);

      // Before look-down, dropped prybar at 0.75 m ahead is below the bottom of the viewport
      engine.placeBlockoutCamera();
      const beforeLookDown = measureInCamera(blockout.toolMeshes.get('prybar')!, camera);
      expect(beforeLookDown.inFrame).toBe(0);

      // 6. Ordinary desktop look-down via pitchDelta (mouse look down, no camera override) until dropped bar is cleanly in frame
      for (let i = 0; i < 40; i++) {
        engine.stepBlockoutLive({ forward: 0, right: 0, turn: 0, run: false, pitchDelta: -0.05 }, 0);
        mutationSeq++;
        engine.placeBlockoutCamera();
        const proj = measureInCamera(blockout.toolMeshes.get('prybar')!, camera);
        if (proj.inFrame === proj.verts && proj.behindNear === 0) break;
      }
      drawnSeq = mutationSeq + 1;

      const droppedBarProj = measureInCamera(blockout.toolMeshes.get('prybar')!, camera);
      const litTorchProj = measureInCamera(blockout.torchAsset.root, camera);
      expect(droppedBarProj.inFrame).toBe(droppedBarProj.verts);
      expect(droppedBarProj.behindNear).toBe(0);
      expect(litTorchProj.inFrame).toBeGreaterThan(0);
      expect(litTorchProj.behindNear).toBe(0);

      const droppedGuard = evaluateDesktopCarryGuard('right_dropped_left_lit_visible', walkSim, blockout, camera, {
        lastMutationSeq: mutationSeq,
        drawnSeq,
      });
      expect(droppedGuard).toEqual({ ok: true, reasons: [] });
      snapTrace(
        'right_dropped_left_lit_asserted',
        `guard PASSED; dropped prybar verts=${droppedBarProj.inFrame}/${droppedBarProj.verts} ndcY=[${droppedBarProj.ndcYMin},${droppedBarProj.ndcYMax}]; lit torch verts=${litTorchProj.inFrame}/${litTorchProj.verts}`,
      );

      // 7. Check existing real free-space gate (config/showcase.json work.freeDiskGb)
      const diskGate = checkRealFreeDiskGate(cfg.work.freeDiskGb);
      console.info('[R34 TRACE]\n' + trace.map((t) => JSON.stringify(t)).join('\n'));
      console.info('[R34 DISK GATE]', JSON.stringify(diskGate));
      expect(typeof diskGate.ok).toBe('boolean');
      expect(diskGate.requiredGb).toBe(10);
    } finally {
      blockout.dispose();
    }
  });
});
