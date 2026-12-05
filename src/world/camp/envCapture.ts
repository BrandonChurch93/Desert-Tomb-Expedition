import * as THREE from 'three';

import { CAMP_BOUNDS, CAMP_OPEN_CRATE } from './spec';

/**
 * Camp look round 6 (staging in code): the camp's own sky capture, as the hall has one
 * (`createGalleryEnvCapture` in `src/world/gallery/lighting.ts`): a cube picture of the camp taken over the open
 * crate (sky, cliffs, sand, tent), made into a mirror map, and given to the metals that lie or are held in the camp.
 * Before, the metals had nothing to mirror and read black (the torch's head, the disc).
 *
 * The engine is not changed for it: a hook mesh in the camp's group (it writes neither colour nor depth) takes the
 * capture from its `onBeforeRender`, as three's own mirror objects do. The same in stills and in the walk.
 */
export const CAMP_MIRROR = {
  /** where the capture is taken: over the open crate, a little above its rim */
  at: [CAMP_OPEN_CRATE.centre[0], CAMP_OPEN_CRATE.centre[1] + 0.5, CAMP_OPEN_CRATE.centre[2]] as const,
  sizePx: 128,
  nearM: 0.35,
  farM: 400,
  /** how strongly a registered metal mirrors the capture */
  intensity: 1.0,
  /** the tools' own things: registered while they are inside the camp's bounds (plus the margin), let go when they leave */
  toolNames: ['tool_torch', 'tool_prybar', 'tool_disc'] as const,
  toolMinMetalness: 0.5,
  /** the camp's own metals (cans, lamp brass) */
  campMinMetalness: 0.2,
  marginM: 1.5,
  /** frames between two looks for metals; frames at least between two captures */
  syncEveryFrames: 20,
  captureEveryFrames: 20,
} as const;

export interface CampEnvCapture {
  /** stands in the camp's group; draws nothing */
  readonly hook: THREE.Mesh;
  /** a change of light, sky or look: the capture is taken again at the next frame drawn */
  readonly markDirty: () => void;
  readonly getStats: () => { captures: number; registered: number };
  readonly dispose: () => void;
}

interface Kept {
  envMap: THREE.Texture | null;
  envMapIntensity: number;
}

