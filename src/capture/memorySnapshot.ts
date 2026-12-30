import * as THREE from 'three';
import type { Engine } from '../core/engine';

export interface TextureMemoryEntry {
  uuid: string;
  name: string;
  src: string;
  width: number;
  height: number;
  faces: number;
  compressed: boolean;
  mips: boolean;
  bytesPerPixel: number;
  gpuBytes: number;
  unit: string;
  usedBy: string[];
}

export interface MemorySnapshot {
  areaId: string;
  walker: { x: number; y: number; z: number } | null;
  rendererMemory: {
    textures: number;
    geometries: number;
  };
  sceneUnique: {
    textures: number;
    geometries: number;
    estimatedTextureGpuBytes: number;
    estimatedGeometryGpuBytes: number;
    estimatedTotalGpuBytes: number;
  };
  jsHeap: {
    usedBytes: number;
    totalBytes: number;
    limitBytes: number;
  } | null;
  topTextures: TextureMemoryEntry[];
  byUnit: Record<string, { textures: number; gpuBytes: number }>;
}

const TEX_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'bumpMap',
  'alphaMap',
  'lightMap',
  'envMap',
  'specularMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
] as const;

function bytesPerChannel(type: THREE.TextureDataType): number {
  if (type === THREE.FloatType) return 4;
  if (type === THREE.HalfFloatType || type === THREE.UnsignedShortType || type === THREE.ShortType) return 2;
  return 1;
}

function channelCount(format: THREE.AnyPixelFormat): number {
  if (format === THREE.RedFormat || format === THREE.AlphaFormat || format === THREE.DepthFormat) return 1;
  if (format === THREE.RGFormat) return 2;
  // WebGL2 stores RGBFormat internally as RGBA8 in most drivers (4 bytes/pixel)
  return 4;
}

function textureImageDims(tex: THREE.Texture): { width: number; height: number; faces: number; src: string } {
  const img = tex.image as any;
  if ((tex as THREE.CubeTexture).isCubeTexture && Array.isArray(img) && img.length > 0) {
    const first = img[0];
    return {
      width: Number(first?.width ?? first?.naturalWidth ?? 0),
      height: Number(first?.height ?? first?.naturalHeight ?? 0),
      faces: img.length,
      src: String(first?.currentSrc ?? first?.src ?? ''),
    };
  }
  if (Array.isArray(tex.mipmaps) && tex.mipmaps.length > 0 && (!img || !img.width)) {
    const m0 = tex.mipmaps[0] as any;
    return {
      width: Number(m0?.width ?? 0),
      height: Number(m0?.height ?? 0),
      faces: 1,
      src: String(tex.userData?.src ?? tex.userData?.url ?? ''),
    };
  }
  const width = Number(img?.width ?? img?.naturalWidth ?? img?.videoWidth ?? 0);
  const height = Number(img?.height ?? img?.naturalHeight ?? img?.videoHeight ?? 0);
  const src = String(img?.currentSrc ?? img?.src ?? tex.userData?.src ?? tex.userData?.url ?? '');
  return { width, height, faces: 1, src };
}

export function estimateTextureGpuBytes(tex: THREE.Texture): {
  width: number;
  height: number;
  faces: number;
  compressed: boolean;
  mips: boolean;
  bytesPerPixel: number;
  gpuBytes: number;
  src: string;
} {
  const { width, height, faces, src } = textureImageDims(tex);
  const isCompressed = Boolean((tex as THREE.CompressedTexture).isCompressedTexture);
  if (isCompressed && Array.isArray(tex.mipmaps) && tex.mipmaps.length > 0) {
    let total = 0;
    for (const m of tex.mipmaps as Array<{ data?: ArrayBufferView }>) {
      total += m?.data?.byteLength ?? 0;
    }
    return {
      width,
      height,
      faces,
      compressed: true,
      mips: tex.mipmaps.length > 1,
      bytesPerPixel: width > 0 && height > 0 ? Number((total / (width * height * faces)).toFixed(2)) : 0,
      gpuBytes: total * faces,
      src,
    };
  }

  const bpp = channelCount(tex.format) * bytesPerChannel(tex.type);
  const hasMips = Boolean(
    tex.generateMipmaps ||
    (Array.isArray(tex.mipmaps) && tex.mipmaps.length > 1) ||
    tex.minFilter === THREE.LinearMipmapLinearFilter ||
    tex.minFilter === THREE.LinearMipmapNearestFilter ||
    tex.minFilter === THREE.NearestMipmapLinearFilter ||
    tex.minFilter === THREE.NearestMipmapNearestFilter,
  );
  const mipFactor = hasMips ? 4 / 3 : 1;
  const gpuBytes = Math.round(width * height * faces * bpp * mipFactor);
  return {
    width,
    height,
    faces,
    compressed: false,
    mips: hasMips,
    bytesPerPixel: bpp,
    gpuBytes,
    src,
  };
}

function unitOfObject(obj: THREE.Object3D): string {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const u = cur.userData?.unit;
    if (typeof u === 'string' && u.length > 0) return u;
    if (typeof cur.name === 'string' && cur.name.startsWith('unit:')) return cur.name.slice(5);
    cur = cur.parent;
  }
  return obj.name || 'scene';
}

