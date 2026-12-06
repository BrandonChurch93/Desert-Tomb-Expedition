import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import cfg from '../../config/showcase.json';
import { BlockoutScene } from '../scenes/blockout';
import { CRATE_TOOL_ROTATIONS, INITIAL_TOOL_POSITIONS } from '../hands/tools';
import { buildFullRouteScript, WalkSimulation } from '../walk/simulation';
import { FixedClock } from './clock';
import { Engine } from './engine';

// No XR session or WebGL framebuffer is needed to verify scene-graph ownership,
// planted-torch invariants, handoff continuity, seek/reload, and full-expedition replay.
vi.mock('@iwsdk/core', () => ({ World: class {} }));

function makeHeadlessEngine(seed = 1922) {
  const blockout = new BlockoutScene(seed);
  const scene = new THREE.Scene();
  scene.add(blockout.root);
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 500);
  const walkSim = new WalkSimulation(seed);
  const engine = Object.assign(
    Object.create(Engine.prototype) as Pick<
      Engine,
      'startPerformerClip' | 'stepPerformerClip' | 'stepBlockoutAutopilot'
    > & {
      blockout: BlockoutScene;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      walkSim: WalkSimulation;
      mode: string;
      performerTick: number;
      autopilotQueue: ReturnType<typeof buildFullRouteScript>;
      autopilotWaitTicks: number;
      applyPerformerFrame(idx: number): void;
      syncBlockoutVisuals(): void;
    },
    {
      blockout,
      scene,
      camera,
      walkSim,
      config: cfg,
      sampler: { exposure: 1 },
      clock: new FixedClock(cfg.clock),
      mountedToolsInHands: false,
      handsMotionPhaseS: 0,
      carriedTorchActive: false,
      carriedTorchLight: null,
      customCamera: null,
      readingTestView: null,
      readingTestCamera: null,
      readingTestMessages: [],
      sessionRig: null,
      mode: 'capture',
      autopilotQueue: buildFullRouteScript({ includeTreasury: true, escapeRun: true }),
      autopilotWaitTicks: 0,
      performerClip: null,
      performerTick: 0,
    },
  );
  return { engine, blockout, scene };
}

function worldPose(obj: THREE.Object3D): { pos: THREE.Vector3; quat: THREE.Quaternion; up: THREE.Vector3 } {
  obj.updateMatrixWorld(true);
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  obj.matrixWorld.decompose(pos, quat, scale);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quat).normalize();
  return { pos, quat, up };
}

