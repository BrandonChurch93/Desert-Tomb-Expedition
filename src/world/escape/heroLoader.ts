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
import { ESCAPE_AREA_ID, ESCAPE_UNIT } from './spec';
import { setEscapeSandGrowth } from './sandGrowth';
import { shapeGalleryDrifts, finishGalleryDrifts } from './galleryDrifts';
import { shapeDoorwayMasonry, finishDoorwayMasonry } from './doorwayMasonry';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

export type EscapeHeroAssetId =
  | 'fractured_lintels'
  | 'falling_blocks'
  | 'broken_pillar_drums'
  | 'doorway_masonry'
  | 'sand_mounds'
  | 'doorway_frame'
  | 'toppling_column';

export const ESCAPE_HERO_BASE_URL = '/assets/escape';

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
}

async function loadPbrTexture(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
): Promise<THREE.Texture> {
  const tex = await loader.loadAsync(url);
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

  const material = new THREE.MeshStandardMaterial({
    name: `escape_hero_${spec.id}_pbr`,
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    aoMap: orm,
    aoMapIntensity: 0.85,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
  });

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

/**
 * Adds subtle upward-bounced warm torchlight rim catches on the lower edges and
 * grazing silhouettes of mid-air falling stone chunks (s12) so they integrate
 * into the torchlit collapse instead of reading stark against the ceiling void.
 * Leaves floor-resting chunks (`y < -1.55`) untouched; 0 extra draw calls/textures.
 */
function finishFallingBlocks(m: THREE.MeshStandardMaterial): void {
  m.customProgramCacheKey = () => 'escape-falling-blocks-rim-v7';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vFbWorldY;
varying vec3 vFbWorldNormal;
varying vec3 vFbLocalPos;
varying float vFbFloorBounce;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFbLocalPos = transformed;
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
varying float vFbFloorBounce;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
// Enhance the painted blue ceiling plaster face on falling chunks with weathered lapis-indigo,
// antique gold 5-pointed tomb stars, pale limestone fracture cracks, and collapse dust (SR3 12).
float fbBlueFace = smoothstep(0.025, 0.12, diffuseColor.b - max(diffuseColor.r, diffuseColor.g * 0.94));
float fbStarMask = 0.0;
if (fbBlueFace > 0.01) {
  vec2 fbP = vFbLocalPos.xz;
  vec2 fbGrid = fbP * 2.65;
  float fbRow = floor(fbGrid.y);
  fbGrid.x += mod(fbRow, 2.0) * 0.5;
  vec2 fbCell = fract(fbGrid) - 0.5;
  float fbRad = length(fbCell);
  float fbAng = atan(fbCell.y, fbCell.x) + 1.5707963;
  float fbStarR = 0.165 + 0.095 * cos(fbAng * 5.0);
  float fbEdge = max(0.02, fwidth(fbRad) * 1.35);
  fbStarMask = (1.0 - smoothstep(fbStarR - fbEdge, fbStarR + fbEdge, fbRad)) * fbBlueFace;

  // Cheap analytic fracture fissures & chipped plaster patches exposing raw pale limestone
  float fbW = sin(fbP.x * 6.5 + fbP.y * 4.2) * 0.16 + cos(fbP.x * 13.0 - fbP.y * 11.5) * 0.06;
  float fbCrackA = abs(fbP.x * 0.85 + fbP.y * 0.52 + fbW - 0.06);
  float fbCrackB = abs(fbP.x * 0.42 - fbP.y * 0.91 + fbW * 0.8 + 0.11);
  float fbCrackLine = max(1.0 - smoothstep(0.008, 0.028, fbCrackA), 1.0 - smoothstep(0.008, 0.025, fbCrackB));
  float fbChipPatch = smoothstep(0.66, 0.84, 0.5 + 0.5 * sin(fbP.x * 9.2 - fbP.y * 7.8) * cos(fbP.x * 5.4 + fbP.y * 10.6));
  float fbDust = 0.5 + 0.5 * sin(fbP.x * 4.8 + fbP.y * 6.1 + 1.2);
  float fbExposedStone = clamp(max(fbCrackLine * 0.92, fbChipPatch * 0.72), 0.0, 1.0) * fbBlueFace;

  vec3 fbLapis = vec3(0.044, 0.092, 0.235) * (0.76 + 0.55 * diffuseColor.b);
  fbLapis = mix(fbLapis, vec3(0.28, 0.23, 0.17), fbDust * 0.24);
  vec3 fbGoldStar = vec3(0.80, 0.58, 0.18);
  vec3 fbPaleStone = vec3(0.56, 0.46, 0.33) * (0.85 + 0.25 * fbDust);
  vec3 fbCrackDark = vec3(0.14, 0.10, 0.07);

  diffuseColor.rgb = mix(diffuseColor.rgb, fbLapis, fbBlueFace * 0.84);
  diffuseColor.rgb = mix(diffuseColor.rgb, fbGoldStar, fbStarMask * (1.0 - fbExposedStone * 0.85) * 0.88);
  diffuseColor.rgb = mix(diffuseColor.rgb, fbPaleStone, fbExposedStone * 0.88);
  // Thin dark shadow core inside the sharpest fracture lines
  float fbCoreCrack = max(1.0 - smoothstep(0.003, 0.011, fbCrackA), 1.0 - smoothstep(0.003, 0.010, fbCrackB)) * fbBlueFace;
  diffuseColor.rgb = mix(diffuseColor.rgb, fbCrackDark, fbCoreCrack * 0.75);
  fbStarMask *= (1.0 - fbExposedStone);
}
// Broken limestone side & underside faces: stepped sedimentary strata, cross-bedding fracture seams, crushed-limestone bevel dust, and soot-darkened mortar crevices
float fbSideFace = 1.0 - fbBlueFace;
if (fbSideFace > 0.01) {
  float fbWarp = sin(vFbLocalPos.x * 7.5 + vFbLocalPos.z * 6.2) * 0.35 + cos(vFbLocalPos.x * 16.0 - vFbLocalPos.z * 14.0) * 0.14;
  float fbStrata = 0.5 + 0.5 * sin(vFbLocalPos.y * 24.0 + fbWarp * 3.8);
  float fbFineBed = 0.5 + 0.5 * sin(vFbLocalPos.y * 56.0 - fbWarp * 5.2);
  float fbCrackDist1 = abs(vFbLocalPos.x * 0.62 - vFbLocalPos.y * 0.78 + fbWarp * 0.24 - 0.08);
  float fbCrackDist2 = abs(vFbLocalPos.z * 0.74 + vFbLocalPos.y * 0.67 - fbWarp * 0.19 + 0.05);
  float fbCrackMin = min(fbCrackDist1, fbCrackDist2);
  float fbSideCrack = 1.0 - smoothstep(0.010, 0.036, fbCrackMin);
  float fbCrackDust = smoothstep(0.022, 0.055, fbCrackMin) * (1.0 - smoothstep(0.055, 0.115, fbCrackMin));
  float fbSideTone = 0.84 + 0.18 * fbStrata + 0.07 * fbFineBed;
  vec3 fbSideCol = diffuseColor.rgb * fbSideTone;
  fbSideCol = mix(fbSideCol, vec3(0.20, 0.12, 0.06), (1.0 - fbStrata) * 0.34);
  fbSideCol = mix(fbSideCol, vec3(0.62, 0.51, 0.36), fbCrackDust * 0.28);
  fbSideCol = mix(fbSideCol, vec3(0.11, 0.065, 0.032), fbSideCrack * 0.64);
  diffuseColor.rgb = mix(diffuseColor.rgb, fbSideCol, fbSideFace * 0.88);
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float fbMidAir = smoothstep(-1.45, 0.35, vFbWorldY);
if (fbMidAir > 0.001) {
  float fbDown = smoothstep(-0.14, -0.78, vFbWorldNormal.y);
  float fbFresnel = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.4);
  float fbRimCatch = fbMidAir * (fbDown * 0.58 + fbFresnel * (0.30 + 0.70 * fbDown));
  vec3 fbWarmTorch = vec3(0.145, 0.072, 0.020);
  totalEmissiveRadiance += fbWarmTorch * (vec3(0.35) + diffuseColor.rgb * 0.65) * fbRimCatch;
}
if (vFbFloorBounce > 0.001) {
  totalEmissiveRadiance += vec3(0.088, 0.050, 0.017) * (vec3(0.30) + diffuseColor.rgb * 0.70) * vFbFloorBounce;
}
if (fbStarMask > 0.01) {
  totalEmissiveRadiance += vec3(0.085, 0.056, 0.013) * fbStarMask;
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
function finishTopplingColumn(m: THREE.MeshStandardMaterial): void {
  m.customProgramCacheKey = () => 'escape-toppling-column-polychrome-v9';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTcLocalPos;
varying float vTcLocalNormY;
varying float vTcLowerBounce;
varying float vTcCapBounce;
varying float vTcUpDust;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vTcLocalPos = transformed;
vTcLocalNormY = objectNormal.y;
{
  vec3 tcWn = normalize(mat3(modelMatrix) * objectNormal);
  float tcLowerShaft = 1.0 - smoothstep(0.15, 2.15, transformed.y);
  float tcDustFace = clamp(0.48 - tcWn.y * 0.52, 0.0, 1.0);
  vTcLowerBounce = tcLowerShaft * (0.42 + 0.58 * tcDustFace);
  float tcUpperCap = smoothstep(2.15, 2.55, transformed.y);
  float tcUnderFace = clamp(0.32 - tcWn.y * 0.78, 0.0, 1.0);
  vTcCapBounce = tcUpperCap * tcUnderFace;
  vTcUpDust = smoothstep(0.22, 0.88, tcWn.y);
}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTcLocalPos;
varying float vTcLocalNormY;
varying float vTcLowerBounce;
varying float vTcCapBounce;
varying float vTcUpDust;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
// Warm gilded-ochre shaft matching the flanking torchlit Gallery of Kings columns
float tcLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
float tcMaxC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
float tcMinC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
float tcDesat = 1.0 - smoothstep(0.03, 0.16, tcMaxC - tcMinC);
vec3 tcWarmSand = diffuseColor.rgb * vec3(1.20, 0.98, 0.66);
// Ground bleached/chalky pale limestone and smooth break-face texels into weathered ochre sandstone
float tcBleach = smoothstep(0.18, 0.44, tcLum) * (0.55 + 0.45 * tcDesat);
tcWarmSand = mix(tcWarmSand, vec3(0.30, 0.19, 0.09), tcBleach * 0.80);
// Fractured limestone cleavage striations and stress-crack crevices on the snapped shaft break face
float tcShaftBreak = (1.0 - smoothstep(1.88, 2.02, vTcLocalPos.y)) * smoothstep(0.22, 0.56, tcLum);
float tcCleav = 0.5 + 0.5 * sin(vTcLocalPos.y * 19.0 + vTcLocalPos.x * 13.0 + sin(vTcLocalPos.z * 11.0) * 1.4);
float tcCrack = smoothstep(0.90, 0.99, abs(sin(vTcLocalPos.x * 9.5 - vTcLocalPos.y * 7.2 + vTcLocalPos.z * 8.4)));
vec3 tcBreakTint = mix(vec3(0.21, 0.13, 0.06), vec3(0.38, 0.25, 0.12), tcCleav);
tcBreakTint = mix(tcBreakTint, vec3(0.10, 0.06, 0.025), tcCrack * 0.72);
tcWarmSand = mix(tcWarmSand, tcBreakTint, tcShaftBreak * 0.76);
// Object-space axial painted Egyptian capital: neck collar (1.94..2.40), lotus bell (2.40..2.74), abacus (2.74..3.25)
float tcY = vTcLocalPos.y;
float tcAng = atan(vTcLocalPos.z, vTcLocalPos.x);
float tcPetalWave = cos(tcAng * 12.0);
float tcPetal = 0.5 + 0.5 * tcPetalWave;
float tcGroove = smoothstep(0.18, 0.0, abs(tcPetalWave));
float tcBandCollar = smoothstep(1.94, 2.02, tcY) * (1.0 - smoothstep(2.36, 2.42, tcY));
float tcBandBell = smoothstep(2.36, 2.44, tcY) * (1.0 - smoothstep(2.70, 2.76, tcY));
float tcBandAbacus = smoothstep(2.70, 2.78, tcY) * (1.0 - smoothstep(3.16, 3.24, tcY));
float tcBandBase = smoothstep(0.04, 0.14, tcY) * (1.0 - smoothstep(0.46, 0.58, tcY));
float tcDustBreak = clamp(tcLum * 1.25, 0.30, 0.78);
vec3 tcGold = vec3(0.62, 0.41, 0.10) * tcDustBreak;
vec3 tcCrimson = vec3(0.44, 0.12, 0.06) * tcDustBreak;
vec3 tcLapis = vec3(0.05, 0.14, 0.32) * tcDustBreak;
vec3 tcTurq = vec3(0.08, 0.31, 0.26) * tcDustBreak;
vec3 tcBronzeGroove = vec3(0.16, 0.10, 0.04) * tcDustBreak;
// Lotus bell: crisp lapis & gold fluted petals with dark bronze-umber grooves (no muddy lavender blend)
vec3 tcBellColor = mix(tcLapis, tcGold, smoothstep(0.32, 0.68, tcPetal));
tcBellColor = mix(tcBellColor, tcBronzeGroove, tcGroove * 0.65);
vec3 tcAbacusColor = mix(tcCrimson, tcGold, smoothstep(0.35, 0.78, tcPetal));
vec3 tcCollarColor = mix(tcGold, mix(tcCrimson, tcTurq, step(0.5, fract(tcY * 6.0))), step(0.45, fract(tcY * 11.0)));
vec3 tcBaseColor = mix(tcTurq, tcGold, smoothstep(0.4, 0.7, tcPetal));
diffuseColor.rgb = mix(diffuseColor.rgb, tcWarmSand, 0.88);
// Keep radial lapis-and-gold lotus petals on the outer flared bell wall; ground the flat horizontal seat face under the abacus into dark recessed sandstone mortar shadow
float tcBellSide = 1.0 - smoothstep(0.55, 0.85, abs(vTcLocalNormY));
float tcBellCap = tcBandBell * (1.0 - tcBellSide);
float tcSeatGrain = 0.82 + 0.24 * sin(vTcLocalPos.x * 24.0 + vTcLocalPos.z * 21.0);
diffuseColor.rgb = mix(diffuseColor.rgb, tcBellColor, tcBandBell * tcBellSide * 0.88);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.18, 0.11, 0.05) * tcSeatGrain, tcBellCap * 0.88);
diffuseColor.rgb = mix(diffuseColor.rgb, tcAbacusColor, tcBandAbacus * 0.78);
diffuseColor.rgb = mix(diffuseColor.rgb, tcCollarColor, tcBandCollar * 0.78);
diffuseColor.rgb = mix(diffuseColor.rgb, tcBaseColor, tcBandBase * 0.56);
// Carved architectural fillet recesses and gilded trim lips framing the collar, lotus bell, and star abacus
float tcSeam1 = 1.0 - smoothstep(0.012, 0.036, abs(tcY - 1.98));
float tcSeam2 = 1.0 - smoothstep(0.012, 0.036, abs(tcY - 2.39));
float tcSeam3 = 1.0 - smoothstep(0.014, 0.040, abs(tcY - 2.73));
float tcFilletDark = clamp(tcSeam1 + tcSeam2 + tcSeam3, 0.0, 1.0);
float tcLip1 = 1.0 - smoothstep(0.010, 0.030, abs(tcY - 2.025));
float tcLip2 = 1.0 - smoothstep(0.010, 0.030, abs(tcY - 2.435));
float tcLip3 = 1.0 - smoothstep(0.012, 0.034, abs(tcY - 2.775));
float tcFilletGold = clamp(tcLip1 + tcLip2 + tcLip3, 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.045, 0.018), tcFilletDark * 0.72);
diffuseColor.rgb = mix(diffuseColor.rgb, tcGold * 1.18, tcFilletGold * 0.52);
// Fine settled golden collapse dust on upward-facing capital ledges, fluted grooves, and broken shaft bevels
float tcDustGrain = 0.5 + 0.5 * sin(vTcLocalPos.x * 29.0 + vTcLocalPos.z * 23.0) * cos(tcY * 37.0 - vTcLocalPos.x * 17.0);
float tcSettleMask = clamp(vTcUpDust * (0.42 + 0.34 * tcDustGrain) + tcGroove * (tcBandBell + tcBandAbacus) * 0.22 * vTcUpDust, 0.0, 0.62) * (1.0 - tcShaftBreak * 0.55);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.44, 0.31, 0.15), tcSettleMask * 0.62);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = max(roughnessFactor, 0.78);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float tcFresnel = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.8);
totalEmissiveRadiance += vec3(0.10, 0.052, 0.012) * (vec3(0.35) + diffuseColor.rgb * 0.65) * tcFresnel
  + vec3(0.135, 0.078, 0.026) * (vec3(0.28) + diffuseColor.rgb * 0.72) * vTcLowerBounce
  + vec3(0.085, 0.044, 0.012) * (vec3(0.26) + diffuseColor.rgb * 0.74) * vTcCapBounce;`,
      );
  };
  m.needsUpdate = true;
}

/**
 * Grounds cracked sandstone column drums and floor rubble chips (s12) into the
 * torchlit gallery sand with warm ochre toning, sand-contact crevice occlusion,
 * sedimentary bedding grain, and fine settled dust on upper ledges.
 * 0 extra draw calls, triangles, or textures.
 */
function finishBrokenPillarDrums(m: THREE.MeshStandardMaterial): void {
  m.customProgramCacheKey = () => 'escape-broken-pillar-drums-v1';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vBpdWorldPos;
varying vec3 vBpdWorldNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 bpdWp = modelMatrix * vec4(transformed, 1.0);
vBpdWorldPos = bpdWp.xyz;
vBpdWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vBpdWorldPos;
varying vec3 vBpdWorldNormal;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
// Warm chalky limestone drums into torchlit gallery ochre sandstone
float bpdLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
vec3 bpdWarm = diffuseColor.rgb * vec3(1.06, 0.87, 0.62);
float bpdBleach = smoothstep(0.26, 0.58, bpdLum);
bpdWarm = mix(bpdWarm, vec3(0.35, 0.23, 0.11), bpdBleach * 0.48);
// Sedimentary bedding grain & fine fracture crevices
float bpdStrata = 0.5 + 0.5 * sin(vBpdWorldPos.y * 28.0 + sin(vBpdWorldPos.x * 6.5 + vBpdWorldPos.z * 5.2) * 1.1);
bpdWarm *= (0.86 + 0.20 * bpdStrata);
// Darken lower sand-contact collar so drums nestle into the drifting gallery sand
float bpdFloorAo = smoothstep(-2.02, -1.72, vBpdWorldPos.y);
bpdWarm *= mix(0.56, 1.0, bpdFloorAo);
// Fine settled golden collapse dust on upward-facing drum ledges
float bpdUp = smoothstep(0.32, 0.88, vBpdWorldNormal.y);
bpdWarm = mix(bpdWarm, vec3(0.46, 0.32, 0.15), bpdUp * 0.24 * bpdFloorAo);
diffuseColor.rgb = mix(diffuseColor.rgb, bpdWarm, 0.86);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = max(roughnessFactor, 0.82);`,
      );
  };
  m.needsUpdate = true;
}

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
        finishBrokenPillarDrums(loaded.material);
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
      }
      const hollow = targets.group.getObjectByName('escape_fallen_king_hollow');
      if (hollow) hollow.visible = false;
      break;
    }
  }
}

/**
 * Browser-only async upgrade for Area 9 Escape Sequence meshes.
 * Safe no-op in Node/Vitest environments when `window` is undefined.
 */
export async function upgradeEscapeUnitInBrowser(
  targets: EscapeHeroTargets,
  options: { baseUrl?: string; isDisposed?: () => boolean } = {},
): Promise<LoadedEscapeHeroAsset[]> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return [];
  }
  const baseUrl = options.baseUrl ?? ESCAPE_HERO_BASE_URL;
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const results = await Promise.all(
    ESCAPE_HERO_SPECS.map((spec) =>
      loadEscapeHeroAsset(spec, baseUrl, gltfLoader, texLoader).catch((err) => {
        console.warn(`[escape.heroLoader] failed to load ${spec.id}:`, err);
        return null;
      }),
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
  return loaded;
}
