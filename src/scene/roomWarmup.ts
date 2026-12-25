import * as THREE from 'three';
import { createExteriorNightFraming } from '../world/escape/exteriorNightFraming';
import { createNightSkyDome, createNightStarfieldPoints } from '../world/escape/nightSky';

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
export const XR_GALLERY_CUBE_NO_TONE_WARMUP_AREAS: readonly string[] = ['6', '7', '8', '9'];
export const XR_GALLERY_CUBE_NO_TONE_HIDDEN_WARMUP_NAMES: readonly string[] = [
  'corridors_built',
  'world_props_dressing',
];
export const BURIAL_K14_WARMUP_AREAS: readonly string[] = ['8'];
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
  programVariantCtx?: ProgramVariantContext,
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
      includeHidden ||
      obj.userData?.warmupShownLater === true ||
      obj.userData?.warmupWhenHidden === true;
    if (nowHidden && !inNamedSubtree && !shownLater && hiddenNameSet === null) return;

    const ownArea = typeof obj.userData?.areaId === 'string' ? obj.userData.areaId : undefined;
    const effectiveArea = ownArea ?? inheritedAreaId;

    const matchesTargetArea =
      inNamedSubtree ||
      ((!nowHidden || shownLater) &&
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
        const geomGroups = Array.isArray(meshLike.material)
          ? (meshLike.geometry as THREE.BufferGeometry | undefined)?.groups
          : undefined;
        const activeMatIndices =
          geomGroups && geomGroups.length > 0
            ? new Set(geomGroups.map((g) => g.materialIndex))
            : null;
        let hasNewKey = false;
        for (let mi = 0; mi < mats.length; mi++) {
          if (activeMatIndices !== null && !activeMatIndices.has(mi)) continue;
          const m = mats[mi];
          if (!m || m.visible === false) continue;
          if (envMapOnly && !(m as THREE.MeshStandardMaterial).envMap) continue;
          const key = programVariantCtx
            ? programVariantKey(obj, m, programVariantCtx)
            : materialVariantKey(obj, m);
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
      visit(child, effectiveArea, nowHidden && !shownLater, inNamedSubtree);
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
  outputColorSpace?: string;
  shadowMap?: { autoUpdate: boolean };
  xr?: { enabled: boolean; isPresenting?: boolean };
};

export interface ProgramVariantContext {
  fog?: THREE.Fog | THREE.FogExp2 | null;
  toneMapping?: THREE.ToneMapping;
  outputColorSpace?: string;
  offscreenTarget?: boolean;
  lightSig?: string;
}

const PROGRAM_TEXTURE_SLOTS = [
  'map',
  'alphaMap',
  'lightMap',
  'aoMap',
  'bumpMap',
  'normalMap',
  'displacementMap',
  'emissiveMap',
  'metalnessMap',
  'roughnessMap',
  'anisotropyMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'iridescenceMap',
  'iridescenceThicknessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'specularMap',
  'specularColorMap',
  'specularIntensityMap',
  'transmissionMap',
  'thicknessMap',
  'gradientMap',
  'matcap',
] as const;

function fnv1aHash(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

/**
 * Order 495cd(b): Full Three.js WebGL program-variant key so warm-up compiles exactly one
 * representative mesh per distinct linked WebGL program instead of once per `material.uuid`.
 * Mirrors `WebGLPrograms.getProgramCacheKey` across shader identity, defines, map slots + UV
 * channels, geometry attributes (instancing, skinning, vertex colors/alphas, normals, tangents,
 * uv/uv1/uv2/uv3, morphs), shadow receiving, fog type, target tone-mapping/output color space,
 * and active light signature.
 */
export function programVariantKey(
  obj: THREE.Object3D,
  mat: THREE.Material,
  ctx?: ProgramVariantContext,
): string {
  const meshLike = obj as THREE.Mesh & {
    isInstancedMesh?: boolean;
    instanceColor?: unknown;
    morphTexture?: unknown;
    isBatchedMesh?: boolean;
    isSkinnedMesh?: boolean;
    isPoints?: boolean;
    isLine?: boolean;
    isSprite?: boolean;
  };
  const m = mat as unknown as Record<string, unknown>;
  const customKey =
    typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
  const isShaderMat = m.isShaderMaterial === true || m.isRawShaderMaterial === true;
  const hasAnonCompileHook =
    !isShaderMat && mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile && !customKey;
  const shaderIdentity = isShaderMat
    ? `sh:${fnv1aHash(
        `${String(m.vertexShader ?? '')}\0${String(m.fragmentShader ?? '')}\0${String(m.glslVersion ?? '')}`,
      )}`
    : hasAnonCompileHook
      ? `u:${mat.uuid}`
      : '';

  // Material defines (sorted)
  let definesKey = '';
  const defs = (mat as THREE.ShaderMaterial).defines;
  if (defs && typeof defs === 'object') {
    const keys = Object.keys(defs).sort();
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      definesKey += `${k}=${String(defs[k])};`;
    }
  }

  // Geometry attributes & morph targets
  const geom = meshLike.geometry as THREE.BufferGeometry | undefined;
  const attrs = geom?.attributes;
  const hasPosition = attrs?.position ? 1 : 0;
  const colorSize = attrs?.color ? attrs.color.itemSize : 0;
  const hasNormal = attrs?.normal ? 1 : 0;
  const hasTangent = attrs?.tangent ? 1 : 0;
  const hasUv = attrs?.uv ? 1 : 0;
  const hasUv1 = attrs?.uv1 ? 1 : 0;
  const hasUv2 = attrs?.uv2 ? 1 : 0;
  const hasUv3 = attrs?.uv3 ? 1 : 0;
  const morphPos = geom?.morphAttributes?.position?.length ?? 0;
  const morphNorm = geom?.morphAttributes?.normal?.length ?? 0;
  const morphCol = geom?.morphAttributes?.color?.length ?? 0;
  const morphRel = geom?.morphTargetsRelative ? 1 : 0;

  // Map slots + UV channel
  let mapsKey = '';
  for (let i = 0; i < PROGRAM_TEXTURE_SLOTS.length; i++) {
    const slot = PROGRAM_TEXTURE_SLOTS[i];
    const tex = m[slot] as THREE.Texture | null | undefined;
    if (tex && tex.isTexture) {
      mapsKey += `${i}:${tex.channel ?? 0},`;
    }
  }
  const envTex = m.envMap as THREE.Texture | null | undefined;
  const envCubeUvH =
    envTex && envTex.isTexture && envTex.mapping === THREE.CubeUVReflectionMapping
      ? ((envTex.image as { height?: number } | undefined)?.height ?? 0)
      : 0;
  const envKey = envTex && envTex.isTexture ? `1:${envTex.mapping}:${envCubeUvH}` : '0';

  const kind = meshLike.isPoints ? 'P' : meshLike.isLine ? 'L' : meshLike.isSprite ? 'S' : 'M';
  const fogKey = ctx
    ? ctx.fog instanceof THREE.FogExp2
      ? 'exp2'
      : ctx.fog
        ? 'lin'
        : 'none'
    : '';
  const targetKey = ctx
    ? ctx.offscreenTarget
      ? 'off:tm0:lin'
      : `dir:tm${ctx.toneMapping ?? 0}:${ctx.outputColorSpace ?? ''}`
    : '';
  const lightKey = ctx?.lightSig ?? '';

  const clipCount = Array.isArray(mat.clippingPlanes) ? mat.clippingPlanes.length : 0;
  // Matches Three.js WebGLPrograms.getParameters: opaque depends on blending & alphaToCoverage.
  const alphaToCoverage = mat.alphaToCoverage === true ? 1 : 0;
  const opaque = !mat.transparent && mat.blending === THREE.NormalBlending && !mat.alphaToCoverage ? 1 : 0;
  const precision = mat.precision ?? '';
  const normalTex = m.normalMap as THREE.Texture | null | undefined;
  const packedNormal =
    normalTex && normalTex.isTexture && normalTex.format === THREE.RGFormat ? 1 : 0;
  const shaderLights = m.lights === true ? 1 : 0;
  const shaderClipping = m.clipping === true ? 1 : 0;
  const clearcoat = typeof m.clearcoat === 'number' && m.clearcoat > 0 ? 1 : 0;
  const iridescence = typeof m.iridescence === 'number' && m.iridescence > 0 ? 1 : 0;
  const anisotropy = typeof m.anisotropy === 'number' && m.anisotropy > 0 ? 1 : 0;
  const sheen = typeof m.sheen === 'number' && m.sheen > 0 ? 1 : 0;
  const transmission = typeof m.transmission === 'number' && m.transmission > 0 ? 1 : 0;
  const dispersion = typeof m.dispersion === 'number' && m.dispersion > 0 ? 1 : 0;
  const flatShading = m.flatShading === true ? 1 : 0;
  const sizeAttenuation = m.sizeAttenuation === true ? 1 : 0;
  const normalMapType = typeof m.normalMapType === 'number' ? m.normalMapType : 0;
  const combine = typeof m.combine === 'number' ? m.combine : 0;
  const depthPacking = typeof m.depthPacking === 'number' ? m.depthPacking : 0;
  const wireframe = m.wireframe === true ? 1 : 0;

  return (
    `${mat.type}|ck:${customKey}|id:${shaderIdentity}|d:${definesKey}|pr:${precision}` +
    `|k:${kind}:i${meshLike.isInstancedMesh ? 1 : 0}:ic${meshLike.isInstancedMesh && meshLike.instanceColor ? 1 : 0}` +
    `:im${meshLike.isInstancedMesh && meshLike.morphTexture ? 1 : 0}:b${meshLike.isBatchedMesh ? 1 : 0}` +
    `:sk${meshLike.isSkinnedMesh ? 1 : 0}:rs${obj.receiveShadow ? 1 : 0}` +
    `|g:p${hasPosition}:c${colorSize}:n${hasNormal}:t${hasTangent}:u${hasUv}${hasUv1}${hasUv2}${hasUv3}` +
    `:m${morphPos},${morphNorm},${morphCol},${morphRel}` +
    `|m:s${mat.side}:tr${mat.transparent ? 1 : 0}:op${opaque}:ac${alphaToCoverage}:fs${mat.forceSinglePass ? 1 : 0}` +
    `:at${mat.alphaTest > 0 ? 1 : 0}:ah${mat.alphaHash ? 1 : 0}:vc${mat.vertexColors ? 1 : 0}` +
    `:fg${m.fog === true ? 1 : 0}:tm${mat.toneMapped ? 1 : 0}:dt${mat.dithering ? 1 : 0}` +
    `:pa${mat.premultipliedAlpha ? 1 : 0}:fl${flatShading}:sa${sizeAttenuation}` +
    `:nm${normalMapType}:pn${packedNormal}:cb${combine}:dp${depthPacking}:wf${wireframe}` +
    `:sl${shaderLights}:sc${shaderClipping}:cl${clipCount}:${mat.clipIntersection ? 1 : 0}` +
    `:p${clearcoat}${iridescence}${anisotropy}${sheen}${transmission}${dispersion}` +
    `|e:${envKey}|mp:${mapsKey}|ctx:${fogKey}|${targetKey}|${lightKey}`
  );
}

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
  includeUntagged?: boolean;
  /** When true, also collect and temporarily reveal hidden meshes/subtrees (restored in `finally`). */
  includeHidden?: boolean;
  /** When true, compile against the offscreen `NoToneMapping` target even during XR (e.g. Gallery CubeCamera). */
  offscreenTarget?: boolean;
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
  syntheticDispose: (() => void) | null;
}

