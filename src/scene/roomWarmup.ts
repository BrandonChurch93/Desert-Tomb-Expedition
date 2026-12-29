import * as THREE from 'three';
import { realNowMs } from '../core/realtime';
import { finishDoorwayMasonry } from '../world/escape/doorwayMasonry';
import { finishGalleryDrifts } from '../world/escape/galleryDrifts';
import { finishFallingBlocks, finishTopplingColumn } from '../world/escape/heroLoader';
import { finishEscapeSandCurtain, guardFloodBumpNormal } from '../world/escape/materials';
import { finishEscapeForegroundFlagstones } from '../world/escape/galleryCollapseFx';
import { finishEscapeMouthRock, finishEscapeS13aRock } from '../world/escape/exteriorNightFraming';
import { finishBurialMummyLinenWeave } from '../world/burial/mummyLoader';
import {
  BURIAL_CHAMBER_BOOT_WARMUP_MATERIALS,
  finishBurialChamberMaterial,
} from '../world/burial/chamber/loader';
import {
  finishBurialCanopicAlabasterVeins,
  finishBurialTorchStandRim,
  finishBurialVesselFireRim,
} from '../world/burial/materials';
import { GALLERY_LIGHTING_CONFIG } from '../world/gallery/lighting';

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
export const TREASURY_APPROACH_WARMUP_AREAS: readonly string[] = ['4a', '4', '5'];
export const TREASURY_APPROACH_HIDDEN_WARMUP_NAMES: readonly string[] = [
  'tool_jewel',
  'treasury_wall_dust_veil',
  'treasury_wall_dust_veil_asset',
  'explorer-hands',
  'hands-tools',
  'corridors_built',
];
export const GALLERY_ENV_WARMUP_AREAS: readonly string[] = ['7'];
export const BURIAL_K14_WARMUP_AREAS: readonly string[] = ['8'];
// Order 240: include Areas 2 (Tomb Front) and 1 (Dig Camp / horizon) so night/escape K=14 variants
// of front_canyon_rock, front_sand_drifts_lambert, front_tomb_facade_lambert, and
// mat_desert_horizon_baked compile ahead of time instead of stalling escape_bridge_span_run / escape_pillars_run.
export const ESCAPE_K14_WARMUP_AREAS: readonly string[] = ['9', '2', '1'];
export const DEFAULT_WARMUP_BATCH_SIZE = 4;

/**
 * Ruling 538vy (Job 494yf) per-area arrival `NUM_POINT_LIGHTS` table.
 * Under Ruling 538xh (Job 494zd): default live play builds every draw and warm-up pass at
 * fixed `CONSTANT_POINT_LIGHT_TARGET` (14); `?fixedLights=0` restores this table and the
 * `treasuryApproachK10` slot so the 125th per-room path stays reachable for GPU/Quest comparison.
 */
export const AREA_ARRIVAL_POINT_LIGHT_COUNTS: Readonly<Record<string, number>> = Object.freeze({
  '1': 6,
  '2': 6,
  '3': 6,
  '4': 14,
  '4a': 10,
  '5': 14,
  '6': 14,
  '7': 14,
  '8': 14,
  '9': 14,
});

const ARRIVAL_LIGHT_NAME_PREFIXES: readonly (readonly [string, number])[] = [
  ['area_1_', 6],
  ['area_2_', 6],
  ['area_3_', 6],
  ['area_4a_', 10],
  ['area_4_', 14],
  ['area_5_', 14],
  ['area_6_', 14],
  ['area_7_', 14],
  ['area_8_', 14],
  ['area_9_', 14],
  ['camp_', 6],
  ['front_', 6],
  ['ramp_', 6],
  ['treasury_', 10],
  ['tool_jewel', 10],
  ['pillars_', 14],
  ['bridge_', 14],
  ['keyroom_', 14],
  ['gallery_', 14],
  ['burial_', 14],
  ['escape_', 14],
  ['bay1_', 14],
];

