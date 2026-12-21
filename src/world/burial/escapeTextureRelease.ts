import * as THREE from 'three';

/**
 * Ruling 538jf: release Burial Chamber GPU textures on the escape once no surface
 * using them can be seen (including a look-back through the doorway), and if the
 * player walks back in, re-upload them at strictly 1 map per drawn frame before
 * the room comes into view.
 *
 * Calling `tex.dispose()` frees the WebGL texture object (`gl.deleteTexture` and
 * decrements `renderer.info.memory.textures`) while leaving `tex.image` intact on
 * CPU memory so `renderer.initTexture(tex)` re-uploads the exact same pixels with
 * zero network traffic, zero shader recompiles, and zero pixel change.
 */

export type BurialTextureBucket = 'mask' | 'sarcophagusInterior' | 'chamber';

export interface BurialEscapeTextureState {
  readonly escapeActive: boolean;
  readonly maskTaken: boolean;
  readonly eyeZ: number;
  readonly burialRoomVisible: boolean;
  readonly doorwaySealed?: boolean;
}

/**
 * South of this Z during escape (2.5 m into the Gallery), the granite sarcophagus
 * south rim (z = -109.7, y = -1.96) completely occludes the mummy and garlands
 * lying inside the trough (y <= -2.35) even on a direct north look-back.
 */
export const BURIAL_INTERIOR_RELEASE_Z = -102.5;
/** Hysteresis threshold for starting 1-map/frame re-upload of mummy + garlands on walk-back. */
export const BURIAL_INTERIOR_REUPLOAD_Z = -103.5;

/**
 * South of this Z during escape (outdoor open sand approaching Camp, where room culling
 * hides Burial even on a full 180-degree look-back), chamber + treasure_piles release.
 * They also release earlier (at Tomb Front) as soon as the escape doorway rubble seal latches.
 */
export const BURIAL_CHAMBER_RELEASE_Z = 24.0;
/**
 * Hysteresis threshold for starting 1-map/frame re-upload of chamber + treasure_piles
 * on walk-back from Camp toward Tomb Front (still in OUTDOOR_BOUNDS where burialRoomVisible
 * is false, so all maps upload 1/frame before Burial can enter the visible room set).
 */
export const BURIAL_CHAMBER_REUPLOAD_Z = 20.0;

const MATERIAL_TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'lightMap',
  'emissiveMap',
  'bumpMap',
  'alphaMap',
] as const;

/** Collects unique textures referenced by all meshes under one or more Object3D roots. */
export function collectUniqueTexturesFromRoots(
  roots: readonly (THREE.Object3D | null | undefined)[],
  exclude?: ReadonlySet<THREE.Texture>,
): THREE.Texture[] {
  const seen = new Set<THREE.Texture>();
  const out: THREE.Texture[] = [];
  const addTex = (tex: unknown): void => {
    if (!(tex instanceof THREE.Texture)) return;
    if (seen.has(tex) || exclude?.has(tex)) return;
    seen.add(tex);
    out.push(tex);
  };
  for (const root of roots) {
    if (!root) continue;
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh && !(obj as THREE.Sprite).isSprite && !(obj as THREE.Points).isPoints) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        const rec = m as unknown as Record<string, unknown>;
        for (const slot of MATERIAL_TEXTURE_SLOTS) {
          addTex(rec[slot]);
        }
      }
    });
  }
  return out;
}

/** Pure decision helper for whether a bucket should release or re-upload. */
export function evaluateBurialBucketPolicy(
  bucket: BurialTextureBucket,
  state: BurialEscapeTextureState,
): 'release' | 'reupload' | 'hold' {
  if (bucket === 'mask') {
    if (state.escapeActive && state.maskTaken) return 'release';
    return 'reupload';
  }
  if (bucket === 'sarcophagusInterior') {
    if (!state.escapeActive) return 'reupload';
    if (state.eyeZ <= BURIAL_INTERIOR_REUPLOAD_Z) return 'reupload';
    if (!state.burialRoomVisible || state.eyeZ >= BURIAL_INTERIOR_RELEASE_Z) return 'release';
    return 'hold';
  }
  // chamber (+ treasure_piles): release ONLY when burialRoomVisible is false (after the doorway
  // rubble seal latches at Tomb Front, or in outdoor/Camp z >= 24). Never dispose while Burial is
  // in the visible room set so a look-back along the tomb axis never triggers a bulk re-upload.
  if (!state.escapeActive) return 'reupload';
  if (!state.burialRoomVisible && (state.doorwaySealed || state.eyeZ >= BURIAL_CHAMBER_RELEASE_Z)) {
    return 'release';
  }
  if (!state.doorwaySealed && state.eyeZ <= BURIAL_CHAMBER_REUPLOAD_Z) return 'reupload';
  return 'hold';
}

type BucketStatus = 'resident' | 'released' | 'uploading';

interface BucketEntry {
  readonly textures: THREE.Texture[];
  status: BucketStatus;
  pendingCount: number;
}

export type EscapeTextureUploadRenderer = Pick<THREE.WebGLRenderer, 'initTexture'> & {
  readonly info?: { readonly render?: { readonly frame?: number } };
};