export function collectMemorySnapshot(engine: Engine): MemorySnapshot {
  const texMap = new Map<string, { tex: THREE.Texture; usedBy: Set<string>; unit: string }>();
  const geoMap = new Map<string, THREE.BufferGeometry>();

  const recordTex = (tex: unknown, label: string, unit: string) => {
    if (!tex || !(tex as THREE.Texture).isTexture) return;
    const t = tex as THREE.Texture;
    let entry = texMap.get(t.uuid);
    if (!entry) {
      entry = { tex: t, usedBy: new Set<string>(), unit };
      texMap.set(t.uuid, entry);
    }
    if (entry.usedBy.size < 6) entry.usedBy.add(label);
    if (entry.unit === 'scene' && unit !== 'scene') entry.unit = unit;
  };

  if (engine.scene.environment) recordTex(engine.scene.environment, 'scene.environment', 'environment');
  if (engine.scene.background && (engine.scene.background as THREE.Texture).isTexture) {
    recordTex(engine.scene.background, 'scene.background', 'environment');
  }

  engine.scene.traverse((obj) => {
    const unit = unitOfObject(obj);
    const anyObj = obj as THREE.Mesh;
    if (anyObj.geometry && anyObj.geometry.isBufferGeometry) {
      geoMap.set(anyObj.geometry.uuid, anyObj.geometry);
    }
    const mats = anyObj.material
      ? (Array.isArray(anyObj.material) ? anyObj.material : [anyObj.material])
      : [];
    for (const mat of mats) {
      if (!mat) continue;
      const matAny = mat as unknown as Record<string, unknown>;
      const matLabel = `${unit}/${obj.name || mat.name || mat.type}`;
      for (const slot of TEX_SLOTS) {
        if (matAny[slot]) recordTex(matAny[slot], `${matLabel}.${slot}`, unit);
      }
      const uniforms = (mat as THREE.ShaderMaterial).uniforms;
      if (uniforms && typeof uniforms === 'object') {
        for (const [uName, uVal] of Object.entries(uniforms)) {
          if (uVal && (uVal as { value?: unknown }).value) {
            recordTex((uVal as { value: unknown }).value, `${matLabel}.uniform.${uName}`, unit);
          }
        }
      }
    }
  });

  let estimatedTextureGpuBytes = 0;
  const entries: TextureMemoryEntry[] = [];
  const byUnit: Record<string, { textures: number; gpuBytes: number }> = {};

  for (const { tex, usedBy, unit } of texMap.values()) {
    const est = estimateTextureGpuBytes(tex);
    estimatedTextureGpuBytes += est.gpuBytes;
    const cleanSrc = est.src.replace(/^https?:\/\/[^/]+/, '');
    entries.push({
      uuid: tex.uuid,
      name: tex.name || cleanSrc.split('/').pop() || '(unnamed)',
      src: cleanSrc,
      width: est.width,
      height: est.height,
      faces: est.faces,
      compressed: est.compressed,
      mips: est.mips,
      bytesPerPixel: est.bytesPerPixel,
      gpuBytes: est.gpuBytes,
      unit,
      usedBy: [...usedBy],
    });
    if (!byUnit[unit]) byUnit[unit] = { textures: 0, gpuBytes: 0 };
    byUnit[unit].textures += 1;
    byUnit[unit].gpuBytes += est.gpuBytes;
  }

  entries.sort((a, b) => b.gpuBytes - a.gpuBytes);

  let estimatedGeometryGpuBytes = 0;
  for (const geo of geoMap.values()) {
    for (const attr of Object.values(geo.attributes)) {
      const arr = (attr as THREE.BufferAttribute)?.array as ArrayBufferView | undefined;
      if (arr && typeof arr.byteLength === 'number') estimatedGeometryGpuBytes += arr.byteLength;
    }
    const idxArr = geo.index?.array as ArrayBufferView | undefined;
    if (idxArr && typeof idxArr.byteLength === 'number') estimatedGeometryGpuBytes += idxArr.byteLength;
  }

  const perfMem = (performance as unknown as {
    memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number };
  }).memory;

  const ws = engine.walkSim?.state;
  return {
    areaId: ws?.areaId ?? '?',
    walker: ws ? { x: ws.walker.x, y: ws.walker.y, z: ws.walker.z } : null,
    rendererMemory: {
      textures: engine.renderer.info.memory.textures,
      geometries: engine.renderer.info.memory.geometries,
    },
    sceneUnique: {
      textures: texMap.size,
      geometries: geoMap.size,
      estimatedTextureGpuBytes,
      estimatedGeometryGpuBytes,
      estimatedTotalGpuBytes: estimatedTextureGpuBytes + estimatedGeometryGpuBytes,
    },
    jsHeap: perfMem
      ? {
          usedBytes: perfMem.usedJSHeapSize,
          totalBytes: perfMem.totalJSHeapSize,
          limitBytes: perfMem.jsHeapSizeLimit,
        }
      : null,
    topTextures: entries.slice(0, 20),
    byUnit,
  };
}
