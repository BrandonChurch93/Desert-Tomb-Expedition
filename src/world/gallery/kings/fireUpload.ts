import * as THREE from 'three';
import { resolveHostedAssetUrl } from '../../../core/assetUrl';

/**
 * Ruling 538hs: off-the-drawing-path fire picture pre-decode (`createImageBitmap` where
 * available, `HTMLImageElement.decode()` fallback) and 1-picture-per-drawn-frame GPU
 * upload warm-up so no fire picture is ever uploaded for the first time inside a fire sum.
 *
 * Orientation, premultiplication, and colour-space conversion are explicitly matched to
 * `flipY = false`, `premultiplyAlpha = false`, `NoColorSpace` so uploaded pixels are
 * bit-identical to the legacy `HTMLImageElement` path.
 */

export interface FireTextureLoadOptions {
  /** Lower number uploads earlier (0 = first-lit wave, 1 = second-lit wave, 2 = rest). */
  readonly priority?: number;
  /** When false, caller may call `enqueueFireTextureUpload` later if the texture is used. */
  readonly enqueue?: boolean;
}

interface QueuedFireUpload {
  readonly tex: THREE.Texture;
  readonly priority: number;
  readonly seq: number;
  disposed: boolean;
}

const FIRST_LIT_WAVE_TORCHES = new Set<number>([0, 2, 4, 9, 11, 13]);

export function fireSheetUploadPriority(file: string, torchIndex: number): number {
  if (FIRST_LIT_WAVE_TORCHES.has(torchIndex) || file.includes('king6_fires_left3')) {
    return 0;
  }
  if (file.includes('king3/fires_left_3') || file.includes('king3/fires_right_4')) {
    return 1;
  }
  return 2;
}

const uploadQueue: QueuedFireUpload[] = [];
const queuedTextures = new WeakSet<THREE.Texture>();
const uploadedTextures = new WeakSet<THREE.Texture>();
let frameUploadBudget = 1;
let nextSeq = 0;

/**
 * Grants a single-picture GPU upload slot for the upcoming drawn frame.
 * Idempotent (`= 1`, never additive) so calling from multiple Gallery units in the
 * same tick still caps GPU uploads to strictly at most ONE fire picture per drawn frame
 * across all render passes, all kings, and both stereo eyes.
 */
export function allowOneFireUploadThisFrame(): void {
  frameUploadBudget = 1;
}

export function enqueueFireTextureUpload(tex: THREE.Texture, priority = 2): void {
  if (uploadedTextures.has(tex) || queuedTextures.has(tex)) return;
  queuedTextures.add(tex);
  const entry: QueuedFireUpload = { tex, priority, seq: nextSeq++, disposed: false };
  tex.addEventListener('dispose', () => {
    entry.disposed = true;
  });
  uploadQueue.push(entry);
  uploadQueue.sort((a, b) => (a.priority - b.priority) || (a.seq - b.seq));
}

/**
 * Uploads at most ONE queued fire texture to the GPU per drawn frame.
 */
export function pumpFireTextureUpload(renderer: THREE.WebGLRenderer): boolean {
  if (frameUploadBudget <= 0 || uploadQueue.length === 0) return false;
  while (uploadQueue.length > 0) {
    const entry = uploadQueue.shift()!;
    if (entry.disposed || uploadedTextures.has(entry.tex)) continue;
    uploadedTextures.add(entry.tex);
    frameUploadBudget = 0;
    if (typeof renderer.initTexture === 'function') {
      renderer.initTexture(entry.tex);
    }
    return true;
  }
  return false;
}

export function pendingFireUploadCount(): number {
  let n = 0;
  for (const e of uploadQueue) {
    if (!e.disposed && !uploadedTextures.has(e.tex)) n++;
  }
  return n;
}

export function resetFireUploadQueueForTests(): void {
  uploadQueue.length = 0;
  frameUploadBudget = 1;
}

/**
 * Decodes a fire lightmap texture off the drawing path (`createImageBitmap` with exact
 * `imageOrientation: 'none'`, `premultiplyAlpha: 'none'`, `colorSpaceConversion: 'none'`,
 * falling back to `TextureLoader` + `img.decode()` when `createImageBitmap` is unavailable)
 * and optionally queues it for 1-per-frame GPU upload ahead of first torch lighting.
 */
export async function loadFireTexture(
  loader: THREE.TextureLoader,
  url: string,
  options: FireTextureLoadOptions = {},
): Promise<THREE.Texture> {
  const priority = options.priority ?? 2;
  const shouldEnqueue = options.enqueue ?? true;

  if (typeof createImageBitmap === 'function' && typeof fetch === 'function') {
    try {
      const managerResolved =
        typeof loader?.manager?.resolveURL === 'function'
          ? loader.manager.resolveURL(url)
          : url;
      const resolvedUrl = resolveHostedAssetUrl(managerResolved);
      const res = await fetch(resolvedUrl);
      if (!res.ok) {
        throw new Error(`[gallery.kings] fire texture fetch failed (${res.status}): ${url}`);
      }
      const blob = await res.blob();
      const bitmap = await createImageBitmap(blob, {
        imageOrientation: 'none',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      if (!(bitmap.width > 0 && bitmap.height > 0)) {
        bitmap.close();
        throw new Error(`[gallery.kings] fire texture decoded empty/invalid: ${url}`);
      }
      const tex = new THREE.Texture(bitmap);
      tex.colorSpace = THREE.NoColorSpace;
      tex.flipY = false;
      tex.premultiplyAlpha = false;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      tex.userData.__fireUrl = url;
      tex.addEventListener('dispose', () => {
        bitmap.close();
      });
      if (shouldEnqueue) enqueueFireTextureUpload(tex, priority);
      return tex;
    } catch {
      // Fall back to HTMLImageElement + img.decode() path if createImageBitmap or fetch fails.
    }
  }

  const tex = await loader.loadAsync(url);
  const img = tex.image as { width?: number; height?: number; decode?: () => Promise<void> } | undefined;
  if (!img || !(img.width && img.width > 0 && img.height && img.height > 0)) {
    tex.dispose();
    throw new Error(`[gallery.kings] texture decoded empty/invalid: ${url}`);
  }
  if (typeof img.decode === 'function') {
    try {
      await img.decode();
    } catch {
      // Non-fatal: browser will decode on upload if decode() rejects.
    }
  }
  tex.colorSpace = THREE.NoColorSpace;
  tex.flipY = false;
  tex.premultiplyAlpha = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  tex.userData.__fireUrl = url;
  if (shouldEnqueue) enqueueFireTextureUpload(tex, priority);
  return tex;
}