export interface BurialEscapeTextureController {
  /** Register textures belonging to a Burial bucket (idempotent per texture). */
  registerBucketTextures(bucket: BurialTextureBucket, textures: readonly THREE.Texture[]): void;
  /** Apply escape visibility policy: release invisible buckets or enqueue walk-back uploads. */
  syncState(state: BurialEscapeTextureState): void;
  /** Grants strictly 1 texture upload slot for the next drawn frame (idempotent). */
  allowOneUploadThisFrame(): void;
  /**
   * Uploads at most ONE queued Burial texture to the GPU for this drawn frame.
   * Returns true if a texture was uploaded, false otherwise.
   */
  pumpOneUpload(renderer: EscapeTextureUploadRenderer | null | undefined): boolean;
  /** Number of textures currently waiting in the 1-per-frame re-upload queue. */
  pendingUploadCount(): number;
  /** Current residency status per bucket (for tests and diagnostics). */
  getBucketStatus(bucket: BurialTextureBucket): BucketStatus;
  /** Clears internal queues on unit teardown (does not double-dispose textures). */
  clear(): void;
}

export function createBurialEscapeTextureController(): BurialEscapeTextureController {
  const buckets: Record<BurialTextureBucket, BucketEntry> = {
    mask: { textures: [], status: 'resident', pendingCount: 0 },
    sarcophagusInterior: { textures: [], status: 'resident', pendingCount: 0 },
    chamber: { textures: [], status: 'resident', pendingCount: 0 },
  };
  const registeredSet = new Set<THREE.Texture>();
  const uploadQueue: Array<{ bucket: BurialTextureBucket; tex: THREE.Texture }> = [];
  const queuedSet = new Set<THREE.Texture>();
  let frameUploadBudget = 1;
  let lastUploadFrame = -1;
  let lastState: BurialEscapeTextureState | null = null;
  let cleared = false;

  const removeBucketFromQueue = (bucket: BurialTextureBucket): void => {
    for (let i = uploadQueue.length - 1; i >= 0; i--) {
      if (uploadQueue[i].bucket === bucket) {
        queuedSet.delete(uploadQueue[i].tex);
        uploadQueue.splice(i, 1);
      }
    }
    buckets[bucket].pendingCount = 0;
  };

  const releaseBucket = (bucket: BurialTextureBucket): void => {
    const entry = buckets[bucket];
    if (entry.status === 'released' || entry.textures.length === 0) return;
    removeBucketFromQueue(bucket);
    for (const tex of entry.textures) {
      tex.dispose();
    }
    entry.status = 'released';
  };

  const enqueueBucketReupload = (bucket: BurialTextureBucket): void => {
    const entry = buckets[bucket];
    if (entry.status !== 'released' || entry.textures.length === 0) return;
    let added = 0;
    for (const tex of entry.textures) {
      if (queuedSet.has(tex)) continue;
      queuedSet.add(tex);
      uploadQueue.push({ bucket, tex });
      added += 1;
    }
    entry.pendingCount = added;
    entry.status = added > 0 ? 'uploading' : 'resident';
  };

  const applyPolicy = (state: BurialEscapeTextureState): void => {
    for (const bucket of ['mask', 'sarcophagusInterior', 'chamber'] as const) {
      const action = evaluateBurialBucketPolicy(bucket, state);
      if (action === 'release') {
        releaseBucket(bucket);
      } else if (action === 'reupload') {
        enqueueBucketReupload(bucket);
      }
    }
  };

  return {
    registerBucketTextures(bucket, textures) {
      if (cleared) return;
      const entry = buckets[bucket];
      for (const tex of textures) {
        if (!tex || registeredSet.has(tex)) continue;
        registeredSet.add(tex);
        entry.textures.push(tex);
        if (entry.status === 'released') {
          tex.dispose();
        }
      }
      if (lastState) applyPolicy(lastState);
    },

    syncState(state) {
      if (cleared) return;
      lastState = state;
      applyPolicy(state);
    },

    allowOneUploadThisFrame() {
      frameUploadBudget = 1;
    },

    pumpOneUpload(renderer) {
      if (cleared || frameUploadBudget <= 0 || uploadQueue.length === 0) return false;
      if (!renderer || typeof renderer.initTexture !== 'function') return false;
      const frame = renderer.info?.render?.frame;
      if (typeof frame === 'number' && frame === lastUploadFrame) return false;
      while (uploadQueue.length > 0) {
        const item = uploadQueue.shift()!;
        queuedSet.delete(item.tex);
        const entry = buckets[item.bucket];
        if (entry.pendingCount > 0) entry.pendingCount -= 1;
        if (entry.status !== 'uploading') continue;
        if (!item.tex.image) {
          if (entry.pendingCount === 0) entry.status = 'resident';
          continue;
        }
        if (item.tex.version === 0) item.tex.needsUpdate = true;
        renderer.initTexture(item.tex);
        frameUploadBudget = 0;
        if (typeof frame === 'number') lastUploadFrame = frame;
        if (entry.pendingCount === 0) entry.status = 'resident';
        return true;
      }
      return false;
    },

    pendingUploadCount() {
      return uploadQueue.length;
    },

    getBucketStatus(bucket) {
      return buckets[bucket].status;
    },

    clear() {
      cleared = true;
      uploadQueue.length = 0;
      queuedSet.clear();
      for (const b of Object.values(buckets)) {
        b.textures.length = 0;
        b.pendingCount = 0;
      }
      registeredSet.clear();
    },
  };
}
