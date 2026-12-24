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
export const PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES: readonly string[] = [
  'pillars_mirror_beams',
  'scorpion_contact_shadow',
];
export const PILLARS_BRIDGE_K14_WARMUP_AREAS: readonly string[] = ['4', '4a', '5', '6', '7', '8'];
export const GALLERY_ENV_WARMUP_AREAS: readonly string[] = ['7'];
export const BURIAL_K14_WARMUP_AREAS: readonly string[] = ['8'];
export const DEFAULT_WARMUP_BATCH_SIZE = 4;

export interface PreDoorWarmupSlotPlan {
  readonly id: string;
  readonly areaIds: readonly string[];
  readonly useConstantLightPool: boolean;
}

/**
 * Job 494xo / Ruling 538uy — Selects the immediate next area(s) behind the next door so each
 * area's visible meshes pre-compile through the single engine warm-up queue before its door opens,
 * matching the light-pool policy the picture will use (`false` for pre-Bridge rooms, `true` for
 * deep-interior K=14 rooms) and leaving out hidden or distant/unvisited areas.
 */
export function selectPreDoorWarmupSlot(standing: readonly string[]): PreDoorWarmupSlotPlan | null {
  if (standing.includes('camp') || standing.includes('front')) {
    return { id: 'preDoorRamp', areaIds: ['3'], useConstantLightPool: false };
  }
  if (standing.includes('ramp')) {
    return { id: 'preDoorPillars', areaIds: ['4', '4a'], useConstantLightPool: true };
  }
  if (standing.includes('pillars') && !standing.includes('bridge')) {
    return { id: 'preDoorBridgeKeyroom', areaIds: ['4a', '5', '6'], useConstantLightPool: true };
  }
  if (standing.includes('bridge') || standing.includes('keyroom')) {
    return { id: 'preDoorGallery', areaIds: ['7'], useConstantLightPool: true };
  }
  return null;
}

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
  strictAreaMatch = false,
): THREE.Object3D[] {
  const targetSet = new Set(areaIds);
  const areaOrder = strictAreaMatch ? new Map(areaIds.map((id, idx) => [id, idx])) : null;
  const hiddenNameSet = hiddenNames.length > 0 ? new Set(hiddenNames) : null;
  const seenKeys = new Set<string>();
  const out: THREE.Object3D[] = [];
  const outRank = strictAreaMatch ? new WeakMap<THREE.Object3D, number>() : null;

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
          (!strictAreaMatch &&
            obj.layers.mask === 0 &&
            (effectiveArea === undefined || !NON_FAR_DOOR_AREAS.has(effectiveArea)))));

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
          if (outRank && areaOrder && effectiveArea !== undefined) {
            outRank.set(obj, areaOrder.get(effectiveArea) ?? areaIds.length);
          }
          out.push(obj);
        }
      }
    }

    for (const child of obj.children) {
      visit(child, effectiveArea, nowHidden);
    }
  };

  visit(worldRoot, undefined, false);
  if (outRank && out.length > 1) {
    out.sort((a, b) => (outRank.get(a) ?? areaIds.length) - (outRank.get(b) ?? areaIds.length));
  }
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
let sharedXrWarmupTarget: (THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }) | null = null;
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

/**
 * 4x4 offscreen warm-up target matching the live direct/XR framebuffer's Three.js program key
 * (`isXRRenderTarget = true` preserves `renderer.toneMapping` and `renderer.outputColorSpace`
 * in `WebGLPrograms.getParameters`, avoiding unusable `TONE_MAPPING`-off twins in XR).
 */
function getXrWarmupTarget(outputColorSpace?: string): THREE.WebGLRenderTarget {
  if (!sharedXrWarmupTarget) {
    sharedXrWarmupTarget = new THREE.WebGLRenderTarget(4, 4, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      samples: 0,
      stencilBuffer: false,
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      depthBuffer: true,
    }) as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean };
    sharedXrWarmupTarget.isXRRenderTarget = true;
  }
  sharedXrWarmupTarget.texture.colorSpace = outputColorSpace ?? THREE.SRGBColorSpace;
  return sharedXrWarmupTarget;
}

