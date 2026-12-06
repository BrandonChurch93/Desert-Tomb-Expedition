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

export interface BlenderAssetTextureCaps {
  readonly albedo?: number;
  readonly normal?: number;
  readonly orm?: number;
}

export interface LoadBlenderAssetOptions {
  /** Optional rough-tier-only max texture dimension per slot; never alters on-disk originals or film/preview. */
  readonly textureCaps?: BlenderAssetTextureCaps;
}

/** Rough-tier-only shell texture caps for Area 4a Treasury (keeps whole room + mipmaps <= 16 MB). */
export const TREASURY_ROUGH_SHELL_TEXTURE_CAPS: Readonly<Required<BlenderAssetTextureCaps>> = {
  albedo: 1024,
  normal: 1024,
  orm: 512,
};

function readImageDimensions(tex: THREE.Texture): { width: number; height: number } {
  const img = tex.image as
    | { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number }
    | undefined
    | null;
  if (!img) return { width: 0, height: 0 };
  const width = img.naturalWidth || img.width || 0;
  const height = img.naturalHeight || img.height || 0;
  return { width, height };
}

/**
 * Downsamples a loaded texture BEFORE GPU upload when a rough-only cap applies, then
 * immediately releases and disposes the temporary high-resolution source texture so no
 * 2048x2048 shell buffer is retained in JS heap or uploaded to WebGL.
 */
function downsampleTextureToCap(
  src: THREE.Texture,
  maxDim: number | undefined,
  colorSpace: THREE.ColorSpace,
): THREE.Texture {
  if (!maxDim || maxDim <= 0) return src;
  const { width, height } = readImageDimensions(src);
  if (width <= 0 || height <= 0 || (width <= maxDim && height <= maxDim)) {
    return src;
  }
  const scale = maxDim / Math.max(width, height);
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  let capped: THREE.Texture;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (ctx && src.image) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src.image as CanvasImageSource, 0, 0, targetW, targetH);
      capped = new THREE.CanvasTexture(canvas);
    } else {
      return src;
    }
  } else {
    // Headless Node/Vitest fallback: box-downsample RGBA data when present, else allocate capped RGBA buffer
    const srcImg = src.image as { data?: Uint8Array | Uint8ClampedArray } | undefined;
    const out = new Uint8Array(targetW * targetH * 4);
    if (srcImg?.data && srcImg.data.length >= width * height * 4) {
      const sData = srcImg.data;
      const sx = width / targetW;
      const sy = height / targetH;
      for (let y = 0; y < targetH; y++) {
        const y0 = Math.floor(y * sy);
        const y1 = Math.min(height, Math.max(y0 + 1, Math.floor((y + 1) * sy)));
        for (let x = 0; x < targetW; x++) {
          const x0 = Math.floor(x * sx);
          const x1 = Math.min(width, Math.max(x0 + 1, Math.floor((x + 1) * sx)));
          let r = 0, g = 0, b = 0, a = 0, n = 0;
          for (let py = y0; py < y1; py++) {
            for (let px = x0; px < x1; px++) {
              const si = (py * width + px) * 4;
              r += sData[si]; g += sData[si + 1]; b += sData[si + 2]; a += sData[si + 3];
              n++;
            }
          }
          const di = (y * targetW + x) * 4;
          out[di] = Math.round(r / n);
          out[di + 1] = Math.round(g / n);
          out[di + 2] = Math.round(b / n);
          out[di + 3] = Math.round(a / n);
        }
      }
    }
    capped = new THREE.DataTexture(out, targetW, targetH, THREE.RGBAFormat);
  }

  capped.name = src.name;
  capped.flipY = false;
  capped.anisotropy = 8;
  capped.colorSpace = colorSpace;
  capped.needsUpdate = true;

  // Release temporary high-res image buffer & dispose source texture so it is never retained or uploaded.
  (src as { image: unknown }).image = null;
  src.dispose();
  return capped;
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
  const caps = options?.textureCaps;
  const albedo = downsampleTextureToCap(rawAlbedo, caps?.albedo, THREE.SRGBColorSpace);
  const normal = downsampleTextureToCap(rawNormal, caps?.normal, THREE.NoColorSpace);
  const orm = downsampleTextureToCap(rawOrm, caps?.orm, THREE.NoColorSpace);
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
