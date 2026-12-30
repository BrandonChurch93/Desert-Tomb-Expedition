// Async browser-side loader for the Blender-built Area 9 Escape Sequence & Final Collapse hero GLBs:
//   - fractured_lintels.glb     (SR4 13a star-frieze cracked lintels + Area 4 lintel)
//   - falling_blocks.glb        (SR3 12 two-sided indigo/gold star-ceiling & limestone slab)
//   - broken_pillar_drums.glb   (SR3 12 & Area 4 cracked sandstone column drums + rubble chips)
//   - doorway_masonry.glb       (SR4 13a collapsing doorway boulder heap + 2 court boulders)
//   - sand_mounds.glb           (SR3 12 gallery sand cones + SR4 13a spilling doorway drift)
//   - doorway_frame.glb         (SR3 12 & SR4 13a fractured dust-choked doorway frames)
//
// Zero bpy, zero synchronous network I/O; safe no-op in headless Node/Vitest so 100% of existing
// escape.test.ts assertions and setEscapeProgress(0..1) animations stay intact.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadSection, sectionLoadRetry } from '../../core/sectionLoadRetry';
import { ESCAPE_AREA_ID, ESCAPE_UNIT } from './spec';

/** Section id used for live-play download retries (Ruling 538pa). */
export const ESCAPE_SECTION = 'escape';

/**
 * In live play (`sectionLoadRetry()` set), retries a refused escape made-file download without end
 * so `escapeReady` stays open and no code-made stand-in is drawn. Elsewhere (capture, film, tests),
 * keeps the existing single-try fallback (Ruling 538pa).
 */
function loadEscapePart<T>(load: () => Promise<T>, onCaptureFail: (err: unknown) => T): Promise<T> {
  return sectionLoadRetry() ? loadSection(ESCAPE_SECTION, load) : load().catch(onCaptureFail);
}
import { setEscapeSandGrowth } from './sandGrowth';
import { shapeGalleryDrifts, finishGalleryDrifts } from './galleryDrifts';
import { shapeDoorwayMasonry, finishDoorwayMasonry } from './doorwayMasonry';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import { acquireSharedKing2Assets } from '../gallery/kings/loader';
import { isKingsLightTierActive, registerKingLod } from '../gallery/kings/lod';
import type { EscapeStagedMapUploadQueue } from './stagedMapUpload';

export type EscapeHeroAssetId =
  | 'fractured_lintels'
  | 'falling_blocks'
  | 'broken_pillar_drums'
  | 'doorway_masonry'
  | 'sand_mounds'
  | 'doorway_frame'
  | 'toppling_column';

export const ESCAPE_HERO_BASE_URL = '/assets/escape';

/** Full asset URLs for `escape.doorway-at-the-end-of-the-gallery` (loaded via ESCAPE_HERO_SPECS.doorway_frame). */
export const ESCAPE_DOORWAY_FRAME_ASSET_URLS = [
  '/assets/escape/doorway_frame.glb',
  '/assets/escape/maps/doorway_frame_albedo.png',
  '/assets/escape/maps/doorway_frame_normal.png',
  '/assets/escape/maps/doorway_frame_orm.png',
] as const;

/** Full asset URLs for `escape.broken-lintel-pieces-over-the-blocked-doorway` (loaded via ESCAPE_HERO_SPECS.fractured_lintels). */
export const ESCAPE_FRACTURED_LINTELS_ASSET_URLS = [
  '/assets/escape/fractured_lintels.glb',
  '/assets/escape/maps/fractured_lintels_albedo.png',
  '/assets/escape/maps/fractured_lintels_normal.png',
  '/assets/escape/maps/fractured_lintels_orm.png',
] as const;

export interface EscapeHeroAssetSpec {
  readonly id: EscapeHeroAssetId;
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
}

export const ESCAPE_HERO_SPECS: readonly EscapeHeroAssetSpec[] = [
  {
    id: 'fractured_lintels',
    glb: 'fractured_lintels.glb',
    albedo: 'maps/fractured_lintels_albedo.png',
    normal: 'maps/fractured_lintels_normal.png',
    orm: 'maps/fractured_lintels_orm.png',
  },
  {
    id: 'falling_blocks',
    glb: 'falling_blocks.glb',
    albedo: 'maps/falling_blocks_albedo.png',
    normal: 'maps/falling_blocks_normal.png',
    orm: 'maps/falling_blocks_orm.png',
  },
  {
    id: 'broken_pillar_drums',
    glb: 'broken_pillar_drums.glb',
    albedo: 'maps/broken_pillar_drums_albedo.png',
    normal: 'maps/broken_pillar_drums_normal.png',
    orm: 'maps/broken_pillar_drums_orm.png',
  },
  {
    id: 'doorway_masonry',
    glb: 'doorway_masonry.glb',
    albedo: 'maps/doorway_masonry_albedo.png',
    normal: 'maps/doorway_masonry_normal.png',
    orm: 'maps/doorway_masonry_orm.png',
  },
  {
    id: 'sand_mounds',
    glb: 'sand_mounds.glb',
    albedo: 'maps/sand_mounds_albedo.png',
    normal: 'maps/sand_mounds_normal.png',
    orm: 'maps/sand_mounds_orm.png',
  },
  {
    id: 'doorway_frame',
    glb: 'doorway_frame.glb',
    albedo: 'maps/doorway_frame_albedo.png',
    normal: 'maps/doorway_frame_normal.png',
    orm: 'maps/doorway_frame_orm.png',
  },
  {
    id: 'toppling_column',
    glb: 'toppling_column.glb',
    albedo: 'maps/toppling_column_albedo.png',
    normal: 'maps/toppling_column_normal.png',
    orm: 'maps/toppling_column_orm.png',
  },
] as const;

export interface EscapeHeroManifestEntry {
  readonly id: EscapeHeroAssetId;
  readonly description: string;
  readonly glb: string;
  readonly glbBytes: number;
  readonly maps: {
    readonly albedo: string;
    readonly normal: string;
    readonly orm: string;
    readonly resolution: number;
    readonly bytes: number;
  };
  readonly metrics: {
    readonly triangles: number;
    readonly vertices: number;
    readonly drawCalls: number;
    readonly emissive: boolean;
    readonly aoMean: number;
    readonly roughnessMean: number;
    readonly metallicMean: number;
  };
  readonly bboxMeters: {
    readonly min: readonly [number, number, number];
    readonly max: readonly [number, number, number];
    readonly size: readonly [number, number, number];
  };
}

