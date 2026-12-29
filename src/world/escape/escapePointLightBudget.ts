/**
 * Escape-active PointLight count governor (Ruling 538ax).
 *
 * When `escapeActive` flips true at `escape_burial_start`, room-bounds PointLight
 * culling is bypassed so all rooms down the 115 m tomb axis are drawn together.
 * Facing `+Z` from Burial places 25+ lit PointLights simultaneously inside the
 * camera frustum, pushing `ConstantPointLightPool` (`targetCount = 14`) above its
 * target (`25 -> 24 -> 23 -> ... -> 14`) and forcing Three.js to recompile ~80-105
 * shader programs every few frames.
 *
 * This controller runs only while `escapeActive` is true, never mutates `.visible`
 * on any light (Ruling 529f(3)), and caps active non-pad PointLights in the scene
 * to `CONSTANT_POINT_LIGHT_TARGET` (14) by temporarily setting `intensity = 0` on
 * the farthest excess lights (40-160 m away in distant rooms) while preserving
 * their saved intensities for clean restoration on the next tick or when escape
 * becomes inactive.
 */

import * as THREE from 'three';
import { isTextureReadyForUpload } from '../../scene/roomWarmup';
import { CONSTANT_POINT_LIGHT_TARGET } from '../../scene/lightCulling';

export const ESCAPE_MAX_ACTIVE_POINT_LIGHTS = CONSTANT_POINT_LIGHT_TARGET;

function findAncestorScene(obj: THREE.Object3D): THREE.Scene | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if ((cur as THREE.Scene).isScene) return cur as THREE.Scene;
    cur = cur.parent;
  }
  return null;
}

function isPointLightPad(light: THREE.PointLight): boolean {
  return (
    light.name.startsWith('engine_point_light_pad_') ||
    light.userData?.part === 'engine_point_light_pad'
  );
}

export interface EscapePointLightBudgetStats {
  readonly activeBefore: number;
  readonly suppressed: number;
  readonly activeAfter: number;
}

export class EscapePointLightBudgetController {
  private readonly maxActive: number;
  private readonly suppressed = new Map<THREE.PointLight, number>();
  private readonly tmpPos = new THREE.Vector3();

  constructor(maxActive: number = ESCAPE_MAX_ACTIVE_POINT_LIGHTS) {
    this.maxActive = Math.max(1, Math.floor(maxActive));
  }

  /** Restores any PointLight intensities suppressed on the prior frame. */
  restore(): void {
    for (const [light, saved] of this.suppressed.entries()) {
      if (light.intensity === 0) {
        light.intensity = saved;
      }
    }
    this.suppressed.clear();
  }

  /**
   * Enforces at most `maxActive` non-pad active PointLights in the ancestor scene
   * while `active === true`. Always restores prior suppressions first so unit
   * updates see true intensities and deactivating escape leaves the scene untouched.
   */
  apply(
    rootObj: THREE.Object3D,
    active: boolean,
    eyePos: readonly [number, number, number] | null,
  ): EscapePointLightBudgetStats {
    this.restore();
    if (!active) {
      return { activeBefore: 0, suppressed: 0, activeAfter: 0 };
    }

    const scene = findAncestorScene(rootObj);
    if (!scene) {
      return { activeBefore: 0, suppressed: 0, activeAfter: 0 };
    }

    const candidates: Array<{ light: THREE.PointLight; score: number }> = [];
    const hasEye =
      eyePos !== null &&
      Number.isFinite(eyePos[0]) &&
      Number.isFinite(eyePos[1]) &&
      Number.isFinite(eyePos[2]);
    const ex = hasEye ? eyePos[0] : 0;
    const ey = hasEye ? eyePos[1] : 0;
    const ez = hasEye ? eyePos[2] : 0;

    scene.traverseVisible((obj) => {
      if ((obj as THREE.PointLight).isPointLight !== true) return;
      const light = obj as THREE.PointLight;
      if (isPointLightPad(light)) return;
      const c = light.color;
      if (light.intensity <= 0 || (c.r === 0 && c.g === 0 && c.b === 0)) return;

      let score: number;
      if (light.castShadow) {
        score = -1e9;
      } else if (hasEye) {
        light.getWorldPosition(this.tmpPos);
        const dist = Math.hypot(this.tmpPos.x - ex, this.tmpPos.y - ey, this.tmpPos.z - ez);
        const reach = light.distance > 0 ? light.distance : 30;
        // Negative margin means the eye is inside the light's sphere of influence.
        score = dist - reach;
      } else {
        score = -light.intensity;
      }
      candidates.push({ light, score });
    });

    const activeBefore = candidates.length;
    if (activeBefore <= this.maxActive) {
      return { activeBefore, suppressed: 0, activeAfter: activeBefore };
    }

    candidates.sort((a, b) => a.score - b.score);
    let suppressedCount = 0;
    for (let i = this.maxActive; i < candidates.length; i++) {
      const light = candidates[i]!.light;
      this.suppressed.set(light, light.intensity);
      light.intensity = 0;
      suppressedCount += 1;
    }

    return {
      activeBefore,
      suppressed: suppressedCount,
      activeAfter: activeBefore - suppressedCount,
    };
  }

