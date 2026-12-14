// Loader for the Blender-authored Hall of Pillars (Area 4) and Side Treasury (Area 4a) assets:
// one GLB + albedo / normal / ORM atlas each, built by pipeline/blender/pillars_treasury/ and read strictly from
// the site's own public/assets/pillars_treasury/ folder. Zero external hosts, no emissive map, no light code.
// Clean fallback: when an asset cannot be read, nothing is hidden and the code-built unit stays as it was.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

export const PILLARS_TREASURY_BASE_URL = '/assets/pillars_treasury';

export interface BlenderAssetDef {
  readonly id: string;
  readonly unit: string;
  readonly areaId: string;
  readonly glb: string;
  readonly albedo: string;
  readonly normal: string;
  readonly orm: string;
  /** Names of the code-built meshes this asset stands in front of; they are hidden only after a clean load. */
  readonly replaces: readonly string[];
}

function def(id: string, unit: string, areaId: string, replaces: readonly string[]): BlenderAssetDef {
  const b = PILLARS_TREASURY_BASE_URL;
  return {
    id,
    unit,
    areaId,
    glb: `${b}/${id}.glb`,
    albedo: `${b}/${id}_albedo.png`,
    normal: `${b}/${id}_normal.png`,
    orm: `${b}/${id}_orm.png`,
    replaces,
  };
}

export const HALL_PILLARS_ASSET: BlenderAssetDef = def('hall_pillars', 'pillars', '4', [
  'pillars_gilded_columns',
  'pillars_floor_sandstone',
]);

export const TREASURY_ASSET: BlenderAssetDef = def('treasury', 'treasury', '4a', [
  'treasury_chests_wood',
  'treasury_chests_bronze',
  'treasury_chests_iron',
  'treasury_gold_offerings',
  // Round 2: the asset brings its own carved walls, flagstones, ceiling and pedestal block
  'treasury_floor_limestone',
  'treasury_walls_limestone',
  'treasury_wall_carved',
  'treasury_ceiling_rock',
  // The shell has no figure here. Leave the labelled stand-in visible until its own model arrives.
  'treasury_sand_drifts',
]);

// Separate URLs also keep the browser's decoded-image cache from retaining a
// full-size source in play. The GLB and the original film maps never change.
export const TREASURY_PLAY_ASSET: BlenderAssetDef = {
  ...TREASURY_ASSET,
  albedo: `${PILLARS_TREASURY_BASE_URL}/treasury_rough_albedo.png`,
  normal: `${PILLARS_TREASURY_BASE_URL}/treasury_rough_normal.png`,
  orm: `${PILLARS_TREASURY_BASE_URL}/treasury_rough_orm.png`,
};

/** Still cameras of the two approved pictures, copied from world/layout.json (P04, P05); a unit test holds them equal. */
export const PILLARS_TREASURY_STILL_CAMERAS = {
  'pillars.s04': { areaId: '4', p: [-0.003, -2.114, -27.067], lookAt: [0.016, -1.109, -37.017], vfovDeg: 53.27 },
  'treasury.s05': { areaId: '4a', p: [6.0, -2.124, -38.004], lookAt: [13.868, -2.733, -44.146], vfovDeg: 50.0 },
} as const satisfies Record<
  string,
  { areaId: string; p: readonly [number, number, number]; lookAt: readonly [number, number, number]; vfovDeg: number }
>;

export type PillarsTreasuryStillView = keyof typeof PILLARS_TREASURY_STILL_CAMERAS;

/** The two reads a load needs; tests pass their own, the browser gets the default. */
export interface BlenderAssetIo {
  readonly loadGlb: (url: string) => Promise<THREE.Object3D>;
  readonly loadTexture: (url: string) => Promise<THREE.Texture>;
}

export interface LoadedBlenderAsset {
  readonly def: BlenderAssetDef;
  readonly object: THREE.Object3D;
  readonly material: THREE.MeshStandardMaterial;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly hidden: readonly THREE.Object3D[];
  readonly mapSource: () => BlenderAssetDef;
  readonly replaceMaps: (next: BlenderAssetDef, current: () => boolean) => Promise<boolean>;
  readonly dispose: () => void;
}

/** Browser reads; null where there is no document (unit tests under node), which means "keep the code-built unit". */
export function defaultBlenderAssetIo(): BlenderAssetIo | null {
  if (typeof document === 'undefined') return null;
  const gltf = new GLTFLoader();
  const tex = new THREE.TextureLoader();
  return {
    loadGlb: async (url) => (await gltf.loadAsync(url)).scene,
    loadTexture: (url) => tex.loadAsync(url),
  };
}