/** Returns the arrival point-light count for `obj` (by own/ancestor `areaId` or name prefix), or `null`. */
export function arrivalPointLightCountForObject(obj: THREE.Object3D): number | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const areaId = cur.userData?.areaId;
    if (typeof areaId === 'string' && Object.prototype.hasOwnProperty.call(AREA_ARRIVAL_POINT_LIGHT_COUNTS, areaId)) {
      return AREA_ARRIVAL_POINT_LIGHT_COUNTS[areaId]!;
    }
    const name = cur.name || '';
    if (name) {
      for (const [prefix, count] of ARRIVAL_LIGHT_NAME_PREFIXES) {
        if (name.startsWith(prefix)) return count;
      }
    }
    cur = cur.parent;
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
  includeUntagged = false,
  includeHidden = false,
): THREE.Object3D[] {
  const targetSet = new Set(areaIds);
  const hiddenNameSet = hiddenNames.length > 0 ? new Set(hiddenNames) : null;
  const seenKeys = new Set<string>();
  const out: THREE.Object3D[] = [];

  const visit = (
    obj: THREE.Object3D,
    inheritedAreaId: string | undefined,
    insideHidden: boolean,
    insideNamedSubtree: boolean,
  ): void => {
    if (obj.userData?.colliderHelper === true) return;
    const nowHidden = insideHidden || !obj.visible;
    const matchesHiddenName = hiddenNameSet !== null && hiddenNameSet.has(obj.name);
    const inNamedSubtree = insideNamedSubtree || matchesHiddenName;
    const shownLater =
      obj.userData?.warmupShownLater === true || obj.userData?.warmupWhenHidden === true;
    const ownArea = typeof obj.userData?.areaId === 'string' ? obj.userData.areaId : undefined;
    const effectiveArea = ownArea ?? inheritedAreaId;
    const hiddenAllowedBySlot =
      includeHidden && (effectiveArea === undefined || targetSet.has(effectiveArea));
    if (nowHidden && !inNamedSubtree && !shownLater && hiddenNameSet === null && !hiddenAllowedBySlot) return;

    const matchesTargetArea =
      inNamedSubtree ||
      ((!nowHidden || shownLater || hiddenAllowedBySlot) &&
        ((effectiveArea !== undefined && targetSet.has(effectiveArea)) ||
          (includeUntagged && effectiveArea === undefined) ||
          (obj.layers.mask === 0 && (effectiveArea === undefined || !NON_FAR_DOOR_AREAS.has(effectiveArea)))));

    if (matchesTargetArea) {
      const meshLike = obj as THREE.Mesh & {
        isInstancedMesh?: boolean;
        isSkinnedMesh?: boolean;
        isPoints?: boolean;
        isLine?: boolean;
        isSprite?: boolean;
      };
      if (meshLike.isMesh || meshLike.isPoints || meshLike.isLine || meshLike.isSprite) {
        const mats = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
        let hasNewKey = false;
        for (const m of mats) {
          if (!m) continue;
          if (envMapOnly && !(m as THREE.MeshStandardMaterial).envMap) continue;
          const key = materialVariantKey(obj, m);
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
      visit(child, effectiveArea, nowHidden && !shownLater && !hiddenAllowedBySlot, inNamedSubtree);
    }
  };

  visit(worldRoot, undefined, false, false);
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
const queuedForUploadTextures = new WeakSet<THREE.Texture>();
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
  toneMapping?: THREE.ToneMapping;
  shadowMap?: { autoUpdate: boolean };
  xr?: { enabled: boolean; isPresenting?: boolean };
};

function materialVariantKey(obj: THREE.Object3D, mat: THREE.Material): string {
  const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
  return (
    `${mat.uuid}:${meshLike.isInstancedMesh ? 1 : 0}:${meshLike.isSkinnedMesh ? 1 : 0}:` +
    `${obj.receiveShadow ? 1 : 0}:${mat.side}:${mat.transparent ? 1 : 0}:${mat.forceSinglePass ? 1 : 0}`
  );
}

function meshVariantKey(obj: THREE.Object3D): string {
  const meshLike = obj as THREE.Mesh;
  const matField = meshLike.material;
  const mats = Array.isArray(matField) ? matField : matField ? [matField] : [];
  return mats.map((m) => (m ? materialVariantKey(obj, m) : '')).join('|');
}

function objectMaterialStateKey(obj: THREE.Object3D): string {
  const matField = (obj as THREE.Mesh).material;
  const mats = Array.isArray(matField) ? matField : matField ? [matField] : [];
  let key = '';
  for (const mat of mats) {
    if (!mat) continue;
    const envTex = (mat as THREE.MeshStandardMaterial).envMap;
    key +=
      `${mat.uuid}@${mat.version}` +
      `:s${mat.side}:t${mat.transparent ? 1 : 0}:f${mat.forceSinglePass ? 1 : 0}` +
      `:a${mat.alphaTest}:e${envTex ? envTex.uuid : ''}`;
    const rec = mat as unknown as Record<string, unknown>;
    for (const slot of TEXTURE_SLOTS) {
      const tex = rec[slot];
      if (tex && (tex as THREE.Texture).isTexture) {
        const t = tex as THREE.Texture;
        const hasImg = isTextureReadyForUpload(t) ? 1 : 0;
        const init = initializedTextures.has(t) || queuedForUploadTextures.has(t) ? 1 : 0;
        key += `,${slot}:${t.uuid}:${hasImg}${init}`;
      }
    }
    key += ';';
  }
  return key;
}

/**
 * Returns true when `tex` has pixel or compressed mipmap data ready for WebGL upload.
 * KTX2 placeholders (`new CompressedTexture([], 1, 1)`) have a truthy `{ width: 1, height: 1 }`
 * image before worker transcoding completes; requiring non-empty `mipmaps` prevents prematurely
 * marking them initialized before their real mipmaps arrive (Order 240).
 */
export function isTextureReadyForUpload(tex: THREE.Texture): boolean {
  if ((tex as THREE.CompressedTexture).isCompressedTexture) {
    const mips = (tex as THREE.CompressedTexture).mipmaps;
    return Array.isArray(mips) && mips.length > 0;
  }
  return Boolean(tex.image);
}

function collectReadyUninitializedTextures(obj: THREE.Object3D): THREE.Texture[] {
  const matField = (obj as THREE.Mesh).material;
  const mats = Array.isArray(matField) ? matField : matField ? [matField] : [];
  const out: THREE.Texture[] = [];
  const seen = new Set<THREE.Texture>();
  const maybeAdd = (val: unknown) => {
    if (!val || typeof val !== 'object' || !(val as THREE.Texture).isTexture) return;
    const t = val as THREE.Texture;
    if (seen.has(t) || initializedTextures.has(t) || !isTextureReadyForUpload(t)) return;
    seen.add(t);
    out.push(t);
  };
  for (const mat of mats) {
    if (!mat) continue;
    const rec = mat as unknown as Record<string, unknown>;
    for (const slot of TEXTURE_SLOTS) {
      maybeAdd(rec[slot]);
    }
    const uniforms = (mat as THREE.ShaderMaterial).uniforms;
    if (uniforms && typeof uniforms === 'object') {
      for (const u of Object.values(uniforms)) {
        maybeAdd(u?.value);
      }
    }
  }
  return out;
}

/** Uploads any ready (`isTextureReadyForUpload`) textures on `obj`'s materials that have not yet been initialized. */
export function initializeObjectTextures(renderer: WarmupRendererLike, obj: THREE.Object3D): number {
  if (typeof renderer.initTexture !== 'function') return 0;
  const ready = collectReadyUninitializedTextures(obj);
  let count = 0;
  for (const t of ready) {
    initializedTextures.add(t);
    try {
      renderer.initTexture(t);
      count += 1;
    } catch {
      // Ignore transient upload errors; Three.js uploads on first draw.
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

export interface EngineDeferredWarmupPass {
  /** Maximum unique-material meshes per slice for this pass (default 1). */
  batchSize?: number;
  /** Optional gate evaluated when this pass starts; if false, the pass is skipped. */
  shouldRun?: () => boolean;
  /** Hook run before compiling or JIT-drawing a slice (e.g. apply K=14 light pool). */
  onBeforeSlice?: () => void;
  /** Hook run in `finally` after compiling or JIT-drawing a slice (e.g. restore light pool). */
  onAfterSlice?: () => void;
  /** Optional fog variant to temporarily bind during compile/JIT (restored in `finally`). */
  fogVariant?: 'exp2';
  /** When true, compile against the direct framebuffer (`setRenderTarget(null)`) for TONE_MAPPING XR shaders. */
  directFramebuffer?: boolean;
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
  includeUntagged?: boolean;
  includeHidden?: boolean;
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
  /** Minimum frames to wait between XR Phase A compile launches to avoid GPU driver queue stalls (Order 240). */
  xrCompileCooldownFrames?: number;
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
  meshes: THREE.Object3D[];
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
  syntheticDispose?: (() => void) | null;
}

/** Detached 1x1-texture warmup proxy for `escape_hero_doorway_masonry_pbr` (Order 495dc). */
export function buildBurialDoorwayMasonryWarmupProxy(): { mesh: THREE.Mesh; dispose: () => void } {
  const geom = new THREE.BoxGeometry(0.1, 0.1, 0.1);
  if (geom.attributes.uv && !geom.attributes.uv1) geom.setAttribute('uv1', geom.attributes.uv);
  const mkTex = (rgba: number[], cs: THREE.ColorSpace) => {
    const t = new THREE.DataTexture(new Uint8Array(rgba), 1, 1);
    t.colorSpace = cs;
    t.needsUpdate = true;
    return t;
  };
  const map = mkTex([128, 128, 128, 255], THREE.SRGBColorSpace);
  const normalMap = mkTex([128, 128, 255, 255], THREE.NoColorSpace);
  const orm = mkTex([255, 255, 0, 255], THREE.NoColorSpace);
  const mat = new THREE.MeshStandardMaterial({
    name: 'escape_hero_doorway_masonry_pbr',
    map, normalMap, aoMap: orm, aoMapIntensity: 0.85, roughnessMap: orm, metalnessMap: orm,
  });
  finishDoorwayMasonry(mat);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = 'escape_hero_doorway_masonry_warmup_proxy';
  return { mesh, dispose: () => { geom.dispose(); mat.dispose(); map.dispose(); normalMap.dispose(); orm.dispose(); } };
}

/**
 * Detached 1x1-texture warmup proxies for heavy Escape/Burial/Key Room materials that otherwise
 * trigger 300-700 ms main-thread shader links mid-session in Gallery/Key Room/Burial (Order 250).
 */
export function buildEscapeHeroBootWarmupProxies(): { meshes: THREE.Object3D[]; dispose: () => void } {
  const disposables: Array<{ dispose(): void }> = [];
  const mkTex = (rgba: number[], cs: THREE.ColorSpace) => {
    const t = new THREE.DataTexture(new Uint8Array(rgba), 1, 1);
    t.colorSpace = cs;
    t.needsUpdate = true;
    disposables.push(t);
    return t;
  };
  const map = mkTex([128, 128, 128, 255], THREE.SRGBColorSpace);
  const normalMap = mkTex([128, 128, 255, 255], THREE.NoColorSpace);
  const orm = mkTex([255, 255, 0, 255], THREE.NoColorSpace);

  const mkBox = () => {
    const g = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    if (g.attributes.uv && !g.attributes.uv1) g.setAttribute('uv1', g.attributes.uv);
    disposables.push(g);
    return g;
  };

  const meshes: THREE.Object3D[] = [];

  // 1. escape_hero_doorway_masonry_pbr (custom finishDoorwayMasonry)
  const doorwayProxy = buildBurialDoorwayMasonryWarmupProxy();
  disposables.push({ dispose: doorwayProxy.dispose });
  meshes.push(doorwayProxy.mesh);

  // 2. escape_hero_sand_mounds_pbr (custom finishGalleryDrifts + 2 morph targets + galleryDrift/Depth attrs)
  const sandGeom = mkBox();
  const vCount = sandGeom.attributes.position.count;
  sandGeom.setAttribute('galleryDrift', new THREE.Float32BufferAttribute(new Float32Array(vCount), 1));
  sandGeom.setAttribute('galleryDepth', new THREE.Float32BufferAttribute(new Float32Array(vCount), 1));
  const morphPos0 = new THREE.Float32BufferAttribute(new Float32Array(vCount * 3), 3);
  const morphPos1 = new THREE.Float32BufferAttribute(new Float32Array(vCount * 3), 3);
  const morphNorm0 = new THREE.Float32BufferAttribute(new Float32Array(vCount * 3), 3);
  const morphNorm1 = new THREE.Float32BufferAttribute(new Float32Array(vCount * 3), 3);
  sandGeom.morphAttributes.position = [morphPos0, morphPos1];
  sandGeom.morphAttributes.normal = [morphNorm0, morphNorm1];
  const sandMat = new THREE.MeshStandardMaterial({
    name: 'escape_hero_sand_mounds_pbr',
    map, normalMap, normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: orm, aoMapIntensity: 0.85, roughnessMap: orm, roughness: 1.0,
    metalnessMap: orm, metalness: 1.0,
    emissive: new THREE.Color(0x000000), emissiveIntensity: 0.0,
  });
  finishGalleryDrifts(sandMat);
  disposables.push(sandMat);
  const sandMesh = new THREE.Mesh(sandGeom, sandMat);
  sandMesh.name = 'escape_hero_sand_mounds_warmup_proxy';
  sandMesh.updateMorphTargets();
  meshes.push(sandMesh);

  // 3. escape_hero_falling_blocks_pbr (InstancedMesh + custom finishFallingBlocks)
  const fbGeom = mkBox();
  const fbMat = new THREE.MeshStandardMaterial({
    name: 'escape_hero_falling_blocks_pbr',
    map, normalMap, normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: orm, aoMapIntensity: 0.85, roughnessMap: orm, roughness: 1.0,
    metalnessMap: orm, metalness: 1.0,
    emissive: new THREE.Color(0x000000), emissiveIntensity: 0.0,
  });
  finishFallingBlocks(fbMat);
  disposables.push(fbMat);
  const fbInst = new THREE.InstancedMesh(fbGeom, fbMat, 1);
  fbInst.name = 'escape_hero_falling_blocks_warmup_proxy';
  fbInst.setMatrixAt(0, new THREE.Matrix4());
  meshes.push(fbInst);

  // 4. escape_hero_toppling_column_pbr (custom finishTopplingColumn), tomb_prop_offering_bowl_pbr,
  //    hands_forged_iron_holder_glb, and burial_mummy_mat (custom linen weave)
  for (const name of [
    'escape_hero_toppling_column_pbr',
    'tomb_prop_offering_bowl_pbr',
    'hands_forged_iron_holder_glb',
    'burial_mummy_mat',
  ]) {
    const g = mkBox();
    const m = new THREE.MeshStandardMaterial({
      name,
      map, normalMap, normalScale: new THREE.Vector2(1.0, 1.0),
      aoMap: orm, aoMapIntensity: 0.85, roughnessMap: orm, roughness: 1.0,
      metalnessMap: orm, metalness: 1.0,
      emissive: new THREE.Color(0x000000), emissiveIntensity: 0.0,
    });
    if (name === 'escape_hero_toppling_column_pbr') finishTopplingColumn(m);
    if (name === 'burial_mummy_mat') finishBurialMummyLinenWeave(m);
    disposables.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.name = `${name}_warmup_proxy`;
    meshes.push(mesh);
  }

  // 5. escape_fallen_king2_phong (MeshPhongMaterial matching heroLoader.ts)
  const kingGeom = mkBox();
  const kingMat = new THREE.MeshPhongMaterial({
    name: 'escape_fallen_king2_phong',
    map, aoMap: orm, aoMapIntensity: 0.85,
    specular: new THREE.Color(0x9a7a38), shininess: 52,
    emissive: new THREE.Color(0x000000), emissiveIntensity: 0.0,
  });
  disposables.push(kingMat);
  const kingMesh = new THREE.Mesh(kingGeom, kingMat);
  kingMesh.name = 'escape_fallen_king2_phong_warmup_proxy';
  meshes.push(kingMesh);

  // 6. escape_desert_sand_flood (MeshStandardMaterial + vertexColors + bumpMap + guardFloodBumpNormal)
  const floodGeom = mkBox();
  const floodVCount = floodGeom.attributes.position.count;
  floodGeom.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(floodVCount * 3).fill(1), 3));
  const floodMat = new THREE.MeshStandardMaterial({
    name: 'escape_desert_sand_flood',
    map, roughnessMap: orm, bumpMap: normalMap, bumpScale: 0.045,
    color: 0xd9ba8a, vertexColors: true, roughness: 0.92, metalness: 0.0,
  });
  guardFloodBumpNormal(floodMat);
  disposables.push(floodMat);
  const floodMesh = new THREE.Mesh(floodGeom, floodMat);
  floodMesh.name = 'escape_desert_sand_flood_warmup_proxy';
  meshes.push(floodMesh);

  // 7. escape_sand_curtain (MeshLambertMaterial + camfade_v4 custom shader)
  const curtainGeom = mkBox();
  const curtainMat = new THREE.MeshLambertMaterial({
    name: 'escape_sand_curtain',
    map, color: 0xe8d5b0, emissive: new THREE.Color(0xa68c60), emissiveIntensity: 0.48,
    transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false,
  });
  finishEscapeSandCurtain(curtainMat);
  disposables.push(curtainMat);
  const curtainMesh = new THREE.Mesh(curtainGeom, curtainMat);
  curtainMesh.name = 'escape_sand_curtain_warmup_proxy';
  meshes.push(curtainMesh);

  // 8. Order 265: Burial's refineDaisProps() clones `tomb_prop_offering_bowl_pbr` with
  //    `burial.dais.vesselFireRim.v2` (+48 vertex / +1,254 fragment chars), `hands_forged_iron_holder_glb`
  //    with `burial.dais.torchStandRim.v2` (+930 fragment chars), and `tomb_prop_canopic_jar_pbr` with
  //    `burial.canopic.alabasterVeins.v3` (none use USE_ENVMAP). Pre-compile those exact shader variants
  //    behind #loading so Burial's mount hits Three.js's WebGLPrograms cache instead of stalling 506-747 ms.
  const burialDaisRimSpecs: Array<{
    name: string;
    proxyName: string;
    finish: (m: THREE.MeshStandardMaterial) => void;
  }> = [
    {
      name: 'tomb_prop_offering_bowl_pbr',
      proxyName: 'tomb_prop_offering_bowl_pbr_vessel_rim_warmup_proxy',
      finish: finishBurialVesselFireRim,
    },
    {
      name: 'hands_forged_iron_holder_glb',
      proxyName: 'hands_forged_iron_holder_glb_torch_rim_warmup_proxy',
      finish: finishBurialTorchStandRim,
    },
    {
      name: 'tomb_prop_canopic_jar_pbr',
      proxyName: 'tomb_prop_canopic_jar_pbr_alabaster_warmup_proxy',
      finish: finishBurialCanopicAlabasterVeins,
    },
  ];
  for (const spec of burialDaisRimSpecs) {
    const g = mkBox();
    const m = new THREE.MeshStandardMaterial({
      name: spec.name,
      map, normalMap, normalScale: new THREE.Vector2(1.0, 1.0),
      aoMap: orm, aoMapIntensity: 0.85, roughnessMap: orm, roughness: 1.0,
      metalnessMap: orm, metalness: 1.0,
      emissive: new THREE.Color(0x000000), emissiveIntensity: 0.0,
    });
    spec.finish(m);
    disposables.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.name = spec.proxyName;
    meshes.push(mesh);
  }

  // Order 258: real Escape, Torch Holder, Offering Bowl, and Burial Mummy meshes all set
  // receiveShadow = true (USE_SHADOWMAP program key). Match that on every boot proxy so
  // Three.js WebGLPrograms hits 100% cache in XR instead of recompiling at keyroom_unlocked
  // and gallery_approaching.
  for (const obj of meshes) {
    obj.receiveShadow = true;
  }

  // 9. Order 262: remaining Escape unit materials that previously linked 6 programs in 1 s when
  //    the deferred `escape` unit mounted at z = -95.0 (gallery_scorpion_defeated 303-320 ms).
  //    `escape_desert_sand_cone` shares the exact WebGLProgram key with crackedSandstone,
  //    brokenLintel, starCeilingChunk, and gildedKing (all 5 receiveShadow = true).
  const coneGeom = mkBox();
  const coneMat = new THREE.MeshStandardMaterial({
    name: 'escape_desert_sand_cone',
    map,
    roughnessMap: orm,
    bumpMap: orm,
    bumpScale: 0.038,
    color: 0xd1b07d,
    roughness: 0.94,
    metalness: 0.0,
  });
  disposables.push(coneMat);
  const coneMesh = new THREE.Mesh(coneGeom, coneMat);
  coneMesh.name = 'escape_desert_sand_cone_warmup_proxy';
  coneMesh.receiveShadow = true;
  meshes.push(coneMesh);

  const hollowGeom = mkBox();
  const hollowMat = new THREE.MeshStandardMaterial({
    name: 'escape_king_hollow_interior',
    color: 0x16110e,
    roughness: 0.95,
    metalness: 0.05,
  });
  disposables.push(hollowMat);
  const hollowMesh = new THREE.Mesh(hollowGeom, hollowMat);
  hollowMesh.name = 'escape_king_hollow_interior_warmup_proxy';
  hollowMesh.receiveShadow = true;
  meshes.push(hollowMesh);

  // Escape meshes whose real scene instances have receiveShadow = false (default).
  const mkColoredBox = (withMouthWing = false): THREE.BoxGeometry => {
    const g = mkBox();
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    colors.fill(1);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (withMouthWing) {
      g.setAttribute('aMouthWing', new THREE.BufferAttribute(new Float32Array(count), 1));
    }
    return g;
  };

  const flagMat = new THREE.MeshLambertMaterial({
    name: 'escape_foreground_flagstones',
    color: 0xdccbb2,
    vertexColors: true,
    emissive: new THREE.Color(0x181410),
    emissiveIntensity: 0.02,
    map,
  });
  finishEscapeForegroundFlagstones(flagMat);
  disposables.push(flagMat);
  const flagMesh = new THREE.Mesh(mkColoredBox(), flagMat);
  flagMesh.name = 'escape_foreground_flagstones_warmup_proxy';
  meshes.push(flagMesh);

  const shardMat = new THREE.MeshStandardMaterial({
    name: 'escape_fallen_statue_shards',
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.52,
    flatShading: true,
  });
  disposables.push(shardMat);
  const shardMesh = new THREE.Mesh(mkColoredBox(), shardMat);
  shardMesh.name = 'escape_fallen_statue_shards_warmup_proxy';
  meshes.push(shardMesh);

  const s13aRockMat = new THREE.MeshLambertMaterial({
    name: 'escape_s13a_rock',
    color: 0xc4bcb0,
    vertexColors: true,
    map,
  });
  finishEscapeS13aRock(s13aRockMat);
  disposables.push(s13aRockMat);
  const s13aRockMesh = new THREE.Mesh(mkColoredBox(), s13aRockMat);
  s13aRockMesh.name = 'escape_s13a_rock_warmup_proxy';
  meshes.push(s13aRockMesh);

  const mouthRockMat = new THREE.MeshLambertMaterial({
    name: 'escape_mouth_rock',
    color: 0x9a9496,
    emissive: new THREE.Color(0x000000),
    vertexColors: true,
    map,
  });
  finishEscapeMouthRock(mouthRockMat);
  disposables.push(mouthRockMat);
  const mouthRockMesh = new THREE.Mesh(mkColoredBox(true), mouthRockMat);
  mouthRockMesh.name = 'escape_mouth_rock_warmup_proxy';
  meshes.push(mouthRockMesh);

  // 10. Order 262 #2: Burial Chamber's 6 custom GLSL materials (especially ~500-line burial_granite
  // and burial_stone) previously linked right during Key Room (keyroom_entry 255 ms,
  // keyroom_trap_active 270-297 ms) after ['burial', -62.0] mounted. Pre-compile all 6 behind
  // #loading with matching uv1 lightMap channel and receiveShadow = false.
  const burialLightMap = mkTex([0, 0, 0, 255], THREE.SRGBColorSpace);
  burialLightMap.channel = 1;
  for (const bName of BURIAL_CHAMBER_BOOT_WARMUP_MATERIALS) {
    const g = mkBox();
    const uvAttr = g.getAttribute('uv');
    if (uvAttr) g.setAttribute('uv1', uvAttr.clone());
    const isGold = bName === 'burial_gold';
    const isGranite = bName === 'burial_granite';
    const m = new THREE.MeshStandardMaterial({
      name: bName,
      map,
      normalMap,
      ...(isGold ? { normalScale: new THREE.Vector2(0.28, 0.28) } : {}),
      roughnessMap: orm,
      metalnessMap: orm,
      roughness: isGranite ? 0.50 : 1,
      metalness: 1,
      lightMap: burialLightMap,
      lightMapIntensity: 0,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    });
    finishBurialChamberMaterial(m, bName);
    disposables.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.name = `${bName}_warmup_proxy`;
    mesh.receiveShadow = false;
    meshes.push(mesh);
  }

  return {
    meshes,
    dispose: () => {
      for (let i = disposables.length - 1; i >= 0; i--) {
        try { disposables[i].dispose(); } catch { /* ignore */ }
      }
    },
  };
}

const CROSSING_OFFSCREEN_MAT_NAMES = new Set([
  'escape_hero_toppling_column_pbr', 'hands_forged_iron_holder_glb',
  'tomb_prop_offering_bowl_pbr', 'escape_fallen_king2_phong',
  'explorer_hands_mpfb_pbr', 'explorer_cuff_canvas_pbr',
  'explorer_cuff_leather_pbr',
]);

const BURIAL_K14_HIDDEN_WARMUP_MAT_NAMES = new Set([
  'burial_far_doorway_blocker_mat',
  'burial_mummy_mat',
  'pillars_flame_plume_baked',
  'escape_hero_sand_mounds_pbr',
  'escape_fallen_king2_phong',
  'escape_hero_toppling_column_pbr',
  'escape_hero_falling_blocks_pbr',
  'bridge_flame_plume_baked',
  'ramp_night_lintel_seal_mat',
]);

const PILLARS_BRIDGE_PRIORITY_AREAS = new Set(['6', '7', '8']);

function effectiveAreaIdOf(obj: THREE.Object3D): string | undefined {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const aid = cur.userData?.areaId;
    if (typeof aid === 'string') return aid;
    cur = cur.parent;
  }
  return undefined;
}

function hasBurialHiddenWarmupMat(obj: THREE.Object3D): boolean {
  const m = (obj as THREE.Mesh).material;
  if (!m) return false;
  for (const mat of Array.isArray(m) ? m : [m]) {
    if (mat && BURIAL_K14_HIDDEN_WARMUP_MAT_NAMES.has(mat.name)) return true;
  }
  return false;
}

function collectBurialHiddenWarmupMeshes(scene: THREE.Object3D): THREE.Object3D[] {
  const seen = new Set<string>();
  const out: THREE.Object3D[] = [];
  scene.traverse((obj) => {
    const m = (obj as THREE.Mesh).material;
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      if (!mat || !BURIAL_K14_HIDDEN_WARMUP_MAT_NAMES.has(mat.name)) continue;
      const key = mat.name === 'bridge_flame_plume_baked' ? meshVariantKey(obj) : mat.name;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(obj);
    }
  });
  return out;
}

/** Pre-links `CubemapToCubeUV` and `PMREMGGXConvolution` matching Gallery's `zoneCubeTarget` LOD_MAX (Order 495dj). */
export function prelinkPmremCubeShaders(renderer: WarmupRendererLike): (() => void) | null {
  const gl = renderer as unknown as Partial<THREE.WebGLRenderer>;
  if (typeof gl.getContext !== 'function' || typeof gl.setRenderTarget !== 'function' || typeof gl.getRenderTarget !== 'function') return null;
  const prevTarget = gl.getRenderTarget();
  const cubeTarget = new THREE.WebGLCubeRenderTarget(GALLERY_LIGHTING_CONFIG.filmPerGoldCaptureSize, { type: THREE.HalfFloatType });
  cubeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(gl as THREE.WebGLRenderer);
  let out: THREE.WebGLRenderTarget | null = null;
  try { out = pmrem.fromCubemap(cubeTarget.texture); } finally { out?.dispose(); cubeTarget.dispose(); gl.setRenderTarget(prevTarget); }
  return () => pmrem.dispose();
}

const VARIANT_KEYED_OFFSCREEN_MAT_NAMES = new Set([
  'hands_forged_iron_holder_glb',
  'tomb_prop_offering_bowl_pbr',
]);

/** Pre-links offscreen (`tm0:k14`/`tm0:k0`) cube-face materials matching Gallery's `zoneCubeCamera` state (Orders 495dj, 495dq, 240, 251). */
function prelinkCrossingOffscreenK14(
  ctx: EngineWarmupStepContext,
  req: EngineRoomWarmupSlotRequest,
  alreadyPrelinked?: Set<string>,
  maxTargets = Infinity,
  persistentRt?: THREE.WebGLRenderTarget,
  onAsyncPromise?: (p: Promise<unknown>) => void,
): number {
  if (typeof ctx.renderer.setRenderTarget !== 'function' || typeof ctx.renderer.getRenderTarget !== 'function') return 0;
  const seen = alreadyPrelinked ?? new Set<string>();
  const targets: THREE.Object3D[] = [];
  const firePointsKey = '__gallery_env_capture_fire_points__';
  ctx.scene.traverse((obj) => {
    if (targets.length >= maxTargets) return;
    if (obj.name === 'gallery_env_capture_fire_points' && !seen.has(firePointsKey)) {
      const childMesh = obj.children.find((c) => (c as THREE.Mesh).isMesh);
      if (childMesh) { seen.add(firePointsKey); targets.push(childMesh); }
      return;
    }
    const m = (obj as THREE.Mesh).material;
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      if (targets.length >= maxTargets) return;
      if (!mat || !CROSSING_OFFSCREEN_MAT_NAMES.has(mat.name)) continue;
      const key = VARIANT_KEYED_OFFSCREEN_MAT_NAMES.has(mat.name) ? meshVariantKey(obj) : mat.name;
      if (seen.has(key)) continue;
      seen.add(key);
      targets.push(obj);
    }
  });
  if (targets.length === 0) return 0;
  const inXr = ctx.renderer.xr?.isPresenting === true;
  const useAsync = inXr && typeof ctx.renderer.compileAsync === 'function';
  const ownsRt = !persistentRt;
  const rt = persistentRt ?? new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
  if (ownsRt) rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const prevTarget = ctx.renderer.getRenderTarget();
  const prevTm = ctx.renderer.toneMapping;
  const xr = ctx.renderer.xr as { enabled?: boolean } | undefined;
  const hadXrEnabled = xr !== undefined && typeof xr.enabled === 'boolean';
  const prevXr = hadXrEnabled ? xr.enabled : undefined;
  const savedVis = revealHiddenAncestors(ctx.scene, targets);
  const savedMasks: Array<{ obj: THREE.Object3D; mask: number }> = [];
  const asyncPromises: Array<Promise<unknown>> = [];
  try {
    req.onBeforeSlice?.();
    if (hadXrEnabled) xr.enabled = false;
    ctx.renderer.setRenderTarget(rt);
    ctx.renderer.toneMapping = THREE.NoToneMapping;
    for (const obj of targets) {
      if (obj.layers.mask === 0) { savedMasks.push({ obj, mask: obj.layers.mask }); obj.layers.mask = ctx.camera.layers.mask; }
      if (useAsync && typeof ctx.renderer.compileAsync === 'function') {
        const p = ctx.renderer.compileAsync(obj, ctx.camera, ctx.scene);
        if (p && typeof (p as Promise<unknown>).then === 'function') asyncPromises.push(p);
      } else {
        ctx.renderer.compile(obj, ctx.camera, ctx.scene);
      }
    }
  } finally {
    req.onAfterSlice?.();
    if (hadXrEnabled) xr.enabled = prevXr;
    ctx.renderer.toneMapping = prevTm;
    ctx.renderer.setRenderTarget(prevTarget);
    for (const e of savedMasks) e.obj.layers.mask = e.mask;
    for (const e of savedVis) e.obj.visible = e.visible;
    if (ownsRt && asyncPromises.length === 0) rt.dispose();
  }
  if (asyncPromises.length > 0 && onAsyncPromise) {
    onAsyncPromise(Promise.all(asyncPromises));
  }
  return targets.length;
}

