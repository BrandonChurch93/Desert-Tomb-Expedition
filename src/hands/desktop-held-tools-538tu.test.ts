/**
 * Job 494vx / Ruling 538tu: On desktop (presenting === false), held torch (lit & unlit),
 * sun disc, and tomb key are drawn in hand during Engine.drawDesktopLive(), stay drawn
 * across doorways, are not drawn in hand once set down or stowed, do not hide their use
 * targets, and leave headset (presenting === true) rendering unchanged.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Engine } from '../core/engine';
import { BlockoutSceneCore } from '../scenes/blockoutCore';
import { WalkSimulation } from '../walk/simulation';
import { pickUpTool, holsterTool, dropTool, placeTorchInHolder } from './tools';
import { BURIAL_SARCOPHAGUS, BURIAL_FIRE_TROUGHS } from '../world/burial/spec';
import { RAMP_BRAZIER } from '../world/ramp/spec';
import showcaseConfig from '../../config/showcase.json';

interface DrawnSnapshot {
  handsRootVisible: boolean;
  leftRootVisible: boolean;
  rightRootVisible: boolean;
  objVisible: boolean;
  objParentName: string;
  visMeshCount: number;
  hasStandIn: boolean;
  leftGrip: string;
  rightGrip: string;
  torchFlameVisible: boolean;
  viewCoveragePct: number;
  targetInView: boolean;
  targetOccludedByTool: boolean;
}

function projectBoxToNdc(obj: THREE.Object3D, camera: THREE.PerspectiveCamera): {
  minX: number; maxX: number; minY: number; maxY: number; valid: boolean;
} {
  obj.updateWorldMatrix(true, true);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let anyInFront = false;
  const vPos = new THREE.Vector3();
  const walk = (o: THREE.Object3D, parentVis: boolean) => {
    const v = parentVis && o.visible;
    if (!v) return;
    if (o instanceof THREE.Mesh && o.geometry) {
      const posAttr = o.geometry.getAttribute('position');
      if (posAttr && posAttr.count > 0) {
        const step = Math.max(1, Math.floor(posAttr.count / 500));
        for (let i = 0; i < posAttr.count; i += step) {
          vPos.fromBufferAttribute(posAttr, i).applyMatrix4(o.matrixWorld).project(camera);
          if (vPos.z >= -1 && vPos.z <= 1) anyInFront = true;
          minX = Math.min(minX, vPos.x);
          maxX = Math.max(maxX, vPos.x);
          minY = Math.min(minY, vPos.y);
          maxY = Math.max(maxY, vPos.y);
        }
      }
    }
    for (const c of o.children) walk(c, v);
  };
  walk(obj, true);
  if (!anyInFront) return { minX: 0, maxX: 0, minY: 0, maxY: 0, valid: false };
  const cx0 = Math.max(-1, Math.min(1, minX));
  const cx1 = Math.max(-1, Math.min(1, maxX));
  const cy0 = Math.max(-1, Math.min(1, minY));
  const cy1 = Math.max(-1, Math.min(1, maxY));
  return { minX: cx0, maxX: cx1, minY: cy0, maxY: cy1, valid: anyInFront && cx1 > cx0 && cy1 > cy0 };
}

function countVisibleMeshes(root: THREE.Object3D): { visMeshCount: number; hasStandIn: boolean } {
  let visMeshCount = 0;
  let hasStandIn = false;
  const walk = (o: THREE.Object3D, parentVis: boolean) => {
    const v = parentVis && o.visible;
    if (!v) return;
    if (o instanceof THREE.Mesh) {
      visMeshCount += 1;
      if (o.userData?.isStandIn === true) hasStandIn = true;
    }
    for (const c of o.children) walk(c, v);
  };
  walk(root, true);
  return { visMeshCount, hasStandIn };
}

function makeFakeDesktopEngine(scene: BlockoutSceneCore, sim: WalkSimulation, camera: THREE.PerspectiveCamera, inSession = false) {
  const fake: any = {
    mode: 'live',
    sceneKind: 'blockout',
    inSession,
    customCamera: false,
    readingTestView: null,
    readingTestCamera: null,
    activePhase3View: null,
    performerClip: null,
    mountedToolsInHands: false,
    camera,
    blockout: scene,
    walkSim: sim,
    desktopEncounter: { age: () => Infinity },
    ordinaryDesktop: Engine.prototype['ordinaryDesktop'],
    desktopBar: Engine.prototype['desktopBar'],
    desktopJewel: Engine.prototype['desktopJewel'],
    desktopMask: Engine.prototype['desktopMask'],
    desktopTool: (Engine.prototype as any)['desktopTool'],
    placeBlockoutCamera: () => {
      camera.updateMatrixWorld(true);
    },
    drawLive: () => ({ width: 320, height: 180, tier: 'rough', diagnostic: null, time: 0, samples: 1, sha256: '', drawCalls: 0, drawCallsASample: 0, trianglesASample: 0 }),
  };
  return fake;
}

function captureDesktopDraw(
  scene: BlockoutSceneCore,
  sim: WalkSimulation,
  camera: THREE.PerspectiveCamera,
  toolId: 'torch' | 'disc' | 'key',
  targetWorld?: readonly [number, number, number],
  inSession = false,
): DrawnSnapshot {
  const fake = makeFakeDesktopEngine(scene, sim, camera, inSession);
  let snap: DrawnSnapshot | null = null;
  fake.drawLive = () => {
    const obj = scene.toolMeshes.get(toolId)!;
    const { visMeshCount, hasStandIn } = countVisibleMeshes(obj);
    const ndc = obj.visible ? projectBoxToNdc(obj, camera) : { minX: 0, maxX: 0, minY: 0, maxY: 0, valid: false };
    const viewCoveragePct = ndc.valid ? ((ndc.maxX - ndc.minX) * (ndc.maxY - ndc.minY) / 4) * 100 : 0;
    let targetInView = true;
    let targetOccludedByTool = false;
    if (targetWorld) {
      const tp = new THREE.Vector3(targetWorld[0], targetWorld[1], targetWorld[2]).project(camera);
      targetInView = tp.z >= -1 && tp.z <= 1 && Math.abs(tp.x) <= 1 && Math.abs(tp.y) <= 1;
      targetOccludedByTool = ndc.valid && tp.x >= ndc.minX && tp.x <= ndc.maxX && tp.y >= ndc.minY && tp.y <= ndc.maxY;
    }
    const flame = scene.torchAsset.root.getObjectByName('torch_flame_outer') ?? scene.torchAsset.root.getObjectByName('torch_flame');
    snap = {
      handsRootVisible: scene.handsPair.root.visible,
      leftRootVisible: scene.handsPair.left.root.visible,
      rightRootVisible: scene.handsPair.right.root.visible,
      objVisible: obj.visible,
      objParentName: obj.parent?.name ?? '',
      visMeshCount,
      hasStandIn,
      leftGrip: scene.handsPair.left.grip,
      rightGrip: scene.handsPair.right.grip,
      torchFlameVisible: Boolean(flame?.visible),
      viewCoveragePct,
      targetInView,
      targetOccludedByTool,
    };
    return { width: 320, height: 180, tier: 'rough', diagnostic: null, time: 0, samples: 1, sha256: '', drawCalls: 0, drawCallsASample: 0, trianglesASample: 0 };
  };
  Engine.prototype.drawDesktopLive.call(fake, false);
  return snap!;
}

/** Simulate browser hero GLB upgrade: swap stand-in marker to non-stand-in hero and unhide retry-hidden meshes. */
function markNonStandInHero(obj: THREE.Object3D): void {
  obj.traverse((c) => {
    if (c instanceof THREE.Mesh) {
      c.userData.isStandIn = false;
      if (c.userData.__heroRetryHidden) {
        delete c.userData.__heroRetryHidden;
        c.visible = true;
      }
    }
  });
}

