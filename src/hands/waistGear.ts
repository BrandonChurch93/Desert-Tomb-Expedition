// Job 494uu Item 2 / Ruling 538ti: runtime waist-gear mounting and zero-lag transform sync
// for the explorer's leather belt loop (`hands.belt-with-a-loop-for-the-pry-bar`) and
// weathered khaki canvas satchel (`hands.canvas-satchel`).
// Visual-only (0 stand-ins, 0 B first-download growth, belt reach & pinch/squeeze untouched).

import * as THREE from 'three';
import * as liveStep from '../walk/live-step';
import { preloadMaskIfInBurialChamber } from './heroLoader';
import { loadBeltLoopAsset } from './holsterLoader';
import { loadCanvasSatchelAsset } from './satchelLoader';

/** Default waist height above floor on desktop and existing tests (matches `syncCarriedPositions` rides_at y = walker.y + 0.90). */
export const WAIST_HEIGHT_M = 0.90;

/** Hysteresis deadband (m) on target ride height so small standing/walking head bob does not move the drawn belt. */
export const WAIST_HEAD_DEADBAND_M = 0.02;

/** Settle threshold (m) once moving so the drawn belt finishes within 2 mm of the answering place. */
const WAIST_SETTLE_EPS_M = 0.002;

/** Exponential low-pass time constant (s) for smooth belt vertical follow outside the deadband. */
export const WAIST_STEADY_TAU_S = 0.22;

const FALLBACK_RIDE_HEAD_HEIGHT_M = 1.6;
const FALLBACK_RIDE_DROP_PER_HEAD_M = 0.75;
const FALLBACK_RIDE_HEIGHT_MIN_M = 0.3;

export function resolveWaistRideHeightM(headHeightM?: number): number {
  const fn = (liveStep as { rideHeightM?: (h?: number) => number }).rideHeightM;
  if (typeof fn === 'function') return fn(headHeightM);
  if (typeof headHeightM !== 'number' || !Number.isFinite(headHeightM) || headHeightM >= FALLBACK_RIDE_HEAD_HEIGHT_M) {
    return WAIST_HEIGHT_M;
  }
  return Math.max(
    FALLBACK_RIDE_HEIGHT_MIN_M,
    WAIST_HEIGHT_M - (FALLBACK_RIDE_HEAD_HEIGHT_M - headHeightM) * FALLBACK_RIDE_DROP_PER_HEAD_M,
  );
}

function stepSteadyWaistHeightM(
  waistGearGroup: THREE.Group,
  targetHeightM: number,
  dtSeconds?: number,
): number {
  const prev = waistGearGroup.userData.steadyWaistHeightM;
  if (typeof prev !== 'number' || !Number.isFinite(prev)) {
    waistGearGroup.userData.steadyWaistHeightM = targetHeightM;
    waistGearGroup.userData.steadyWaistMoving = false;
    return targetHeightM;
  }
  const diff = targetHeightM - prev;
  const absDiff = Math.abs(diff);
  const moving = waistGearGroup.userData.steadyWaistMoving === true;
  if (!moving && absDiff <= WAIST_HEAD_DEADBAND_M) {
    return prev;
  }
  if (absDiff <= WAIST_SETTLE_EPS_M) {
    waistGearGroup.userData.steadyWaistHeightM = targetHeightM;
    waistGearGroup.userData.steadyWaistMoving = false;
    return targetHeightM;
  }
  waistGearGroup.userData.steadyWaistMoving = true;
  const dt = typeof dtSeconds === 'number' && Number.isFinite(dtSeconds) && dtSeconds > 0
    ? Math.min(dtSeconds, 0.25)
    : 1 / 60;
  const alpha = 1 - Math.exp(-dt / WAIST_STEADY_TAU_S);
  const next = prev + diff * alpha;
  waistGearGroup.userData.steadyWaistHeightM = next;
  return next;
}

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
 * - In XR (`handsRoot.visible`): copies `handsRoot` position (+ steadied `rideHeightM(headHeightM)`) and yaw.
 * - On desktop / walk state: sets exact walker position (+ WAIST_HEIGHT_M = 0.90 m) and yaw when provided.
 */
export function syncWaistGearTransform(
  waistGearGroup: THREE.Group,
  handsRoot: THREE.Object3D,
  walkerPose: WaistWalkerPose | null,
  headHeightM?: number,
  dtSeconds?: number,
): void {
  if (walkerPose) {
    preloadMaskIfInBurialChamber(walkerPose.z);
  }
  if (handsRoot.visible) {
    let rideM = WAIST_HEIGHT_M;
    if (typeof headHeightM === 'number' && Number.isFinite(headHeightM)) {
      rideM = stepSteadyWaistHeightM(waistGearGroup, resolveWaistRideHeightM(headHeightM), dtSeconds);
    } else if (
      typeof waistGearGroup.userData.steadyWaistHeightM === 'number' &&
      Number.isFinite(waistGearGroup.userData.steadyWaistHeightM)
    ) {
      rideM = waistGearGroup.userData.steadyWaistHeightM;
    }
    waistGearGroup.position.set(
      handsRoot.position.x,
      handsRoot.position.y + rideM,
      handsRoot.position.z,
    );
    waistGearGroup.rotation.set(0, handsRoot.rotation.y, 0);
    preloadMaskIfInBurialChamber(handsRoot.position.z);
    return;
  }
  waistGearGroup.userData.steadyWaistHeightM = undefined;
  waistGearGroup.userData.steadyWaistLastFrame = undefined;
  waistGearGroup.userData.steadyWaistMoving = undefined;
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

  const syncWaistOnRender = (
    renderer: THREE.WebGLRenderer,
    _scene: THREE.Scene,
    camera: THREE.Camera,
  ): void => {
    if (!handsRoot.visible) {
      if (camera.rotation.order === 'YXZ') {
        waistGearGroup.rotation.set(0, camera.rotation.y, 0);
        waistGearGroup.updateMatrixWorld(true);
      }
      return;
    }
    if (!renderer?.xr?.isPresenting) return;
    const headWorldY = camera.matrixWorld?.elements?.[13];
    if (typeof headWorldY !== 'number' || !Number.isFinite(headWorldY)) return;
    const trackedHeadHeightM = headWorldY - handsRoot.position.y;
    const frameId = renderer.info?.render?.frame;
    const lastFrame = waistGearGroup.userData.steadyWaistLastFrame;
    let rideM: number;
    if (typeof frameId === 'number' && frameId === lastFrame) {
      rideM =
        typeof waistGearGroup.userData.steadyWaistHeightM === 'number'
          ? waistGearGroup.userData.steadyWaistHeightM
          : resolveWaistRideHeightM(trackedHeadHeightM);
    } else {
      if (typeof frameId === 'number') waistGearGroup.userData.steadyWaistLastFrame = frameId;
      rideM = stepSteadyWaistHeightM(waistGearGroup, resolveWaistRideHeightM(trackedHeadHeightM), 1 / 60);
    }
    waistGearGroup.position.set(
      handsRoot.position.x,
      handsRoot.position.y + rideM,
      handsRoot.position.z,
    );
    waistGearGroup.updateMatrixWorld(true);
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
        obj.onBeforeRender = syncWaistOnRender;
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
