import * as THREE from 'three';

/**
 * Ruling 529d Part A — Incremental `compileAsync` shader warmup for rooms behind a closed door.
 *
 * When the walker is in the Hall of Pillars (`areaId === '4'`) with the far door still shut
 * (`pillarsFarDoorOpenProgress <= 0`), Key Room (`6`), Gallery (`7`), and Burial Chamber (`8`)
 * are culled behind the door via `node.layers.mask = 0` (`src/scene/roomCulling.ts`). Without
 * pre-warming, opening the far door at `f0296` unhides those rooms on a single frame and
 * triggers ~50 synchronous WebGL program links in one stall.
 *
 * This helper queues one representative visible mesh per unique material/variant under those
 * behind-the-door areas and calls `renderer.compileAsync(mesh, camera, scene)` in small
 * per-frame slices (default 2 meshes/frame), temporarily matching only that mesh's layer mask
 * to `camera.layers.mask` for the synchronous compile call and restoring it immediately in
 * `finally` — never modifying any object's `.visible` or any light.
 */

export const PILLARS_FAR_DOOR_WARMUP_AREAS: readonly string[] = ['5', '6', '7', '8'];
export const PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES: readonly string[] = ['pillars_mirror_beams'];
export const PILLARS_BRIDGE_K14_WARMUP_AREAS: readonly string[] = ['4', '4a', '5', '6', '7', '8'];
export const GALLERY_ENV_WARMUP_AREAS: readonly string[] = ['7'];
export const BURIAL_K14_WARMUP_AREAS: readonly string[] = ['8'];
export const DEFAULT_WARMUP_BATCH_SIZE = 4;

const NON_FAR_DOOR_AREAS = new Set(['1', '2', '3', '4', '4a']);

export interface RoomWarmupStepResult {
  compiledThisFrame: number;
  remaining: number;
  done: boolean;
}

/**
 * Computes a cheap signature of effectively visible lights in `scene` so the warmup queue
 * only warms against the active light count and resets if the light count changes.
 */
export function visibleLightSignature(scene: THREE.Scene, camera?: THREE.Camera): string {
  let point = 0;
  let dir = 0;
  let spot = 0;
  let hemi = 0;
  let amb = 0;
  let shadow = 0;
  const camMask = camera ? camera.layers.mask : 0;
  scene.traverseVisible((obj) => {
    const l = obj as THREE.Light;
    if (!l.isLight) return;
    if (camera && (l.layers.mask & camMask) === 0) return;
    if ((l as THREE.PointLight).isPointLight) point += 1;
    else if ((l as THREE.DirectionalLight).isDirectionalLight) dir += 1;
    else if ((l as THREE.SpotLight).isSpotLight) spot += 1;
    else if ((l as THREE.HemisphereLight).isHemisphereLight) hemi += 1;
    else if ((l as THREE.AmbientLight).isAmbientLight) amb += 1;
    if (l.castShadow) shadow += 1;
  });
  return `p${point}d${dir}s${spot}h${hemi}a${amb}sh${shadow}`;
}

/**
 * Collects one representative visible mesh per unique `(material.uuid, isInstanced, isSkinned, receiveShadow)`
 * whose own or inherited `userData.areaId` is in `areaIds`. Skips hidden subtrees and collider helpers,
 * except for explicitly named hidden meshes in `hiddenNames` (e.g. `pillars_mirror_beams` which stays
 * hidden until the exact frame the Pillars far door opens).
 */
