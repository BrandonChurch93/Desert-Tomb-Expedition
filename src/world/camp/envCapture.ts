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
  /** the tools' own things: their meshes are lent the capture, each for its own draw only, while they are inside the camp's bounds (plus the margin) */
  toolNames: ['tool_torch', 'tool_prybar', 'tool_disc'] as const,
  toolMinMetalness: 0.5,
  /** the camp's own metals (cans, lamp brass) */
  campMinMetalness: 0.2,
  marginM: 1.5,
  /** frames between two looks for metals; frames at least between two captures */
  /**
   * Round 7: a low-detail set. Only these large things are drawn into the capture (sky behind them); every other mesh
   * of the scene is left out of it. What the metals mirror is the sky, the cliffs, the sand and the tent.
   */
  captureNames: ['camp_sand_ground', 'camp_look_dunes', 'camp_look_cliff_masses', 'camp_red_rock_cliffs', 'camp_tent_canvas'] as const,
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
  // round 8: the hook carries a normal. The clay view draws every thing with one shared material, and this hook is drawn
  // first; three.js turns flat shading on for a lit material whose geometry has no normal, so without this line the whole
  // clay was shaded by each triangle's own face (the cliffs' lattice drew as squares of flat tone, a plaid).
  hookGeom.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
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
  // The tools' materials are shared with things outside the camp (the iron of the torch holders at the tomb's front):
  // they are not changed. Each tool's mesh is lent the capture for its own draw only, and gives it back after it.
  interface Worn {
    before: THREE.Mesh['onBeforeRender'];
    after: THREE.Mesh['onAfterRender'];
  }
  const worn = new Map<THREE.Mesh, Worn>();
  const lent = new Map<THREE.Material, Kept>();
  const wear = (mesh: THREE.Mesh): void => {
    if (worn.has(mesh)) return;
    const before = mesh.onBeforeRender;
    const after = mesh.onAfterRender;
    mesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group): void {
      before.call(this, renderer, scene, camera, geometry, material, group);
      if (!envTarget || capturing || disposed || scene.overrideMaterial) return;
      if (!(material instanceof THREE.MeshStandardMaterial) || material.metalness < M.toolMinMetalness) return;
      if (material.envMap || lent.has(material)) return;
      lent.set(material, { envMap: material.envMap, envMapIntensity: material.envMapIntensity });
      material.envMap = envTarget.texture;
      material.envMapIntensity = M.intensity;
    };
    mesh.onAfterRender = function (renderer, scene, camera, geometry, material, group): void {
      const kept = lent.get(material);
      if (kept && material instanceof THREE.MeshStandardMaterial) {
        material.envMap = kept.envMap;
        material.envMapIntensity = kept.envMapIntensity;
        lent.delete(material);
      }
      after.call(this, renderer, scene, camera, geometry, material, group);
    };
    worn.set(mesh, { before, after });
  };
  const doff = (mesh: THREE.Mesh): void => {
    const w = worn.get(mesh);
    if (!w) return;
    mesh.onBeforeRender = w.before;
    mesh.onAfterRender = w.after;
    worn.delete(mesh);
  };
  const metalMeshesOf = (root: THREE.Object3D, minMetalness: number, into: Set<THREE.Mesh>): void => {
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      if (list.some((m) => m instanceof THREE.MeshStandardMaterial && m.metalness >= minMetalness)) into.add(obj);
    });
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
    const meshesNow = new Set<THREE.Mesh>();
    for (const tool of tools(scene)) {
      if (inCamp(tool)) metalMeshesOf(tool, M.toolMinMetalness, meshesNow);
    }
    for (const mesh of [...worn.keys()]) {
      if (!meshesNow.has(mesh)) doff(mesh);
    }
    for (const mesh of meshesNow) wear(mesh);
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
    // the low-detail set: whatever draws and is not on the list is left out of the capture
    const keep = new Set<string>(M.captureNames);
    // round 9: the cliff masses are drawn into the capture without their scree and small stones (a capture needs none)
    const massGeom = (scene.getObjectByName('camp_look_cliff_masses') as THREE.Mesh | undefined)?.geometry;
    const massCut = massGeom?.userData.campCaptureVertexCount as number | undefined;
    const massRange = massGeom ? { start: massGeom.drawRange.start, count: massGeom.drawRange.count } : null;
    if (massGeom && massCut) massGeom.setDrawRange(0, massCut);
    const left: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      const o = obj as THREE.Object3D & { isMesh?: boolean; isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
      if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible && !keep.has(o.name)) {
        o.visible = false;
        left.push(o);
      }
    });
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
    if (massGeom && massRange) massGeom.setDrawRange(massRange.start, massRange.count);
    for (const o of left) o.visible = true;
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
    getStats: () => ({ captures, registered: registered.size + worn.size }),
    dispose: () => {
      disposed = true;
      for (const mat of [...registered.keys()]) letGo(mat);
      for (const mesh of [...worn.keys()]) doff(mesh);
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