  dispose(): void {
    this.restore();
  }
}

/**
 * Collects one representative mesh per unique material under `root` (regardless of
 * current `.visible` flags) so hidden escape-only meshes can be shader-compiled
 * ahead of `escape_burial_start` without flashing `root.visible = true`.
 */
export function collectUniqueMaterialMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const seen = new Set<THREE.Material>();
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    let hasNew = false;
    for (const mat of mats) {
      if (mat && !seen.has(mat)) {
        seen.add(mat);
        hasNew = true;
      }
    }
    if (hasNew) meshes.push(mesh);
  });
  return meshes;
}

export interface EscapeInPassWarmupOptions {
  /** Warmup only runs when camera world Z is in [minZ, maxZ]. Default: [-109.5, -96.0] (quiet Gallery/Burial walk). */
  readonly minZ?: number;
  readonly maxZ?: number;
  /** Unique-material meshes compiled per render frame. Default: 1. */
  readonly batchSize?: number;
  /**
   * Additional tomb-axis `areaId`s whose unique-material meshes should also be compiled and
   * offscreen-JIT-warmed at the active K=14 point-light count before `escape_burial_start`
   * turns `+Z` down the axis (e.g. `['8', '7', '6', '5', '4', '3']`). Default: none.
   */
  readonly returnAxisAreaIds?: readonly string[];
  /** Run a tiny 4x4 HalfFloat offscreen render per batch to trigger texture upload & PSO JIT. Default: false. */
  readonly jitOffscreen?: boolean;
  /**
   * Standing lid-open pre-warm window (Rulings 538eg / 538qd): begins when Door 5 opens
   * (`isDoor5Open(scene)`, outside the `gallery_scorpion_fight` band) OR when the eye is
   * within `lidOpenSarcophagusRadiusM` (default 3.0 m) of `lidOpenSarcophagusCenter`
   * (default `[0.0, -2.625, -110.25]`), whichever is first (plus optional `lidOpenMaxZ`).
   * After skipping `lidOpenSkipFrames` frames, warms at most 1 escape-only mesh per frame
   * via `compile` + aimed 4x4 offscreen render + 1x1 `readPixels`.
   */
  readonly lidOpenMaxZ?: number;
  readonly lidOpenSkipFrames?: number;
  readonly lidOpenSarcophagusCenter?: readonly [number, number, number] | null;
  readonly lidOpenSarcophagusRadiusM?: number;
  readonly isDoor5Open?: ((scene: THREE.Scene) => boolean) | null;
  readonly scorpionFightExcludeMinZ?: number;
  readonly scorpionFightExcludeMaxZ?: number;
  readonly collectLidOpenMeshes?: (scene: THREE.Scene) => readonly THREE.Object3D[];
}

const WARMUP_TEXTURE_KEYS = [
  'map',
  'alphaMap',
  'roughnessMap',
  'metalnessMap',
  'bumpMap',
  'normalMap',
  'emissiveMap',
  'aoMap',
  'envMap',
] as const;

function collectReadyObjectMaterialTextures(
  obj: THREE.Object3D,
  seen: WeakSet<THREE.Texture>,
  out: THREE.Texture[],
): void {
  const matField = (obj as { material?: THREE.Material | THREE.Material[] }).material;
  if (!matField) return;
  const mats = Array.isArray(matField) ? matField : [matField];
  const maybeAdd = (val: unknown) => {
    if (!val || typeof val !== 'object' || !(val as THREE.Texture).isTexture) return;
    const tex = val as THREE.Texture;
    if (seen.has(tex) || !isTextureReadyForUpload(tex)) return;
    seen.add(tex);
    out.push(tex);
  };
  for (const mat of mats) {
    if (!mat) continue;
    const rec = mat as unknown as Record<string, unknown>;
    for (const key of WARMUP_TEXTURE_KEYS) {
      maybeAdd(rec[key]);
    }
    const uniforms = (mat as { uniforms?: Record<string, { value?: unknown }> }).uniforms;
    if (uniforms) {
      for (const u of Object.values(uniforms)) {
        maybeAdd(u?.value);
      }
    }
  }
}

