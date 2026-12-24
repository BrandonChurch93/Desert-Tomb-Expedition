// Job 494uu Item 2 / Ruling 538ti: runtime waist-gear mounting and zero-lag transform sync
// for the explorer's leather belt loop (`hands.belt-with-a-loop-for-the-pry-bar`) and
// weathered khaki canvas satchel (`hands.canvas-satchel`).
// Visual-only (0 stand-ins, 0 B first-download growth, belt reach & pinch/squeeze untouched).

import * as THREE from 'three';
import { preloadMaskIfInBurialChamber } from './heroLoader';
import { loadBeltLoopAsset } from './holsterLoader';
import { loadCanvasSatchelAsset } from './satchelLoader';

/** Waist height above floor (matches `syncCarriedPositions` rides_at y = walker.y + 0.90). */
export const WAIST_HEIGHT_M = 0.90;

/**
 * Local placement of `belt_loop.glb` (`belt_prybar_loop`, bounds y [-0.074..+0.0285]) on the waist group:
 * encircles the waist cleanly at y = 0.826..0.929 m (>= 0.22 m below 1.15 m crouch eye, >= 0.72 m below 1.65 m standing eye),
 * with the pry-bar loop at +X (+0.24 m right hip) clear of belt tools.
 */
export const BELT_LOOP_OFFSET = {
  position: [0, 0, 0] as readonly [number, number, number],
  rotationY: 0,
} as const;

/**
 * Local placement of `canvas_satchel.glb` (`canvas_satchel`, bounds y [-0.115..+0.250]) on the waist group:
 * hangs on the left hip at x = -0.22 m, y = 0.625..0.990 m (>= 0.16 m below 1.15 m crouch eye,
 * >= 0.66 m below 1.65 m standing eye, and >= 0.16 m radially clear of the down-look eye axis).
 */
export const CANVAS_SATCHEL_OFFSET = {
  position: [-0.22, -0.16, 0] as readonly [number, number, number],
  rotationY: Math.PI / 2,
} as const;

export interface WaistWalkerPose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw?: number;
}

/**
 * Zero-lag waist transform sync across desktop, controllers, tracked hands, setbacks, and restarts.
 * - In XR (`handsRoot.visible`): copies exact `handsRoot` position (+ WAIST_HEIGHT_M) and yaw.
 * - On desktop / walk state: sets exact walker position (+ WAIST_HEIGHT_M) and yaw when provided.
 */
export function syncWaistGearTransform(
  waistGearGroup: THREE.Group,
  handsRoot: THREE.Object3D,
  walkerPose: WaistWalkerPose | null,
): void {
  if (walkerPose) {
    preloadMaskIfInBurialChamber(walkerPose.z);
  }
  if (handsRoot.visible) {
    waistGearGroup.position.set(
      handsRoot.position.x,
      handsRoot.position.y + WAIST_HEIGHT_M,
      handsRoot.position.z,
    );
    waistGearGroup.rotation.set(0, handsRoot.rotation.y, 0);
    preloadMaskIfInBurialChamber(handsRoot.position.z);
    return;
  }
  if (!walkerPose) return;
  waistGearGroup.position.set(walkerPose.x, walkerPose.y + WAIST_HEIGHT_M, walkerPose.z);
  if (typeof walkerPose.yaw === 'number' && Number.isFinite(walkerPose.yaw)) {
    waistGearGroup.rotation.set(0, walkerPose.yaw, 0);
  }
}

/**
 * Lazily loads `belt_loop` and `canvas_satchel` in the browser (never in Node/Vitest, never before
 * `firstCampReady`), mounting both made GLB roots directly onto `waistGearGroup` with 0 stand-ins.
 * Ruling 538uh: when `prepareObject` is supplied, keeps each root hidden while its shading program
 * is built and its maps are uploaded in small slices out of sight, revealing it only once warmed.
 */
export async function mountWaistGearInBrowser(
  waistGearGroup: THREE.Group,
  handsRoot: THREE.Object3D,
  isDisposed: () => boolean,
  prepareObject?: (obj: THREE.Object3D) => Promise<void>,
): Promise<{ dispose(): void } | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  if (waistGearGroup.userData.waistGearLoadStarted) return null;
  waistGearGroup.userData.waistGearLoadStarted = true;

  const [beltRes, satchelRes] = await Promise.allSettled([
    loadBeltLoopAsset(),
    loadCanvasSatchelAsset(),
  ]);

  const disposables: Array<{ dispose(): void }> = [];
  if (isDisposed()) {
    if (beltRes.status === 'fulfilled') beltRes.value.dispose();
    if (satchelRes.status === 'fulfilled') satchelRes.value.dispose();
    return null;
  }

  const syncDesktopYawOnRender = (
    _renderer: THREE.WebGLRenderer,
    _scene: THREE.Scene,
    camera: THREE.Camera,
  ): void => {
    if (!handsRoot.visible && camera.rotation.order === 'YXZ') {
      waistGearGroup.rotation.set(0, camera.rotation.y, 0);
      waistGearGroup.updateMatrixWorld(true);
    }
  };

  const attachRoot = (
    root: THREE.Object3D,
    partId: string,
    offset: { readonly position: readonly [number, number, number]; readonly rotationY: number },
  ): THREE.Object3D => {
    root.position.set(offset.position[0], offset.position[1], offset.position[2]);
    root.rotation.set(0, offset.rotationY, 0);
    if (prepareObject) {
      root.visible = false;
    }
    root.userData = {
      ...root.userData,
      unit: 'hands',
      areaId: '1',
      partId,
      standin: false,
      isStandIn: false,
    };
    root.traverse((obj) => {
      obj.userData = {
        ...obj.userData,
        unit: 'hands',
        partId,
        standin: false,
        isStandIn: false,
      };
      if ((obj as THREE.Mesh).isMesh) {
        obj.onBeforeRender = syncDesktopYawOnRender;
      }
    });
    waistGearGroup.add(root);
    return root;
  };

  const mountedRoots: THREE.Object3D[] = [];
  if (beltRes.status === 'fulfilled') {
    mountedRoots.push(attachRoot(beltRes.value.root, beltRes.value.partId, BELT_LOOP_OFFSET));
    disposables.push(beltRes.value);
  }
  if (satchelRes.status === 'fulfilled') {
    mountedRoots.push(attachRoot(satchelRes.value.root, satchelRes.value.partId, CANVAS_SATCHEL_OFFSET));
    disposables.push(satchelRes.value);
  }

  if (prepareObject) {
    for (const mounted of mountedRoots) {
      if (isDisposed()) break;
      await prepareObject(mounted);
      if (!isDisposed()) {
        mounted.visible = true;
      }
    }
  }

  if (disposables.length === 0) return null;
  return {
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
