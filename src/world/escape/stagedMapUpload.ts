// Staged GPU texture upload queue for Area 9 Escape maps (Ruling 538jo Item 3.1).
// Uploads at most 1 map every 4 rendered frames, largest pixel area first,
// keeping the old/fallback map bound on each material slot until the new map
// has been uploaded to the GPU (`renderer.initTexture`), and guarantees the
// queue is empty before escape begins at mask pickup.

import * as THREE from 'three';

/** Number of rendered main-pass frames between staged escape map uploads. */
export const ESCAPE_MAP_UPLOAD_FRAME_STRIDE = 4;

export interface StagedMapUploadEntry {
  readonly id: string;
  readonly texture: THREE.Texture;
  readonly pixelArea: number;
  readonly apply: () => void;
}

export interface NeutralFallbackTextures {
  readonly albedo: THREE.DataTexture;
  readonly normal: THREE.DataTexture;
  readonly orm: THREE.DataTexture;
  readonly dispose: () => void;
}

export interface EscapeStagedMapUploadQueue {
  readonly enqueue: (entry: {
    id: string;
    texture: THREE.Texture;
    pixelArea?: number;
    apply: () => void;
  }) => void;
  readonly pump: (renderer: THREE.WebGLRenderer, frameId: number) => StagedMapUploadEntry | null;
  /** Order 302: upload and apply at most one queued map immediately (post-render XR drain). */
  readonly pumpNow: (renderer: THREE.WebGLRenderer) => StagedMapUploadEntry | null;
  readonly flush: (renderer?: THREE.WebGLRenderer | null) => number;
  readonly isEmpty: () => boolean;
  readonly getPendingCount: () => number;
  readonly getUploadedCount: () => number;
  readonly getPendingIds: () => readonly string[];
  readonly getUploadedIds: () => readonly string[];
  readonly getFallbackTextures: () => NeutralFallbackTextures;
  readonly dispose: () => void;
}

export interface EscapeStagedMapUploadDriverHandle {
  readonly driver: THREE.Mesh;
  readonly dispose: () => void;
}

/**
 * Measures the pixel area (width * height) of a loaded Three.js texture image
 * so pending maps can be uploaded largest-first.
 */
export function measureTexturePixelArea(texture: THREE.Texture): number {
  const img = texture.image as
    | { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number }
    | null
    | undefined;
  if (!img) return 0;
  const w = typeof img.width === 'number' && img.width > 0
    ? img.width
    : typeof img.naturalWidth === 'number' && img.naturalWidth > 0
      ? img.naturalWidth
      : 0;
  const h = typeof img.height === 'number' && img.height > 0
    ? img.height
    : typeof img.naturalHeight === 'number' && img.naturalHeight > 0
      ? img.naturalHeight
      : 0;
  return w * h;
}

/**
 * Creates 3 tiny 1x1 neutral fallback DataTextures (12 bytes total) so newly
 * created hero PBR materials never render a frame with a null/missing map
 * while their full-resolution textures wait in the staged upload queue.
 */