describe('R8 torch pickup integration, seek/reload, and full-expedition replay', () => {
  const plantedPos = new THREE.Vector3(...INITIAL_TOOL_POSITIONS.torch);
  const plantedQuat = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(CRATE_TOOL_ROTATIONS.torch[0], CRATE_TOOL_ROTATIONS.torch[1], CRATE_TOOL_ROTATIONS.torch[2], 'YXZ'),
  );

  it('keeps the torch planted until contact, transfers weight smoothly, and preserves upright carry & pry-bar in human-motion', () => {
    const { engine, blockout } = makeHeadlessEngine(1922);
    try {
      engine.startPerformerClip('human-motion', 1922, 7.5);
      const torch = blockout.torchAsset.root;
      const prybar = blockout.toolMeshes.get('prybar')!;

      let firstMotionTick = -1;
      let maxPreContactDrift = 0;
      let maxPreContactRotDeg = 0;
      let maxStepJumpM = 0;
      let maxStepRotDeg = 0;
      let prevPos: THREE.Vector3 | null = null;
      let prevQuat: THREE.Quaternion | null = null;

      for (let tick = 1; tick <= 410; tick++) {
        engine.stepPerformerClip(1);
        const { pos, quat, up } = worldPose(torch);
        const drift = pos.distanceTo(plantedPos);
        const rotDeg = THREE.MathUtils.radToDeg(quat.angleTo(plantedQuat));

        if (tick <= 305) {
          expect(torch.parent === blockout.toolsGroup, `tick ${tick} parent=${torch.parent?.name}`).toBe(true);
          expect(torch.visible).toBe(true);
          maxPreContactDrift = Math.max(maxPreContactDrift, drift);
          maxPreContactRotDeg = Math.max(maxPreContactRotDeg, rotDeg);
        } else if (firstMotionTick < 0 && (drift > 1e-4 || rotDeg > 0.1)) {
          firstMotionTick = tick;
        }

        if (prevPos && prevQuat && tick >= 228 && tick <= 360) {
          maxStepJumpM = Math.max(maxStepJumpM, pos.distanceTo(prevPos));
          maxStepRotDeg = Math.max(maxStepRotDeg, THREE.MathUtils.radToDeg(quat.angleTo(prevQuat)));
        }

        if (tick === 358) {
          expect(torch.parent === blockout.handsPair.left.toolMount, `tick 358 parent=${torch.parent?.name}`).toBe(true);
          expect(torch.visible).toBe(true);
          expect(up.y).toBeGreaterThan(0.90);
        }
        if (tick === 396) {
          expect(torch.parent === blockout.handsPair.left.toolMount).toBe(true);
          expect(prybar.parent === blockout.handsPair.right.toolMount).toBe(true);
          expect(prybar.visible).toBe(true);
          expect(up.y).toBeGreaterThan(0.90);
        }

        prevPos = pos;
        prevQuat = quat;
      }

      expect(maxPreContactDrift).toBeLessThan(1e-6);
      expect(maxPreContactRotDeg).toBeLessThan(1e-4);
      expect(firstMotionTick).toBeGreaterThan(305);
      expect(maxStepJumpM).toBeLessThan(0.05);
      expect(maxStepRotDeg).toBeLessThan(5.0);
    } finally {
      blockout.dispose();
    }
  });

  it('handles reload, skipping forward/backward across pickup, mid-transfer seek, and re-entering camp with a lit torch', () => {
    const { engine, blockout } = makeHeadlessEngine(1922);
    try {
      engine.startPerformerClip('human-motion', 1922, 7.5);
      const torch = blockout.torchAsset.root;

      // Advance past premature WalkSimulation pickup (tick 234) and verify still planted at tick 260
      engine.stepPerformerClip(260);
      expect(torch.parent === blockout.toolsGroup, `tick 260 parent=${torch.parent?.name}`).toBe(true);
      expect(worldPose(torch).pos.distanceTo(plantedPos)).toBeLessThan(1e-6);

      // Skip forward across contact and transfer straight to tick 350 -> upright carry
      engine.stepPerformerClip(90);
      expect(torch.parent === blockout.handsPair.left.toolMount, `tick 350 parent=${torch.parent?.name}`).toBe(true);
      expect(torch.visible).toBe(true);
      expect(worldPose(torch).up.y).toBeGreaterThan(0.90);

      // Seek backward across the pickup to tick 280 -> cleanly restored planted in crate
      engine.performerTick = 280;
      engine.syncBlockoutVisuals();
      engine.applyPerformerFrame(280);
      expect(torch.parent === blockout.toolsGroup, `seek-back 280 parent=${torch.parent?.name}`).toBe(true);
      expect(torch.visible).toBe(true);
      expect(worldPose(torch).pos.distanceTo(plantedPos)).toBeLessThan(1e-6);
      expect(THREE.MathUtils.radToDeg(worldPose(torch).quat.angleTo(plantedQuat))).toBeLessThan(1e-4);

      // Seek directly into mid-transfer (tick 322) -> smoothly partway lifted in toolsGroup
      engine.performerTick = 322;
      engine.syncBlockoutVisuals();
      engine.applyPerformerFrame(322);
      expect(torch.parent === blockout.toolsGroup, `seek-mid 322 parent=${torch.parent?.name}`).toBe(true);
      expect(torch.visible).toBe(true);
      const midPose = worldPose(torch);
      expect(midPose.pos.distanceTo(plantedPos)).toBeGreaterThan(0.01);
      expect(midPose.up.y).toBeGreaterThan(0.4);
      expect(midPose.up.y).toBeLessThan(0.92);

      // Re-entering camp carrying a lit torch (even with idx < torchContactTick) must NEVER snap it back to the crate
      engine.walkSim.state.areaId = '1';
      engine.walkSim.state.tools.inventory.torch.lit = true;
      engine.walkSim.state.tools.positions.torch = [...INITIAL_TOOL_POSITIONS.torch];
      engine.performerTick = 260;
      engine.syncBlockoutVisuals();
      engine.applyPerformerFrame(260);
      expect(torch.parent === blockout.handsPair.left.toolMount, `re-enter camp lit parent=${torch.parent?.name}`).toBe(true);
      expect(torch.visible).toBe(true);

      // Full reload / restart of clip resets cleanly to planted crate torch at tick 0
      engine.startPerformerClip('human-motion', 1922, 7.5);
      expect(torch.parent === blockout.toolsGroup, `reload parent=${torch.parent?.name}`).toBe(true);
      expect(torch.visible).toBe(true);
      expect(worldPose(torch).pos.distanceTo(plantedPos)).toBeLessThan(1e-6);
    } finally {
      blockout.dispose();
    }
  });

  it('preserves unmodified full-expedition replay timing, camp crate pickup, burial chamber progression, and escape without shifting simulation events', () => {
    const refSim = new WalkSimulation(1922);
    const refSummary = refSim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));

    const { engine, blockout } = makeHeadlessEngine(1922);
    try {
      const torch = blockout.torchAsset.root;
      let sawPlantedInCamp = false;
      let sawTakenInCamp = false;
      let sawBurialLit = false;
      let sawBurialLidOpen = false;
      let sawEscapeStart = false;

      // Step the actual unmodified full-expedition autopilot through the entire route
      while (engine.autopilotQueue.length > 0 || engine.autopilotWaitTicks > 0) {
        const s0 = engine.walkSim.state;
        const stepSize = s0.areaId === '1' || s0.areaId === '8' || s0.mechanisms.escapeActive ? 60 : 300;
        engine.stepBlockoutAutopilot(stepSize);
        const s = engine.walkSim.state;

        if (s.tools.inventory.torch.location === 'camp_crate') {
          sawPlantedInCamp = true;
          expect(torch.parent === blockout.toolsGroup).toBe(true);
          expect(torch.visible).toBe(true);
        }
        if (s.stateId === 'camp_tools_taken') sawTakenInCamp = true;
        if (s.mechanisms.burialOilLit) sawBurialLit = true;
        if (s.stateId === 'burial_lid_open') sawBurialLidOpen = true;
        if (s.stateId === 'escape_burial_start') sawEscapeStart = true;
        if (s.tick > refSummary.totalTicks + 6000) break;
      }

      expect(sawPlantedInCamp).toBe(true);
      expect(sawTakenInCamp).toBe(true);
      expect(sawBurialLit).toBe(true);
      expect(sawBurialLidOpen).toBe(true);
      expect(sawEscapeStart).toBe(true);
      expect(refSummary.endStateId).toBe('escape_canyon_mouth');
      expect(Math.hypot(engine.walkSim.state.walker.x - 4.589, engine.walkSim.state.walker.z - 28.553)).toBeLessThan(0.05);
      expect(engine.walkSim.state.danger.setBackCount).toBe(0);
    } finally {
      blockout.dispose();
    }
  });

  it('shows held hands and mounted tools on shipped desktop live/autopilot paths while keeping capture mode, cold start, and dropped tools isolated', () => {
    const { engine, blockout } = makeHeadlessEngine(1922);
    try {
      const torch = blockout.torchAsset.root;

      // Capture mode must stay untouched even when a tool is held
      engine.mode = 'capture';
      engine.walkSim.state.tools.inventory.torch.location = 'other_hand';
      engine.syncBlockoutVisuals();
      expect(blockout.handsPair.root.visible).toBe(false);
      expect(torch.parent === blockout.toolsGroup).toBe(true);

      // Cold start in desktop autopilot with all tools still in camp crate -> hands stay hidden, torch planted in crate
      engine.mode = 'autopilot';
      engine.walkSim.state.tools.inventory.torch.location = 'camp_crate';
      engine.syncBlockoutVisuals();
      expect(blockout.handsPair.root.visible).toBe(false);
      expect(torch.parent === blockout.toolsGroup).toBe(true);
      expect(torch.visible).toBe(true);

      // Once torch is held in desktop autopilot -> left hand visible with torch mounted on explorer_tool_mount_left
      engine.walkSim.state.tools.inventory.torch.location = 'other_hand';
      engine.syncBlockoutVisuals();
      expect(blockout.handsPair.root.visible).toBe(true);
      expect(blockout.handsPair.left.root.visible).toBe(true);
      expect(torch.parent === blockout.handsPair.left.toolMount).toBe(true);
      expect(torch.visible).toBe(true);

      // Same on desktop live play path
      engine.mode = 'live';
      engine.syncBlockoutVisuals();
      expect(blockout.handsPair.root.visible).toBe(true);
      expect(torch.parent === blockout.handsPair.left.toolMount).toBe(true);
      expect(torch.visible).toBe(true);

      // Dropping/parking the torch onto the ground restores it cleanly to toolsGroup and hides empty hands
      engine.walkSim.state.tools.inventory.torch.location = 'ground';
      engine.syncBlockoutVisuals();
      expect(torch.parent === blockout.toolsGroup).toBe(true);
      expect(torch.visible).toBe(true);
      expect(blockout.handsPair.root.visible).toBe(false);
    } finally {
      blockout.dispose();
    }
  });
});