function triangleCount(g: THREE.BufferGeometry): number {
  if (g.index) return g.index.count / 3;
  const pos = g.attributes.position;
  return pos ? pos.count / 3 : 0;
}

type Maps = [THREE.Texture, THREE.Texture, THREE.Texture];
function releaseMaps(maps: THREE.Texture[]): void {
  for (const texture of new Set(maps)) texture.dispose();
}
async function readMaps(d: BlenderAssetDef, io: BlenderAssetIo): Promise<Maps> {
  const reads = await Promise.allSettled([d.albedo, d.normal, d.orm].map(url => io.loadTexture(url)));
  const textures = reads.flatMap(r => r.status === 'fulfilled' ? [r.value] : []);
  const failure = reads.find(r => r.status === 'rejected');
  if (failure) { releaseMaps(textures); throw failure.reason; }
  const [albedo, normal, orm] = textures;
  for (const t of [albedo, normal, orm]) {
    t.flipY = false;
    t.anisotropy = 8;
    t.needsUpdate = true;
  }
  albedo.colorSpace = THREE.SRGBColorSpace;
  normal.colorSpace = THREE.NoColorSpace;
  orm.colorSpace = THREE.NoColorSpace;
  return [albedo, normal, orm];
}

function bindMaps(m: THREE.MeshStandardMaterial, [albedo, normal, orm]: Maps): void {
  m.map = albedo; m.normalMap = normal;
  m.aoMap = m.roughnessMap = m.metalnessMap = orm;
  m.needsUpdate = true;
}

/**
 * Distressed antique gold-leaf and aged-pigment shader pass for the Hall of Pillars column UV strip (u < 0.312).
 * Replaces the uniform plastic ORM (constant roughness 0.40, metalness 0.25) with broken hammered-gold highlights,
 * oxidized tarnish, chipped patches revealing matte weathered sandstone, desaturated aged pigments, and base soot.
 */
function applyHallPillarsDistressedGoldShader(material: THREE.MeshStandardMaterial): void {
  material.customProgramCacheKey = () => 'hall_pillars_distressed_gold_v1';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vPillarWorldPos;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vPillarWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vPillarWorldPos;

float hpHash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float hpNoise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hpHash3(i + vec3(0,0,0)), hpHash3(i + vec3(1,0,0)), f.x),
        mix(hpHash3(i + vec3(0,1,0)), hpHash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hpHash3(i + vec3(0,0,1)), hpHash3(i + vec3(1,0,1)), f.x),
        mix(hpHash3(i + vec3(0,1,1)), hpHash3(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

float hpFbm(vec3 p) {
  float v = 0.0;
  float a = 0.52;
  for (int k = 0; k < 4; k++) {
    v += a * hpNoise3(p);
    p = p * 2.07 + vec3(3.1, -1.7, 2.3);
    a *= 0.48;
  }
  return v;
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float hpIsCol = step(vMapUv.x, 0.3120);
float hpGoldMask = 0.0;
float hpChipMask = 0.0;
float hpTarnish = 0.0;
float hpHammer = 0.0;
if (hpIsCol > 0.5) {
  vec3 wp = vPillarWorldPos;
  // Detect intact gold-leaf pixels vs painted pigment bands / pre-baked stone chips
  float cMax = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
  float cMin = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
  float chroma = cMax - cMin;
  hpGoldMask = smoothstep(0.18, 0.38, diffuseColor.r) *
               smoothstep(0.10, 0.24, diffuseColor.g) *
               smoothstep(1.5, 2.4, diffuseColor.r / max(diffuseColor.b, 0.02)) *
               smoothstep(0.12, 0.26, chroma);

  // Multi-scale world-space distress unique to each of the 8 columns
  float broad = hpFbm(wp * 0.95 + vec3(1.3, 0.4, -2.1));
  float med = hpFbm(wp * 3.1 + vec3(-4.2, 2.7, 1.9));
  hpHammer = hpFbm(wp * 11.5 + vec3(0.7, -3.3, 5.1));
  float streaks = hpFbm(vec3(wp.x * 4.5, wp.y * 0.7, wp.z * 4.5));
  hpTarnish = clamp((broad * 0.65 + streaks * 0.55 - 0.32) * 1.45, 0.0, 1.0);

  // Chipped/flaking patches revealing matte weathered sandstone underneath
  float chipField = broad * 0.58 + med * 0.42;
  hpChipMask = smoothstep(0.62, 0.69, chipField) * (0.45 + 0.55 * smoothstep(-3.4, 2.5, wp.y));

  // Desaturate all column pigments & gold so they read as aged temple finishes, not bright plastic
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum), mix(0.30, 0.36, hpGoldMask));

  // Shift gold leaf from saturated orange-yellow to antique hammered brass-gold with oxidized mottling
  vec3 antiqueGold = diffuseColor.rgb * vec3(0.86, 0.84, 0.78);
  antiqueGold *= mix(1.06, 0.54, hpTarnish);
  antiqueGold *= 0.88 + 0.24 * hpHammer;
  diffuseColor.rgb = mix(diffuseColor.rgb, antiqueGold, hpGoldMask);

  // Subtle grime & dust on painted pigment bands
  diffuseColor.rgb *= mix(0.84 + 0.24 * med, 1.0, hpGoldMask);

  // Exposed weathered pale-tan sandstone in chipped patches
  vec3 bareStone = vec3(0.26, 0.20, 0.13) * (0.78 + 0.42 * hpHammer);
  diffuseColor.rgb = mix(diffuseColor.rgb, bareStone, hpChipMask * 0.92);

  // Subtle fire soot rising from the oil troughs along the lower column shaft
  float sootZone = smoothstep(-0.9, -3.2, wp.y) * smoothstep(0.32, 0.72, streaks);
  diffuseColor.rgb *= mix(1.0, 0.56, sootZone * 0.75);
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
if (hpIsCol > 0.5) {
  // Break up uniform plastic specular: burnished gold flecks vs tarnished gold vs matte pigment & bare stone
  float goldRough = clamp(0.22 + 0.42 * hpTarnish + 0.26 * (1.0 - hpHammer), 0.18, 0.76);
  float paintRough = clamp(0.78 + 0.14 * (1.0 - hpHammer), 0.72, 0.94);
  roughnessFactor = mix(paintRough, goldRough, hpGoldMask);
  roughnessFactor = mix(roughnessFactor, 0.93, hpChipMask);
}`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
if (hpIsCol > 0.5) {
  float goldMetal = clamp(0.86 - 0.38 * hpTarnish - 0.12 * (1.0 - hpHammer), 0.35, 0.90);
  metalnessFactor = mix(0.03, goldMetal, hpGoldMask);
  metalnessFactor *= (1.0 - hpChipMask * 0.95);
}`,
      );
  };
}