const SCORPION_WARMUP_FOG_EXP2 = new THREE.FogExp2(0x140f0a, 0.015);

interface PendingCompileSlice {
  slice: THREE.Object3D[];
  done: boolean;
  requiresMainTarget: boolean;
  revealRoot: THREE.Object3D | null;
  allowHiddenAncestors: boolean;
  fogVariant?: 'exp2';
  directFramebuffer?: boolean;
  onBeforeSlice?: () => void;
  onAfterSlice?: () => void;
  onComplete: (renderer: WarmupRendererLike) => void;
}

function collectUniqueMaterialMeshes(root: THREE.Object3D): THREE.Object3D[] {
  const seen = new Set<string>();
  const meshes: THREE.Object3D[] = [];
  const visit = (obj: THREE.Object3D): void => {
    if (obj.userData?.colliderHelper === true) return;
    if (
      obj !== root &&
      !obj.visible &&
      obj.userData?.warmupShownLater !== true &&
      obj.userData?.warmupWhenHidden !== true
    ) return;
    const renderable = obj as THREE.Mesh & { isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
    if ((renderable.isMesh || renderable.isPoints || renderable.isLine || renderable.isSprite) && renderable.material) {
      const mats = Array.isArray(renderable.material) ? renderable.material : [renderable.material];
      let hasNew = false;
      for (const mat of mats) {
        if (!mat) continue;
        const key = materialVariantKey(obj, mat);
        if (!seen.has(key)) {
          seen.add(key);
          hasNew = true;
        }
      }
      if (hasNew) meshes.push(obj);
    }
    for (const child of obj.children) {
      visit(child);
    }
  };
  visit(root);
  return meshes;
}

function hasShownLaterAncestor(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.warmupShownLater === true || cur.userData?.warmupWhenHidden === true) {
      return true;
    }
    if (cur === stopAt) break;
    cur = cur.parent;
  }
  return false;
}

