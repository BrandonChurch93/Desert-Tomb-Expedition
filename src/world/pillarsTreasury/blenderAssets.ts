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

export type BlenderAssetTier = 'rough' | 'preview' | 'film';

export interface LoadBlenderAssetOptions {
  readonly tier?: BlenderAssetTier;
}

/** Rough-tier max edge caps (px) for the Side Treasury shell maps only; Hall of Pillars, preview, and film stay full-res. */
const ROUGH_TREASURY_MAP_CAPS = {
  albedo: 1024,
  normal: 1024,
  orm: 512,
} as const;

function getTextureDimensions(tex: THREE.Texture): { width: number; height: number } {
  const img = tex.image as
    | { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number }
    | undefined;
  return {
    width: img?.naturalWidth || img?.width || 0,
    height: img?.naturalHeight || img?.height || 0,
  };
}

/** Downsamples a loaded texture to <= maxEdge on an offscreen canvas and disposes the original so zero 2048 buffers stay live on rough. */
function capTextureForRough(tex: THREE.Texture, maxEdge: number): THREE.Texture {
  const { width, height } = getTextureDimensions(tex);
  if (width <= maxEdge && height <= maxEdge) return tex;
  if (width === 0 || height === 0) return tex;

  const scale = maxEdge / Math.max(width, height);
  const dstW = Math.max(1, Math.round(width * scale));
  const dstH = Math.max(1, Math.round(height * scale));

  // Browser HTMLCanvasElement path (never uploads the source 2048 image to WebGL)
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext('2d');
    if (ctx && tex.image) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(tex.image as CanvasImageSource, 0, 0, dstW, dstH);
      const down = new THREE.CanvasTexture(canvas);
      down.flipY = tex.flipY;
      down.anisotropy = tex.anisotropy;
      down.colorSpace = tex.colorSpace;
      down.needsUpdate = true;
      tex.dispose();
      (tex as { image: unknown }).image = null;
      return down;
    }
  }

  // Headless Node/Vitest DataTexture fallback (box-filter RGBA)
  const srcData = (tex.image as { data?: Uint8Array | Uint8ClampedArray } | undefined)?.data;
  if (srcData && srcData.length >= width * height * 4) {
    const dst = new Uint8Array(dstW * dstH * 4);
    for (let y = 0; y < dstH; y++) {
      const sy = Math.min(height - 1, Math.floor((y * height) / dstH));
      for (let x = 0; x < dstW; x++) {
        const sx = Math.min(width - 1, Math.floor((x * width) / dstW));
        const si = (sy * width + sx) * 4;
        const di = (y * dstW + x) * 4;
        dst[di] = srcData[si];
        dst[di + 1] = srcData[si + 1];
        dst[di + 2] = srcData[si + 2];
        dst[di + 3] = srcData[si + 3];
      }
    }
    const down = new THREE.DataTexture(dst, dstW, dstH, THREE.RGBAFormat);
    down.flipY = tex.flipY;
    down.anisotropy = tex.anisotropy;
    down.colorSpace = tex.colorSpace;
    down.needsUpdate = true;
    tex.dispose();
    (tex as { image: unknown }).image = null;
    return down;
  }

  return tex;
}

/** Reads one asset whole. Throws when any file is missing or the GLB holds no mesh; it never half-loads. */
export async function loadBlenderAsset(
  d: BlenderAssetDef,
  io: BlenderAssetIo,
  options?: LoadBlenderAssetOptions,
): Promise<LoadedBlenderAsset> {
  const [object, rawAlbedo, rawNormal, rawOrm] = await Promise.all([
    io.loadGlb(d.glb),
    io.loadTexture(d.albedo),
    io.loadTexture(d.normal),
    io.loadTexture(d.orm),
  ]);
  const capForRough = options?.tier === 'rough' && d.id === 'treasury';
  const albedo = capForRough ? capTextureForRough(rawAlbedo, ROUGH_TREASURY_MAP_CAPS.albedo) : rawAlbedo;
  const normal = capForRough ? capTextureForRough(rawNormal, ROUGH_TREASURY_MAP_CAPS.normal) : rawNormal;
  const orm = capForRough ? capTextureForRough(rawOrm, ROUGH_TREASURY_MAP_CAPS.orm) : rawOrm;
  // glTF texture coordinates run top row first.
  for (const t of [albedo, normal, orm]) {
    t.flipY = false;
    t.anisotropy = 8;
    t.needsUpdate = true;
  }
  albedo.colorSpace = THREE.SRGBColorSpace;
  normal.colorSpace = THREE.NoColorSpace;
  orm.colorSpace = THREE.NoColorSpace;

  const material = new THREE.MeshStandardMaterial({
    name: `${d.id}_baked_pbr`,
    map: albedo,
    normalMap: normal,
    aoMap: orm,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 1.0,
    metalness: 1.0,
  });

  let triangles = 0;
  let drawCalls = 0;
  const geometries: THREE.BufferGeometry[] = [];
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
    geometries.push(mesh.geometry);
  });
  if (drawCalls === 0) throw new Error(`${d.glb} holds no mesh`);
  object.name = `blender_asset_${d.id}`;

  return {
    def: d,
    object,
    material,
    triangles,
    drawCalls,
    hidden: [],
    dispose: () => {
      for (const g of geometries) g.dispose();
      material.dispose();
      albedo.dispose();
      normal.dispose();
      orm.dispose();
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
  options?: LoadBlenderAssetOptions,
): Promise<LoadedBlenderAsset | null> {
  if (!io) return null;
  let asset: LoadedBlenderAsset;
  try {
    asset = await loadBlenderAsset(d, io, options);
  } catch (err) {
    console.warn(`[${d.unit}] Blender asset "${d.id}" not loaded; the code-built unit stays. ${String(err)}`);
    return null;
  }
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