function initObjectMaterialTextures(renderer: THREE.WebGLRenderer, obj: THREE.Object3D): void {
  if (typeof renderer.initTexture !== 'function') return;
  const matField = (obj as { material?: THREE.Material | THREE.Material[] }).material;
  if (!matField) return;
  const mats = Array.isArray(matField) ? matField : [matField];
  for (const mat of mats) {
    if (!mat) continue;
    const rec = mat as unknown as Record<string, unknown>;
    for (const key of WARMUP_TEXTURE_KEYS) {
      const tex = rec[key];
      if (tex && typeof tex === 'object' && (tex as THREE.Texture).isTexture && isTextureReadyForUpload(tex as THREE.Texture)) {
        try {
          renderer.initTexture(tex as THREE.Texture);
        } catch {
          // Ignore transient upload errors; Three.js uploads on first draw.
        }
      }
    }
    const uniforms = (mat as { uniforms?: Record<string, { value?: unknown }> }).uniforms;
    if (uniforms) {
      for (const u of Object.values(uniforms)) {
        const val = u?.value;
        if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
          try {
            renderer.initTexture(val as THREE.Texture);
          } catch {
            // Ignore transient upload errors; Three.js uploads on first draw.
          }
        }
      }
    }
  }
}

export interface EscapeInPassWarmupHandle {
  readonly driver: THREE.Mesh;
  readonly getRemaining: () => number;
  readonly isDone: () => boolean;
  /** Order 302: upload at most one queued XR collapse/escape texture per frame after render. */
  readonly pumpXrTextureUpload: (renderer: Pick<THREE.WebGLRenderer, 'initTexture'> | null | undefined) => boolean;
  readonly getPendingXrTextureCount: () => number;
  readonly dispose: () => void;
}

const WARMUP_LAYER_BIT = 1 << 30;
const NOOP_RENDER_HOOK = (): void => {};