function hasHiddenAncestor(obj: THREE.Object3D, stopAt: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return true;
    if (cur === stopAt) break;
    cur = cur.parent;
  }
  return false;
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
  private lastCompileFrameToken = -1;
  private totalCompileSlices = 0;
  private totalJitSlices = 0;
  private pmremPrelinkDispose: (() => void) | null = null;
  private pmremPrelinked = false;
  private offscreenPrelinked = new Set<string>();
  private offscreenRt: THREE.WebGLRenderTarget | null = null;
  private pendingTextureUploads: THREE.Texture[] = [];
  private queuedTextures = new WeakSet<THREE.Texture>();

  private getOffscreenRt(): THREE.WebGLRenderTarget {
    if (!this.offscreenRt) {
      this.offscreenRt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
      this.offscreenRt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    }
    return this.offscreenRt;
  }

  private trackAsyncOffscreenCompile(p: Promise<unknown>): void {
    const pending: PendingCompileSlice = {
      slice: [],
      done: false,
      requiresMainTarget: false,
      revealRoot: null,
      allowHiddenAncestors: false,
      onComplete: () => {},
    };
    this.pendingCompile = pending;
    void p.then(
      () => { pending.done = true; },
      () => { pending.done = true; },
    );
  }

  /** Pre-compiles PMREMGenerator shaders once (ideally behind #loading in warmupHeadsetBoot, Order 240). */
  prelinkPmrem(renderer: WarmupRendererLike): void {
    if (this.pmremPrelinked) return;
    this.pmremPrelinked = true;
    this.pmremPrelinkDispose = prelinkPmremCubeShaders(renderer);
  }

  /**
   * Pre-links offscreen (`NoToneMapping`) cube-face variants for boot-present `CROSSING_OFFSCREEN_MAT_NAMES`
   * (e.g. `hands_forged_iron_holder_glb`) plus optional synthetic proxies behind `#loading` so Key Room
   * and Gallery never pay synchronous 450 ms `renderer.compile()` stalls mid-session (Order 250).
   */
  prelinkBootOffscreenTargets(
    renderer: WarmupRendererLike,
    scene: THREE.Scene,
    camera: THREE.Camera,
    extraObjects: readonly THREE.Object3D[] = [],
  ): number {
    if (
      typeof renderer.setRenderTarget !== 'function' ||
      typeof renderer.getRenderTarget !== 'function' ||
      typeof renderer.compile !== 'function'
    ) {
      return 0;
    }
    const targets: THREE.Object3D[] = [];
    const visit = (obj: THREE.Object3D) => {
      const m = (obj as THREE.Mesh).material;
      if (!m) return;
      for (const mat of Array.isArray(m) ? m : [m]) {
        if (!mat || !CROSSING_OFFSCREEN_MAT_NAMES.has(mat.name)) continue;
        const key = VARIANT_KEYED_OFFSCREEN_MAT_NAMES.has(mat.name) ? meshVariantKey(obj) : mat.name;
        if (this.offscreenPrelinked.has(key)) continue;
        this.offscreenPrelinked.add(key);
        targets.push(obj);
      }
    };
    scene.traverse(visit);
    for (const obj of extraObjects) {
      if (!targets.includes(obj)) targets.push(obj);
    }
    if (targets.length === 0) return 0;
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
    rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    const prevTarget = renderer.getRenderTarget();
    const prevTm = renderer.toneMapping;
    const xr = renderer.xr as { enabled?: boolean } | undefined;
    const hadXrEnabled = xr !== undefined && typeof xr.enabled === 'boolean';
    const prevXr = hadXrEnabled ? xr.enabled : undefined;
    const savedVis = revealHiddenAncestors(scene, targets);
    const savedMasks: Array<{ obj: THREE.Object3D; mask: number }> = [];
    try {
      if (hadXrEnabled) xr.enabled = false;
      renderer.setRenderTarget(rt);
      renderer.toneMapping = THREE.NoToneMapping;
      for (const obj of targets) {
        if (obj.layers.mask === 0) {
          savedMasks.push({ obj, mask: obj.layers.mask });
          obj.layers.mask = camera.layers.mask;
        }
        renderer.compile(obj, camera, scene);
      }
    } finally {
      if (hadXrEnabled) xr.enabled = prevXr;
      renderer.toneMapping = prevTm;
      renderer.setRenderTarget(prevTarget);
      for (const e of savedMasks) e.obj.layers.mask = e.mask;
      for (const e of savedVis) e.obj.visible = e.visible;
      rt.dispose();
    }
    return targets.length;
  }

  /** Enqueues a ready texture for budgeted per-frame GPU upload (Order 240). */
  enqueueTextureUpload(tex: THREE.Texture): void {
    if (!tex || initializedTextures.has(tex) || this.queuedTextures.has(tex)) return;
    if (!isTextureReadyForUpload(tex)) return;
    this.queuedTextures.add(tex);
    queuedForUploadTextures.add(tex);
    this.pendingTextureUploads.push(tex);
  }

  /** Uploads queued textures up to `maxCount` or `budgetMs` (whichever comes first, Order 240). */
  pumpTextureUploads(renderer: WarmupRendererLike, budgetMs = 2.5, maxCount = 2): number {
    if (this.pendingTextureUploads.length === 0 || typeof renderer.initTexture !== 'function') return 0;
    const t0 = realNowMs();
    let uploaded = 0;
    while (this.pendingTextureUploads.length > 0 && uploaded < maxCount) {
      if (uploaded > 0 && realNowMs() - t0 >= budgetMs) break;
      const tex = this.pendingTextureUploads.shift()!;
      if (initializedTextures.has(tex) || !isTextureReadyForUpload(tex)) continue;
      initializedTextures.add(tex);
      try {
        renderer.initTexture(tex);
        uploaded += 1;
      } catch {
        // Ignore transient upload errors; Three.js uploads on first draw.
      }
    }
    return uploaded;
  }

  enqueueDeferredObject(
    root: THREE.Object3D,
    opts?: EngineDeferredWarmupOptions,
  ): Promise<void> {
    const meshes = collectUniqueMaterialMeshes(root);
    if (meshes.length === 0) return Promise.resolve();
    const basePasses: readonly EngineDeferredWarmupPass[] =
      opts?.passes && opts.passes.length > 0 ? opts.passes : [{ batchSize: 1 }];
    const passes: readonly EngineDeferredWarmupPass[] =
      root.name === 'scorpion_root'
        ? [
            ...basePasses,
            // Order 495by / 495cm: warm all remaining fog x target combinations for scorpion
            // materials so first sight links 0 new programs on both desktop and headset:
            //   - offscreen + FogExp2 (desktop FogExp2 still/post-process views)
            //   - direct framebuffer + FogExp2 + CustomToneMapping (Order 495cm Quest FogExp2)
            //   - direct framebuffer + linear Fog + CustomToneMapping (live Quest XR walk)
            { ...basePasses[0], fogVariant: 'exp2' as const },
            { ...basePasses[0], fogVariant: 'exp2' as const, directFramebuffer: true },
            { ...basePasses[0], directFramebuffer: true },
          ]
        : basePasses;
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

  reset(): void {
    const dangling = this.deferredJobs;
    this.deferredJobs = [];
    for (const slot of this.roomSlots.values()) slot.syntheticDispose?.();
    this.roomSlots.clear();
    this.pmremPrelinkDispose?.();
    this.pmremPrelinkDispose = null;
    this.pmremPrelinked = false;
    this.offscreenPrelinked.clear();
    this.offscreenRt?.dispose();
    this.offscreenRt = null;
    this.pendingTextureUploads = [];
    this.queuedTextures = new WeakSet<THREE.Texture>();
    this.pendingCompile = null;
    this.lastSteppedFrameToken = -1;
    this.lastCompileFrameToken = -1;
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
        if (!hasMainTarget) this.pumpTextureUploads(ctx.renderer, 1.5, 1);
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

    // Order 240: enforce inter-compile cooldown in XR so back-to-back compileAsync launches
    // never pile up in the GPU driver queue and stall XR submitFrame.
    const inXr = ctx.renderer.xr?.isPresenting === true;
    const xrCooldown = ctx.xrCompileCooldownFrames ?? 0;
    if (
      inXr &&
      xrCooldown > 0 &&
      this.lastCompileFrameToken >= 0 &&
      ctx.frameToken - this.lastCompileFrameToken <= xrCooldown
    ) {
      this.lastSteppedFrameToken = ctx.frameToken;
      if (!hasMainTarget) this.pumpTextureUploads(ctx.renderer, 1.5, 1);
      return {
        phase: 'idle',
        compiledThisFrame: 0,
        jitThisFrame: 0,
        pendingDeferredJobs: this.deferredJobs.length,
      };
    }

    // Phase A (priority 1): deferred-object warm-up jobs (offscreen post-render only).
    if (!hasMainTarget && this.deferredJobs.length > 0) {
      const started = this.startNextDeferredCompileSlice(ctx);
      if (started > 0) {
        this.lastSteppedFrameToken = ctx.frameToken;
        this.lastCompileFrameToken = ctx.frameToken;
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
          this.lastCompileFrameToken = ctx.frameToken;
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

    if (!hasMainTarget) {
      this.pumpTextureUploads(ctx.renderer, 1.5, 1);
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
    const prevFog = ctx.scene.fog;
    const swappedFog = pending.fogVariant === 'exp2';
    try {
      if (swappedFog) ctx.scene.fog = SCORPION_WARMUP_FOG_EXP2;
      pending.onBeforeSlice?.();
      for (const obj of pending.slice) {
        if (obj.layers.mask === 0) {
          savedMasks.push({ obj, mask: obj.layers.mask });
          obj.layers.mask = ctx.camera.layers.mask;
        }
        if (inXr) {
          for (const tex of collectReadyUninitializedTextures(obj)) {
            this.enqueueTextureUpload(tex);
          }
        } else {
          initializeObjectTextures(ctx.renderer, obj);
        }
      }
      // On desktop, Sampler renders into an offscreen WebGLRenderTarget matching `getWarmupTarget()`.
      // In immersive XR (or direct-framebuffer TONE_MAPPING warmup), Three.js renders directly to
      // the main/XR framebuffer (`renderTarget === null`), so Phase A `compileAsync` already compiled
      // the exact shader variant; skip the offscreen JIT draw to avoid compiling an unused variant
      // or drawing into the live canvas.
      if (!inXr && !pending.directFramebuffer) {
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
      if (swappedFog) ctx.scene.fog = prevFog;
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
    fogVariant?: 'exp2',
    directFramebuffer?: boolean,
  ): void {
    const pending: PendingCompileSlice = {
      slice,
      done: false,
      requiresMainTarget,
      revealRoot,
      allowHiddenAncestors,
      fogVariant,
      directFramebuffer,
      onBeforeSlice,
      onAfterSlice,
      onComplete,
    };
    this.pendingCompile = pending;

    const savedVis = revealRoot ? revealHiddenAncestors(revealRoot, slice) : [];
    const savedMasks: Array<{ obj: THREE.Object3D; mask: number }> = [];
    const promises: Array<Promise<unknown>> = [];
    const inXr = ctx.renderer.xr?.isPresenting === true;
    const prevTarget =
      !inXr && typeof ctx.renderer.getRenderTarget === 'function'
        ? ctx.renderer.getRenderTarget()
        : null;
    const boundOffscreenTarget = !inXr && typeof ctx.renderer.setRenderTarget === 'function';
    const prevFog = ctx.scene.fog;
    const swappedFog = fogVariant === 'exp2';
    const prevToneMapping = ctx.renderer.toneMapping;
    const swappedToneMapping =
      Boolean(directFramebuffer) && !inXr && prevToneMapping === THREE.NoToneMapping;
    try {
      if (swappedFog) ctx.scene.fog = SCORPION_WARMUP_FOG_EXP2;
      if (swappedToneMapping) ctx.renderer.toneMapping = THREE.CustomToneMapping;
      if (boundOffscreenTarget) {
        ctx.renderer.setRenderTarget!(
          directFramebuffer ? null : (requiresMainTarget ? (ctx.warmupTarget ?? null) : getWarmupTarget()),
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
      if (swappedToneMapping) ctx.renderer.toneMapping = prevToneMapping;
      if (swappedFog) ctx.scene.fog = prevFog;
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
                ? Math.max(1, ctx.xrDoorHoldBatchSize ?? pass.batchSize ?? 1)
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
          pass.fogVariant,
          pass.directFramebuffer,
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
    const includeUntagged = req.includeUntagged === true;
    const includeHidden = req.includeHidden === true;

    let sig = '';
    try {
      req.onBeforeSlice?.();
      sig = visibleLightSignature(ctx.scene, ctx.camera);
    } finally {
      req.onAfterSlice?.();
    }

    if (state.warmedLightSig !== sig) {
      state.syntheticDispose?.();
      state.syntheticDispose = null;
      state.queue = collectWarmupMeshesForAreas(
        ctx.worldRoot,
        req.areaIds,
        hiddenNames,
        envMapOnly,
        includeUntagged,
        includeHidden,
      );
      if (req.id === 'pillarsBridgeK14') {
        const ahead: THREE.Object3D[] = [];
        const rest: THREE.Object3D[] = [];
        for (const obj of state.queue) {
          const aid = effectiveAreaIdOf(obj);
          if (aid !== undefined && PILLARS_BRIDGE_PRIORITY_AREAS.has(aid)) ahead.push(obj);
          else rest.push(obj);
        }
        state.queue = ahead.concat(rest);
      }
      if (req.id === 'burialK14' || req.id === 'pillarsBridgeK14') {
        const inXr = ctx.renderer.xr?.isPresenting === true;
        this.prelinkPmrem(ctx.renderer);
        const offscreenCompiled = prelinkCrossingOffscreenK14(
          ctx,
          req,
          this.offscreenPrelinked,
          inXr ? 1 : Infinity,
          inXr ? this.getOffscreenRt() : undefined,
          inXr ? (p) => this.trackAsyncOffscreenCompile(p) : undefined,
        );
        const queued = new Set(state.queue);
        const hiddenToPrepend: THREE.Object3D[] = [];
        for (const hiddenMesh of collectBurialHiddenWarmupMeshes(ctx.scene)) {
          if (!queued.has(hiddenMesh)) {
            queued.add(hiddenMesh);
            hiddenToPrepend.push(hiddenMesh);
          }
        }
        if (hiddenToPrepend.length > 0) {
          state.queue.unshift(...hiddenToPrepend);
        }
        const proxy = buildBurialDoorwayMasonryWarmupProxy();
        state.syntheticDispose = proxy.dispose;
        state.queue.unshift(proxy.mesh);
        if (inXr && offscreenCompiled > 0) {
          state.cursor = 0;
          state.warmedLightSig = sig;
          state.warmedObjectKeys = new WeakMap<THREE.Object3D, string>();
          state.jitWarmedKeys.clear();
          return offscreenCompiled;
        }
      }
      state.cursor = 0;
      state.warmedLightSig = sig;
      state.warmedObjectKeys = new WeakMap<THREE.Object3D, string>();
      state.jitWarmedKeys.clear();
    } else {
      if (
        (req.id === 'burialK14' || req.id === 'pillarsBridgeK14') &&
        ctx.renderer.xr?.isPresenting === true
      ) {
        // Order 240/251: in XR, drain remaining offscreen cube-face targets at most 1 per frame via compileAsync.
        const offscreenCompiled = prelinkCrossingOffscreenK14(
          ctx,
          req,
          this.offscreenPrelinked,
          1,
          this.getOffscreenRt(),
          (p) => this.trackAsyncOffscreenCompile(p),
        );
        if (offscreenCompiled > 0) return offscreenCompiled;
      }
      if (state.cursor >= state.queue.length) {
        if (
          (req.id === 'burialK14' || req.id === 'pillarsBridgeK14') &&
          ctx.renderer.xr?.isPresenting !== true
        ) {
          prelinkCrossingOffscreenK14(ctx, req, this.offscreenPrelinked);
        }
        const candidates = collectWarmupMeshesForAreas(
          ctx.worldRoot,
          req.areaIds,
          hiddenNames,
          envMapOnly,
          includeUntagged,
          includeHidden,
        );
        if (req.id === 'burialK14' || req.id === 'pillarsBridgeK14') {
          const seenCand = new Set(candidates);
          for (const hiddenMesh of collectBurialHiddenWarmupMeshes(ctx.scene)) {
            if (!seenCand.has(hiddenMesh)) {
              seenCand.add(hiddenMesh);
              candidates.push(hiddenMesh);
            }
          }
        }
        const fresh = candidates.filter((obj) => {
          const prevKey = state.warmedObjectKeys.get(obj);
          return prevKey === undefined || prevKey !== objectMaterialStateKey(obj);
        });
        if (fresh.length > 0) {
          state.queue = fresh;
          state.cursor = 0;
        }
      }
    }

    if (state.cursor >= state.queue.length) return 0;

    const inXr = ctx.renderer.xr?.isPresenting === true;
    const batchSize = Math.max(
      1,
      req.id === 'pillarsBridgeK14' && !inXr
        ? Math.max(req.batchSize, DEFAULT_WARMUP_BATCH_SIZE * 2)
        : req.batchSize,
    );
    const slice: THREE.Object3D[] = [];
    let needsHidden = false;
    while (state.cursor < state.queue.length && slice.length < batchSize) {
      const obj = state.queue[state.cursor];
      state.cursor += 1;
      const isNamedHidden =
        (hiddenNameSet !== null && hiddenNameSet.has(obj.name)) ||
        ((req.id === 'burialK14' || req.id === 'pillarsBridgeK14') && hasBurialHiddenWarmupMat(obj));
      const allowHidden =
        isNamedHidden ||
        includeHidden ||
        hasShownLaterAncestor(obj, ctx.worldRoot);
      if (!obj.visible && !allowHidden) {
        state.warmedObjectKeys.set(obj, objectMaterialStateKey(obj));
        continue;
      }
      slice.push(obj);
      if (isNamedHidden || hasHiddenAncestor(obj, ctx.worldRoot)) {
        needsHidden = true;
      }
    }

    if (slice.length === 0) return 0;

    this.dispatchCompileAsync(
      slice,
      needsHidden ? ctx.scene : null,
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