export function collectWarmupMeshesForAreas(
  worldRoot: THREE.Object3D,
  areaIds: readonly string[],
  hiddenNames: readonly string[] = [],
  envMapOnly = false,
): THREE.Object3D[] {
  const targetSet = new Set(areaIds);
  const hiddenNameSet = hiddenNames.length > 0 ? new Set(hiddenNames) : null;
  const seenKeys = new Set<string>();
  const out: THREE.Object3D[] = [];

  const visit = (obj: THREE.Object3D, inheritedAreaId: string | undefined, insideHidden: boolean): void => {
    if (obj.userData?.colliderHelper === true) return;
    const nowHidden = insideHidden || !obj.visible;
    const matchesHiddenName = hiddenNameSet !== null && hiddenNameSet.has(obj.name);
    if (nowHidden && hiddenNameSet === null) return;

    const ownArea = typeof obj.userData?.areaId === 'string' ? obj.userData.areaId : undefined;
    const effectiveArea = ownArea ?? inheritedAreaId;

    const matchesTargetArea =
      matchesHiddenName ||
      (!nowHidden &&
        ((effectiveArea !== undefined && targetSet.has(effectiveArea)) ||
          (obj.layers.mask === 0 && (effectiveArea === undefined || !NON_FAR_DOOR_AREAS.has(effectiveArea)))));

    if (matchesTargetArea) {
      const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
      if (meshLike.isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Sprite).isSprite) {
        const mats = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
        let hasNewKey = false;
        for (const m of mats) {
          if (!m) continue;
          if (envMapOnly && !(m as THREE.MeshStandardMaterial).envMap) continue;
          const key = `${m.uuid}:${meshLike.isInstancedMesh ? 1 : 0}:${meshLike.isSkinnedMesh ? 1 : 0}:${obj.receiveShadow ? 1 : 0}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            hasNewKey = true;
          }
        }
        if (hasNewKey) {
          out.push(obj);
        }
      }
    }

    for (const child of obj.children) {
      visit(child, effectiveArea, nowHidden);
    }
  };

  visit(worldRoot, undefined, false);
  return out;
}

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'bumpMap',
  'alphaMap',
  'lightMap',
] as const;

const initializedTextures = new WeakSet<THREE.Texture>();
const WARMUP_LAYER_BIT = 1 << 30;
const NOOP_RENDER_HOOK = (): void => {};

let sharedWarmupTarget: THREE.WebGLRenderTarget | null = null;
let sharedWarmupCamera: THREE.PerspectiveCamera | null = null;

function getWarmupTarget(): THREE.WebGLRenderTarget {
  if (!sharedWarmupTarget) {
    sharedWarmupTarget = new THREE.WebGLRenderTarget(4, 4, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      samples: 0,
      stencilBuffer: false,
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      depthBuffer: true,
    });
  }
  return sharedWarmupTarget;
}

function getWarmupCamera(): THREE.PerspectiveCamera {
  if (!sharedWarmupCamera) {
    sharedWarmupCamera = new THREE.PerspectiveCamera();
    sharedWarmupCamera.matrixAutoUpdate = false;
  }
  return sharedWarmupCamera;
}

export type WarmupRendererLike = Pick<THREE.WebGLRenderer, 'compile' | 'compileAsync'> & {
  info?: { programs?: readonly unknown[] | null };
  initTexture?: (texture: THREE.Texture) => void;
  render?: (scene: THREE.Object3D, camera: THREE.Camera) => void;
  getRenderTarget?: () => THREE.WebGLRenderTarget | null;
  setRenderTarget?: (target: THREE.WebGLRenderTarget | null) => void;
  shadowMap?: { autoUpdate: boolean };
  xr?: { enabled: boolean };
};

function meshVariantKey(obj: THREE.Object3D): string {
  const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
  const matField = meshLike.material;
  const mats = Array.isArray(matField) ? matField : matField ? [matField] : [];
  const flags = `${meshLike.isInstancedMesh ? 1 : 0}:${meshLike.isSkinnedMesh ? 1 : 0}:${obj.receiveShadow ? 1 : 0}`;
  return mats.map((m) => (m ? `${m.uuid}:${flags}` : '')).join('|');
}

function objectMaterialStateKey(obj: THREE.Object3D): string {
  const matField = (obj as THREE.Mesh).material;
  const mats = Array.isArray(matField) ? matField : matField ? [matField] : [];
  let key = '';
  for (const mat of mats) {
    if (!mat) continue;
    key += `${mat.uuid}@${mat.version}`;
    const rec = mat as unknown as Record<string, unknown>;
    for (const slot of TEXTURE_SLOTS) {
      const tex = rec[slot];
      if (tex && (tex as THREE.Texture).isTexture) {
        const t = tex as THREE.Texture;
        const hasImg = t.image ? 1 : 0;
        const init = initializedTextures.has(t) ? 1 : 0;
        key += `,${slot}:${t.uuid}:${hasImg}${init}`;
      }
    }
    key += ';';
  }
  return key;
}

/** Uploads any ready (`t.image`) textures on `obj`'s materials that have not yet been initialized. */
export function initializeObjectTextures(renderer: WarmupRendererLike, obj: THREE.Object3D): number {
  if (typeof renderer.initTexture !== 'function') return 0;
  let count = 0;
  const matField = (obj as THREE.Mesh).material;
  const mats = Array.isArray(matField) ? matField : matField ? [matField] : [];
  for (const mat of mats) {
    if (!mat) continue;
    const rec = mat as unknown as Record<string, unknown>;
    for (const slot of TEXTURE_SLOTS) {
      const tex = rec[slot];
      if (tex && (tex as THREE.Texture).isTexture && !initializedTextures.has(tex as THREE.Texture)) {
        const t = tex as THREE.Texture;
        if (t.image) {
          initializedTextures.add(t);
          renderer.initTexture(t);
          count += 1;
        }
      }
    }
  }
  return count;
}

/**
 * Triggers full backend graphics-pipeline JIT (e.g. SwiftShader LLVM PSO compilation)
 * and VBO/IBO upload for `objs` by issuing one tiny 4x4 HalfFloatType offscreen draw
 * using the exact active light set. Restores every layer mask, frustumCulled, and
 * (when `allowHiddenAncestors` is true) temporary `.visible` override in `finally`.
 */
export function runWarmupJitDraw(
  renderer: WarmupRendererLike,
  scene: THREE.Scene,
  camera: THREE.Camera,
  objs: readonly THREE.Object3D[],
  allowHiddenAncestors = false,
  warmupTarget?: THREE.WebGLRenderTarget | null,
): void {
  if (
    objs.length === 0 ||
    typeof renderer.render !== 'function' ||
    typeof renderer.getRenderTarget !== 'function' ||
    typeof renderer.setRenderTarget !== 'function'
  ) {
    return;
  }

  const useMainTarget = Boolean(warmupTarget);
  const prevCamMask = camera.layers.mask;
  let drawCam: THREE.Camera;
  if (useMainTarget) {
    drawCam = camera;
  } else {
    const warmupCam = getWarmupCamera();
    warmupCam.matrixWorld.copy(camera.matrixWorld);
    warmupCam.matrixWorldInverse.copy(camera.matrixWorldInverse);
    warmupCam.projectionMatrix.copy(camera.projectionMatrix);
    warmupCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    warmupCam.layers.mask = WARMUP_LAYER_BIT;
    drawCam = warmupCam;
  }

  const savedObjs: Array<{ obj: THREE.Object3D; mask: number; frustumCulled: boolean }> = [];
  const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
  const seenVis = new Set<THREE.Object3D>();
  for (const obj of objs) {
    savedObjs.push({ obj, mask: obj.layers.mask, frustumCulled: obj.frustumCulled });
    obj.layers.mask |= WARMUP_LAYER_BIT;
    obj.frustumCulled = false;
    if (allowHiddenAncestors) {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible && !seenVis.has(cur)) {
          seenVis.add(cur);
          savedVis.push({ obj: cur, visible: cur.visible });
          cur.visible = true;
        }
        cur = cur.parent;
      }
    }
  }
  const savedLights: Array<{ light: THREE.Light; mask: number }> = [];
  const camMask = camera.layers.mask;
  scene.traverseVisible((o) => {
    if ((o as THREE.Light).isLight && (o.layers.mask & camMask) !== 0) {
      savedLights.push({ light: o as THREE.Light, mask: o.layers.mask });
      o.layers.mask |= WARMUP_LAYER_BIT;
    }
  });

  const prevTarget = renderer.getRenderTarget();
  const prevShadow = renderer.shadowMap ? renderer.shadowMap.autoUpdate : true;
  const prevXr = renderer.xr ? renderer.xr.enabled : false;
  const prevSkipEnv = scene.userData.skipEnvCapture;
  const prevOnBefore = scene.onBeforeRender;
  const prevOnAfter = scene.onAfterRender;
  try {
    if (useMainTarget) camera.layers.mask = WARMUP_LAYER_BIT;
    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;
    if (renderer.xr) renderer.xr.enabled = false;
    scene.userData.skipEnvCapture = true;
    scene.onBeforeRender = NOOP_RENDER_HOOK;
    scene.onAfterRender = NOOP_RENDER_HOOK;
    renderer.setRenderTarget(useMainTarget ? warmupTarget! : getWarmupTarget());
    renderer.render(scene, drawCam);
  } catch {
    // Ignore transient offscreen warmup errors.
  } finally {
    if (useMainTarget) camera.layers.mask = prevCamMask;
    scene.onBeforeRender = prevOnBefore;
    scene.onAfterRender = prevOnAfter;
    scene.userData.skipEnvCapture = prevSkipEnv;
    renderer.setRenderTarget(prevTarget);
    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = prevShadow;
    if (renderer.xr) renderer.xr.enabled = prevXr;
    for (const entry of savedLights) {
      entry.light.layers.mask = entry.mask;
    }
    for (const entry of savedVis) {
      entry.obj.visible = entry.visible;
    }
    for (const entry of savedObjs) {
      entry.obj.layers.mask = entry.mask;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
  }
}

export class RoomWarmupQueue {
  private readonly areaIds: readonly string[];
  private readonly batchSize: number;
  private readonly hiddenNames: readonly string[];
  private readonly hiddenNameSet: ReadonlySet<string>;
  private readonly envMapOnly: boolean;
  private queue: THREE.Object3D[] = [];
  private cursor = 0;
  private warmedLightSig: string | null = null;
  private warmedObjectKeys = new WeakMap<THREE.Object3D, string>();
  private jitWarmedKeys = new Set<string>();

  constructor(
    areaIds: readonly string[] = PILLARS_FAR_DOOR_WARMUP_AREAS,
    batchSize: number = DEFAULT_WARMUP_BATCH_SIZE,
    hiddenNames: readonly string[] = [],
    envMapOnly = false,
  ) {
    this.areaIds = areaIds;
    this.batchSize = Math.max(1, batchSize);
    this.hiddenNames = hiddenNames;
    this.hiddenNameSet = new Set(hiddenNames);
    this.envMapOnly = envMapOnly;
  }

  /** Resets queue state (e.g. on scene rebuild or disposal). */
  reset(): void {
    this.queue = [];
    this.cursor = 0;
    this.warmedLightSig = null;
    this.warmedObjectKeys = new WeakMap<THREE.Object3D, string>();
    this.jitWarmedKeys.clear();
  }

  /**
   * Advances warmup by at most `batchSize` unique-material meshes using `renderer.compileAsync`.
   * Temporarily matches each mesh's `layers.mask` to `camera.layers.mask` for the synchronous
   * `compileAsync` dispatch (so room-culled meshes with `layers.mask === 0` are actually compiled)
   * and restores the exact prior mask in `finally`. Never toggles `.visible` on any visible object
   * or light (only explicitly named `hiddenNames` meshes are temporarily unhidden during their
   * offscreen warmup and restored in `finally`).
   * When the current queue finishes, re-scans `worldRoot` once per step for any newly-mounted
   * deferred meshes or newly-loaded async textures (`mat.version` / `t.image`) without re-compiling
   * unchanged warmed objects.
   */
  step(
    renderer: WarmupRendererLike,
    scene: THREE.Scene,
    camera: THREE.Camera,
    worldRoot: THREE.Object3D,
    warmupTarget?: THREE.WebGLRenderTarget | null,
  ): RoomWarmupStepResult {
    const sig = visibleLightSignature(scene, camera);
    if (this.warmedLightSig !== sig) {
      this.queue = collectWarmupMeshesForAreas(worldRoot, this.areaIds, this.hiddenNames, this.envMapOnly);
      this.cursor = 0;
      this.warmedLightSig = sig;
      this.warmedObjectKeys = new WeakMap<THREE.Object3D, string>();
      this.jitWarmedKeys.clear();
    } else if (this.cursor >= this.queue.length) {
      const fresh = collectWarmupMeshesForAreas(worldRoot, this.areaIds, this.hiddenNames, this.envMapOnly).filter((obj) => {
        const prevKey = this.warmedObjectKeys.get(obj);
        return prevKey === undefined || prevKey !== objectMaterialStateKey(obj);
      });
      if (fresh.length > 0) {
        this.queue = fresh;
        this.cursor = 0;
      }
    }

    if (this.cursor >= this.queue.length) {
      return { compiledThisFrame: 0, remaining: 0, done: true };
    }

    const trackPrograms = Array.isArray(renderer.info?.programs);
    const maxScan = trackPrograms ? this.batchSize * 64 : this.batchSize;
    const maxTexturesPerFrame = this.batchSize * 3;
    let compiledThisFrame = 0;
    let newProgramsThisFrame = 0;
    let texturesInitThisFrame = 0;
    let scanned = 0;
    const jitBatch: THREE.Object3D[] = [];
    let jitNeedsHidden = false;
    while (
      this.cursor < this.queue.length &&
      scanned < maxScan &&
      (trackPrograms
        ? newProgramsThisFrame < this.batchSize &&
          jitBatch.length < this.batchSize &&
          texturesInitThisFrame < maxTexturesPerFrame
        : compiledThisFrame < this.batchSize)
    ) {
      const obj = this.queue[this.cursor];
      this.cursor += 1;
      scanned += 1;
      const isNamedHidden = this.hiddenNameSet.has(obj.name);
      if (!obj.visible && !isNamedHidden) {
        this.warmedObjectKeys.set(obj, objectMaterialStateKey(obj));
        continue;
      }
      const prevMask = obj.layers.mask;
      const progsBefore = trackPrograms ? renderer.info!.programs!.length : 0;
      try {
        if (prevMask === 0) {
          obj.layers.mask = camera.layers.mask;
        }
        if (typeof renderer.compileAsync === 'function') {
          void renderer.compileAsync(obj, camera, scene).catch(() => {});
        } else if (typeof renderer.compile === 'function') {
          renderer.compile(obj, camera, scene);
        }
        texturesInitThisFrame += initializeObjectTextures(renderer, obj);
        this.warmedObjectKeys.set(obj, objectMaterialStateKey(obj));
        compiledThisFrame += 1;
        if (trackPrograms) {
          const progsAfter = renderer.info!.programs!.length;
          const vKey = meshVariantKey(obj);
          const needsJit = progsAfter > progsBefore || !this.jitWarmedKeys.has(vKey);
          if (progsAfter > progsBefore) {
            newProgramsThisFrame += progsAfter - progsBefore;
          }
          if (needsJit) {
            this.jitWarmedKeys.add(vKey);
            jitBatch.push(obj);
            if (isNamedHidden) jitNeedsHidden = true;
          }
        }
      } catch {
        // Ignore transient compile errors; Three.js compiles on first draw.
      } finally {
        obj.layers.mask = prevMask;
      }
    }

    if (jitBatch.length > 0) {
      runWarmupJitDraw(renderer, scene, camera, jitBatch, jitNeedsHidden, warmupTarget);
    }

    const remaining = Math.max(0, this.queue.length - this.cursor);
    return {
      compiledThisFrame,
      remaining,
      done: remaining === 0,
    };
  }
}