export function createNeutralFallbackTextures(): NeutralFallbackTextures {
  const make1x1 = (
    rgba: readonly [number, number, number, number],
    colorSpace: THREE.ColorSpace,
    name: string,
  ): THREE.DataTexture => {
    const tex = new THREE.DataTexture(new Uint8Array(rgba), 1, 1, THREE.RGBAFormat);
    tex.name = name;
    tex.colorSpace = colorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  const albedo = make1x1([196, 170, 128, 255], THREE.SRGBColorSpace, 'escape_staged_fallback_albedo');
  const normal = make1x1([128, 128, 255, 255], THREE.NoColorSpace, 'escape_staged_fallback_normal');
  const orm = make1x1([255, 217, 0, 255], THREE.NoColorSpace, 'escape_staged_fallback_orm');
  return {
    albedo,
    normal,
    orm,
    dispose: () => {
      albedo.dispose();
      normal.dispose();
      orm.dispose();
    },
  };
}

function compareLargestFirst(a: StagedMapUploadEntry, b: StagedMapUploadEntry): number {
  if (b.pixelArea !== a.pixelArea) return b.pixelArea - a.pixelArea;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Creates a staged GPU upload queue that uploads at most 1 map per
 * `frameStride` rendered frames (default 4), largest pixel area first.
 */
export function createEscapeStagedMapUploadQueue(
  frameStride: number = ESCAPE_MAP_UPLOAD_FRAME_STRIDE,
): EscapeStagedMapUploadQueue {
  const stride = Math.max(1, Math.floor(frameStride));
  const pending: StagedMapUploadEntry[] = [];
  const uploadedIds: string[] = [];
  let fallbacks: NeutralFallbackTextures | null = null;
  let lastSeenFrame = -1;
  let framesSinceUpload = stride; // Upload on the first frame after enqueue, then wait `stride` frames.
  let disposed = false;

  const getFallbackTextures = (): NeutralFallbackTextures => {
    if (!fallbacks) {
      fallbacks = createNeutralFallbackTextures();
    }
    return fallbacks;
  };

  const enqueue: EscapeStagedMapUploadQueue['enqueue'] = (item) => {
    if (disposed) return;
    const pixelArea =
      typeof item.pixelArea === 'number' && Number.isFinite(item.pixelArea) && item.pixelArea >= 0
        ? item.pixelArea
        : measureTexturePixelArea(item.texture);
    pending.push({
      id: item.id,
      texture: item.texture,
      pixelArea,
      apply: item.apply,
    });
    pending.sort(compareLargestFirst);
  };

  const uploadAndApply = (
    entry: StagedMapUploadEntry,
    renderer?: THREE.WebGLRenderer | null,
  ): void => {
    if (renderer && typeof renderer.initTexture === 'function') {
      try {
        renderer.initTexture(entry.texture);
      } catch {
        // Fallback to first-draw upload if renderer context is unavailable.
      }
    }
    entry.apply();
    uploadedIds.push(entry.id);
  };

  const pump = (renderer: THREE.WebGLRenderer, frameId: number): StagedMapUploadEntry | null => {
    if (disposed || pending.length === 0) return null;
    if (frameId >= 0 && frameId === lastSeenFrame) {
      return null;
    }
    lastSeenFrame = frameId;
    framesSinceUpload += 1;
    if (framesSinceUpload < stride) {
      return null;
    }
    const next = pending.shift()!;
    framesSinceUpload = 0;
    uploadAndApply(next, renderer);
    return next;
  };

  const pumpNow = (renderer: THREE.WebGLRenderer): StagedMapUploadEntry | null => {
    if (disposed || pending.length === 0) return null;
    const next = pending.shift()!;
    framesSinceUpload = 0;
    uploadAndApply(next, renderer);
    return next;
  };

  const flush = (renderer?: THREE.WebGLRenderer | null): number => {
    if (disposed || pending.length === 0) return 0;
    let count = 0;
    while (pending.length > 0) {
      const next = pending.shift()!;
      uploadAndApply(next, renderer);
      count += 1;
    }
    framesSinceUpload = 0;
    return count;
  };

  const dispose = (): void => {
    disposed = true;
    pending.length = 0;
    fallbacks?.dispose();
    fallbacks = null;
  };

  return {
    enqueue,
    pump,
    pumpNow,
    flush,
    isEmpty: () => pending.length === 0,
    getPendingCount: () => pending.length,
    getUploadedCount: () => uploadedIds.length,
    getPendingIds: () => pending.map((e) => e.id),
    getUploadedIds: () => [...uploadedIds],
    getFallbackTextures,
    dispose,
  };
}

/**
 * Creates a zero-area, non-writing driver mesh whose `onBeforeRender` pumps the
 * staged escape map upload queue once per main-pass render frame (skipping
 * CubeCamera passes and duplicate eye passes within the same frame).
 */
export function createEscapeStagedMapUploadDriver(
  queue: EscapeStagedMapUploadQueue,
): EscapeStagedMapUploadDriverHandle {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const material = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    opacity: 0,
  });
  material.name = 'escape_staged_map_upload_driver_mat';

  const driver = new THREE.Mesh(geometry, material);
  driver.name = 'escape_staged_map_upload_driver';
  driver.frustumCulled = false;
  driver.castShadow = false;
  driver.receiveShadow = false;
  driver.renderOrder = 999_999;

  let disposed = false;

  driver.onBeforeRender = (renderer, _scene, camera) => {
    if (disposed || queue.isEmpty()) return;
    const rt = typeof renderer.getRenderTarget === 'function' ? renderer.getRenderTarget() : null;
    if (rt && (rt.width <= 16 || rt.height <= 16)) {
      return;
    }
    if (
      (camera as unknown as { isCubeCamera?: boolean }).isCubeCamera ||
      (camera.parent as unknown as { isCubeCamera?: boolean } | null)?.isCubeCamera
    ) {
      return;
    }
    const frame = renderer.info?.render?.frame ?? -1;
    queue.pump(renderer, frame);
  };

  return {
    driver,
    dispose: () => {
      disposed = true;
      driver.visible = false;
      driver.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