/** Reads one asset whole. Partial/late reads never replace the visible room. */
export async function loadBlenderAsset(d: BlenderAssetDef, io: BlenderAssetIo): Promise<LoadedBlenderAsset> {
  const [model, maps] = await Promise.allSettled([io.loadGlb(d.glb), readMaps(d, io)] as const);
  if (model.status === 'rejected') {
    if (maps.status === 'fulfilled') releaseMaps(maps.value);
    throw model.reason;
  }
  const object = model.value;
  const geometries = new Set<THREE.BufferGeometry>(), originals = new Set<THREE.Material>();
  object.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    geometries.add(m.geometry);
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) originals.add(mat);
  });
  // Both source GLBs are untextured; the external atlas replaces their geometry materials.
  for (const m of originals) m.dispose();
  if (maps.status === 'rejected' || !geometries.size) {
    for (const g of geometries) g.dispose();
    if (maps.status === 'rejected') throw maps.reason;
    releaseMaps(maps.value); throw new Error(`${d.glb} holds no mesh`);
  }
  let owned = maps.value, mapSource = d, disposed = false;

  const material = new THREE.MeshStandardMaterial({
    name: `${d.id}_baked_pbr`,
    roughness: 1.0,
    metalness: 1.0,
  });
  bindMaps(material, owned);
  if (d.id === 'hall_pillars') {
    applyHallPillarsDistressedGoldShader(material);
  }

  let triangles = 0;
  let drawCalls = 0;
  object.traverse((o) => {
    const resolved = resolveObjectPartId(o, `blender_asset_${d.id}`);
    const standin = isPartStandIn(resolved);
    o.userData = {
      ...o.userData,
      unit: d.unit,
      areaId: d.areaId,
      kind: 'blender-asset',
      blenderAsset: d.id,
      ...(resolved ? { partId: resolved } : {}),
      standin,
      isStandIn: standin,
    };
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = material;
    triangles += triangleCount(mesh.geometry);
    drawCalls += 1;
  });
  object.name = `blender_asset_${d.id}`;

  return {
    def: d,
    object,
    material,
    triangles,
    drawCalls,
    hidden: [],
    mapSource: () => mapSource,
    replaceMaps: async (next, current) => {
      const nextMaps = await readMaps(next, io);
      if (disposed || !current()) { releaseMaps(nextMaps); return false; }
      const prev = owned; owned = nextMaps; bindMaps(material, owned); mapSource = next; releaseMaps(prev);
      return true;
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      for (const g of geometries) g.dispose();
      material.dispose();
      releaseMaps(owned);
    },
  };
}

