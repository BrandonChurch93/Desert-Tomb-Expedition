import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

/** Strict texture lookup priority: KTX2 -> WebP -> PNG. */
export const TEXTURE_EXTENSION_ORDER = ['.ktx2', '.webp', '.png'] as const;
export type TextureExtension = (typeof TEXTURE_EXTENSION_ORDER)[number];

const TEXTURE_EXT_RE = /\.(ktx2|webp|png)(?=[?#]|$)/i;

let sharedKtx2Loader: KTX2Loader | null = null;

/**
 * Registers the active WebGLRenderer so `.ktx2` candidates can be transcoded via Three's KTX2Loader.
 * Safe to call with `null` in Node tests or on disposal.
 */
export function setSharedKtx2Renderer(
  renderer: THREE.WebGLRenderer | null,
  transcoderPath = '/basis/',
): void {
  if (!renderer) {
    if (sharedKtx2Loader) {
      sharedKtx2Loader.dispose();
      sharedKtx2Loader = null;
    }
    return;
  }
  if (!sharedKtx2Loader) {
    sharedKtx2Loader = new KTX2Loader();
    sharedKtx2Loader.setTranscoderPath(transcoderPath);
  }
  sharedKtx2Loader.detectSupport(renderer);
}

/** Returns the shared KTX2Loader if a WebGLRenderer has been registered. */
export function getSharedKtx2Loader(): KTX2Loader | null {
  return sharedKtx2Loader;
}

/**
 * Given a texture URL ending in `.ktx2`, `.webp`, or `.png` (preserving query/hash),
 * returns candidate URLs in strict priority order: `.ktx2`, `.webp`, `.png`.
 * Non-texture URLs (e.g. `data:`, `.glb`, `.json`) are returned unchanged as `[url]`.
 */
export function textureCandidateUrls(url: string): string[] {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) return [url];
  const m = TEXTURE_EXT_RE.exec(url);
  if (!m) return [url];
  const stem = url.slice(0, m.index);
  const suffix = url.slice(m.index + m[0].length);
  return TEXTURE_EXTENSION_ORDER.map((ext) => `${stem}${ext}${suffix}`);
}

/**
 * Resolves a manifest texture entry against a directory using `.ktx2` -> `.webp` -> `.png` priority.
 * Returns the first matching candidate path (relative to `baseDir`), or `null` if none exist.
 */
export function resolveManifestTexturePath(
  baseDir: string,
  relPath: string,
  exists: (absPath: string) => boolean,
): string | null {
  const sep = baseDir.endsWith('/') || baseDir.endsWith('\\') ? '' : '/';
  for (const candidate of textureCandidateUrls(relPath)) {
    if (exists(`${baseDir}${sep}${candidate}`)) return candidate;
  }
  return null;
}

/**
 * Returns the stem of a texture path (stripped of `.ktx2`/`.webp`/`.png`) for format-agnostic
 * manifest/register matching, or `null` if the path is not a recognized texture extension.
 */
export function textureStem(path: string): string | null {
  const m = TEXTURE_EXT_RE.exec(path);
  return m ? path.slice(0, m.index) : null;
}

export interface LoadPreferredTextureOptions {
  texLoader?: THREE.TextureLoader;
  ktx2Loader?: { loadAsync(url: string): Promise<THREE.Texture> } | null;
  /** Optional hook for testing or custom image loading (defaults to `texLoader.loadAsync`). */
  loadImage?: (url: string) => Promise<THREE.Texture>;
  colorSpace?: THREE.ColorSpace;
  flipY?: boolean;
  wrapS?: THREE.Wrapping;
  wrapT?: THREE.Wrapping;
  repeat?: readonly [number, number];
  anisotropy?: number;
  minFilter?: THREE.MinificationTextureFilter;
  magFilter?: THREE.MagnificationTextureFilter;
  generateMipmaps?: boolean;
}

function applyTextureOptions(tex: THREE.Texture, opts?: LoadPreferredTextureOptions): THREE.Texture {
  if (!opts) return tex;
  if (opts.colorSpace !== undefined) tex.colorSpace = opts.colorSpace;
  if (opts.flipY !== undefined) tex.flipY = opts.flipY;
  if (opts.wrapS !== undefined) tex.wrapS = opts.wrapS;
  if (opts.wrapT !== undefined) tex.wrapT = opts.wrapT;
  if (opts.repeat !== undefined) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  if (opts.anisotropy !== undefined) tex.anisotropy = opts.anisotropy;
  if (opts.minFilter !== undefined) tex.minFilter = opts.minFilter;
  if (opts.magFilter !== undefined) tex.magFilter = opts.magFilter;
  if (opts.generateMipmaps !== undefined) tex.generateMipmaps = opts.generateMipmaps;
  return tex;
}

/**
 * Loads a texture trying `.ktx2`, then `.webp`, then `.png` in strict order.
 * Falls through cleanly on missing/unsupported formats without changing runtime behavior
 * when only `.png` assets exist on disk.
 */
export async function loadPreferredTexture(
  url: string,
  options?: LoadPreferredTextureOptions,
): Promise<THREE.Texture> {
  const candidates = textureCandidateUrls(url);
  const ktx2 = options?.ktx2Loader !== undefined ? options.ktx2Loader : sharedKtx2Loader;
  const loadImage =
    options?.loadImage ??
    ((u: string) => (options?.texLoader ?? new THREE.TextureLoader()).loadAsync(u));

  const tried: string[] = [];
  let lastErr: unknown = null;

  for (const candidate of candidates) {
    const isKtx2 = /\.ktx2(?=[?#]|$)/i.test(candidate);
    if (isKtx2) {
      if (!ktx2) continue;
      tried.push(candidate);
      try {
        const tex = await ktx2.loadAsync(candidate);
        return applyTextureOptions(tex, options);
      } catch (err) {
        lastErr = err;
        continue;
      }
    }
    tried.push(candidate);
    try {
      const tex = await loadImage(candidate);
      return applyTextureOptions(tex, options);
    } catch (err) {
      lastErr = err;
    }
  }

  throw new Error(
    `[texturePlumbing] failed to load texture "${url}" (tried: ${tried.join(', ')}): ${
      lastErr instanceof Error ? lastErr.message : String(lastErr)
    }`,
  );
}
