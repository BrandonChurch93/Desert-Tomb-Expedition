// Loader for the Blender-authored Hall of Pillars (Area 4) and Side Treasury (Area 4a) assets:
// one GLB + albedo / normal / ORM atlas each, built by pipeline/blender/pillars_treasury/ and read strictly from
// the site's own public/assets/pillars_treasury/ folder. Zero external hosts, no emissive map, no light code.
// Clean fallback: when an asset cannot be read, nothing is hidden and the code-built unit stays as it was.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadSection, sectionLoadRetry } from '../../core/sectionLoadRetry';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';

export const PILLARS_TREASURY_BASE_URL = '/assets/pillars_treasury';
export const PILLARS_TREASURY_SECTION = 'pillars_treasury';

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

/** Reads one asset whole (single attempt). Partial/late reads never replace the visible room. */
async function loadBlenderAssetOnce(d: BlenderAssetDef, io: BlenderAssetIo): Promise<LoadedBlenderAsset> {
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
 * Reads one asset whole. Partial/late reads never replace the visible room.
 * In live play (when `sectionLoadRetry()` is set), a refused file is tried again without end via `loadSection`
 * (Ruling 538pa), keeping the promise open so Door 2 stays shut and no code-built shell is drawn.
 * Elsewhere (capture, film, tests) it is one try, as before.
 */
export function loadBlenderAsset(d: BlenderAssetDef, io: BlenderAssetIo): Promise<LoadedBlenderAsset> {
  return loadSection(PILLARS_TREASURY_SECTION, () => loadBlenderAssetOnce(d, io));
}

/**
 * Loads the asset and, only on a clean load, adds it to the unit's group and hides the code-built meshes it replaces.
 * In live play (`sectionLoadRetry()` set), a refused read retries without end and never falls back to code-built
 * meshes (Ruling 538pa). Elsewhere (capture, film, tests), a failure leaves the group untouched and returns null.
 */
export async function attachBlenderAsset(
  group: THREE.Group,
  d: BlenderAssetDef,
  io: BlenderAssetIo | null,
): Promise<LoadedBlenderAsset | null> {
  if (!io) return null;
  if (sectionLoadRetry()) {
    const asset = await loadBlenderAsset(d, io);
    return installBlenderAsset(group, asset);
  }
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
