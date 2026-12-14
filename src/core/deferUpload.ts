import * as THREE from 'three';

/**
 * Yields one animation frame in browser runtime so deferred asset decoding,
 * WebGL texture uploads, and shader compilations are spread across frames
 * instead of stalling a single frame. Immediate no-op in Node/Vitest.
 */
export function yieldAnimationFrame(): Promise<void> {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

const TEXTURE_MATERIAL_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'lightMap',
  'alphaMap',
  'bumpMap',
  'displacementMap',
  'envMap',
] as const;

const uploadedTextures = new WeakSet<THREE.Texture>();

function collectTextures(root: THREE.Object3D): THREE.Texture[] {
  const seen = new Set<THREE.Texture>();
  const list: THREE.Texture[] = [];
  const push = (val: unknown): void => {
    if (val instanceof THREE.Texture && !seen.has(val) && !uploadedTextures.has(val)) {
      seen.add(val);
      list.push(val);
    }
  };
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const matField = mesh.material;
    if (!matField) return;
    const mats = Array.isArray(matField) ? matField : [matField];
    for (const mat of mats) {
      if (!mat || typeof mat !== 'object') continue;
      const rec = mat as unknown as Record<string, unknown>;
      for (const key of TEXTURE_MATERIAL_KEYS) {
        push(rec[key]);
      }
      const uniforms = rec.uniforms as Record<string, { value?: unknown }> | undefined;
      if (uniforms && typeof uniforms === 'object') {
        for (const u of Object.values(uniforms)) {
          if (u && typeof u === 'object') push(u.value);
        }
      }
    }
  });
  return list;
}

/**
 * Uploads all unique textures under `root` to WebGL at a fixed count per
 * animation frame (`texturesPerFrame`), preventing multi-second single-frame
 * texture upload stalls when a deferred room mounts.
 */
export async function spreadTextureUploads(
  renderer: THREE.WebGLRenderer,
  root: THREE.Object3D,
  texturesPerFrame = 8,
  isDisposed?: () => boolean,
): Promise<void> {
  if (typeof window === 'undefined') return;
  const textures = collectTextures(root);
  if (textures.length === 0) return;
  const batchSize = Math.max(1, texturesPerFrame);
  for (let i = 0; i < textures.length; i += batchSize) {
    if (isDisposed?.()) return;
    const end = Math.min(textures.length, i + batchSize);
    for (let j = i; j < end; j++) {
      try {
        renderer.initTexture(textures[j]);
        uploadedTextures.add(textures[j]);
      } catch {
        // Ignore textures not yet ready for upload; Three.js uploads on first draw.
      }
    }
    if (end < textures.length) {
      await yieldAnimationFrame();
    }
  }
}