export interface DetachedWarmupProxyBundle {
  objects: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Order 495cv: Detached proxy matching `gallery_env_capture_fire_points`
 * (`src/world/gallery/lighting.ts:836-845`), which stays out of the scene tree between
 * CubeCamera captures per Ruling 538qz item 2. Compiled against `scene` without being
 * attached to `worldRoot` or `scene`, and disposed when the slot finishes.
 */
export function buildOffscreenFirePointWarmupProxy(): DetachedWarmupProxyBundle {
  const geom = new THREE.SphereGeometry(0.11, 10, 8);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1, 1, 1),
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = 'warmup_proxy_gallery_fire_point';
  mesh.frustumCulled = false;
  return {
    objects: [mesh],
    dispose: () => {
      geom.dispose();
      mat.dispose();
    },
  };
}

/**
 * Order 495cv: Detached proxies matching the lazily-constructed Escape night-sky dome,
 * starfield, and exterior night framing (`EscapeNightAtmosphereController.apply` in
 * `src/world/escape/nightSky.ts:1376-1414`), which first mount at `z = -69.5`
 * (`ESCAPE_NIGHT_Z_START = -70.0`). Mirrors `transparent = true` set on mount, never
 * attaches to `worldRoot` or `scene`, and disposes all geometries/materials/textures
 * once the slot finishes.
 */