export function createCampEnvCapture(lightKey: () => string): CampEnvCapture {
  const M = CAMP_MIRROR;
  const cubeTarget = new THREE.WebGLCubeRenderTarget(M.sizePx, { type: THREE.HalfFloatType });
  cubeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const cubeCamera = new THREE.CubeCamera(M.nearM, M.farM, cubeTarget);
  cubeCamera.position.set(M.at[0], M.at[1], M.at[2]);

  const hookGeom = new THREE.BufferGeometry();
  hookGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const hookMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, fog: false });
  hookMat.name = 'camp_look_env_capture_hook';
  const hook = new THREE.Mesh(hookGeom, hookMat);
  hook.name = 'camp_look_env_capture_hook';
  hook.frustumCulled = false;
  hook.castShadow = false;
  hook.receiveShadow = false;
  hook.renderOrder = -1000;

  const registered = new Map<THREE.MeshStandardMaterial, Kept>();
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTarget: THREE.WebGLRenderTarget | null = null;
  let capturing = false;
  let dirty = true;
  let lastKey = '';
  let frame = 0;
  let lastCaptureFrame = -1e9;
  let captures = 0;
  let disposed = false;
  const worldPos = new THREE.Vector3();

  const apply = (mat: THREE.MeshStandardMaterial): void => {
    if (!envTarget) return;
    if (mat.envMap !== envTarget.texture || mat.envMapIntensity !== M.intensity) {
      mat.envMap = envTarget.texture;
      mat.envMapIntensity = M.intensity;
      mat.needsUpdate = true;
    }
  };
  const register = (mat: THREE.MeshStandardMaterial): void => {
    if (!registered.has(mat)) {
      // a metal that already mirrors something of its own (the hall's capture) is left alone
      if (mat.envMap && mat.envMap !== envTarget?.texture) return;
      registered.set(mat, { envMap: mat.envMap, envMapIntensity: mat.envMapIntensity });
    }
    apply(mat);
  };
  const letGo = (mat: THREE.MeshStandardMaterial): void => {
    const kept = registered.get(mat);
    if (!kept) return;
    registered.delete(mat);
    mat.envMap = kept.envMap;
    mat.envMapIntensity = kept.envMapIntensity;
    mat.needsUpdate = true;
  };
  const metalsOf = (root: THREE.Object3D, minMetalness: number, into: Set<THREE.MeshStandardMaterial>): void => {
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of list) {
        if (m instanceof THREE.MeshStandardMaterial && m.metalness >= minMetalness) into.add(m);
      }
    });
  };
  const inCamp = (obj: THREE.Object3D): boolean => {
    obj.getWorldPosition(worldPos);
    return (
      worldPos.x > CAMP_BOUNDS.min[0] - M.marginM &&
      worldPos.x < CAMP_BOUNDS.max[0] + M.marginM &&
      worldPos.z > CAMP_BOUNDS.min[2] - M.marginM &&
      worldPos.z < CAMP_BOUNDS.max[2] + M.marginM
    );
  };
  const tools = (scene: THREE.Scene): THREE.Object3D[] => {
    const list: THREE.Object3D[] = [];
    for (const name of M.toolNames) {
      const obj = scene.getObjectByName(name);
      if (obj) list.push(obj);
    }
    return list;
  };

  /** Which metals mirror the camp now: the camp's own, and the tools while they are in the camp. */
  const sync = (scene: THREE.Scene): void => {
    const now = new Set<THREE.MeshStandardMaterial>();
    if (hook.parent) metalsOf(hook.parent, M.campMinMetalness, now);
    for (const tool of tools(scene)) {
      if (inCamp(tool)) metalsOf(tool, M.toolMinMetalness, now);
    }
    for (const mat of [...registered.keys()]) {
      if (!now.has(mat)) letGo(mat);
    }
    for (const mat of now) register(mat);
  };

  const capture = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void => {
    capturing = true;
    const prevTarget = renderer.getRenderTarget();
    const prevXr = renderer.xr.enabled;
    const prevShadow = renderer.shadowMap.autoUpdate;
    renderer.xr.enabled = false;
    renderer.shadowMap.autoUpdate = false;
    // the tools do not mirror themselves
    const hidden = tools(scene).filter((t) => t.visible);
    for (const t of hidden) t.visible = false;
    hook.visible = false;
    try {
      pmrem = pmrem ?? new THREE.PMREMGenerator(renderer);
      cubeCamera.update(renderer, scene);
      const next = pmrem.fromCubemap(cubeTarget.texture);
      const old = envTarget;
      envTarget = next;
      for (const mat of registered.keys()) apply(mat);
      old?.dispose();
      captures += 1;
    } catch (err) {
      console.warn('[camp.look] sky capture failed:', err);
    }
    hook.visible = true;
    for (const t of hidden) t.visible = true;
    renderer.xr.enabled = prevXr;
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.setRenderTarget(prevTarget);
    const viewport = (camera as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 }).viewport;
    if (viewport !== undefined) renderer.state.viewport(viewport);
    capturing = false;
  };

  hook.onBeforeRender = (renderer, scene, camera): void => {
    if (capturing || disposed) return;
    // grey clay draws every thing with one material: nothing mirrors
    if (scene.overrideMaterial) return;
    frame += 1;
    const key = `${lightKey()}|${scene.background instanceof THREE.Color ? scene.background.getHexString() : ''}`;
    if (key !== lastKey) {
      lastKey = key;
      dirty = true;
    }
    if (dirty && frame - lastCaptureFrame >= M.captureEveryFrames) {
      dirty = false;
      lastCaptureFrame = frame;
      sync(scene);
      capture(renderer, scene, camera);
      sync(scene);
    } else if (frame % M.syncEveryFrames === 0) {
      sync(scene);
    }
  };

  return {
    hook,
    markDirty: () => {
      dirty = true;
    },
    getStats: () => ({ captures, registered: registered.size }),
    dispose: () => {
      disposed = true;
      for (const mat of [...registered.keys()]) letGo(mat);
      envTarget?.dispose();
      envTarget = null;
      pmrem?.dispose();
      pmrem = null;
      cubeTarget.dispose();
      hookGeom.dispose();
      hookMat.dispose();
    },
  };
}