describe('Job 494vx / Ruling 538tu: desktop held torch (lit & unlit), sun disc, and key', () => {
  const cases: Array<{
    label: string;
    id: 'torch' | 'disc' | 'key';
    hand: 'other' | 'main';
    lit?: boolean;
    expectedMount: string;
    doorWaypoints: Array<[number, number, number]>;
    stowMode: 'holder' | 'ground' | 'belt';
    useCamera: { pos: [number, number, number]; lookAt: [number, number, number]; target: [number, number, number] };
  }> = [
    {
      label: 'torch (lit)',
      id: 'torch',
      hand: 'other',
      lit: true,
      expectedMount: 'explorer_tool_mount_left',
      doorWaypoints: [[0, 0, 0.35], [0, 0, -0.05], [0, 0, -0.45]],
      stowMode: 'holder',
      useCamera: {
        pos: [0.5, 1.0, -4.0],
        lookAt: [RAMP_BRAZIER.centre[0], RAMP_BRAZIER.centre[1], RAMP_BRAZIER.centre[2]],
        target: [RAMP_BRAZIER.centre[0], RAMP_BRAZIER.centre[1], RAMP_BRAZIER.centre[2]],
      },
    },
    {
      label: 'torch (unlit)',
      id: 'torch',
      hand: 'other',
      lit: false,
      expectedMount: 'explorer_tool_mount_left',
      doorWaypoints: [[0, 0, 0.35], [0, 0, -0.05], [0, 0, -0.45]],
      stowMode: 'ground',
      useCamera: {
        pos: [0.0, -1.9, -110.5],
        lookAt: [BURIAL_FIRE_TROUGHS.backChannel.centre[0], BURIAL_FIRE_TROUGHS.backChannel.centre[1], BURIAL_FIRE_TROUGHS.backChannel.centre[2]],
        target: [BURIAL_FIRE_TROUGHS.backChannel.centre[0], BURIAL_FIRE_TROUGHS.backChannel.centre[1], BURIAL_FIRE_TROUGHS.backChannel.centre[2]],
      },
    },
    {
      label: 'sun disc',
      id: 'disc',
      hand: 'main',
      expectedMount: 'explorer_tool_mount_right',
      doorWaypoints: [[4.95, -3.5, -39.5], [4.55, -3.5, -39.5], [4.15, -3.5, -39.5]],
      stowMode: 'belt',
      useCamera: {
        pos: [0.0, 1.6, 2.2],
        lookAt: [0.0, 1.35, 0.35],
        target: [0.0, 1.35, 0.35],
      },
    },
    {
      label: 'tomb key',
      id: 'key',
      hand: 'main',
      expectedMount: 'explorer_tool_mount_right',
      doorWaypoints: [[0, -3.5, -69.9], [0, -3.5, -70.6], [0, -3.5, -71.3]],
      stowMode: 'belt',
      useCamera: {
        pos: [0.0, -1.9, -108.4],
        lookAt: [BURIAL_SARCOPHAGUS.boxCentre[0], BURIAL_SARCOPHAGUS.boxCentre[1] + 0.3, BURIAL_SARCOPHAGUS.boxCentre[2]],
        target: [BURIAL_SARCOPHAGUS.boxCentre[0], BURIAL_SARCOPHAGUS.boxCentre[1] + 0.3, BURIAL_SARCOPHAGUS.boxCentre[2]],
      },
    },
  ];

  for (const tc of cases) {
    it(`${tc.label}: drawn in hand on desktop, >=1 visible non-stand-in mesh, stays drawn through doorway, not drawn in hand after set-down/stow`, () => {
      const sim = new WalkSimulation(showcaseConfig.seed, 60);
      const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
      try {
        const obj = scene.toolMeshes.get(tc.id)!;
        expect(obj).toBeDefined();
        markNonStandInHero(obj);

        pickUpTool(sim.state.tools, tc.id, tc.hand);
        if (tc.id === 'torch') sim.state.tools.inventory.torch.lit = Boolean(tc.lit);
        scene.syncTools(sim.state.tools);

        const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 100);
        // Check before, at, and after doorway
        for (const [wx, wy, wz] of tc.doorWaypoints) {
          sim.state.walker.x = wx;
          sim.state.walker.y = wy;
          sim.state.walker.z = wz;
          scene.syncTools(sim.state.tools);
          cam.position.set(wx, wy + 1.6, wz);
          cam.lookAt(wx, wy + 1.5, wz - 2);
          cam.updateMatrixWorld(true);

          const snap = captureDesktopDraw(scene, sim, cam, tc.id);
          expect(snap.handsRootVisible, `${tc.label} hands root hidden at [${wx},${wz}]`).toBe(true);
          expect(snap.objVisible, `${tc.label} obj hidden at [${wx},${wz}]`).toBe(true);
          expect(snap.objParentName, `${tc.label} wrong parent at [${wx},${wz}]`).toBe(tc.expectedMount);
          expect(snap.visMeshCount, `${tc.label} visMeshCount`).toBeGreaterThanOrEqual(1);
          expect(snap.hasStandIn, `${tc.label} standIn`).toBe(false);
        }

        // Restored cleanly after drawDesktopLive returns
        expect(scene.handsPair.root.visible).toBe(false);
        expect(obj.parent).toBe(scene.toolsGroup);

        // Function check (d): view coverage % and use target not hidden
        cam.position.set(...tc.useCamera.pos);
        cam.lookAt(...tc.useCamera.lookAt);
        cam.updateMatrixWorld(true);
        const useSnap = captureDesktopDraw(scene, sim, cam, tc.id, tc.useCamera.target);
        expect(useSnap.viewCoveragePct).toBeGreaterThan(0.1);
        expect(useSnap.viewCoveragePct).toBeLessThan(35);
        expect(useSnap.targetInView).toBe(true);
        expect(useSnap.targetOccludedByTool).toBe(false);

        // Set down or stow -> no longer drawn in hand on desktop
        if (tc.stowMode === 'holder') {
          placeTorchInHolder(sim.state.tools, 'holder_door_seal');
        } else if (tc.stowMode === 'ground') {
          dropTool(sim.state.tools, tc.id, [0, 0, -34]);
        } else {
          holsterTool(sim.state.tools, tc.id);
        }
        scene.syncTools(sim.state.tools);
        const afterSnap = captureDesktopDraw(scene, sim, cam, tc.id);
        expect(afterSnap.handsRootVisible).toBe(false);
        expect(afterSnap.objParentName).toBe(scene.toolsGroup.name);
        if (tc.stowMode === 'belt') {
          expect(afterSnap.objVisible).toBe(false);
        }
      } finally {
        scene.dispose();
      }
    });
  }

  it('draws both hands simultaneously on desktop when holding torch (other_hand) and prybar/disc/key/mask (main_hand)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed, 60);
    const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
    try {
      const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 100);
      cam.position.set(0, 1.6, 0);
      cam.lookAt(0, 1.5, -2);
      cam.updateMatrixWorld(true);

      for (const mainId of ['prybar', 'disc', 'key', 'mask'] as const) {
        pickUpTool(sim.state.tools, 'torch', 'other');
        sim.state.tools.inventory.torch.lit = true;
        pickUpTool(sim.state.tools, mainId, 'main');
        scene.syncTools(sim.state.tools);

        const fake = makeFakeDesktopEngine(scene, sim, cam, false);
        let bothVisible = false;
        let leftParent = '';
        let rightParent = '';
        fake.drawLive = () => {
          const t = scene.toolMeshes.get('torch')!;
          const m = scene.toolMeshes.get(mainId)!;
          bothVisible = scene.handsPair.root.visible && scene.handsPair.left.root.visible && scene.handsPair.right.root.visible && t.visible && m.visible;
          leftParent = t.parent?.name ?? '';
          rightParent = m.parent?.name ?? '';
          return { width: 320, height: 180, tier: 'rough', diagnostic: null, time: 0, samples: 1, sha256: '', drawCalls: 0, drawCallsASample: 0, trianglesASample: 0 };
        };
        Engine.prototype.drawDesktopLive.call(fake, false);
        expect(bothVisible, `both hands visible for torch+${mainId}`).toBe(true);
        expect(leftParent).toBe('explorer_tool_mount_left');
        expect(rightParent).toBe('explorer_tool_mount_right');
      }
    } finally {
      scene.dispose();
    }
  });

  it('does not alter headset rendering when presenting (inSession === true)', () => {
    const sim = new WalkSimulation(showcaseConfig.seed, 60);
    const scene = new BlockoutSceneCore(showcaseConfig.seed, 'rough', true);
    try {
      pickUpTool(sim.state.tools, 'torch', 'other');
      pickUpTool(sim.state.tools, 'disc', 'main');
      scene.syncTools(sim.state.tools);
      const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 100);
      const snap = captureDesktopDraw(scene, sim, cam, 'disc', undefined, true);
      expect(snap.handsRootVisible).toBe(false);
      expect(snap.objParentName).toBe(scene.toolsGroup.name);
    } finally {
      scene.dispose();
    }
  });
});