function isXrMarkedTarget(target: THREE.WebGLRenderTarget | null | undefined): boolean {
  return (
    target !== null &&
    target !== undefined &&
    (target as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget === true
  );
}

function needsDirectOutputWarmupTarget(renderer: WarmupRendererLike): boolean {
  if (renderer.xr?.isPresenting === true) return true;
  return renderer.toneMapping !== undefined && renderer.toneMapping !== THREE.NoToneMapping;
}

function getWarmupTargetFor(renderer: WarmupRendererLike): THREE.WebGLRenderTarget {
  return needsDirectOutputWarmupTarget(renderer)
    ? getXrWarmupTarget(renderer.outputColorSpace)
    : getWarmupTarget();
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
  outputColorSpace?: string;
  toneMapping?: THREE.ToneMapping;
  shadowMap?: { autoUpdate: boolean };
  xr?: { enabled: boolean; isPresenting?: boolean };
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

  const directOutput = needsDirectOutputWarmupTarget(renderer);
  const useMainTarget = Boolean(warmupTarget) && (!directOutput || isXrMarkedTarget(warmupTarget));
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
    renderer.setRenderTarget(useMainTarget ? warmupTarget! : getWarmupTargetFor(renderer));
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
    const directOutput = needsDirectOutputWarmupTarget(renderer);
    const prevTarget =
      typeof renderer.getRenderTarget === 'function' ? renderer.getRenderTarget() : null;
    const needsCompileTargetSwap =
      typeof renderer.setRenderTarget === 'function' &&
      (!directOutput || (prevTarget !== null && !isXrMarkedTarget(prevTarget)));
    try {
      if (needsCompileTargetSwap) {
        const useMainCompileTarget =
          Boolean(warmupTarget) && (!directOutput || isXrMarkedTarget(warmupTarget));
        renderer.setRenderTarget!(
          useMainCompileTarget ? warmupTarget! : getWarmupTargetFor(renderer),
        );
      }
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
    } finally {
      if (needsCompileTargetSwap) {
        renderer.setRenderTarget!(prevTarget);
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

export interface EngineDeferredWarmupPass {
  /** Maximum unique-material meshes per slice for this pass (default 1). */
  batchSize?: number;
  /** Optional gate evaluated when this pass starts; if false, the pass is skipped. */
  shouldRun?: () => boolean;
  /** Hook run before compiling or JIT-drawing a slice (e.g. apply K=14 light pool). */
  onBeforeSlice?: () => void;
  /** Hook run in `finally` after compiling or JIT-drawing a slice (e.g. restore light pool). */
  onAfterSlice?: () => void;
}

export interface EngineDeferredWarmupOptions {
  /** Ordered warm-up passes for this deferred object (default: single pass with batchSize 1). */
  passes?: readonly EngineDeferredWarmupPass[];
}

export interface EngineRoomWarmupSlotRequest {
  id: string;
  areaIds: readonly string[];
  batchSize: number;
  hiddenNames?: readonly string[];
  envMapOnly?: boolean;
  strictAreaMatch?: boolean;
  requiresMainTarget?: boolean;
  onBeforeSlice?: () => void;
  onAfterSlice?: () => void;
}

export interface EngineWarmupStepContext {
  /** Monotonic per-frame token from Engine's own loop (XR session loop or desktop loop). */
  frameToken: number;
  renderer: WarmupRendererLike;
  scene: THREE.Scene;
  camera: THREE.Camera;
  worldRoot: THREE.Object3D;
  /** Non-null only during the pre-render main-FBO pass on desktop. */
  warmupTarget?: THREE.WebGLRenderTarget | null;
  /** Active behind-the-door room slots eligible on this frame, in priority order. */
  activeRoomSlots?: readonly EngineRoomWarmupSlotRequest[];
  /** Set true on post-render when main-target pre-render was not active this frame. */
  allowMainTargetFallback?: boolean;
  /** When true (walker held at a closed door), lift the XR batchSize=1 clamp (Ruling 538sn). */
  allowXrDoorHoldBatch?: boolean;
  /** When true in XR during a door hold, chain Phase B directly into the next Phase A compile slice (Job 494uj). */
  xrDoorHoldChainPhaseB?: boolean;
  /** Optional minimum compile batch size in XR during a door hold (Job 494uj). */
  xrDoorHoldBatchSize?: number;
}

export interface EngineWarmupStepResult {
  phase: 'idle' | 'skipped' | 'waiting' | 'compile' | 'jit';
  compiledThisFrame: number;
  jitThisFrame: number;
  pendingDeferredJobs: number;
}

export interface EngineWarmupStats {
  pendingDeferredJobs: number;
  hasPendingCompile: boolean;
  totalCompileSlices: number;
  totalJitSlices: number;
  idle: boolean;
}

interface DeferredWarmupJob {
  root: THREE.Object3D;
  meshes: THREE.Mesh[];
  passes: readonly EngineDeferredWarmupPass[];
  passIndex: number;
  cursor: number;
  passStarted: boolean;
  priority: number;
  resolve: () => void;
}

function deferredJobWalkPriority(root: THREE.Object3D): number {
  const unit = typeof root.userData?.unit === 'string' ? root.userData.unit : '';
  const name = root.name || '';
  // Ruling 538pn: a section root that carries no area id is ranked by its own name (`area_7_gallery` is the
  // Gallery Hall's job on the page, MEASURED), so a job further down the walk cannot go ahead of it.
  const areaId =
    typeof root.userData?.areaId === 'string' ? root.userData.areaId : (/^area_(\d+a?)_/.exec(name)?.[1] ?? '');
  if (areaId === '1' || areaId === '2' || unit === 'camp' || unit === 'front') return 0;
  if (
    areaId === '3' ||
    unit === 'ramp' ||
    unit === 'corridors' ||
    name.includes('ramp') ||
    name.includes('corridors') ||
    name.includes('holder')
  ) {
    return 1;
  }
  if (areaId === '4' || areaId === '4a' || unit === 'pillars' || unit === 'treasury') return 2;
  if (areaId === '5' || areaId === '6' || unit === 'bridge' || unit === 'keyroom') return 3;
  if (areaId === '7' || unit === 'gallery') return 4;
  if (areaId === '8' || unit === 'burial' || unit === 'escape') return 5;
  return 6;
}

interface RoomSlotState {
  queue: THREE.Object3D[];
  cursor: number;
  warmedLightSig: string | null;
  warmedObjectKeys: WeakMap<THREE.Object3D, string>;
  jitWarmedKeys: Set<string>;
}

interface PendingCompileSlice {
  slice: THREE.Object3D[];
  done: boolean;
  requiresMainTarget: boolean;
  revealRoot: THREE.Object3D | null;
  allowHiddenAncestors: boolean;
  onBeforeSlice?: () => void;
  onAfterSlice?: () => void;
  onComplete: (renderer: WarmupRendererLike) => void;
}

function collectUniqueMaterialMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const seen = new Set<THREE.Material>();
  const meshes: THREE.Mesh[] = [];
  const visit = (obj: THREE.Object3D): void => {
    if (obj.userData?.colliderHelper === true) return;
    if (
      obj !== root &&
      !obj.visible &&
      obj.userData?.warmupShownLater !== true &&
      obj.userData?.warmupWhenHidden !== true
    ) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      let hasNew = false;
      for (const mat of mats) {
        if (mat && !seen.has(mat)) {
          seen.add(mat);
          hasNew = true;
        }
      }
      if (hasNew) meshes.push(mesh);
    }
    for (const child of obj.children) {
      visit(child);
    }
  };
  visit(root);
  return meshes;
}

function revealHiddenAncestors(
  root: THREE.Object3D | null,
  slice: readonly THREE.Object3D[],
): Array<{ obj: THREE.Object3D; visible: boolean }> {
  const saved: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
  const seen = new Set<THREE.Object3D>();
  const reveal = (start: THREE.Object3D): void => {
    let cur: THREE.Object3D | null = start;
    while (cur) {
      if (!cur.visible && !seen.has(cur)) {
        seen.add(cur);
        saved.push({ obj: cur, visible: cur.visible });
        cur.visible = true;
      }
      cur = cur.parent;
    }
  };
  if (root) reveal(root);
  for (const obj of slice) reveal(obj);
  return saved;
}

/**
 * Single serialized warm-up queue stepped strictly from Engine's own frame loop
 * (the XR session loop in immersive mode, the desktop render loop otherwise).
 *
 * Ruling 538js invariants:
 * - Zero `window` timers, frame callbacks, or idle callbacks — only `stepFrame()` paces work.
 * - At most ONE small slice per `frameToken` across all deferred-object jobs and room slots.
 * - Two-phase cross-frame execution: `compileAsync` is dispatched on frame F and awaited across
 *   frames before `initializeObjectTextures` + `runWarmupJitDraw` execute on a later frame F+k.
 */
export class EngineWarmupQueue {
  private deferredJobs: DeferredWarmupJob[] = [];
  private roomSlots = new Map<string, RoomSlotState>();
  private pendingCompile: PendingCompileSlice | null = null;
  private lastSteppedFrameToken = -1;
  private totalCompileSlices = 0;
  private totalJitSlices = 0;

  enqueueDeferredObject(
    root: THREE.Object3D,
    opts?: EngineDeferredWarmupOptions,
  ): Promise<void> {
    const meshes = collectUniqueMaterialMeshes(root);
    if (meshes.length === 0) return Promise.resolve();
    const passes: readonly EngineDeferredWarmupPass[] =
      opts?.passes && opts.passes.length > 0 ? opts.passes : [{ batchSize: 1 }];
    const priority = deferredJobWalkPriority(root);
    return new Promise<void>((resolve) => {
      const job: DeferredWarmupJob = {
        root,
        meshes,
        passes,
        passIndex: 0,
        cursor: 0,
        passStarted: false,
        priority,
        resolve,
      };
      // Insert in walk-order priority while preserving FIFO within the same priority.
      // Ruling 538pn / 538pw item 3: a job nearer the walker goes ahead of a started job further down the
      // walk. It does so at a slice boundary: the slice in flight is finished by `stepFrame` first (the pending
      // compile is done before any new slice is begun), and the passed job keeps its pass and its place in the
      // pass, so it takes up again where it stopped. Nothing is compiled twice and nothing is lost.
      let insertAt = this.deferredJobs.length;
      for (let i = 0; i < this.deferredJobs.length; i += 1) {
        if (priority < this.deferredJobs[i].priority) {
          insertAt = i;
          break;
        }
      }
      this.deferredJobs.splice(insertAt, 0, job);
    });
  }

  getStats(): EngineWarmupStats {
    return {
      pendingDeferredJobs: this.deferredJobs.length,
      hasPendingCompile: this.pendingCompile !== null,
      totalCompileSlices: this.totalCompileSlices,
      totalJitSlices: this.totalJitSlices,
      idle: this.deferredJobs.length === 0 && this.pendingCompile === null,
    };
  }

  /**
   * Job 494xo / Ruling 538uy — Builds the single pre-door next-area slot request for the room
   * the walker currently stands in, or `null` when no next-area pre-door slot applies.
   */
  createPreDoorSlotRequest(
    standing: readonly string[],
    batchSize: number,
    onBeforePreBridge: () => void,
    onBeforeDeepK14: () => void,
    onAfter: () => void,
  ): EngineRoomWarmupSlotRequest | null {
    const plan = selectPreDoorWarmupSlot(standing);
    if (!plan) return null;
    return {
      id: plan.id,
      areaIds: plan.areaIds,
      batchSize,
      strictAreaMatch: true,
      onBeforeSlice: plan.useConstantLightPool ? onBeforeDeepK14 : onBeforePreBridge,
      onAfterSlice: onAfter,
    };
  }

  reset(): void {
    const dangling = this.deferredJobs;
    this.deferredJobs = [];
    this.roomSlots.clear();
    this.pendingCompile = null;
    this.lastSteppedFrameToken = -1;
    for (const job of dangling) {
      job.resolve();
    }
  }

  stepFrame(ctx: EngineWarmupStepContext): EngineWarmupStepResult {
    if (this.lastSteppedFrameToken === ctx.frameToken) {
      return {
        phase: 'skipped',
        compiledThisFrame: 0,
        jitThisFrame: 0,
        pendingDeferredJobs: this.deferredJobs.length,
      };
    }

    const hasMainTarget = Boolean(ctx.warmupTarget);

    // Phase B: finish a previously dispatched compileAsync slice on a LATER frame once ready.
    if (this.pendingCompile !== null) {
      const pending = this.pendingCompile;
      const targetMatches =
        pending.requiresMainTarget === hasMainTarget ||
        (pending.requiresMainTarget && !hasMainTarget && ctx.allowMainTargetFallback === true);
      if (!targetMatches) {
        return {
          phase: 'waiting',
          compiledThisFrame: 0,
          jitThisFrame: 0,
          pendingDeferredJobs: this.deferredJobs.length,
        };
      }
      if (!pending.done) {
        this.lastSteppedFrameToken = ctx.frameToken;
        return {
          phase: 'waiting',
          compiledThisFrame: 0,
          jitThisFrame: 0,
          pendingDeferredJobs: this.deferredJobs.length,
        };
      }

      this.pendingCompile = null;
      this.lastSteppedFrameToken = ctx.frameToken;
      this.runPhaseBJit(pending, ctx);
      this.totalJitSlices += 1;
      const chainInXrDoorHold =
        ctx.renderer.xr?.isPresenting === true &&
        ctx.allowXrDoorHoldBatch === true &&
        ctx.xrDoorHoldChainPhaseB === true;
      if (!chainInXrDoorHold) {
        return {
          phase: 'jit',
          compiledThisFrame: 0,
          jitThisFrame: pending.slice.length,
          pendingDeferredJobs: this.deferredJobs.length,
        };
      }
      // Job 494uj: in XR, runPhaseBJit skips runWarmupJitDraw (compileAsync already compiled
      // the direct-framebuffer XR variant). While held at a closed door, chain directly into the
      // next Phase A compile slice on the same frame instead of spending an extra stereo frame.
    }

    // Phase A (priority 1): deferred-object warm-up jobs (offscreen post-render only).
    if (!hasMainTarget && this.deferredJobs.length > 0) {
      const started = this.startNextDeferredCompileSlice(ctx);
      if (started > 0) {
        this.lastSteppedFrameToken = ctx.frameToken;
        this.totalCompileSlices += 1;
        return {
          phase: 'compile',
          compiledThisFrame: started,
          jitThisFrame: 0,
          pendingDeferredJobs: this.deferredJobs.length,
        };
      }
    }

    // Phase A (priority 2): active behind-the-door room-warmup slots.
    const slots = ctx.activeRoomSlots;
    if (slots && slots.length > 0) {
      for (const req of slots) {
        if (Boolean(req.requiresMainTarget) !== hasMainTarget) continue;
        const started = this.startNextRoomSlotCompileSlice(req, ctx);
        if (started > 0) {
          this.lastSteppedFrameToken = ctx.frameToken;
          this.totalCompileSlices += 1;
          return {
            phase: 'compile',
            compiledThisFrame: started,
            jitThisFrame: 0,
            pendingDeferredJobs: this.deferredJobs.length,
          };
        }
      }
    }

    return {
      phase: 'idle',
      compiledThisFrame: 0,
      jitThisFrame: 0,
      pendingDeferredJobs: this.deferredJobs.length,
    };
  }

  private runPhaseBJit(pending: PendingCompileSlice, ctx: EngineWarmupStepContext): void {
    const savedVis = pending.revealRoot
      ? revealHiddenAncestors(pending.revealRoot, pending.slice)
      : [];
    const savedMasks: Array<{ obj: THREE.Object3D; mask: number }> = [];
    const inXr = ctx.renderer.xr?.isPresenting === true;
    try {
      pending.onBeforeSlice?.();
      for (const obj of pending.slice) {
        if (obj.layers.mask === 0) {
          savedMasks.push({ obj, mask: obj.layers.mask });
          obj.layers.mask = ctx.camera.layers.mask;
        }
        initializeObjectTextures(ctx.renderer, obj);
      }
      // On desktop, Sampler renders into an offscreen WebGLRenderTarget matching `getWarmupTarget()`.
      // In immersive XR, Three.js renders directly to the XR framebuffer (`renderTarget === null`),
      // so Phase A `compileAsync` already compiled the exact XR shader variant; running an offscreen
      // WebGLRenderTarget JIT draw in XR would compile a second unused shader variant on Phase B.
      if (!inXr) {
        runWarmupJitDraw(
          ctx.renderer,
          ctx.scene,
          ctx.camera,
          pending.slice,
          pending.allowHiddenAncestors,
          pending.requiresMainTarget ? ctx.warmupTarget : null,
        );
      }
    } catch {
      // Ignore transient warmup errors; Three.js compiles/uploads on first draw.
    } finally {
      pending.onAfterSlice?.();
      for (const entry of savedMasks) {
        entry.obj.layers.mask = entry.mask;
      }
      for (const entry of savedVis) {
        entry.obj.visible = entry.visible;
      }
    }
    pending.onComplete(ctx.renderer);
  }

  private dispatchCompileAsync(
    slice: THREE.Object3D[],
    revealRoot: THREE.Object3D | null,
    allowHiddenAncestors: boolean,
    requiresMainTarget: boolean,
    onBeforeSlice: (() => void) | undefined,
    onAfterSlice: (() => void) | undefined,
    onComplete: (renderer: WarmupRendererLike) => void,
    ctx: EngineWarmupStepContext,
  ): void {
    const pending: PendingCompileSlice = {
      slice,
      done: false,
      requiresMainTarget,
      revealRoot,
      allowHiddenAncestors,
      onBeforeSlice,
      onAfterSlice,
      onComplete,
    };
    this.pendingCompile = pending;

    const savedVis = revealRoot ? revealHiddenAncestors(revealRoot, slice) : [];
    const savedMasks: Array<{ obj: THREE.Object3D; mask: number }> = [];
    const promises: Array<Promise<unknown>> = [];
    const directOutput = needsDirectOutputWarmupTarget(ctx.renderer);
    const prevTarget =
      typeof ctx.renderer.getRenderTarget === 'function'
        ? ctx.renderer.getRenderTarget()
        : null;
    const boundOffscreenTarget =
      typeof ctx.renderer.setRenderTarget === 'function' &&
      (!directOutput || (prevTarget !== null && !isXrMarkedTarget(prevTarget)));
    try {
      if (boundOffscreenTarget) {
        const useMainCompileTarget =
          requiresMainTarget && (!directOutput || isXrMarkedTarget(ctx.warmupTarget));
        ctx.renderer.setRenderTarget!(
          useMainCompileTarget ? (ctx.warmupTarget ?? null) : getWarmupTargetFor(ctx.renderer),
        );
      }
      onBeforeSlice?.();
      for (const obj of slice) {
        if (obj.layers.mask === 0) {
          savedMasks.push({ obj, mask: obj.layers.mask });
          obj.layers.mask = ctx.camera.layers.mask;
        }
        if (typeof ctx.renderer.compileAsync === 'function') {
          const p = ctx.renderer.compileAsync(obj, ctx.camera, ctx.scene);
          if (p && typeof (p as Promise<unknown>).then === 'function') {
            promises.push(p);
          }
        } else if (typeof ctx.renderer.compile === 'function') {
          ctx.renderer.compile(obj, ctx.camera, ctx.scene);
        }
      }
    } catch {
      // Ignore transient compile errors; Three.js compiles on first draw.
    } finally {
      onAfterSlice?.();
      if (boundOffscreenTarget) {
        ctx.renderer.setRenderTarget!(prevTarget);
      }
      for (const entry of savedMasks) {
        entry.obj.layers.mask = entry.mask;
      }
      for (const entry of savedVis) {
        entry.obj.visible = entry.visible;
      }
    }

    if (promises.length === 0) {
      pending.done = true;
    } else {
      void Promise.all(promises).then(
        () => {
          pending.done = true;
        },
        () => {
          pending.done = true;
        },
      );
    }
  }

  private startNextDeferredCompileSlice(ctx: EngineWarmupStepContext): number {
    while (this.deferredJobs.length > 0) {
      const job = this.deferredJobs[0];
      while (job.passIndex < job.passes.length) {
        const pass = job.passes[job.passIndex];
        if (!job.passStarted) {
          if (pass.shouldRun && !pass.shouldRun()) {
            job.passIndex += 1;
            job.cursor = 0;
            continue;
          }
          job.passStarted = true;
        }
        if (job.cursor >= job.meshes.length) {
          job.passIndex += 1;
          job.cursor = 0;
          job.passStarted = false;
          continue;
        }

        const step =
          ctx.renderer.xr?.isPresenting === true
            ? (ctx.allowXrDoorHoldBatch
                ? Math.max(ctx.xrDoorHoldBatchSize ?? 1, pass.batchSize ?? 1)
                : 1)
            : Math.max(1, pass.batchSize ?? 1);
        const end = Math.min(job.meshes.length, job.cursor + step);
        const slice = job.meshes.slice(job.cursor, end);
        job.cursor = end;

        this.dispatchCompileAsync(
          slice,
          job.root,
          false,
          false,
          pass.onBeforeSlice,
          pass.onAfterSlice,
          () => {
            if (job.cursor >= job.meshes.length) {
              job.passIndex += 1;
              job.cursor = 0;
              job.passStarted = false;
              while (job.passIndex < job.passes.length) {
                const nextPass = job.passes[job.passIndex];
                if (nextPass.shouldRun && !nextPass.shouldRun()) {
                  job.passIndex += 1;
                  continue;
                }
                break;
              }
              if (job.passIndex >= job.passes.length) {
                const idx = this.deferredJobs.indexOf(job);
                if (idx >= 0) this.deferredJobs.splice(idx, 1);
                job.resolve();
              }
            }
          },
          ctx,
        );
        return slice.length;
      }

      // All passes skipped or empty — resolve immediately and check next job.
      this.deferredJobs.shift();
      job.resolve();
    }
    return 0;
  }

  private getOrCreateRoomSlot(id: string): RoomSlotState {
    let state = this.roomSlots.get(id);
    if (!state) {
      state = {
        queue: [],
        cursor: 0,
        warmedLightSig: null,
        warmedObjectKeys: new WeakMap<THREE.Object3D, string>(),
        jitWarmedKeys: new Set<string>(),
      };
      this.roomSlots.set(id, state);
    }
    return state;
  }

  private startNextRoomSlotCompileSlice(
    req: EngineRoomWarmupSlotRequest,
    ctx: EngineWarmupStepContext,
  ): number {
    const state = this.getOrCreateRoomSlot(req.id);
    const hiddenNames = req.hiddenNames ?? [];
    const hiddenNameSet = hiddenNames.length > 0 ? new Set(hiddenNames) : null;
    const envMapOnly = req.envMapOnly === true;
    const strictAreaMatch = req.strictAreaMatch === true;

    let sig = '';
    try {
      req.onBeforeSlice?.();
      sig = visibleLightSignature(ctx.scene, ctx.camera);
    } finally {
      req.onAfterSlice?.();
    }

    if (state.warmedLightSig !== sig) {
      state.queue = collectWarmupMeshesForAreas(
        ctx.worldRoot,
        req.areaIds,
        hiddenNames,
        envMapOnly,
        strictAreaMatch,
      );
      state.cursor = 0;
      state.warmedLightSig = sig;
      state.warmedObjectKeys = new WeakMap<THREE.Object3D, string>();
      state.jitWarmedKeys.clear();
    } else if (state.cursor >= state.queue.length) {
      const fresh = collectWarmupMeshesForAreas(
        ctx.worldRoot,
        req.areaIds,
        hiddenNames,
        envMapOnly,
        strictAreaMatch,
      ).filter((obj) => {
        const prevKey = state.warmedObjectKeys.get(obj);
        return prevKey === undefined || prevKey !== objectMaterialStateKey(obj);
      });
      if (fresh.length > 0) {
        state.queue = fresh;
        state.cursor = 0;
      }
    }

    if (state.cursor >= state.queue.length) return 0;

    const batchSize = Math.max(1, req.batchSize);
    const slice: THREE.Object3D[] = [];
    let needsHidden = false;
    while (state.cursor < state.queue.length && slice.length < batchSize) {
      const obj = state.queue[state.cursor];
      state.cursor += 1;
      const isNamedHidden = hiddenNameSet !== null && hiddenNameSet.has(obj.name);
      if (!obj.visible && !isNamedHidden) {
        state.warmedObjectKeys.set(obj, objectMaterialStateKey(obj));
        continue;
      }
      slice.push(obj);
      if (isNamedHidden) needsHidden = true;
    }

    if (slice.length === 0) return 0;

    this.dispatchCompileAsync(
      slice,
      null,
      needsHidden,
      Boolean(req.requiresMainTarget),
      req.onBeforeSlice,
      req.onAfterSlice,
      () => {
        for (const obj of slice) {
          state.warmedObjectKeys.set(obj, objectMaterialStateKey(obj));
          state.jitWarmedKeys.add(meshVariantKey(obj));
        }
      },
      ctx,
    );
    return slice.length;
  }
}