export interface EscapeHeroManifest {
  readonly unit: 'escape';
  readonly areaId: '9';
  readonly builtBy: 'blender';
  readonly blenderVersion: string;
  readonly totals: {
    readonly assets: number;
    readonly triangles: number;
    readonly drawCalls: number;
    readonly glbMb: number;
    readonly textureMb: number;
    readonly emissive: boolean;
  };
  readonly assets: readonly EscapeHeroManifestEntry[];
}

export interface LoadedEscapeHeroAsset {
  readonly spec: EscapeHeroAssetSpec;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  readonly dispose: () => void;
}

export interface EscapeHeroTargets {
  readonly group: THREE.Group;
  readonly brokenLintelsMesh: THREE.Mesh;
  readonly ceilingChunksMesh: THREE.InstancedMesh;
  readonly rubbleBlocksMesh: THREE.InstancedMesh;
  readonly doorwayHeapMesh: THREE.Mesh;
  readonly sandConesMesh: THREE.Mesh;
  readonly fallingKingMesh?: THREE.Mesh;
  readonly fallenKingMesh?: THREE.Mesh;
  readonly fallenPillarMeshes?: readonly THREE.Mesh[];
}

async function loadPbrTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
  const img = tex.image as { width?: number; height?: number } | undefined;
  if (!img || !(img.width && img.width > 0 && img.height && img.height > 0)) {
    tex.dispose();
    throw new Error(`[escape.hero] texture decoded empty/invalid: ${url}`);
  }
  tex.colorSpace = colorSpace;
  tex.flipY = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Removes degenerate/corrupted triangles whose maximum edge length exceeds `maxEdgeM`
 * (e.g. stray vertices left near world origin (±0.5, ±0.5, ±0.5) in Blender exports of
 * `doorway_frame.glb` [324 tris, ~71 m] and `fractured_lintels.glb` [31 tris, ~41 m]
 * that stretched across Areas 3-6 at eye height during escape).
 */
export function stripStretchedTriangles(
  geom: THREE.BufferGeometry,
  maxEdgeM: number = 12,
): number {
  const pos = geom.getAttribute('position');
  if (!pos) return 0;
  const maxSq = maxEdgeM * maxEdgeM;
  const edgeTooLong = (ia: number, ib: number): boolean => {
    const dx = pos.getX(ia) - pos.getX(ib);
    const dy = pos.getY(ia) - pos.getY(ib);
    const dz = pos.getZ(ia) - pos.getZ(ib);
    return dx * dx + dy * dy + dz * dz > maxSq;
  };
  const index = geom.getIndex();
  if (index) {
    const src = index.array;
    const kept: number[] = [];
    let removed = 0;
    for (let i = 0; i + 2 < src.length; i += 3) {
      const a = src[i];
      const b = src[i + 1];
      const c = src[i + 2];
      if (edgeTooLong(a, b) || edgeTooLong(b, c) || edgeTooLong(c, a)) {
        removed++;
      } else {
        kept.push(a, b, c);
      }
    }
    if (removed > 0) {
      geom.setIndex(kept);
      geom.computeBoundingBox();
      geom.computeBoundingSphere();
    }
    return removed;
  }
  return 0;
}

