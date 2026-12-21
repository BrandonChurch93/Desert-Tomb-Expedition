// Shared Blender-rendered flame, glow, and smoke map loader.
// Maps are rendered deterministically in Blender by pipeline/shared/bake_flame_maps.py
// under public/assets/shared/flame/ (228,419 B total, <= 400,000 B cap).
// Cached as a single set per page load so carried and wall torches share one GPU upload.

import * as THREE from 'three';

export const SHARED_FLAME_MAP_URLS = {
  tongue: '/assets/shared/flame/flame_tongue.png',
  glow: '/assets/shared/flame/flame_glow.png',
  smoke: '/assets/shared/flame/flame_smoke.png',
} as const;

export interface SharedFlameMaps {
  readonly tongue: THREE.Texture;
  readonly glow: THREE.Texture;
  readonly smoke: THREE.Texture;
  readonly ready: Promise<void>;
}

let cachedMaps: SharedFlameMaps | null = null;

function createNodeFallbackTexture(seed: number): THREE.DataTexture {
  // Non-flat 2x2 fallback for headless Node/Vitest where HTMLImageElement is unavailable.
  const data = new Uint8Array([
    255, 220, 120, 255,
    240, 140, 40, 180,
    200, 90, 20, 120,
    (seed & 0x3f) + 16, 12, 8, 24,
  ]);
  const tex = new THREE.DataTexture(data, 2, 2, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function loadSharedMap(
  loader: THREE.TextureLoader,
  url: string,
): { texture: THREE.Texture; promise: Promise<void> } {
  let resolveFn!: () => void;
  const promise = new Promise<void>((resolve) => {
    resolveFn = resolve;
  });
  const texture = loader.load(
    url,
    () => resolveFn(),
    undefined,
    () => resolveFn(),
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  return { texture, promise };
}

/**
 * Returns the cached shared Blender-rendered flame-and-glow texture set.
 * Safe to call in both Browser and Node/Vitest environments.
 */
export function getSharedFlameMaps(): SharedFlameMaps {
  if (cachedMaps) return cachedMaps;

  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    cachedMaps = {
      tongue: createNodeFallbackTexture(1),
      glow: createNodeFallbackTexture(2),
      smoke: createNodeFallbackTexture(3),
      ready: Promise.resolve(),
    };
    return cachedMaps;
  }

  const loader = new THREE.TextureLoader();
  const tongue = loadSharedMap(loader, SHARED_FLAME_MAP_URLS.tongue);
  const glow = loadSharedMap(loader, SHARED_FLAME_MAP_URLS.glow);
  const smoke = loadSharedMap(loader, SHARED_FLAME_MAP_URLS.smoke);

  cachedMaps = {
    tongue: tongue.texture,
    glow: glow.texture,
    smoke: smoke.texture,
    ready: Promise.all([tongue.promise, glow.promise, smoke.promise]).then(() => undefined),
  };
  return cachedMaps;
}

/** Resolves once all 3 shared flame maps have finished loading in the browser. */
export function waitForSharedFlameMaps(): Promise<void> {
  return getSharedFlameMaps().ready;
}