/**
 * Loads the asset and, only on a clean load, adds it to the unit's group and hides the code-built meshes it replaces.
 * On any failure the group is left untouched and null comes back (the fallback is the unit as built in code).
 */
export async function attachBlenderAsset(
  group: THREE.Group,
  d: BlenderAssetDef,
  io: BlenderAssetIo | null,
): Promise<LoadedBlenderAsset | null> {
  if (!io) return null;
  let asset: LoadedBlenderAsset;
  try {
    asset = await loadBlenderAsset(d, io);
  } catch (err) {
    console.warn(`[${d.unit}] Blender asset "${d.id}" not loaded; the code-built unit stays. ${String(err)}`);
    return null;
  }
  return installBlenderAsset(group, asset);
}

/** Commit the visible swap synchronously, after all reads and freshness checks. */
export function installBlenderAsset(group: THREE.Group, asset: LoadedBlenderAsset): LoadedBlenderAsset {
  const d = asset.def;
  const hidden: THREE.Object3D[] = [];
  group.traverse((o) => {
    if (d.replaces.includes(o.name)) {
      o.visible = false;
      o.userData = { ...o.userData, replacedByBlenderAsset: d.id };
      hidden.push(o);
    }
  });
  group.add(asset.object);
  return { ...asset, hidden };
}

export const HALL_WALLS_GLB_URL = `${PILLARS_TREASURY_BASE_URL}/hall_walls.glb`;

export interface LoadedGlbOverride {
  readonly object: THREE.Object3D;
  readonly triangles: number;
  readonly drawCalls: number;
  readonly hidden: readonly THREE.Object3D[];
  readonly dispose: () => void;
}

/**
 * Loads `hall_walls.glb` (built by `pipeline/pillars/build_hall_walls.py`) and binds the unit's
 * existing wall and ceiling materials until the shared Hall atlas lands. Hides the code-built
 * `pillars_walls_relief` and `pillars_ceiling_stone` meshes only after a clean load.
 */
export async function attachHallWallsGlb(
  group: THREE.Group,
  materials: {
    readonly sandstoneWallRelief: THREE.Material;
    readonly ceilingStone: THREE.Material;
  },
  io: BlenderAssetIo | null,
): Promise<LoadedGlbOverride | null> {
  if (!io) return null;
  let object: THREE.Object3D;
  try {
    object = await io.loadGlb(HALL_WALLS_GLB_URL);
  } catch (err) {
    console.warn(`[pillars] Wall GLB "${HALL_WALLS_GLB_URL}" not loaded; code-built walls stay. ${String(err)}`);
    return null;
  }

  const geometries = new Set<THREE.BufferGeometry>();
  const originals = new Set<THREE.Material>();
  let triangles = 0;
  let drawCalls = 0;
  const partId = 'pillars.sandstone-block-walls';
  const standin = isPartStandIn(partId);

  object.traverse((o) => {
    o.userData = {
      ...o.userData,
      unit: 'pillars',
      areaId: '4',
      kind: 'blender-asset',
      blenderAsset: 'hall_walls',
      partId,
      standin,
      isStandIn: standin,
    };
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (mat) originals.add(mat);
    }
    mesh.material =
      mesh.name === 'hall_ceiling_stone' ? materials.ceilingStone : materials.sandstoneWallRelief;
    triangles += triangleCount(mesh.geometry);
    drawCalls += 1;
  });
  for (const m of originals) m.dispose();
  if (!geometries.size) return null;

  object.name = 'blender_asset_hall_walls';
  const replaces = ['pillars_walls_relief', 'pillars_ceiling_stone'];
  const hidden: THREE.Object3D[] = [];
  group.traverse((o) => {
    if (replaces.includes(o.name)) {
      o.visible = false;
      o.userData = { ...o.userData, replacedByBlenderAsset: 'hall_walls' };
      hidden.push(o);
    }
  });
  group.add(object);

  let disposed = false;
  return {
    object,
    triangles,
    drawCalls,
    hidden,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      for (const g of geometries) g.dispose();
    },
  };
}
