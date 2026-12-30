import * as THREE from 'three';

const PBR_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'bumpMap',
] as const;

const DEFAULT_SKIP_PATTERN = /lightmap|fires_|fire_|pack_\d|msg_|mask_albedo|mask_normal|mask_orm|hands_albedo|hands_normal|hands_orm|scorpion/i;

function getDrawableDims(img: unknown): { width: number; height: number } | null {
  if (!img || typeof img !== 'object') return null;
  const anyImg = img as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number };
  const width = Number(anyImg.naturalWidth ?? anyImg.width ?? 0);
  const height = Number(anyImg.naturalHeight ?? anyImg.height ?? 0);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  return { width, height };
}

/**
 * Downscales an oversized uncompressed 2D texture in-place for Quest / playable (`rough`) tier so
 * raw 1024x1024+ RGBA8 textures (5.33 MB+ each on GPU) drop by 4x without affecting film tier or
 * on-disk asset files. Compressed KTX2 textures, DataTextures, CubeTextures, and thin banners/text
 * sprites (< 512k px) are skipped.
 */
export function capPlayableTexture(tex: THREE.Texture, maxDim = 512): boolean {
  if (!tex || !tex.isTexture) return false;
  if ((tex as THREE.CompressedTexture).isCompressedTexture) return false;
  if ((tex as THREE.DataTexture).isDataTexture) return false;
  if ((tex as THREE.CubeTexture).isCubeTexture) return false;
  if (tex.userData?.__playableCapped) return false;
  if (typeof document === 'undefined') return false;

  const img = tex.image as unknown;
  const dims = getDrawableDims(img);
  if (!dims) return false;
  const { width, height } = dims;
  if (Math.max(width, height) <= maxDim) return false;
  // Skip thin text/message banners (e.g. 1653x219) whose pixel area is already small
  if (width * height < 512 * 1024) return false;

  const scale = maxDim / Math.max(width, height);
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  try {
    ctx.drawImage(img as CanvasImageSource, 0, 0, targetW, targetH);
  } catch {
    return false;
  }

  // Release decoded ImageBitmap memory immediately if applicable
  if (typeof (img as { close?: () => void }).close === 'function') {
    try {
      (img as { close: () => void }).close();
    } catch {
      // ignore
    }
  }

  tex.image = canvas;
  tex.userData = { ...(tex.userData ?? {}), __playableCapped: true, __origDims: [width, height] };
  tex.needsUpdate = true;
  return true;
}

export function capTreePlayableTextures(
  root: THREE.Object3D,
  options: { maxDim?: number; skipPattern?: RegExp } = {},
): number {
  const maxDim = options.maxDim ?? 512;
  const skipPattern = options.skipPattern ?? DEFAULT_SKIP_PATTERN;
  const seen = new Set<string>();
  let capped = 0;

  root.traverse((obj) => {
    const anyObj = obj as THREE.Mesh;
    const mats = anyObj.material
      ? (Array.isArray(anyObj.material) ? anyObj.material : [anyObj.material])
      : [];
    for (const mat of mats) {
      if (!mat) continue;
      const matAny = mat as unknown as Record<string, unknown>;
      for (const slot of PBR_SLOTS) {
        const tex = matAny[slot] as THREE.Texture | undefined;
        if (!tex || !tex.isTexture || seen.has(tex.uuid)) continue;
        seen.add(tex.uuid);
        const src = String((tex.image as { currentSrc?: string; src?: string } | undefined)?.currentSrc ?? (tex.image as { src?: string } | undefined)?.src ?? '');
        const label = `${obj.name}|${mat.name}|${tex.name}|${src}`;
        if (skipPattern.test(label)) continue;
        if (capPlayableTexture(tex, maxDim)) capped += 1;
      }
    }
  });

  return capped;
}