export function buildEscapeNightSkyWarmupProxies(
  programVariantCtx?: ProgramVariantContext,
  seenKeys?: Set<string>,
): DetachedWarmupProxyBundle {
  const disposers: Array<() => void> = [];
  const rawObjects: THREE.Object3D[] = [];

  try {
    const skyDome = createNightSkyDome();
    const skyMat = skyDome.material as THREE.MeshBasicMaterial;
    skyMat.transparent = true;
    // Swap the 1024x256 DataTexture for a 1x1 sRGB DataTexture so the compiled
    // program variant (USE_MAP + SRGBColorSpace) is identical at 4 bytes of RAM.
    const tinyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
    tinyTex.colorSpace = THREE.SRGBColorSpace;
    tinyTex.generateMipmaps = false;
    tinyTex.needsUpdate = true;
    skyMat.map?.dispose();
    skyMat.map = tinyTex;
    rawObjects.push(skyDome);
    disposers.push(() => {
      skyDome.geometry.dispose();
      tinyTex.dispose();
      skyMat.dispose();
    });
  } catch {
    // Non-fatal if canvas/texture unavailable in minimal headless test environments.
  }

  try {
    const starfield = createNightStarfieldPoints(1);
    rawObjects.push(starfield);
    disposers.push(() => {
      starfield.geometry.dispose();
      if (Array.isArray(starfield.material)) {
        for (const m of starfield.material) m.dispose();
      } else {
        starfield.material.dispose();
      }
    });
  } catch {
    // Non-fatal in minimal test environments.
  }

  try {
    const framing = createExteriorNightFraming(1);
    framing.group.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const mat = node.material;
      if (mat instanceof THREE.Material) {
        if (
          !node.name.includes('collapse_dust') &&
          !node.name.includes('mist') &&
          !node.name.includes('shadow')
        ) {
          mat.transparent = true;
        }
      }
      rawObjects.push(node);
    });
    disposers.push(() => framing.dispose());
  } catch {
    // Non-fatal in minimal test environments.
  }

  const deduped: THREE.Object3D[] = [];
  const keys = seenKeys ?? new Set<string>();
  for (const obj of rawObjects) {
    const matField = (obj as THREE.Mesh).material;
    const mats = Array.isArray(matField) ? matField : matField ? [matField] : [];
    let hasNew = false;
    for (const m of mats) {
      if (!m || m.visible === false) continue;
      const key = programVariantCtx
        ? programVariantKey(obj, m, programVariantCtx)
        : materialVariantKey(obj, m);
      if (!keys.has(key)) {
        keys.add(key);
        hasNew = true;
      }
    }
    if (hasNew) deduped.push(obj);
  }

  let disposed = false;
  return {
    objects: deduped,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      for (const fn of disposers) {
        try {
          fn();
        } catch {
          // ignore
        }
      }
    },
  };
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

  reset(): void {
    const dangling = this.deferredJobs;
    this.deferredJobs = [];
    for (const slot of this.roomSlots.values()) {
      slot.syntheticDispose?.();
      slot.syntheticDispose = null;
    }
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
    offscreenTarget = false,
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
    const inXr = ctx.renderer.xr?.isPresenting === true;
    const forceOffscreen = offscreenTarget && typeof ctx.renderer.setRenderTarget === 'function';
    const boundOffscreenTarget =
      forceOffscreen || (!inXr && typeof ctx.renderer.setRenderTarget === 'function');
    const prevTarget =
      boundOffscreenTarget && typeof ctx.renderer.getRenderTarget === 'function'
        ? ctx.renderer.getRenderTarget()
        : null;
    const hasToneMapping = forceOffscreen && typeof ctx.renderer.toneMapping === 'number';
    const prevToneMapping = hasToneMapping ? ctx.renderer.toneMapping! : THREE.NoToneMapping;
    try {
      if (boundOffscreenTarget) {
        ctx.renderer.setRenderTarget!(requiresMainTarget ? (ctx.warmupTarget ?? null) : getWarmupTarget());
      }
      if (hasToneMapping) {
        ctx.renderer.toneMapping = THREE.NoToneMapping;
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
        // Order 495bu: transparent DoubleSide materials (!forceSinglePass) draw a BackSide
        // (FLIP_SIDED) pass before FrontSide; compileAsync only warms the current side.
        const rawMat = (obj as { material?: THREE.Material | THREE.Material[] }).material;
        const mats = rawMat ? (Array.isArray(rawMat) ? rawMat : [rawMat]) : [];
        const doubleSideTrans = mats.filter(
          (m): m is THREE.Material =>
            Boolean(m && m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass),
        );
        if (doubleSideTrans.length > 0) {
          for (const m of doubleSideTrans) m.side = THREE.BackSide;
          try {
            if (typeof ctx.renderer.compileAsync === 'function') {
              const pBack = ctx.renderer.compileAsync(obj, ctx.camera, ctx.scene);
              if (pBack && typeof (pBack as Promise<unknown>).then === 'function') {
                promises.push(pBack);
              }
            } else if (typeof ctx.renderer.compile === 'function') {
              ctx.renderer.compile(obj, ctx.camera, ctx.scene);
            }
          } finally {
            for (const m of doubleSideTrans) m.side = THREE.DoubleSide;
          }
        }
      }
    } catch {
      // Ignore transient compile errors; Three.js compiles on first draw.
    } finally {
      onAfterSlice?.();
      if (hasToneMapping) {
        ctx.renderer.toneMapping = prevToneMapping;
      }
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
        syntheticDispose: null,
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

    let sig = '';
    try {
      req.onBeforeSlice?.();
      sig = visibleLightSignature(ctx.scene, ctx.camera);
    } finally {
      req.onAfterSlice?.();
    }

    const includeHidden = Boolean(req.includeHidden);
    const offscreenTarget = Boolean(req.offscreenTarget);
    const programVariantCtx: ProgramVariantContext = {
      fog: ctx.scene.fog,
      toneMapping: offscreenTarget ? THREE.NoToneMapping : ctx.renderer.toneMapping,
      outputColorSpace: offscreenTarget ? 'srgb-linear' : (ctx.renderer.outputColorSpace ?? ''),
      offscreenTarget,
      lightSig: sig,
    };
    const fogTag =
      programVariantCtx.fog instanceof THREE.FogExp2
        ? 'exp2'
        : programVariantCtx.fog
          ? 'lin'
          : 'none';
    const targetTag = offscreenTarget
      ? 'off:tm0:lin'
      : `dir:tm${programVariantCtx.toneMapping ?? 0}:${programVariantCtx.outputColorSpace ?? ''}`;
    const slotSig = `${sig}|f:${fogTag}|t:${targetTag}`;
    const objectProgramKeys = (obj: THREE.Object3D): string[] => {
      const matField = (obj as THREE.Mesh).material;
      const mats = Array.isArray(matField) ? matField : matField ? [matField] : [];
      const keys: string[] = [];
      for (const m of mats) {
        if (m) keys.push(programVariantKey(obj, m, programVariantCtx));
      }
      return keys;
    };

    if (state.warmedLightSig !== slotSig) {
      state.syntheticDispose?.();
      state.syntheticDispose = null;
      const baseQueue = collectWarmupMeshesForAreas(
        ctx.worldRoot,
        req.areaIds,
        hiddenNames,
        envMapOnly,
        includeUntagged,
        includeHidden,
        programVariantCtx,
      );
      const seenSlotKeys = new Set<string>();
      for (const obj of baseQueue) {
        for (const k of objectProgramKeys(obj)) seenSlotKeys.add(k);
      }
      const proxyDisposers: Array<() => void> = [];
      if (offscreenTarget && req.areaIds.includes('7')) {
        const fp = buildOffscreenFirePointWarmupProxy();
        let added = false;
        for (const obj of fp.objects) {
          const pKeys = objectProgramKeys(obj);
          if (pKeys.some((k) => !seenSlotKeys.has(k))) {
            for (const k of pKeys) seenSlotKeys.add(k);
            baseQueue.push(obj);
            added = true;
          }
        }
        if (added) {
          proxyDisposers.push(fp.dispose);
        } else {
          fp.dispose();
        }
      } else if (!offscreenTarget && req.areaIds.includes('9')) {
        const nightProxies = buildEscapeNightSkyWarmupProxies(programVariantCtx, seenSlotKeys);
        if (nightProxies.objects.length > 0) {
          baseQueue.push(...nightProxies.objects);
          proxyDisposers.push(nightProxies.dispose);
        } else {
          nightProxies.dispose();
        }
      }
      state.queue = baseQueue;
      state.cursor = 0;
      state.warmedLightSig = slotSig;
      state.warmedObjectKeys = new WeakMap<THREE.Object3D, string>();
      state.jitWarmedKeys.clear();
      if (proxyDisposers.length > 0) {
        state.syntheticDispose = () => {
          for (const fn of proxyDisposers) fn();
        };
      }
    } else if (state.cursor >= state.queue.length) {
      const fresh = collectWarmupMeshesForAreas(
        ctx.worldRoot,
        req.areaIds,
        hiddenNames,
        envMapOnly,
        includeUntagged,
        includeHidden,
        programVariantCtx,
      ).filter((obj) => {
        const pKeys = objectProgramKeys(obj);
        if (pKeys.length > 0 && pKeys.every((k) => state.jitWarmedKeys.has(k))) {
          return false;
        }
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
      const shownLater =
        includeHidden ||
        obj.userData?.warmupShownLater === true ||
        obj.userData?.warmupWhenHidden === true;
      if (!obj.visible && !isNamedHidden && !shownLater) {
        state.warmedObjectKeys.set(obj, objectMaterialStateKey(obj));
        continue;
      }
      slice.push(obj);
      if (isNamedHidden || !obj.visible || includeHidden) needsHidden = true;
    }

    if (slice.length === 0) return 0;

    this.dispatchCompileAsync(
      slice,
      needsHidden ? ctx.worldRoot : null,
      needsHidden,
      Boolean(req.requiresMainTarget),
      req.onBeforeSlice,
      req.onAfterSlice,
      () => {
        for (const obj of slice) {
          state.warmedObjectKeys.set(obj, objectMaterialStateKey(obj));
          for (const k of objectProgramKeys(obj)) {
            state.jitWarmedKeys.add(k);
          }
        }
        // Keep synthetic warmup proxy materials alive until reset() or slotSig rebuild:
        // Three.js WebGLPrograms.releaseProgram() deletes a WebGLProgram as soon as its
        // last referencing material is disposed (usedTimes -> 0).
      },
      ctx,
      offscreenTarget,
    );
    return slice.length;
  }
}

export interface XrSessionWarmupPass {
  /** Root Object3D whose meshes/materials are compiled for this pass (e.g. `scene` or one area group). */
  root: THREE.Object3D;
  /** Target active point-light count for this pass (`14` for default fixedLights; per-room matrix for `?fixedLights=0`). */
  lightCount: number;
  /**
   * When true, compiles against the offscreen `WebGLRenderTarget` (`LinearSRGBColorSpace`, `NoToneMapping`)
   * so in-session offscreen passes such as Gallery `CubeCamera` reflections hit already-linked programs.
   */
  offscreenTarget?: boolean;
}

export interface XrSessionWarmupOptions {
  /** True when `?sessionGrade=0` disables CustomToneMapping in XR. */
  gradeOff: boolean;
  /** Ordered compile passes; each pass sets its active point-light count and compiles `pass.root` against `scene`. */
  passes: readonly XrSessionWarmupPass[];
  /** When true, pre-compiles Three.js `PMREMGenerator` cubemap/GGX shaders (`CubemapToCubeUV`, `PMREMGGXConvolution`). */
  precompilePmrem?: boolean;
  /** When true, skips the `WebGLBackground` pre-render pass (used by intermediate slices of `warmSceneForXrSessionAsync`). */
  skipBackground?: boolean;
  /** Hook run before each pass to bind the pass's active point-light count. */
  onBeforePass?: (lightCount: number) => void;
  /** Hook run after each pass (even on error) to restore point-light state. */
  onAfterPass?: (lightCount: number) => void;
  /** Optional yield callback between async warmup chunks (supplied by Engine under `#loading`). */
  yieldFrame?: () => Promise<void>;
}

export interface XrSessionWarmupResult {
  passesRun: number;
  lightCounts: number[];
  toneMappingUsed: THREE.ToneMapping;
}

/**
 * Job 494ze (Ruling 538xk): pre-compiles WebGL shader programs in the exact XR direct-framebuffer
 * cache key (`renderTarget === null`, `outputColorSpace === SRGBColorSpace`, `toneMapping ===
 * CustomToneMapping` unless `gradeOff`) before session frame 1 is drawn.
 *
 * Uses `renderer.compile(pass.root, camera, scene)` which traverses all renderables regardless of
 * `visible`, compiles both `BackSide` (`FLIP_SIDED`) and `FrontSide` passes for transparent
 * `DoubleSide` materials, and compiles every mesh/instancing/attribute variant.
 */
export function warmSceneForXrSession(
  renderer: WarmupRendererLike & { toneMapping?: THREE.ToneMapping },
  scene: THREE.Scene,
  camera: THREE.Camera,
  options: XrSessionWarmupOptions,
): XrSessionWarmupResult {
  const prevTarget =
    typeof renderer.getRenderTarget === 'function' ? renderer.getRenderTarget() : null;
  const hasToneMapping = typeof renderer.toneMapping === 'number';
  const prevToneMapping = hasToneMapping ? renderer.toneMapping! : THREE.NoToneMapping;
  const targetToneMapping = options.gradeOff ? THREE.NoToneMapping : THREE.CustomToneMapping;
  const lightCounts: number[] = [];
  const warmedPointsLightCounts = new Set<number>();
  let dummyPointsGeo: THREE.BufferGeometry | null = null;
  let dummyPointsMat: THREE.PointsMaterial | null = null;
  let dummyPoints: THREE.Points | null = null;
  let dummySpriteTex: THREE.DataTexture | null = null;
  let dummySpriteMat: THREE.SpriteMaterial | null = null;
  let dummySprite: THREE.Sprite | null = null;

  try {
    if (typeof renderer.setRenderTarget === 'function') {
      renderer.setRenderTarget(null);
    }
    if (hasToneMapping) {
      renderer.toneMapping = targetToneMapping;
    }

    for (const pass of options.passes) {
      if (typeof renderer.setRenderTarget === 'function') {
        renderer.setRenderTarget(pass.offscreenTarget ? getWarmupTarget() : null);
      }
      if (hasToneMapping) {
        renderer.toneMapping = pass.offscreenTarget ? THREE.NoToneMapping : targetToneMapping;
      }
      const savedMasks: Array<{ obj: THREE.Object3D; mask: number }> = [];
      pass.root.traverse((obj) => {
        if (
          ((obj as THREE.Mesh).isMesh ||
            (obj as THREE.Points).isPoints ||
            (obj as THREE.Line).isLine ||
            (obj as THREE.Sprite).isSprite) &&
          obj.layers.mask === 0
        ) {
          savedMasks.push({ obj, mask: obj.layers.mask });
          obj.layers.mask = camera.layers.mask;
        }
      });

      try {
        options.onBeforePass?.(pass.lightCount);
        if (typeof renderer.compile === 'function') {
          renderer.compile(pass.root, camera, scene);
          // Pre-compile the lazily created door-hold lintel dust PointsMaterial and world-message
          // SpriteMaterial (src/hands/tools.ts:727) once per direct-framebuffer lightCount so their
          // first appearance in-session links 0 programs.
          if (!pass.offscreenTarget && !warmedPointsLightCounts.has(pass.lightCount)) {
            warmedPointsLightCounts.add(pass.lightCount);
            if (!dummyPoints) {
              dummyPointsGeo = new THREE.BufferGeometry();
              dummyPointsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
              dummyPointsMat = new THREE.PointsMaterial({
                color: 0xd8bd8a,
                size: 0.055,
                sizeAttenuation: true,
                transparent: true,
                opacity: 0.78,
                depthWrite: false,
              });
              dummyPoints = new THREE.Points(dummyPointsGeo, dummyPointsMat);
            }
            renderer.compile(dummyPoints, camera, scene);
            if (!dummySprite) {
              dummySpriteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
              dummySpriteTex.needsUpdate = true;
              dummySpriteMat = new THREE.SpriteMaterial({
                map: dummySpriteTex,
                transparent: true,
                depthTest: true,
                depthWrite: false,
              });
              dummySprite = new THREE.Sprite(dummySpriteMat);
            }
            renderer.compile(dummySprite, camera, scene);
          }
        }
        lightCounts.push(pass.lightCount);
      } finally {
        options.onAfterPass?.(pass.lightCount);
        for (const entry of savedMasks) {
          entry.obj.layers.mask = entry.mask;
        }
      }
    }

    // Job 494zn (Ruling 538xr): renderer.compile() skips WebGLBackground (BackgroundCubeMaterial /
    // BackgroundMaterial). Three.js keys BackgroundCubeMaterial on the real scene's active lights,
    // fog, and shadowMap (collected during projectObject on camera.layers), so temporarily hide
    // scene renderables (keeping lights and camera.layers intact) and render `scene` once under
    // the direct pass's lightCount so 0 meshes draw while BackgroundCubeMaterial compiles with the
    // exact XR session frame 1 program cache key.
    if (!options.skipBackground && scene.background && typeof renderer.render === 'function') {
      const directPass = options.passes.find((p) => !p.offscreenTarget) ?? options.passes[0];
      const bgLightCount = directPass?.lightCount ?? 14;
      const hiddenRenderables: THREE.Object3D[] = [];
      scene.traverse((obj) => {
        if (
          obj.visible &&
          ((obj as THREE.Mesh).isMesh ||
            (obj as THREE.Points).isPoints ||
            (obj as THREE.Line).isLine ||
            (obj as THREE.Sprite).isSprite)
        ) {
          hiddenRenderables.push(obj);
          obj.visible = false;
        }
      });
      try {
        if (typeof renderer.setRenderTarget === 'function') {
          renderer.setRenderTarget(null);
        }
        if (hasToneMapping) {
          renderer.toneMapping = targetToneMapping;
        }
        options.onBeforePass?.(bgLightCount);
        renderer.render(scene, camera);
        if (
          options.passes.some((p) => p.offscreenTarget) &&
          typeof renderer.setRenderTarget === 'function'
        ) {
          renderer.setRenderTarget(getWarmupTarget());
          if (hasToneMapping) {
            renderer.toneMapping = THREE.NoToneMapping;
          }
          renderer.render(scene, camera);
        }
      } catch {
        // Ignore on headless/mock renderers without WebGL context.
      } finally {
        for (const obj of hiddenRenderables) {
          obj.visible = true;
        }
        options.onAfterPass?.(bgLightCount);
      }
    }

    if (options.precompilePmrem && typeof THREE.PMREMGenerator === 'function') {
      try {
        const pmrem = new THREE.PMREMGenerator(renderer as unknown as THREE.WebGLRenderer);
        const dummyCube = new THREE.WebGLCubeRenderTarget(16);
        const envRt = pmrem.fromCubemap(dummyCube.texture);
        envRt.dispose();
        dummyCube.dispose();
        pmrem.dispose();
      } catch {
        // Ignore on headless/mock renderers without WebGL context.
      }
    }
  } finally {
    dummyPointsGeo?.dispose();
    dummyPointsMat?.dispose();
    dummySpriteTex?.dispose();
    dummySpriteMat?.dispose();
    if (hasToneMapping) {
      renderer.toneMapping = prevToneMapping;
    }
    if (typeof renderer.setRenderTarget === 'function') {
      renderer.setRenderTarget(prevTarget);
    }
  }

  return {
    passesRun: lightCounts.length,
    lightCounts,
    toneMappingUsed: targetToneMapping,
  };
}

function renderableProgramVariantKey(obj: THREE.Object3D, mat: THREE.Material): string {
  const meshLike = obj as THREE.Mesh & {
    isInstancedMesh?: boolean;
    instanceColor?: unknown;
    isPoints?: boolean;
    isLine?: boolean;
    isSprite?: boolean;
  };
  const geom = meshLike.geometry as THREE.BufferGeometry | undefined;
  const attrs = geom?.attributes;
  const colorSize = attrs?.color ? attrs.color.itemSize : 0;
  const hasNormal = attrs?.normal ? 1 : 0;
  const hasTangent = attrs?.tangent ? 1 : 0;
  const hasUv = attrs?.uv ? 1 : 0;
  const hasUv1 = attrs?.uv1 ? 1 : 0;
  const hasMorph = geom?.morphAttributes?.position?.length ? 1 : 0;
  const hasInstColor = meshLike.isInstancedMesh && meshLike.instanceColor ? 1 : 0;
  const kind = meshLike.isPoints ? 'P' : meshLike.isLine ? 'L' : meshLike.isSprite ? 'S' : 'M';
  return (
    `${materialVariantKey(obj, mat)}:${kind}:${obj.castShadow ? 1 : 0}:` +
    `${hasInstColor}:${colorSize}:${hasNormal}:${hasTangent}:${hasUv}:${hasUv1}:${hasMorph}`
  );
}

function collectWarmupRenderables(
  root: THREE.Object3D,
  programVariantCtx?: ProgramVariantContext,
  seen: Set<string> = new Set<string>(),
): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  root.traverse((obj) => {
    if (obj.userData?.colliderHelper === true) return;
    const meshLike = obj as THREE.Mesh & {
      isPoints?: boolean;
      isLine?: boolean;
      isSprite?: boolean;
    };
    if ((meshLike.isMesh || meshLike.isPoints || meshLike.isLine || meshLike.isSprite) && meshLike.material) {
      const mats = Array.isArray(meshLike.material) ? meshLike.material : [meshLike.material];
      const geomGroups = Array.isArray(meshLike.material)
        ? (meshLike.geometry as THREE.BufferGeometry | undefined)?.groups
        : undefined;
      const activeMatIndices =
        geomGroups && geomGroups.length > 0
          ? new Set(geomGroups.map((g) => g.materialIndex))
          : null;
      let hasNew = false;
      for (let mi = 0; mi < mats.length; mi++) {
        if (activeMatIndices !== null && !activeMatIndices.has(mi)) continue;
        const mat = mats[mi];
        if (!mat || mat.visible === false) continue;
        const key = programVariantCtx
          ? programVariantKey(obj, mat, programVariantCtx)
          : renderableProgramVariantKey(obj, mat);
        if (!seen.has(key)) {
          seen.add(key);
          hasNew = true;
        }
      }
      if (hasNew) out.push(obj);
    }
  });
  return out;
}

/**
 * Job 494zn / Ruling 538xu: async yielding variant of `warmSceneForXrSession` for pre-session
 * warm-up under `#loading`. Compiles individual renderables in small chunks (10 per animation
 * frame) against `scene` so Three.js never double-counts lights inside sub-groups and the
 * loading-view progress bar stays continuously animated.
 */
export async function warmSceneForXrSessionAsync(
  renderer: WarmupRendererLike & { toneMapping?: THREE.ToneMapping },
  scene: THREE.Scene,
  camera: THREE.Camera,
  options: XrSessionWarmupOptions,
): Promise<XrSessionWarmupResult> {
  const prevTarget =
    typeof renderer.getRenderTarget === 'function' ? renderer.getRenderTarget() : null;
  const hasToneMapping = typeof renderer.toneMapping === 'number';
  const prevToneMapping = hasToneMapping ? renderer.toneMapping! : THREE.NoToneMapping;
  const targetToneMapping = options.gradeOff ? THREE.NoToneMapping : THREE.CustomToneMapping;
  const lightCounts: number[] = [];
  const warmedAuxLightCounts = new Set<number>();
  let dummyPointsGeo: THREE.BufferGeometry | null = null;
  let dummyPointsMat: THREE.PointsMaterial | null = null;
  let dummyPoints: THREE.Points | null = null;
  let dummySpriteTex: THREE.DataTexture | null = null;
  let dummySpriteMat: THREE.SpriteMaterial | null = null;
  let dummySprite: THREE.Sprite | null = null;
  const CHUNK_SIZE = 8;
  const allCompilePromises: Array<Promise<unknown>> = [];

  try {
    const seenPassProgramKeys = new Set<string>();
    for (const pass of options.passes) {
      const passCtx: ProgramVariantContext = {
        fog: scene.fog,
        toneMapping: pass.offscreenTarget ? THREE.NoToneMapping : targetToneMapping,
        outputColorSpace: pass.offscreenTarget ? 'srgb-linear' : (renderer.outputColorSpace ?? ''),
        offscreenTarget: Boolean(pass.offscreenTarget),
        lightSig: String(pass.lightCount),
      };
      const renderables = collectWarmupRenderables(pass.root, passCtx, seenPassProgramKeys);
      for (let i = 0; i < renderables.length; i += CHUNK_SIZE) {
        const chunk = renderables.slice(i, i + CHUNK_SIZE);
        if (typeof renderer.setRenderTarget === 'function') {
          renderer.setRenderTarget(pass.offscreenTarget ? getWarmupTarget() : null);
        }
        if (hasToneMapping) {
          renderer.toneMapping = pass.offscreenTarget ? THREE.NoToneMapping : targetToneMapping;
        }
        const savedMasks: Array<{ obj: THREE.Object3D; mask: number }> = [];
        const savedVis = revealHiddenAncestors(pass.root, chunk);
        for (const obj of chunk) {
          if (obj.layers.mask === 0) {
            savedMasks.push({ obj, mask: obj.layers.mask });
            obj.layers.mask = camera.layers.mask;
          }
        }
        try {
          options.onBeforePass?.(pass.lightCount);
          if (typeof renderer.compileAsync === 'function') {
            for (const obj of chunk) {
              const p = renderer.compileAsync(obj, camera, scene);
              if (p && typeof (p as Promise<unknown>).then === 'function') {
                allCompilePromises.push(p);
              }
            }
          } else if (typeof renderer.compile === 'function') {
            for (const obj of chunk) {
              renderer.compile(obj, camera, scene);
            }
          }
        } finally {
          options.onAfterPass?.(pass.lightCount);
          for (const entry of savedMasks) {
            entry.obj.layers.mask = entry.mask;
          }
          for (const entry of savedVis) {
            entry.obj.visible = entry.visible;
          }
        }
        if (options.yieldFrame) {
          await options.yieldFrame();
        }
      }

      if (!pass.offscreenTarget && !warmedAuxLightCounts.has(pass.lightCount)) {
        warmedAuxLightCounts.add(pass.lightCount);
        if (typeof renderer.setRenderTarget === 'function') {
          renderer.setRenderTarget(null);
        }
        if (hasToneMapping) {
          renderer.toneMapping = targetToneMapping;
        }
        try {
          options.onBeforePass?.(pass.lightCount);
          if (typeof renderer.compile === 'function') {
            if (!dummyPoints) {
              dummyPointsGeo = new THREE.BufferGeometry();
              dummyPointsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
              dummyPointsMat = new THREE.PointsMaterial({
                color: 0xd8bd8a,
                size: 0.055,
                sizeAttenuation: true,
                transparent: true,
                opacity: 0.78,
                depthWrite: false,
              });
              dummyPoints = new THREE.Points(dummyPointsGeo, dummyPointsMat);
            }
            renderer.compile(dummyPoints, camera, scene);
            if (!dummySprite) {
              dummySpriteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
              dummySpriteTex.needsUpdate = true;
              dummySpriteMat = new THREE.SpriteMaterial({
                map: dummySpriteTex,
                transparent: true,
                depthTest: true,
                depthWrite: false,
              });
              dummySprite = new THREE.Sprite(dummySpriteMat);
            }
            renderer.compile(dummySprite, camera, scene);
          }
        } finally {
          options.onAfterPass?.(pass.lightCount);
        }
      }
      lightCounts.push(pass.lightCount);
    }

    if (!options.skipBackground && scene.background && typeof renderer.render === 'function') {
      const directPass = options.passes.find((p) => !p.offscreenTarget) ?? options.passes[0];
      const bgLightCount = directPass?.lightCount ?? 14;
      const hiddenRenderables: THREE.Object3D[] = [];
      scene.traverse((obj) => {
        if (
          obj.visible &&
          ((obj as THREE.Mesh).isMesh ||
            (obj as THREE.Points).isPoints ||
            (obj as THREE.Line).isLine ||
            (obj as THREE.Sprite).isSprite)
        ) {
          hiddenRenderables.push(obj);
          obj.visible = false;
        }
      });
      try {
        if (typeof renderer.setRenderTarget === 'function') {
          renderer.setRenderTarget(null);
        }
        if (hasToneMapping) {
          renderer.toneMapping = targetToneMapping;
        }
        options.onBeforePass?.(bgLightCount);
        renderer.render(scene, camera);
        if (
          options.passes.some((p) => p.offscreenTarget) &&
          typeof renderer.setRenderTarget === 'function'
        ) {
          renderer.setRenderTarget(getWarmupTarget());
          if (hasToneMapping) {
            renderer.toneMapping = THREE.NoToneMapping;
          }
          renderer.render(scene, camera);
        }
      } catch {
        // Ignore on headless/mock renderers without WebGL context.
      } finally {
        for (const obj of hiddenRenderables) {
          obj.visible = true;
        }
        options.onAfterPass?.(bgLightCount);
      }
    }
    if (allCompilePromises.length > 0) {
      await Promise.allSettled(allCompilePromises);
    }
  } finally {
    dummyPointsGeo?.dispose();
    dummyPointsMat?.dispose();
    dummySpriteTex?.dispose();
    dummySpriteMat?.dispose();
    if (hasToneMapping) {
      renderer.toneMapping = prevToneMapping;
    }
    if (typeof renderer.setRenderTarget === 'function') {
      renderer.setRenderTarget(prevTarget);
    }
  }

  return {
    passesRun: lightCounts.length,
    lightCounts,
    toneMappingUsed: targetToneMapping,
  };
}