export async function loadEscapeHeroAsset(
  spec: EscapeHeroAssetSpec,
  baseUrl: string = ESCAPE_HERO_BASE_URL,
  gltfLoader: GLTFLoader = new GLTFLoader(),
  texLoader: THREE.TextureLoader = new THREE.TextureLoader(),
  stagedQueue?: EscapeStagedMapUploadQueue,
): Promise<LoadedEscapeHeroAsset> {
  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(`${baseUrl}/${spec.glb}`),
    loadPbrTexture(texLoader, `${baseUrl}/${spec.albedo}`, THREE.SRGBColorSpace),
    loadPbrTexture(texLoader, `${baseUrl}/${spec.normal}`, THREE.NoColorSpace),
    loadPbrTexture(texLoader, `${baseUrl}/${spec.orm}`, THREE.NoColorSpace),
  ]);

  let geometry: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!geometry && obj instanceof THREE.Mesh && obj.geometry) {
      geometry = obj.geometry;
    }
  });
  if (!geometry) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    throw new Error(`[escape.heroLoader] no mesh geometry found in ${spec.glb}`);
  }
  const geom: THREE.BufferGeometry = geometry;
  const strippedCount = stripStretchedTriangles(geom, 12);
  if (strippedCount > 0) {
    console.warn(`[escape.heroLoader] stripped ${strippedCount} stretched triangle(s) (>12 m) from ${spec.glb}`);
  }
  if (geom.attributes.uv && !geom.attributes.uv1) {
    geom.setAttribute('uv1', geom.attributes.uv);
  }

  const fallbacks = stagedQueue ? stagedQueue.getFallbackTextures() : null;
  const material = new THREE.MeshStandardMaterial({
    name: `escape_hero_${spec.id}_pbr`,
    map: fallbacks ? fallbacks.albedo : albedo,
    normalMap: fallbacks ? fallbacks.normal : normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: fallbacks ? fallbacks.orm : orm,
    aoMapIntensity: 0.85,
    roughnessMap: fallbacks ? fallbacks.orm : orm,
    roughness: 1.0,
    metalnessMap: fallbacks ? fallbacks.orm : orm,
    metalness: 1.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  if (stagedQueue) {
    stagedQueue.enqueue({
      id: `escape/maps/${spec.id}_albedo`,
      texture: albedo,
      apply: () => {
        material.map = albedo;
        material.needsUpdate = true;
      },
    });
    stagedQueue.enqueue({
      id: `escape/maps/${spec.id}_normal`,
      texture: normal,
      apply: () => {
        material.normalMap = normal;
        material.needsUpdate = true;
      },
    });
    stagedQueue.enqueue({
      id: `escape/maps/${spec.id}_orm`,
      texture: orm,
      apply: () => {
        material.aoMap = orm;
        material.roughnessMap = orm;
        material.metalnessMap = orm;
        material.needsUpdate = true;
      },
    });
  }

  return {
    spec,
    geometry: geom,
    material,
    dispose: () => {
      geom.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}

/**
 * Adds subtle upward-bounced warm torchlight rim catches on the lower edges and
 * grazing silhouettes of mid-air falling stone chunks (s12) so they integrate
 * into the torchlit collapse instead of reading stark against the ceiling void.
 * Leaves floor-resting chunks (`y < -1.55`) untouched; 0 extra draw calls/textures.
 */
export function finishFallingBlocks(m: THREE.MeshStandardMaterial): void {
  // Order 389: smooth Loop-subdivided falling_blocks.glb + restrained normalScale so coarse
  // Voronoi normal ridges never stamp hard facets onto close-up toppling gold pieces.
  m.normalScale.set(0.24, 0.24);
  m.aoMapIntensity = 0.65;
  m.customProgramCacheKey = () => 'escape-falling-blocks-rim-v10';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vFbWorldY;
varying vec3 vFbWorldNormal;
varying vec3 vFbLocalPos;
varying vec3 vFbLocalNormal;
varying float vFbFloorBounce;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFbLocalPos = transformed;
vFbLocalNormal = normalize(objectNormal);
vec4 fbLocalPos = vec4(transformed, 1.0);
vec3 fbLocalNorm = objectNormal;
#ifdef USE_INSTANCING
  fbLocalPos = instanceMatrix * fbLocalPos;
  fbLocalNorm = mat3(instanceMatrix) * fbLocalNorm;
#endif
vec4 fbWorldPos = modelMatrix * fbLocalPos;
vFbWorldY = fbWorldPos.y;
vec3 fbWn = normalize(mat3(modelMatrix) * fbLocalNorm);
vFbWorldNormal = fbWn;
float fbFloorMask = 1.0 - smoothstep(-1.75, -1.20, fbWorldPos.y);
vFbFloorBounce = fbFloorMask * (1.0 - smoothstep(0.10, 0.68, fbWn.y));`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vFbWorldY;
varying vec3 vFbWorldNormal;
varying vec3 vFbLocalPos;
varying vec3 vFbLocalNormal;
varying float vFbFloorBounce;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
// Enhance the painted blue ceiling plaster face (-Y slab face) on falling chunks with deep royal lapis-indigo,
// crisp straight-edged 5-pointed antique-gold tomb stars, pale limestone fracture cracks, and collapse dust (SR3 12).
// Mask strictly by local face geometry so baked daisy motifs in the GLB albedo are fully replaced.
vec3 fbLn = normalize(vFbLocalNormal);
float fbBlueFace = (1.0 - smoothstep(-0.68, -0.32, fbLn.y)) * (1.0 - smoothstep(-0.175, -0.125, vFbLocalPos.y));
float fbStarMask = 0.0;
if (fbBlueFace > 0.01) {
  vec2 fbP = vFbLocalPos.xz;
  vec2 fbGrid = fbP * 3.55;
  float fbRow = floor(fbGrid.y);
  fbGrid.x += mod(fbRow, 2.0) * 0.5;
  vec2 fbCell = fract(fbGrid) - 0.5;
  float fbRad = length(fbCell);
  float fbAng = atan(fbCell.y, fbCell.x) + 1.5707963;
  // Exact straight-edged 5-pointed Egyptian tomb star SDF (matching Gallery starry vault)
  float fbA = abs(mod(fbAng + 0.62831853, 1.25663706) - 0.62831853);
  const float fbROut = 0.21;
  const float fbRIn = 0.080;
  vec2 fbEdgeVec = vec2(fbRIn * 0.809017 - fbROut, fbRIn * 0.587785);
  vec2 fbEdgeNorm = normalize(vec2(fbEdgeVec.y, -fbEdgeVec.x));
  float fbStarDist = dot(vec2(cos(fbA), sin(fbA)) * fbRad - vec2(fbROut, 0.0), fbEdgeNorm);
  float fbEdge = max(0.012, fwidth(fbStarDist) * 1.25);
  fbStarMask = (1.0 - smoothstep(-fbEdge, fbEdge, fbStarDist)) * fbBlueFace;

  // Cheap analytic fracture fissures & chipped plaster patches exposing fresh pale limestone
  float fbW = sin(fbP.x * 6.5 + fbP.y * 4.2) * 0.16 + cos(fbP.x * 13.0 - fbP.y * 11.5) * 0.06;
  float fbCrackA = abs(fbP.x * 0.85 + fbP.y * 0.52 + fbW - 0.06);
  float fbCrackB = abs(fbP.x * 0.42 - fbP.y * 0.91 + fbW * 0.8 + 0.11);
  float fbCrackLine = max(1.0 - smoothstep(0.008, 0.030, fbCrackA), 1.0 - smoothstep(0.008, 0.026, fbCrackB));
  float fbChipPatch = smoothstep(0.68, 0.85, 0.5 + 0.5 * sin(fbP.x * 9.2 - fbP.y * 7.8) * cos(fbP.x * 5.4 + fbP.y * 10.6));
  float fbDust = 0.5 + 0.5 * sin(fbP.x * 4.8 + fbP.y * 6.1 + 1.2);
  float fbMottle = 0.84 + 0.30 * (0.5 + 0.5 * sin(fbP.x * 8.4 - fbP.y * 5.7) * cos(fbP.x * 3.9 + fbP.y * 9.1));
  float fbExposedStone = clamp(max(fbCrackLine * 0.94, fbChipPatch * 0.72), 0.0, 1.0) * fbBlueFace;

  vec3 fbLapis = vec3(0.052, 0.088, 0.205) * fbMottle;
  fbLapis = mix(fbLapis, vec3(0.32, 0.25, 0.17), fbDust * 0.18);
  vec3 fbGoldStar = vec3(0.92, 0.68, 0.20);
  vec3 fbPaleStone = vec3(0.68, 0.57, 0.42) * (0.86 + 0.22 * fbDust);
  vec3 fbCrackDark = vec3(0.14, 0.10, 0.06);

  vec3 fbPlasterCol = fbLapis;
  fbPlasterCol = mix(fbPlasterCol, fbGoldStar, fbStarMask * (1.0 - fbExposedStone * 0.85) * 0.95);
  fbPlasterCol = mix(fbPlasterCol, fbPaleStone, fbExposedStone * 0.90);
  float fbCoreCrack = max(1.0 - smoothstep(0.003, 0.011, fbCrackA), 1.0 - smoothstep(0.003, 0.010, fbCrackB)) * fbBlueFace;
  fbPlasterCol = mix(fbPlasterCol, fbCrackDark, fbCoreCrack * 0.72);
  diffuseColor.rgb = mix(diffuseColor.rgb, fbPlasterCol, fbBlueFace);
  fbStarMask *= (1.0 - fbExposedStone);
}
// Order 389: smooth, finished burnished antique-gold surface on non-blue faces so close-up
// toppling pieces read as finished royal gold in the headset rather than coarse Voronoi facets.
float fbSideFace = 1.0 - fbBlueFace;
if (fbSideFace > 0.01) {
  float fbFineGrain = 0.5 + 0.5 * sin(vFbLocalPos.x * 28.0 + vFbLocalPos.z * 24.0) * cos(vFbLocalPos.y * 32.0 - vFbLocalPos.x * 19.0);
  float fbSheen = 0.5 + 0.5 * sin(vFbLocalPos.y * 9.5 + vFbLocalPos.x * 4.0);
  float fbBevelShade = 0.88 + 0.14 * fbSheen + 0.05 * fbFineGrain;
  vec3 fbAntiqueGold = vec3(0.84, 0.63, 0.22) * fbBevelShade;
  vec3 fbWarmBronze = vec3(0.56, 0.39, 0.13);
  vec3 fbSideCol = mix(fbWarmBronze, fbAntiqueGold, smoothstep(-0.35, 0.65, fbLn.y) * 0.45 + 0.55);
  // Keep only a soft 16% warmth from the base map so coarse baked Voronoi crack lines vanish.
  fbSideCol = mix(fbSideCol, diffuseColor.rgb * vec3(1.06, 0.88, 0.46), 0.16);
  diffuseColor.rgb = mix(diffuseColor.rgb, fbSideCol, fbSideFace);
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.28, fbSideFace * 0.88);
roughnessFactor = mix(roughnessFactor, mix(0.86, 0.26, fbStarMask), fbBlueFace * 0.85);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.78, fbSideFace * 0.88);
metalnessFactor = mix(metalnessFactor, mix(0.05, 0.72, fbStarMask), fbBlueFace * 0.85);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float fbMidAir = smoothstep(-1.45, 0.35, vFbWorldY);
if (fbMidAir > 0.001) {
  float fbDown = (1.0 - smoothstep(-0.78, -0.14, vFbWorldNormal.y));
  float fbSide = 0.45 + 0.55 * abs(vFbWorldNormal.x);
  float fbFresnel = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.8);
  float fbRimCatch = fbMidAir * (0.24 * fbSide + fbDown * 0.42 + fbFresnel * (0.28 + 0.48 * fbDown));
  vec3 fbWarmTorch = vec3(0.14, 0.088, 0.028);
  totalEmissiveRadiance += fbWarmTorch * (vec3(0.16) + diffuseColor.rgb * 0.88) * fbRimCatch;
  // Subtle ambient lapis ceiling-plaster lift on mid-air blue faces so they match the deep indigo starry vault
  if (fbBlueFace > 0.01) {
    totalEmissiveRadiance += vec3(0.016, 0.028, 0.068) * fbBlueFace * fbMidAir;
  }
}
if (vFbFloorBounce > 0.001) {
  totalEmissiveRadiance += vec3(0.088, 0.050, 0.017) * (vec3(0.30) + diffuseColor.rgb * 0.70) * vFbFloorBounce;
}
if (fbStarMask > 0.01) {
  totalEmissiveRadiance += vec3(0.115, 0.076, 0.018) * fbStarMask;
}`,
      );
  };
  m.needsUpdate = true;
}

/**
 * Enriches the hero toppling/fallen gallery column (`toppling_column.glb`) in s12 with
 * warm gilded-ochre sandstone tone, painted Egyptian polychrome capital/collar bands
 * (lapis, crimson, antique gold) locked in object space, and warm torchlight rim catches
 * matching the flanking Gallery of Kings columns (SR3 12 Escape Inside B).
 * 0 extra draw calls, triangles, or textures.
 */
export function finishTopplingColumn(m: THREE.MeshStandardMaterial): void {
  m.customProgramCacheKey = () => 'escape-toppling-column-polychrome-v9';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTcLocalPos;
varying vec3 vTcWorldNormal;
varying float vTcLowerBounce;
varying float vTcCapBounce;
varying float vTcUpDust;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vTcLocalPos = transformed;
{
  vec3 tcWn = normalize(mat3(modelMatrix) * objectNormal);
  vTcWorldNormal = tcWn;
  float tcLowerShaft = 1.0 - smoothstep(0.15, 2.25, transformed.y);
  float tcDustFace = clamp(0.55 - tcWn.y * 0.45, 0.0, 1.0);
  vTcLowerBounce = tcLowerShaft * (0.48 + 0.52 * tcDustFace);
  float tcUpperCap = smoothstep(1.90, 2.45, transformed.y);
  float tcUnderFace = clamp(0.52 + abs(tcWn.x) * 0.35 - tcWn.y * 0.25, 0.0, 1.0);
  vTcCapBounce = tcUpperCap * tcUnderFace;
  vTcUpDust = smoothstep(0.28, 0.90, tcWn.y);
}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTcLocalPos;
varying vec3 vTcWorldNormal;
varying float vTcLowerBounce;
varying float vTcCapBounce;
varying float vTcUpDust;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
// Warm torchlit gilded-ochre shaft matching the flanking Gallery of Kings columns (SR3 12)
float tcLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
float tcMaxC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
float tcMinC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
float tcDesat = 1.0 - smoothstep(0.03, 0.16, tcMaxC - tcMinC);
vec3 tcWarmSand = diffuseColor.rgb * vec3(1.36, 1.12, 0.76);
// Ground bleached/chalky pale limestone into luminous warm ochre sandstone instead of dark mud
float tcBleach = smoothstep(0.18, 0.46, tcLum) * (0.50 + 0.50 * tcDesat);
tcWarmSand = mix(tcWarmSand, vec3(0.54, 0.37, 0.18), tcBleach * 0.68);
// Fractured limestone cleavage striations and stress-crack crevices on the snapped shaft break face
float tcShaftBreak = (1.0 - smoothstep(1.88, 2.02, vTcLocalPos.y)) * smoothstep(0.22, 0.56, tcLum);
float tcCleav = 0.5 + 0.5 * sin(vTcLocalPos.y * 19.0 + vTcLocalPos.x * 13.0 + sin(vTcLocalPos.z * 11.0) * 1.4);
float tcCrack = smoothstep(0.90, 0.99, abs(sin(vTcLocalPos.x * 9.5 - vTcLocalPos.y * 7.2 + vTcLocalPos.z * 8.4)));
vec3 tcBreakTint = mix(vec3(0.38, 0.25, 0.12), vec3(0.64, 0.48, 0.26), tcCleav);
tcBreakTint = mix(tcBreakTint, vec3(0.14, 0.085, 0.035), tcCrack * 0.68);
tcWarmSand = mix(tcWarmSand, tcBreakTint, tcShaftBreak * 0.70);
// Object-space axial painted Egyptian capital: neck collar (1.94..2.40), lotus bell (2.40..2.74), abacus (2.74..3.25)
float tcY = vTcLocalPos.y;
float tcAng = atan(vTcLocalPos.z, vTcLocalPos.x);
float tcPetalWave = cos(tcAng * 12.0);
float tcPetal = 0.5 + 0.5 * tcPetalWave;
float tcGroove = (1.0 - smoothstep(0.0, 0.18, abs(tcPetalWave)));
float tcBandCollar = smoothstep(1.94, 2.02, tcY) * (1.0 - smoothstep(2.36, 2.42, tcY));
float tcBandBell = smoothstep(2.36, 2.44, tcY) * (1.0 - smoothstep(2.70, 2.76, tcY));
float tcBandAbacus = smoothstep(2.70, 2.78, tcY) * (1.0 - smoothstep(3.16, 3.24, tcY));
float tcBandBase = smoothstep(0.04, 0.14, tcY) * (1.0 - smoothstep(0.46, 0.58, tcY));
float tcDustBreak = clamp(tcLum * 1.15 + 0.42, 0.64, 1.0);
vec3 tcGold = vec3(0.95, 0.67, 0.18) * tcDustBreak;
vec3 tcCrimson = vec3(0.72, 0.17, 0.07) * tcDustBreak;
vec3 tcLapis = vec3(0.07, 0.21, 0.48) * tcDustBreak;
vec3 tcTurq = vec3(0.10, 0.46, 0.36) * tcDustBreak;
vec3 tcBronzeGroove = vec3(0.20, 0.12, 0.04) * tcDustBreak;
// Lotus bell: vibrant lapis & burnished gold fluted petals with dark bronze-umber grooves
float tcBellGoldMask = smoothstep(0.32, 0.68, tcPetal);
vec3 tcBellColor = mix(tcLapis, tcGold, tcBellGoldMask);
tcBellColor = mix(tcBellColor, tcBronzeGroove, tcGroove * 0.62);
float tcAbacusGoldMask = smoothstep(0.35, 0.78, tcPetal);
vec3 tcAbacusColor = mix(tcCrimson, tcGold, tcAbacusGoldMask);
float tcCollarBandMask = step(0.45, fract(tcY * 11.0));
vec3 tcCollarColor = mix(tcGold, mix(tcCrimson, tcTurq, step(0.5, fract(tcY * 6.0))), tcCollarBandMask);
vec3 tcBaseColor = mix(tcTurq, tcGold, smoothstep(0.4, 0.7, tcPetal));
diffuseColor.rgb = mix(diffuseColor.rgb, tcWarmSand, 0.88);
diffuseColor.rgb = mix(diffuseColor.rgb, tcBellColor, tcBandBell * 0.92);
diffuseColor.rgb = mix(diffuseColor.rgb, tcAbacusColor, tcBandAbacus * 0.86);
diffuseColor.rgb = mix(diffuseColor.rgb, tcCollarColor, tcBandCollar * 0.86);
diffuseColor.rgb = mix(diffuseColor.rgb, tcBaseColor, tcBandBase * 0.65);
// Carved architectural fillet recesses and gilded trim lips framing the collar, lotus bell, and star abacus
float tcSeam1 = 1.0 - smoothstep(0.012, 0.036, abs(tcY - 1.98));
float tcSeam2 = 1.0 - smoothstep(0.012, 0.036, abs(tcY - 2.39));
float tcSeam3 = 1.0 - smoothstep(0.014, 0.040, abs(tcY - 2.73));
float tcFilletDark = clamp(tcSeam1 + tcSeam2 + tcSeam3, 0.0, 1.0);
float tcLip1 = 1.0 - smoothstep(0.010, 0.030, abs(tcY - 2.025));
float tcLip2 = 1.0 - smoothstep(0.010, 0.030, abs(tcY - 2.435));
float tcLip3 = 1.0 - smoothstep(0.012, 0.034, abs(tcY - 2.775));
float tcFilletGold = clamp(tcLip1 + tcLip2 + tcLip3, 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.055, 0.020), tcFilletDark * 0.70);
diffuseColor.rgb = mix(diffuseColor.rgb, tcGold * 1.22, tcFilletGold * 0.72);
float tcGoldMask = clamp(tcBandBell * tcBellGoldMask + tcBandAbacus * tcAbacusGoldMask + tcBandCollar * (1.0 - tcCollarBandMask) + tcFilletGold, 0.0, 1.0);
// Fine settled golden collapse dust on upward-facing capital ledges and broken shaft bevels
float tcDustGrain = 0.5 + 0.5 * sin(vTcLocalPos.x * 29.0 + vTcLocalPos.z * 23.0) * cos(tcY * 37.0 - vTcLocalPos.x * 17.0);
float tcSettleMask = clamp(vTcUpDust * (0.36 + 0.28 * tcDustGrain) + tcGroove * (tcBandBell + tcBandAbacus) * 0.18 * vTcUpDust, 0.0, 0.48) * (1.0 - tcShaftBreak * 0.55);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.46, 0.24), tcSettleMask * 0.48);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(max(roughnessFactor, 0.64), 0.34, tcGoldMask);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float tcFresnel = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.4);
float tcTorchSide = smoothstep(-0.2, 0.85, abs(vTcWorldNormal.x));
totalEmissiveRadiance += vec3(0.18, 0.100, 0.026) * (vec3(0.32) + diffuseColor.rgb * 0.68) * tcFresnel
  + vec3(0.16, 0.095, 0.030) * (vec3(0.28) + diffuseColor.rgb * 0.72) * vTcLowerBounce
  + vec3(0.13, 0.076, 0.022) * (vec3(0.24) + diffuseColor.rgb * 0.76) * vTcCapBounce * (0.65 + 0.35 * tcTorchSide)
  + vec3(0.075, 0.046, 0.010) * tcGoldMask * (0.40 + 0.60 * tcFresnel);`,
      );
  };
  m.needsUpdate = true;
}

/**
 * Strips the interior Gallery->Key Room doorway cluster (z in [-70.96, -70.15]) from
 * doorway_frame.glb so it never protrudes in front of Gallery Hall's real end_wall.glb
 * doorway as flat yellow jamb blocks, while leaving the Tomb Front doorway cluster
 * (z in [-0.50, +0.68]) untouched.
 */
function stripInteriorDoorwayFrame(geometry: THREE.BufferGeometry): void {
  const pos = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos) return;
  const idx = geometry.getIndex();
  if (idx) {
    const arr = idx.array;
    const kept: number[] = [];
    for (let i = 0; i < arr.length; i += 3) {
      const a = arr[i];
      const b = arr[i + 1];
      const c = arr[i + 2];
      if (pos.getZ(a) < -40.0 || pos.getZ(b) < -40.0 || pos.getZ(c) < -40.0) continue;
      kept.push(a, b, c);
    }
    if (kept.length !== arr.length) {
      geometry.setIndex(kept);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }
  }
}

/**
 * Applies a loaded Blender escape hero asset onto its target runtime mesh(es), preserving
 * all existing setEscapeProgress(0..1) and update(t) animations.
 */
export function applyEscapeHeroAsset(
  targets: EscapeHeroTargets,
  loaded: LoadedEscapeHeroAsset,
): void {
  const tagHero = (mesh: THREE.Object3D) => {
    const resolved = resolveObjectPartId(mesh);
    const standin = isPartStandIn(resolved);
    mesh.userData = {
      ...mesh.userData,
      unit: ESCAPE_UNIT,
      areaId: ESCAPE_AREA_ID,
      builtBy: 'blender',
      heroAsset: loaded.spec.id,
      ...(resolved ? { partId: resolved } : {}),
      isStandIn: standin,
      standin,
    };
  };

  switch (loaded.spec.id) {
    case 'fractured_lintels':
      targets.brokenLintelsMesh.geometry = loaded.geometry;
      targets.brokenLintelsMesh.material = loaded.material;
      tagHero(targets.brokenLintelsMesh);
      break;
    case 'falling_blocks':
      finishFallingBlocks(loaded.material);
      targets.ceilingChunksMesh.geometry = loaded.geometry;
      targets.ceilingChunksMesh.material = loaded.material;
      tagHero(targets.ceilingChunksMesh);
      targets.rubbleBlocksMesh.geometry = loaded.geometry;
      targets.rubbleBlocksMesh.material = loaded.material;
      tagHero(targets.rubbleBlocksMesh);
      break;
    case 'doorway_masonry':
      shapeDoorwayMasonry(loaded.geometry);
      finishDoorwayMasonry(loaded.material);
      targets.doorwayHeapMesh.geometry = loaded.geometry;
      targets.doorwayHeapMesh.material = loaded.material;
      tagHero(targets.doorwayHeapMesh);
      break;
    case 'sand_mounds':
      shapeGalleryDrifts(loaded.geometry);
      finishGalleryDrifts(loaded.material);
      targets.sandConesMesh.geometry = loaded.geometry;
      targets.sandConesMesh.material = loaded.material;
      setEscapeSandGrowth(targets.sandConesMesh, targets.sandConesMesh.userData.escapeSandGrowth ?? 0);
      tagHero(targets.sandConesMesh);
      break;
    case 'broken_pillar_drums':
    case 'doorway_frame': {
      if (loaded.spec.id === 'broken_pillar_drums') {
        loaded.material.normalScale.set(1.9, 1.9);
        loaded.material.aoMapIntensity = 1.3;
      }
      if (loaded.spec.id === 'doorway_frame') {
        stripInteriorDoorwayFrame(loaded.geometry);
      }
      const name = `escape_hero_${loaded.spec.id}`;
      const existing = targets.group.getObjectByName(name);
      if (existing) targets.group.remove(existing);
      const mesh = new THREE.Mesh(loaded.geometry, loaded.material);
      mesh.name = name;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tagHero(mesh);
      targets.group.add(mesh);
      if (loaded.spec.id === 'broken_pillar_drums' && targets.fallenPillarMeshes) {
        for (const colMesh of targets.fallenPillarMeshes) {
          colMesh.material = loaded.material;
          tagHero(colMesh);
        }
      }
      break;
    }
    case 'toppling_column': {
      finishTopplingColumn(loaded.material);
      if (targets.fallingKingMesh) {
        targets.fallingKingMesh.geometry = loaded.geometry;
        targets.fallingKingMesh.material = loaded.material;
        tagHero(targets.fallingKingMesh);
      }
      if (targets.fallenKingMesh) {
        const laidGeo = loaded.geometry.clone();
        laidGeo.rotateZ(-Math.PI * 0.5);
        laidGeo.translate(-1.55, 0.08, 0.0);
        targets.fallenKingMesh.geometry = laidGeo;
        targets.fallenKingMesh.material = loaded.material;
        tagHero(targets.fallenKingMesh);
        const hollow = targets.group.getObjectByName('escape_fallen_king_hollow');
        if (hollow) {
          hollow.visible = false;
          hollow.removeFromParent();
        }
      }
      break;
    }
  }
}

/**
 * Removes permanently disabled code-made daylight rescue shaft cones from `group`
 * in live browser play (Escape ends at night so both cones are forced opacity=0 / visible=false
 * on every frame). Keeps them out of warmup traversal and stand-in inventory (Roll call 538ra).
 */
export function detachDisabledEscapeStandIns(group: THREE.Object3D): void {
  for (const name of ['escape_daylight_shaft_outer', 'escape_daylight_shaft_core']) {
    const obj = group.getObjectByName(name);
    if (obj) {
      obj.visible = false;
      obj.removeFromParent();
    }
  }
}

/**
 * Browser-only async upgrade for Area 9 Escape Sequence meshes.
 * Safe no-op in Node/Vitest environments when `window` is undefined.
 */
export async function upgradeEscapeUnitInBrowser(
  targets: EscapeHeroTargets,
  options: {
    baseUrl?: string;
    isDisposed?: () => boolean;
    stagedQueue?: EscapeStagedMapUploadQueue;
  } = {},
): Promise<LoadedEscapeHeroAsset[]> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return [];
  }
  detachDisabledEscapeStandIns(targets.group);
  const baseUrl = options.baseUrl ?? ESCAPE_HERO_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const results = await Promise.all(
    ESCAPE_HERO_SPECS.map((spec) =>
      loadEscapePart(
        () => loadEscapeHeroAsset(spec, baseUrl, gltfLoader, texLoader, options.stagedQueue),
        (err) => {
          console.warn(`[escape.heroLoader] failed to load ${spec.id}:`, err);
          return null;
        },
      ),
    ),
  );
  const loaded = results.filter((a): a is LoadedEscapeHeroAsset => a !== null);

  if (options.isDisposed?.()) {
    for (const item of loaded) item.dispose();
    return [];
  }

  for (const item of loaded) {
    applyEscapeHeroAsset(targets, item);
  }

  // quality3 trial 137: upgrade escape_fallen_king from the plain stone toppling_column stub to
  // the real Blender-sculpted King 2 (ram-horned king with jewelled scale robe, P12 / SR3 12 Escape Inside B),
  // laid face-up across the aisle with crown on screen-left (local -X) and feet on screen-right (local +X).
  const fallenKingMesh = targets.fallenKingMesh;
  if (fallenKingMesh) {
    const fallenKing = await loadEscapePart(
      () => loadFallenKingHeroAsset(gltfLoader, texLoader),
      (err) => {
        console.warn('[escape.heroLoader] failed to load King 2 for escape_fallen_king:', err);
        return null;
      },
    );
    if (fallenKing) {
      if (options.isDisposed?.()) {
        fallenKing.dispose();
      } else {
        fallenKingMesh.geometry = fallenKing.geometry;
        fallenKingMesh.material = fallenKing.material;
        fallenKingMesh.castShadow = false;
        fallenKingMesh.renderOrder = 1;
        await loadEscapePart(
          () =>
            attachFallenKingWaistBreak(
              fallenKingMesh,
              baseUrl,
              gltfLoader,
              texLoader,
              fallenKing.disposeCallbacks,
              options.isDisposed,
              options.stagedQueue,
            ),
          (err) => {
            console.warn('[escape.heroLoader] failed to load fallen_king_waist_break GLB:', err);
          },
        );
        if (fallenKing.lowGeometry) {
          targets.fallenKingMesh.updateWorldMatrix(true, false);
          const worldCenter = new THREE.Vector3();
          targets.fallenKingMesh.getWorldPosition(worldCenter);
          const unregister = registerKingLod({
            id: 'escape_fallen_king',
            mesh: targets.fallenKingMesh,
            fullGeom: fallenKing.geometry,
            lowGeom: fallenKing.lowGeometry,
            worldCenter: [worldCenter.x, worldCenter.y, worldCenter.z],
            switchToFullM: 13.0,
            switchToLowM: 14.5,
          });
          fallenKing.disposeCallbacks.push(unregister);
        }
        loaded.push(fallenKing as unknown as LoadedEscapeHeroAsset);
      }
    }
  }

  return loaded;
}

const FALLEN_KING_SPEC: EscapeHeroAssetSpec = {
  id: 'toppling_column',
  glb: 'king2/king2.glb',
  albedo: 'king2/king2_albedo.webp',
  normal: 'king2/king2_normal.webp',
  orm: 'king2/king2_orm.webp',
};

function buildFallenKingGeometry(
  sourceGeom: THREE.BufferGeometry,
  centerOverride?: readonly [number, number, number],
): { geom: THREE.BufferGeometry; center: readonly [number, number, number] } {
  const geom = sourceGeom.clone();
  geom.computeBoundingBox();
  const bb = geom.boundingBox!;
  const cx = centerOverride ? centerOverride[0] : 0.5 * (bb.min.x + bb.max.x);
  const cy = centerOverride ? centerOverride[1] : 0.5 * (bb.min.y + bb.max.y);
  const cz = centerOverride ? centerOverride[2] : 0.5 * (bb.min.z + bb.max.z);
  // Center king_right2 (standing +Y, front facing -X), flip front to +X, then lay +Y->-X and front +X->+Y (face-up)
  geom.translate(-cx, -cy, -cz);
  geom.rotateY(Math.PI);
  geom.rotateZ(Math.PI * 0.5);
  // Slight roll toward camera so face, lapis beard, ram horns & scale robe read cleanly above the sand flood
  geom.rotateX(-0.14);
  geom.translate(0, 0.36, 0);

  // Strip buried underside triangles AND carve the jagged broken-open waist fracture (SR3 12 Escape Inside B)
  // around x = -0.22 (mid-waist/lower torso, unobstructed in front of the scorpion claws)
  const posAttr = geom.getAttribute('position');
  const idxAttr = geom.getIndex();
  if (posAttr && idxAttr) {
    const kept: number[] = [];
    const arr = idxAttr.array;
    const minVisibleY = 0.12;
    for (let i = 0; i < arr.length; i += 3) {
      const a = arr[i];
      const b = arr[i + 1];
      const c = arr[i + 2];
      const ay = posAttr.getY(a);
      const by = posAttr.getY(b);
      const cyPos = posAttr.getY(c);
      if (ay < minVisibleY && by < minVisibleY && cyPos < minVisibleY) continue;
      const mx = (posAttr.getX(a) + posAttr.getX(b) + posAttr.getX(c)) / 3;
      const my = (ay + by + cyPos) / 3;
      const mz = (posAttr.getZ(a) + posAttr.getZ(b) + posAttr.getZ(c)) / 3;
      // Jagged V-notch torso/waist fracture opening across the unobstructed jewelled scale robe
      // (x around -0.52, camera-facing +Z & top +Y above the sand flood), plus matching north-flank (-Z)
      // waist fracture kept below the raised forearm (my < 0.46) so the arm & scroll stay 100% intact.
      const angle = Math.atan2(my - 0.34, mz);
      const jag = 0.042 * Math.sin(angle * 7.0 + 0.5) + 0.024 * Math.cos(angle * 13.0 - 0.3);
      const topBias = Math.max(0, Math.min(1, (my - 0.32) / 0.36));
      const halfWidth = (0.05 + 0.11 * topBias) + jag;
      if (my > 0.32 && mz > -0.10 && Math.abs(mx - (-0.52)) < halfWidth) {
        continue;
      }
      if (my > 0.24 && my < 0.48 && mz <= -0.05 && Math.abs(mx - (-0.18)) < (0.14 + jag * 0.65)) {
        continue;
      }
      kept.push(a, b, c);
    }
    geom.setIndex(kept);
  }

  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  if (geom.attributes.uv && !geom.attributes.uv1) {
    geom.setAttribute('uv1', geom.attributes.uv);
  }
  return { geom, center: [cx, cy, cz] };
}

async function loadFallenKingHeroAsset(
  gltfLoader: GLTFLoader,
  texLoader: THREE.TextureLoader,
): Promise<{
  spec: EscapeHeroAssetSpec;
  geometry: THREE.BufferGeometry;
  lowGeometry: THREE.BufferGeometry | null;
  material: THREE.Material;
  disposeCallbacks: Array<() => void>;
  dispose: () => void;
}> {
  const kingsBase = '/assets/gallery/kings';
  const useLightKing = isKingsLightTierActive();
  const [sharedKing2, roughGltf] = await Promise.all([
    acquireSharedKing2Assets(kingsBase, gltfLoader, texLoader),
    useLightKing
      ? Promise.resolve(null)
      : loadEscapePart(
          () => gltfLoader.loadAsync(`${kingsBase}/king2/king2_rough.glb`),
          (err) => {
            console.warn('[escape.heroLoader] rough LOD load failed for escape_fallen_king:', err);
            return null;
          },
        ),
  ]);
  const { gltf, albedo, orm } = sharedKing2;

  let sourceGeom: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!sourceGeom && obj instanceof THREE.Mesh && obj.geometry) {
      sourceGeom = obj.geometry;
    }
  });
  if (!sourceGeom) {
    sharedKing2.release();
    throw new Error('[escape.heroLoader] no mesh geometry found in king2/king2.glb');
  }

  const { geom, center } = buildFallenKingGeometry(sourceGeom);

  let lowGeometry: THREE.BufferGeometry | null = null;
  if (roughGltf) {
    let roughSourceGeom: THREE.BufferGeometry | null = null;
    roughGltf.scene.traverse((obj) => {
      if (!roughSourceGeom && obj instanceof THREE.Mesh && obj.geometry) {
        roughSourceGeom = obj.geometry;
      }
    });
    if (roughSourceGeom) {
      lowGeometry = buildFallenKingGeometry(roughSourceGeom, center).geom;
    }
  }

  const material = new THREE.MeshPhongMaterial({
    name: 'escape_fallen_king2_phong',
    map: albedo,
    aoMap: orm,
    aoMapIntensity: 0.85,
    specular: new THREE.Color(0x9a7a38),
    shininess: 52,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  const disposeCallbacks: Array<() => void> = [];
  return {
    spec: FALLEN_KING_SPEC,
    geometry: geom,
    lowGeometry,
    material,
    disposeCallbacks,
    dispose: () => {
      for (const fn of disposeCallbacks) fn();
      geom.dispose();
      lowGeometry?.dispose();
      material.dispose();
      sharedKing2.release();
    },
  };
}

export const FALLEN_KING_WAIST_BREAK_ASSETS = {
  glb: '/assets/escape/fallen_king_waist_break.glb',
  albedo: '/assets/escape/maps/fallen_king_waist_break_albedo.png',
  normal: '/assets/escape/maps/fallen_king_waist_break_normal.png',
  orm: '/assets/escape/maps/fallen_king_waist_break_orm.png',
} as const;

/**
 * Attaches the Blender-sculpted, Cycles-baked hollow waist fracture cavity and fractured
 * gilded/lapis/crimson enamel shell shards (`fallen_king_waist_break.glb` + PBR maps,
 * built by `pipeline/blender/escape/build_fallen_king_waist_break.py`) as a single draw call.
 */
async function attachFallenKingWaistBreak(
  fallenKingMesh: THREE.Mesh,
  baseUrl: string,
  gltfLoader: GLTFLoader,
  texLoader: THREE.TextureLoader,
  disposeCallbacks: Array<() => void>,
  isDisposed?: () => boolean,
  stagedQueue?: EscapeStagedMapUploadQueue,
): Promise<void> {
  const assetUrl = (canonical: string): string =>
    baseUrl === ESCAPE_HERO_BASE_URL
      ? canonical
      : `${baseUrl}/${canonical.replace(/^\/assets\/escape\//, '')}`;
  const [gltf, albedo, normal, orm] = await Promise.all([
    gltfLoader.loadAsync(assetUrl(FALLEN_KING_WAIST_BREAK_ASSETS.glb)),
    texLoader.loadAsync(assetUrl(FALLEN_KING_WAIST_BREAK_ASSETS.albedo)),
    texLoader.loadAsync(assetUrl(FALLEN_KING_WAIST_BREAK_ASSETS.normal)),
    texLoader.loadAsync(assetUrl(FALLEN_KING_WAIST_BREAK_ASSETS.orm)),
  ]);

  if (isDisposed?.()) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return;
  }

  let sourceGeom: THREE.BufferGeometry | null = null;
  gltf.scene.traverse((obj) => {
    if (!sourceGeom && obj instanceof THREE.Mesh && obj.geometry) {
      sourceGeom = obj.geometry;
    }
  });
  if (!sourceGeom) {
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return;
  }

  const geom = (sourceGeom as THREE.BufferGeometry).clone();
  const uvAttr = geom.getAttribute('uv');
  if (uvAttr && !geom.getAttribute('uv1')) {
    geom.setAttribute('uv1', uvAttr.clone());
  }

  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  albedo.needsUpdate = true;
  normal.colorSpace = THREE.NoColorSpace;
  normal.flipY = false;
  normal.needsUpdate = true;
  orm.colorSpace = THREE.NoColorSpace;
  orm.flipY = false;
  orm.needsUpdate = true;

  const fallbacks = stagedQueue ? stagedQueue.getFallbackTextures() : null;
  const mat = new THREE.MeshStandardMaterial({
    name: 'escape_fallen_king_waist_break_pbr',
    map: fallbacks ? fallbacks.albedo : albedo,
    normalMap: fallbacks ? fallbacks.normal : normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: fallbacks ? fallbacks.orm : orm,
    aoMapIntensity: 0.9,
    roughnessMap: fallbacks ? fallbacks.orm : orm,
    roughness: 1.0,
    metalnessMap: fallbacks ? fallbacks.orm : orm,
    metalness: 1.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

  if (stagedQueue) {
    stagedQueue.enqueue({
      id: 'escape/maps/fallen_king_waist_break_albedo',
      texture: albedo,
      apply: () => {
        mat.map = albedo;
        mat.needsUpdate = true;
      },
    });
    stagedQueue.enqueue({
      id: 'escape/maps/fallen_king_waist_break_normal',
      texture: normal,
      apply: () => {
        mat.normalMap = normal;
        mat.needsUpdate = true;
      },
    });
    stagedQueue.enqueue({
      id: 'escape/maps/fallen_king_waist_break_orm',
      texture: orm,
      apply: () => {
        mat.aoMap = orm;
        mat.roughnessMap = orm;
        mat.metalnessMap = orm;
        mat.needsUpdate = true;
      },
    });
  }

  const existing = fallenKingMesh.getObjectByName('escape_fallen_king_waist_break');
  if (existing) fallenKingMesh.remove(existing);

  const breakMesh = new THREE.Mesh(geom, mat);
  breakMesh.name = 'escape_fallen_king_waist_break';
  breakMesh.castShadow = false;
  breakMesh.receiveShadow = true;
  breakMesh.renderOrder = 1;
  const partId = 'escape.king-lying-broken-across-the-aisle';
  const standIn = isPartStandIn(partId);
  breakMesh.userData = {
    isStandIn: standIn,
    standin: standIn,
    partId,
    unit: ESCAPE_UNIT,
    areaId: ESCAPE_AREA_ID,
  };

  fallenKingMesh.add(breakMesh);
  disposeCallbacks.push(() => {
    fallenKingMesh.remove(breakMesh);
    geom.dispose();
    mat.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
  });
}