function collectUniqueMaterialMeshesForAreas(
  scene: THREE.Scene,
  areaIds: readonly string[],
  seenKeys: Set<string>,
): THREE.Object3D[] {
  const areaOrder = new Map<string, number>();
  for (let i = 0; i < areaIds.length; i++) areaOrder.set(areaIds[i]!, i);
  const wildcardIdx = areaOrder.get('*');
  const buckets: THREE.Object3D[][] = areaIds.map(() => []);

  const visit = (obj: THREE.Object3D, inheritedAreaId: string | undefined): void => {
    if (!obj.visible) return;
    if (obj.userData?.colliderHelper === true) return;
    if (obj.name === 'escape_shader_warmup_driver') return;
    const ownArea = typeof obj.userData?.areaId === 'string' ? obj.userData.areaId : undefined;
    const effectiveArea = ownArea ?? inheritedAreaId;
    const bucketIdx =
      effectiveArea !== undefined
        ? (areaOrder.get(effectiveArea) ?? wildcardIdx)
        : wildcardIdx;
    if (bucketIdx !== undefined) {
      const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
      if ((meshLike.isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Sprite).isSprite) && meshLike.material) {
        const mats = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
        let hasNew = false;
        for (const mat of mats) {
          if (!mat) continue;
          const key = `${mat.uuid}:${meshLike.isInstancedMesh ? 1 : 0}:${meshLike.isSkinnedMesh ? 1 : 0}:${obj.receiveShadow ? 1 : 0}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            hasNew = true;
          }
        }
        if (hasNew) buckets[bucketIdx]!.push(obj);
      }
    }
    for (let i = 0; i < obj.children.length; i++) {
      visit(obj.children[i]!, effectiveArea);
    }
  };
  visit(scene, undefined);

  const out: THREE.Object3D[] = [];
  for (let i = 0; i < buckets.length; i++) {
    const b = buckets[i]!;
    for (let j = 0; j < b.length; j++) out.push(b[j]!);
  }
  return out;
}

const _warmupSphere = new THREE.Sphere();
const _warmupCenter = new THREE.Vector3();
const _warmupInstMat = new THREE.Matrix4();
const _warmupWorldMat = new THREE.Matrix4();
const _warmupPixelBuf = new Float32Array(4);

function aimWarmupCameraAtObject(
  obj: THREE.Object3D,
  warmupCam: THREE.PerspectiveCamera,
): void {
  obj.updateWorldMatrix(true, false);
  const meshLike = obj as THREE.Mesh & {
    isInstancedMesh?: boolean;
    count?: number;
    getMatrixAt?: (index: number, matrix: THREE.Matrix4) => void;
  };
  let hasSphere = false;
  let radius = 1.0;

  const geom = meshLike.geometry;
  if (geom) {
    if (!geom.boundingSphere) {
      try {
        geom.computeBoundingSphere();
      } catch {
        // Ignore custom geometries without standard position attributes.
      }
    }
    if (geom.boundingSphere && Number.isFinite(geom.boundingSphere.radius)) {
      _warmupSphere.copy(geom.boundingSphere);
      if (meshLike.isInstancedMesh && typeof meshLike.getMatrixAt === 'function' && (meshLike.count ?? 0) > 0) {
        meshLike.getMatrixAt(0, _warmupInstMat);
        _warmupWorldMat.multiplyMatrices(obj.matrixWorld, _warmupInstMat);
        _warmupSphere.applyMatrix4(_warmupWorldMat);
      } else {
        _warmupSphere.applyMatrix4(obj.matrixWorld);
      }
      if (
        Number.isFinite(_warmupSphere.center.x) &&
        Number.isFinite(_warmupSphere.center.y) &&
        Number.isFinite(_warmupSphere.center.z)
      ) {
        _warmupCenter.copy(_warmupSphere.center);
        radius = Math.max(0.25, _warmupSphere.radius);
        hasSphere = true;
      }
    }
  }

  if (!hasSphere) {
    obj.getWorldPosition(_warmupCenter);
  }

  const dist = Math.max(1.5, Math.min(radius * 1.45, 40));
  const yOffset =
    _warmupCenter.y < 2.8 ? Math.max(0.45, Math.min(radius * 0.35, 6)) : -Math.max(0.45, Math.min(radius * 0.35, 6));
  warmupCam.fov = 65;
  warmupCam.aspect = 1;
  warmupCam.near = Math.max(0.05, dist * 0.05);
  warmupCam.far = Math.max(200, dist + radius * 4 + 20);
  warmupCam.position.set(_warmupCenter.x, _warmupCenter.y + yOffset, _warmupCenter.z - dist);
  warmupCam.up.set(0, 1, 0);
  warmupCam.lookAt(_warmupCenter);
  warmupCam.updateMatrixWorld(true);
  warmupCam.updateProjectionMatrix();
}

function jitWarmupBatchOffscreen(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  batch: readonly THREE.Object3D[],
  warmupTarget: THREE.WebGLRenderTarget,
  warmupCam: THREE.PerspectiveCamera,
): void {
  if (
    batch.length === 0 ||
    typeof renderer.render !== 'function' ||
    typeof renderer.getRenderTarget !== 'function' ||
    typeof renderer.setRenderTarget !== 'function'
  ) {
    return;
  }

  warmupCam.matrixWorld.copy(camera.matrixWorld);
  warmupCam.matrixWorldInverse.copy(camera.matrixWorldInverse);
  warmupCam.projectionMatrix.copy(camera.projectionMatrix);
  warmupCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  warmupCam.layers.mask = WARMUP_LAYER_BIT;

  // Collect active lights BEFORE temporarily un-hiding batch ancestors (e.g. escapeRoot),
  // otherwise hidden escape PointLights enter WARMUP_LAYER_BIT, inflate NUM_POINT_LIGHTS,
  // and force every warmed material to compile a second, unused shader variant.
  const savedLights: Array<{ light: THREE.Light; mask: number }> = [];
  const camMask = camera.layers.mask;
  scene.traverseVisible((o) => {
    if ((o as THREE.Light).isLight && (o.layers.mask & camMask) !== 0) {
      savedLights.push({ light: o as THREE.Light, mask: o.layers.mask });
      o.layers.mask |= WARMUP_LAYER_BIT;
    }
  });

  const savedObjs: Array<{ obj: THREE.Object3D; mask: number; frustumCulled: boolean }> = [];
  const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
  const seenVis = new Set<THREE.Object3D>();
  for (const obj of batch) {
    savedObjs.push({ obj, mask: obj.layers.mask, frustumCulled: obj.frustumCulled });
    obj.layers.mask |= WARMUP_LAYER_BIT;
    obj.frustumCulled = false;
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

  const prevTarget = renderer.getRenderTarget();
  const prevShadow = renderer.shadowMap ? renderer.shadowMap.autoUpdate : true;
  const prevXr = renderer.xr ? renderer.xr.enabled : false;
  const prevSkipEnv = scene.userData.skipEnvCapture;
  const prevOnBefore = scene.onBeforeRender;
  const prevOnAfter = scene.onAfterRender;
  try {
    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;
    if (renderer.xr) renderer.xr.enabled = false;
    scene.userData.skipEnvCapture = true;
    scene.onBeforeRender = NOOP_RENDER_HOOK;
    scene.onAfterRender = NOOP_RENDER_HOOK;
    renderer.setRenderTarget(warmupTarget);
    renderer.render(scene, warmupCam);
  } catch {
    // Ignore transient offscreen warmup errors.
  } finally {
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

/**
 * Warms a single escape-only mesh via an aimed 4x4 offscreen render + 1x1 `readPixels`
 * commit (used strictly 1-per-frame during standing `burial_lid_open` frames `f0460..f0466`).
 */
function jitWarmupSingleObjectOffscreen(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  obj: THREE.Object3D,
  warmupTarget: THREE.WebGLRenderTarget,
  warmupCam: THREE.PerspectiveCamera,
): void {
  if (
    typeof renderer.render !== 'function' ||
    typeof renderer.getRenderTarget !== 'function' ||
    typeof renderer.setRenderTarget !== 'function'
  ) {
    return;
  }

  warmupCam.layers.mask = WARMUP_LAYER_BIT;

  const savedLights: Array<{ light: THREE.Light; mask: number }> = [];
  const camMask = camera.layers.mask;
  scene.traverseVisible((o) => {
    if ((o as THREE.Light).isLight && (o.layers.mask & camMask) !== 0) {
      savedLights.push({ light: o as THREE.Light, mask: o.layers.mask });
      o.layers.mask |= WARMUP_LAYER_BIT;
    }
  });

  const savedMask = obj.layers.mask;
  const savedFrustumCulled = obj.frustumCulled;
  const savedVis: Array<{ obj: THREE.Object3D; visible: boolean }> = [];
  obj.layers.mask |= WARMUP_LAYER_BIT;
  obj.frustumCulled = false;
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) {
      savedVis.push({ obj: cur, visible: cur.visible });
      cur.visible = true;
    }
    cur = cur.parent;
  }

  const prevTarget = renderer.getRenderTarget();
  const prevShadow = renderer.shadowMap ? renderer.shadowMap.autoUpdate : true;
  const prevXr = renderer.xr ? renderer.xr.enabled : false;
  const prevAutoClear = renderer.autoClear;
  const prevSkipEnv = scene.userData.skipEnvCapture;
  const prevOnBefore = scene.onBeforeRender;
  const prevOnAfter = scene.onAfterRender;
  try {
    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;
    if (renderer.xr) renderer.xr.enabled = false;
    renderer.autoClear = true;
    scene.userData.skipEnvCapture = true;
    scene.onBeforeRender = NOOP_RENDER_HOOK;
    scene.onAfterRender = NOOP_RENDER_HOOK;
    renderer.setRenderTarget(warmupTarget);
    aimWarmupCameraAtObject(obj, warmupCam);
    renderer.render(scene, warmupCam);
    const gl = typeof renderer.getContext === 'function' ? renderer.getContext() : null;
    if (gl && typeof gl.readPixels === 'function') {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, _warmupPixelBuf);
    }
  } catch {
    // Ignore transient single-mesh offscreen warmup errors.
  } finally {
    scene.onBeforeRender = prevOnBefore;
    scene.onAfterRender = prevOnAfter;
    scene.userData.skipEnvCapture = prevSkipEnv;
    renderer.autoClear = prevAutoClear;
    renderer.setRenderTarget(prevTarget);
    if (renderer.shadowMap) renderer.shadowMap.autoUpdate = prevShadow;
    if (renderer.xr) renderer.xr.enabled = prevXr;
    for (const entry of savedLights) {
      entry.light.layers.mask = entry.mask;
    }
    for (let j = savedVis.length - 1; j >= 0; j--) {
      savedVis[j]!.obj.visible = savedVis[j]!.visible;
    }
    obj.layers.mask = savedMask;
    obj.frustumCulled = savedFrustumCulled;
  }
}

/**
 * Creates a zero-area, non-writing warmup driver mesh whose `onBeforeRender` pre-compiles
 * `batchSize` (default 1) unique-material Escape meshes per main-pass render frame while
 * the linear offscreen render target and `ConstantPointLightPool` (14 point lights) are
 * already bound, strictly inside the quiet Gallery-to-Burial window `z in [-109.5, -96.0]`
 * (after Gallery far-bay f0413..f0417 and before Burial lid-slide f0458..f0465).
 * Automatically hides and detaches itself once all Escape materials are compiled.
 */
export function createEscapeInPassWarmupDriver(
  escapeRoot: THREE.Object3D,
  options: EscapeInPassWarmupOptions = {},
): EscapeInPassWarmupHandle {
  const minZ = options.minZ ?? -109.5;
  const maxZ = options.maxZ ?? -96.0;
  const batchSize = Math.max(1, Math.floor(options.batchSize ?? 1));
  const returnAxisAreaIds =
    options.returnAxisAreaIds && options.returnAxisAreaIds.length > 0
      ? options.returnAxisAreaIds
      : null;
  const jitOffscreen = options.jitOffscreen === true;
  const collectLidOpenMeshes = options.collectLidOpenMeshes ?? null;
  const lidOpenMaxZ = options.lidOpenMaxZ;
  const lidOpenSkipFrames = Math.max(0, Math.floor(options.lidOpenSkipFrames ?? 2));
  const lidOpenSarcophagusCenter: readonly [number, number, number] | null =
    options.lidOpenSarcophagusCenter === undefined
      ? [0.0, -2.625, -110.25]
      : options.lidOpenSarcophagusCenter;
  const lidOpenSarcophagusRadiusM = Math.max(0, options.lidOpenSarcophagusRadiusM ?? 3.0);
  const scorpionFightExcludeMinZ = options.scorpionFightExcludeMinZ ?? -97.5;
  const scorpionFightExcludeMaxZ = options.scorpionFightExcludeMaxZ ?? -93.0;
  let cachedBurialGroup: THREE.Object3D | null = null;
  const defaultIsDoor5Open = (scene: THREE.Scene): boolean => {
    if (!cachedBurialGroup) {
      cachedBurialGroup = scene.getObjectByName('area_8_burial') ?? null;
    }
    if (!cachedBurialGroup) return false;
    for (let p: THREE.Object3D | null = cachedBurialGroup; p; p = p.parent) {
      if (!p.visible) return false;
    }
    return true;
  };
  const isDoor5Open =
    options.isDoor5Open === undefined ? defaultIsDoor5Open : options.isDoor5Open;
  let lidOpenStarted = false;
  const queue: THREE.Object3D[] = collectUniqueMaterialMeshes(escapeRoot);
  const seenKeys = new Set<string>();
  for (const obj of queue) {
    const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
    const mats = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
    for (const mat of mats) {
      if (mat) {
        seenKeys.add(`${mat.uuid}:${meshLike.isInstancedMesh ? 1 : 0}:${meshLike.isSkinnedMesh ? 1 : 0}:${obj.receiveShadow ? 1 : 0}`);
      }
    }
  }
  if (returnAxisAreaIds !== null) {
    escapeRoot.traverse((obj) => {
      if (obj.userData?.colliderHelper === true) return;
      const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
      if (!((obj as THREE.Points).isPoints || (obj as THREE.Sprite).isSprite || meshLike.isMesh) || !meshLike.material) {
        return;
      }
      const mats = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
      let hasNew = false;
      for (const mat of mats) {
        if (!mat) continue;
        const key = `${mat.uuid}:${meshLike.isInstancedMesh ? 1 : 0}:${meshLike.isSkinnedMesh ? 1 : 0}:${obj.receiveShadow ? 1 : 0}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          hasNew = true;
        }
      }
      if (hasNew) queue.push(obj);
    });
  }
  let collectedReturnAxis = returnAxisAreaIds === null;
  let collectedLidOpen = collectLidOpenMeshes === null;
  let lidOpenSkipped = 0;
  const lidOpenQueue: THREE.Object3D[] = [];
  let warmupTarget: THREE.WebGLRenderTarget | null = null;
  let warmupCam: THREE.PerspectiveCamera | null = null;
  let inWarmupRender = false;

  const isAllDone = (): boolean =>
    queue.length === 0 && collectedReturnAxis && lidOpenQueue.length === 0 && collectedLidOpen;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const material = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    opacity: 0,
  });
  material.name = 'escape_shader_warmup_driver_mat';

  const driver = new THREE.Mesh(geometry, material);
  driver.name = 'escape_shader_warmup_driver';
  driver.frustumCulled = false;
  driver.castShadow = false;
  driver.receiveShadow = false;
  driver.renderOrder = 1_000_000;
  driver.visible = !isAllDone();

  const tmpCamPos = new THREE.Vector3();
  const xrTextureQueue: THREE.Texture[] = [];
  const xrQueuedTextures = new WeakSet<THREE.Texture>();
  let lastRenderFrame = -1;
  let lastXrPhase1Frame = -100;
  let lastXrPhase2Frame = -100;
  const XR_COMPILE_COOLDOWN_FRAMES = 6;
  let disposed = false;

  driver.onBeforeRender = (renderer, scene, camera) => {
    if (disposed || inWarmupRender) return;
    if (isAllDone()) {
      driver.visible = false;
      return;
    }
    const xrPresenting = Boolean(renderer.xr?.enabled && renderer.xr?.isPresenting);
    // Only warm up during the main render pass (offscreen linear target on desktop, or the active
    // XR framebuffer when presenting), never CubeCamera passes.
    if (!renderer.getRenderTarget() && !xrPresenting) return;
    if (
      (camera as unknown as { isCubeCamera?: boolean }).isCubeCamera ||
      (camera.parent as unknown as { isCubeCamera?: boolean } | null)?.isCubeCamera
    ) {
      return;
    }
    const frame = renderer.info?.render?.frame ?? -1;
    if (frame >= 0 && frame === lastRenderFrame) return;
    // Ruling 538ve / Job 494xu: while WebXR is presenting, drawing into a plain 4x4
    // WebGLRenderTarget lacks isXRRenderTarget and strips TONE_MAPPING, compiling unused
    // tone-mapping-off shader twins in Gallery/Burial. Keep renderer.compile() against the
    // active XR target and skip the off-screen 4x4 draw while XR is presenting.

    camera.getWorldPosition(tmpCamPos);

    // Phase 1: inbound Gallery/Burial batched return-axis warmup (z in [minZ, maxZ], 79820bb2 path).
    if ((queue.length > 0 || !collectedReturnAxis) && tmpCamPos.z <= maxZ && tmpCamPos.z >= minZ) {
      if (!collectedReturnAxis && returnAxisAreaIds !== null) {
        collectedReturnAxis = true;
        const extra = collectUniqueMaterialMeshesForAreas(scene, returnAxisAreaIds, seenKeys);
        for (let i = 0; i < extra.length; i++) {
          queue.push(extra[i]!);
        }
        if (queue.length === 0) {
          if (isAllDone()) {
            driver.visible = false;
            driver.removeFromParent();
          }
          return;
        }
      }

      if (xrPresenting && frame >= 0 && frame - lastXrPhase1Frame < XR_COMPILE_COOLDOWN_FRAMES) {
        return;
      }
      lastRenderFrame = frame;
      if (xrPresenting && frame >= 0) lastXrPhase1Frame = frame;
      const count = Math.min(xrPresenting ? 1 : batchSize, queue.length);
      const batch: THREE.Object3D[] = [];
      for (let i = 0; i < count; i++) {
        const targetMesh = queue.shift()!;
        batch.push(targetMesh);
        try {
          if (xrPresenting && typeof renderer.compileAsync === 'function') {
            void renderer.compileAsync(targetMesh, camera, scene).catch(() => {});
          } else {
            renderer.compile(targetMesh, camera, scene);
          }
          if (!xrPresenting) {
            initObjectMaterialTextures(renderer, targetMesh);
          } else {
            collectReadyObjectMaterialTextures(targetMesh, xrQueuedTextures, xrTextureQueue);
          }
        } catch {
          // Fallback to first-draw compile if a transient mesh cannot compile yet.
        }
      }

      if (jitOffscreen && !xrPresenting && batch.length > 0) {
        if (!warmupTarget) {
          warmupTarget = new THREE.WebGLRenderTarget(4, 4, {
            type: THREE.HalfFloatType,
            depthBuffer: true,
            stencilBuffer: false,
          });
        }
        if (!warmupCam) {
          warmupCam = new THREE.PerspectiveCamera();
        }
        inWarmupRender = true;
        try {
          jitWarmupBatchOffscreen(renderer, scene, camera, batch, warmupTarget, warmupCam);
        } finally {
          inWarmupRender = false;
        }
      }

      if (isAllDone()) {
        driver.visible = false;
        driver.removeFromParent();
      }
      return;
    }

    // Phase 2: lid-open escape-only warmup (Rulings 538eg / 538qd).
    // Begins when Door 5 opens (outside the gallery_scorpion_fight band) OR when the eye is
    // within 3 m of the sarcophagus, whichever is first (never blocked on a z line the walk can miss).
    if (collectLidOpenMeshes !== null && (!collectedLidOpen || lidOpenQueue.length > 0)) {
      const inScorpionFightBand =
        tmpCamPos.z > scorpionFightExcludeMinZ && tmpCamPos.z <= scorpionFightExcludeMaxZ;
      if (!inScorpionFightBand) {
        if (!lidOpenStarted) {
          const withinSarcophagusRadius =
            lidOpenSarcophagusCenter !== null &&
            Math.hypot(
              tmpCamPos.x - lidOpenSarcophagusCenter[0],
              tmpCamPos.z - lidOpenSarcophagusCenter[2],
            ) <= lidOpenSarcophagusRadiusM;
          const door5Open = isDoor5Open !== null && isDoor5Open(scene);
          const pastMaxZ = lidOpenMaxZ !== undefined && tmpCamPos.z <= lidOpenMaxZ;
          if (withinSarcophagusRadius || door5Open || pastMaxZ) {
            lidOpenStarted = true;
          }
        }
        if (lidOpenStarted) {
          lastRenderFrame = frame;
          if (lidOpenSkipped < lidOpenSkipFrames) {
            lidOpenSkipped += 1;
            return;
          }
          if (!collectedLidOpen) {
            collectedLidOpen = true;
            const extra = collectLidOpenMeshes(scene);
            for (let i = 0; i < extra.length; i++) {
              lidOpenQueue.push(extra[i]!);
            }
            if (lidOpenQueue.length === 0) {
              if (isAllDone()) {
                driver.visible = false;
                driver.removeFromParent();
              }
              return;
            }
          }

          if (xrPresenting && frame >= 0 && frame - lastXrPhase2Frame < XR_COMPILE_COOLDOWN_FRAMES) {
            return;
          }
          if (xrPresenting && frame >= 0) lastXrPhase2Frame = frame;
          const targetMesh = lidOpenQueue.shift()!;
          try {
            if (xrPresenting && typeof renderer.compileAsync === 'function') {
              void renderer.compileAsync(targetMesh, camera, scene).catch(() => {});
            } else {
              renderer.compile(targetMesh, camera, scene);
            }
            if (!xrPresenting) {
              initObjectMaterialTextures(renderer, targetMesh);
            }
          } catch {
            // Fallback to first-draw compile if a transient mesh cannot compile yet.
          }
          if (!xrPresenting) {
            if (!warmupTarget) {
              warmupTarget = new THREE.WebGLRenderTarget(4, 4, {
                type: THREE.HalfFloatType,
                depthBuffer: true,
                stencilBuffer: false,
              });
            }
            if (!warmupCam) {
              warmupCam = new THREE.PerspectiveCamera();
            }
            inWarmupRender = true;
            try {
              jitWarmupSingleObjectOffscreen(renderer, scene, camera, targetMesh, warmupTarget, warmupCam);
            } finally {
              inWarmupRender = false;
            }
          }

          if (isAllDone()) {
            driver.visible = false;
            driver.removeFromParent();
          }
        }
      }
    }
  };

  const pumpXrTextureUpload = (
    renderer: Pick<THREE.WebGLRenderer, 'initTexture'> | null | undefined,
  ): boolean => {
    if (disposed || xrTextureQueue.length === 0 || !renderer || typeof renderer.initTexture !== 'function') {
      return false;
    }
    while (xrTextureQueue.length > 0) {
      const tex = xrTextureQueue.shift()!;
      if (!isTextureReadyForUpload(tex)) continue;
      try {
        renderer.initTexture(tex);
        return true;
      } catch {
        // Ignore transient upload errors; Three.js uploads on first draw.
      }
    }
    return false;
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    queue.length = 0;
    lidOpenQueue.length = 0;
    xrTextureQueue.length = 0;
    warmupTarget?.dispose();
    warmupTarget = null;
    warmupCam = null;
    driver.visible = false;
    driver.removeFromParent();
    geometry.dispose();
    material.dispose();
  };

  return {
    driver,
    getRemaining: () => queue.length + lidOpenQueue.length,
    isDone: isAllDone,
    pumpXrTextureUpload,
    getPendingXrTextureCount: () => xrTextureQueue.length,
    dispose,
  };
}

