/**
 * Job 494vf / Ruling 538tk: Desktop mask drawn in the right hand during drawDesktopLive,
 * from mask pickup to escape_canyon_mouth (and after every escape set-back), leaving
 * headset modes (controllers, tracked hands) unchanged.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { BlockoutSceneCore } from '../scenes/blockoutCore';
import { WalkSimulation } from '../walk/simulation';
import { buildLayoutColliders } from '../scenes/colliders';
import { interactLive, liveNumbers, stepLiveTicks } from '../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from '../walk/session-input';
import showcaseConfig from '../../config/showcase.json';
import * as desktopPrybarMod from './desktopPrybar';

const NUMS = liveNumbers(showcaseConfig);
const SESSION_NUMS = sessionNumbers(showcaseConfig);

const PRE_LIFT_MECH = {
  doorSealBrushed: true,
  doorSunDiscFitted: true,
  doorSunDiscTurned: true,
  tombDoorOpenProgress: 1,
  pillarsFarDoorOpenProgress: 1,
  bridgeSwingProgress: 1,
  keyRoomGearsJammed: true,
  keyRoomDoorsDropped: false,
  keyRoomDoorsLockedOpen: true,
  keyRoomDoorDropProgress: 0,
  burialOilLit: true,
  burialOilFireProgress: 1,
  scorpionDefeated: true,
  sarcophagusUnlocked: true,
  sarcophagusLidOpenProgress: 1,
};

const WAYPOINTS = [
  { name: 'burial_exit_start',      x: -1.0,  z: -109.0, tol: 0.7 },
  { name: 'burial_doorway',         x:  0.0,  z: -105.0, tol: 0.6 },
  { name: 'burial_threshold_clear', x:  0.0,  z: -103.5, tol: 0.8 },
  { name: 'gallery_dodge_west',     x: -1.8,  z: -101.5, tol: 0.8 },
  { name: 'gallery_past_rubble',    x: -1.8,  z:  -99.5, tol: 0.8 },
  { name: 'gallery_east_gap',       x:  1.0,  z:  -96.5, tol: 0.8 },
  { name: 'gallery_south_exit',     x: -1.2,  z:  -88.0, tol: 0.9 },
  { name: 'keyroom_center',         x:  0.0,  z:  -74.0, tol: 0.8 },
  { name: 'bridge_south_entry',     x:  0.0,  z:  -64.0, tol: 0.35 },
  { name: 'bridge_north_exit',      x:  0.0,  z:  -52.0, tol: 0.9 },
  { name: 'pillars_center',         x:  0.0,  z:  -38.0, tol: 0.8 },
  { name: 'hall_north_exit',        x:  0.0,  z:  -27.5, tol: 1.0 },
  { name: 'ramp_mid',               x:  0.0,  z:  -12.0, tol: 0.8 },
  { name: 'entry_ramp_exit',        x:  0.0,  z:    2.5, tol: 1.0 },
  { name: 'outer_court',            x:  0.0,  z:    9.0, tol: 1.0 },
  { name: 'outer_passage',          x:  0.0,  z:   22.0, tol: 1.0 },
  { name: 'canyon_mouth_finish',    x:  4.589, z:  29.5, tol: 0.6 },
];

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r < -Math.PI) r += 2 * Math.PI;
  return r;
}

describe('Job 494vf / Ruling 538tk: desktop mask drawn in the right hand', () => {
  it('withDesktopMask mounts tool_mask on right.toolMount with mask grip and restores cleanly (including on throw)', () => {
    const withDesktopMask = (desktopPrybarMod as Record<string, unknown>).withDesktopMask as
      | (<T>(camera: THREE.PerspectiveCamera, pair: BlockoutSceneCore['handsPair'], mask: THREE.Object3D, draw: () => T) => T)
      | undefined;
    expect(typeof withDesktopMask).toBe('function');

    const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
    try {
      const mask = scene.toolMeshes.get('mask')!;
      expect(mask).toBeDefined();
      expect(scene.handsPair.root.visible).toBe(false);
      expect(mask.parent).toBe(scene.toolsGroup);
      expect(mask.visible).toBe(false);

      const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
      cam.position.set(-1.2, -1.4, -109.6);
      cam.updateMatrixWorld(true);

      let insideVisible = false;
      let insideParentName = '';
      let insideGrip = '';
      let insideLeftVisible = true;
      let worldDistM = Infinity;

      const ret = withDesktopMask!(cam, scene.handsPair, mask, () => {
        insideVisible = scene.handsPair.root.visible && scene.handsPair.right.root.visible && mask.visible;
        insideParentName = mask.parent?.name ?? '';
        insideGrip = scene.handsPair.right.grip;
        insideLeftVisible = scene.handsPair.left.root.visible;
        const mountPos = new THREE.Vector3();
        const maskPos = new THREE.Vector3();
        scene.handsPair.right.toolMount.getWorldPosition(mountPos);
        mask.getWorldPosition(maskPos);
        worldDistM = mountPos.distanceTo(maskPos);
        return 'drawn';
      });

      expect(ret).toBe('drawn');
      expect(insideVisible).toBe(true);
      expect(insideParentName).toBe('explorer_tool_mount_right');
      expect(insideGrip).toBe('mask');
      expect(insideLeftVisible).toBe(false);
      expect(worldDistM).toBeLessThan(0.05);

      // Restored cleanly after draw
      expect(mask.parent).toBe(scene.toolsGroup);
      expect(mask.visible).toBe(false);
      expect(scene.handsPair.root.visible).toBe(false);

      // Restored cleanly even when draw() throws
      expect(() =>
        withDesktopMask!(cam, scene.handsPair, mask, () => {
          throw new Error('boom');
        }),
      ).toThrow('boom');
      expect(mask.parent).toBe(scene.toolsGroup);
      expect(mask.visible).toBe(false);
      expect(scene.handsPair.root.visible).toBe(false);
    } finally {
      scene.dispose();
    }
  });

  it('engine.ts wires desktopMask() and withDesktopMask() into drawDesktopLive()', () => {
    const engineSrc = readFileSync(resolve(process.cwd(), 'src/core/engine.ts'), 'utf8');
    expect(engineSrc).toContain('withDesktopMask');
    expect(engineSrc).toContain('private desktopMask()');
    expect(engineSrc).toMatch(/drawDesktopLive\([\s\S]{0,900}withDesktopMask/);
  });

  it('desktop unbroken escape from mask pickup to canyon mouth keeps tool_mask drawn in right hand at every room', () => {
    const withDesktopMask = (desktopPrybarMod as Record<string, unknown>).withDesktopMask as
      | (<T>(camera: THREE.PerspectiveCamera, pair: BlockoutSceneCore['handsPair'], mask: THREE.Object3D, draw: () => T) => T)
      | undefined;
    expect(typeof withDesktopMask).toBe('function');

    const sim = new WalkSimulation(showcaseConfig.seed, 60);
    const colliders = buildLayoutColliders();
    const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
    try {
      const st = sim.state;
      Object.assign(st.mechanisms, PRE_LIFT_MECH);
      st.walker.x = -1.2;
      st.walker.y = -3.0;
      st.walker.z = -109.6;
      st.walker.yaw = Math.PI / 2;

      interactLive(sim, NUMS);
      expect(st.mechanisms.escapeActive).toBe(true);
      expect(st.tools.inventory.mask.location).toBe('main_hand');

      const mask = scene.toolMeshes.get('mask')!;
      const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
      const maxTurnPerStep = ((NUMS.smoothDegreesPerSecond * Math.PI) / 180) * (4 / 60);
      const areasChecked = new Set<string>();

      for (const wp of WAYPOINTS) {
        let reached = false;
        for (let step = 0; step < 500; step++) {
          if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) { reached = true; break; }
          const targetYaw = Math.atan2(-(wp.x - st.walker.x), -(wp.z - st.walker.z));
          const err = wrapAngle(targetYaw - st.walker.yaw);
          const turn = Math.max(-1, Math.min(1, -err / maxTurnPerStep));
          const forward = Math.abs(err) < 0.65 ? 1 : 0;
          for (const c of colliders) {
            if (c.escapeOnly) {
              c.active = /^Heap of boulders where the door was/i.test(c.name)
                ? st.mechanisms.escapeActive && st.mechanisms.escapeTombFrontCollapseProgress >= 0.85
                : st.mechanisms.escapeActive;
            } else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
              c.active = st.mechanisms.tombDoorOpenProgress < 0.85;
            } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
              c.active = st.mechanisms.pillarsFarDoorOpenProgress < 0.85;
            } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
              c.active = st.mechanisms.keyRoomDoorDropProgress > 0.15;
            } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
              c.active = !st.mechanisms.maskLifted;
            }
          }
          stepLiveTicks(sim, colliders, NUMS, { forward, right: 0, turn, run: true }, 4);
        }
        expect(reached, `failed to reach ${wp.name}`).toBe(true);
        expect(st.tools.inventory.mask.location).toBe('main_hand');

        scene.syncFromMechanisms(st.mechanisms);
        scene.syncTools(st.tools);
        cam.position.set(st.walker.x, st.walker.y + NUMS.eyeHeightM, st.walker.z);
        cam.updateMatrixWorld(true);

        let drawnInHand = false;
        withDesktopMask!(cam, scene.handsPair, mask, () => {
          drawnInHand =
            scene.handsPair.root.visible &&
            scene.handsPair.right.root.visible &&
            mask.visible &&
            mask.parent === scene.handsPair.right.toolMount;
        });
        expect(drawnInHand, `mask not drawn in hand at ${wp.name}`).toBe(true);
        areasChecked.add(st.areaId);
      }

      expect(st.stateId).toBe('escape_canyon_mouth');
      expect(areasChecked.size).toBeGreaterThanOrEqual(7);
    } finally {
      scene.dispose();
    }
  });

  it('draws the made (non-stand-in) hero_tool_mask after upgrade and across all 7 escape set-backs', () => {
    const withDesktopMask = (desktopPrybarMod as Record<string, unknown>).withDesktopMask as
      | (<T>(camera: THREE.PerspectiveCamera, pair: BlockoutSceneCore['handsPair'], mask: THREE.Object3D, draw: () => T) => T)
      | undefined;
    expect(typeof withDesktopMask).toBe('function');

    const sim = new WalkSimulation(showcaseConfig.seed, 60);
    const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
    try {
      const st = sim.state;
      Object.assign(st.mechanisms, PRE_LIFT_MECH);
      st.walker.x = -1.2;
      st.walker.y = -3.0;
      st.walker.z = -109.6;
      st.walker.yaw = Math.PI / 2;
      interactLive(sim, NUMS);
      expect(st.tools.inventory.mask.location).toBe('main_hand');

      // Simulate 638d5e11's hero upgrade: replace stand-in children of tool_mask with hero_tool_mask (non-stand-in)
      const mask = scene.toolMeshes.get('mask')!;
      mask.clear();
      const heroMask = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.12), new THREE.MeshStandardMaterial());
      heroMask.name = 'hero_tool_mask';
      heroMask.userData.isStandIn = false;
      mask.add(heroMask);

      const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 100);
      const setbackZs = [-109.6, -95.0, -74.0, -60.0, -38.0, -12.0, 10.0];
      for (const z of setbackZs) {
        st.walker.x = 0;
        st.walker.z = z;
        scene.syncFromMechanisms(st.mechanisms);
        scene.syncTools(st.tools);
        cam.position.set(0, st.walker.y + NUMS.eyeHeightM, z);
        cam.updateMatrixWorld(true);

        let mountedChildName = '';
        let mountedIsStandIn = true;
        withDesktopMask!(cam, scene.handsPair, mask, () => {
          expect(mask.parent).toBe(scene.handsPair.right.toolMount);
          expect(mask.visible).toBe(true);
          mountedChildName = mask.children[0]?.name ?? '';
          mountedIsStandIn = Boolean(mask.children[0]?.userData?.isStandIn);
        });
        expect(mountedChildName).toBe('hero_tool_mask');
        expect(mountedIsStandIn).toBe(false);
      }
    } finally {
      scene.dispose();
    }
  });

  for (const mode of ['controller', 'hand'] as const) {
    it(`headset mode (${mode}) remains unchanged: syncTools mounts tool_mask directly on explorer_tool_mount_right`, () => {
      const sim = new WalkSimulation(showcaseConfig.seed, 60);
      const colliders = buildLayoutColliders();
      const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
      try {
        const st = sim.state;
        Object.assign(st.mechanisms, PRE_LIFT_MECH);
        st.walker.x = -0.85;
        st.walker.y = -3.0;
        st.walker.z = -110.5;
        st.walker.yaw = -Math.PI / 2;

        const rig = newSessionRigState();
        const isHand = mode === 'hand';
        const openSample: SessionSample = {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: { kind: mode, position: [-0.22, 1.25, -0.25], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
          right: { kind: mode, position: [0.0, 0.85, -0.75], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false },
        };
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, openSample, 4);
        stepSessionFrame(sim, colliders, NUMS, SESSION_NUMS, rig, {
          ...openSample,
          right: { ...openSample.right!, squeeze: isHand ? 0 : 1, pinch: isHand ? 1 : 0 },
        }, 4);
        expect(st.tools.inventory.mask.location).toBe('main_hand');

        scene.handsPair.root.visible = true;
        scene.syncFromMechanisms(st.mechanisms);
        scene.syncTools(st.tools);

        const mask = scene.toolMeshes.get('mask')!;
        expect(mask.parent).toBe(scene.handsPair.right.toolMount);
        expect(mask.visible).toBe(true);
      } finally {
        scene.dispose();
      }
    });
  }
});
