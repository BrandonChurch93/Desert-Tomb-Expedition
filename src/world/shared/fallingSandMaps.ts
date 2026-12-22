/**
 * Shared Blender-rendered falling-sand map set loader.
 *
 * Assets rendered by Blender 4.5.17 LTS via the committed script
 * `pipeline/blender/shared/build_falling_sand_maps.py` under
 * `public/assets/shared/falling_sand/` (total <= 200,000 B):
 *   - curtain_rgba.png (160x320, RGBA, vertically seamless V, feathered U edges)
 *   - grains_rgba.png  (160x160, RGBA, seamlessly tileable U & V)
 *   - plume_rgba.png   (128x128, RGBA, soft radial dust plume)
 *
 * Safe no-op in headless Node / Vitest (returns `null`).
 */

import * as THREE from 'three';
import { loadSection, sectionLoadRetry } from '../../core/sectionLoadRetry';

/** Section id used for live-play download retries of the shared falling-sand maps (Ruling 538pa). */
export const SHARED_FALLING_SAND_SECTION = 'shared_falling_sand';

export const SHARED_FALLING_SAND_BASE_URL = '/assets/shared/falling_sand';

export const SHARED_FALLING_SAND_FILES = {
  curtain: `${SHARED_FALLING_SAND_BASE_URL}/curtain_rgba.png`,
  grains: `${SHARED_FALLING_SAND_BASE_URL}/grains_rgba.png`,
  plume: `${SHARED_FALLING_SAND_BASE_URL}/plume_rgba.png`,
} as const;

export interface SharedFallingSandMaps {
  /** 160x320 vertically seamless pouring sand curtain (wrapS=Clamp, wrapT=Repeat). */
  readonly curtain: THREE.Texture;
  /** 160x160 seamlessly tileable falling sand grains (wrapS=Repeat, wrapT=Repeat). */
  readonly grains: THREE.Texture;
  /** 128x128 radial backlit sand-dust plume (wrapS=Clamp, wrapT=Clamp). */
  readonly plume: THREE.Texture;
}

export interface OwnedSharedFallingSandMaps extends SharedFallingSandMaps {
  /** Disposes this caller's cloned texture handles (leaves shared cached bitmaps intact). */
  readonly dispose: () => void;
}

let cachedLoadPromise: Promise<SharedFallingSandMaps | null> | null = null;

function configureTexture(
  tex: THREE.Texture,
  wrapS: THREE.Wrapping,
  wrapT: THREE.Wrapping,
): THREE.Texture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads (and caches) the shared Blender-rendered falling-sand textures in the browser.
 * Returns `null` in Node / Vitest or if texture loading fails.
 */
export function loadSharedFallingSandMaps(): Promise<SharedFallingSandMaps | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  if (!cachedLoadPromise) {
    const loadAll = async (): Promise<SharedFallingSandMaps> => {
      const loader = new THREE.TextureLoader();
      const [curtain, grains, plume] = await Promise.all([
        loader.loadAsync(SHARED_FALLING_SAND_FILES.curtain),
        loader.loadAsync(SHARED_FALLING_SAND_FILES.grains),
        loader.loadAsync(SHARED_FALLING_SAND_FILES.plume),
      ]);
      return {
        curtain: configureTexture(curtain, THREE.ClampToEdgeWrapping, THREE.RepeatWrapping),
        grains: configureTexture(grains, THREE.RepeatWrapping, THREE.RepeatWrapping),
        plume: configureTexture(plume, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping),
      };
    };

    if (sectionLoadRetry()) {
      cachedLoadPromise = loadSection(SHARED_FALLING_SAND_SECTION, loadAll).catch((err: unknown) => {
        cachedLoadPromise = null;
        throw err;
      });
    } else {
      cachedLoadPromise = loadAll().catch((err: unknown) => {
        console.warn('shared falling-sand maps failed to load:', err);
        cachedLoadPromise = null;
        return null;
      });
    }
  }
  return cachedLoadPromise;
}

/**
 * Acquires per-unit cloned `THREE.Texture` handles (so each unit can independently
 * animate `offset.y` / `repeat` without clobbering other areas) sharing the underlying
 * decoded GPU/image bitmaps.
 */
export async function acquireSharedFallingSandMaps(): Promise<OwnedSharedFallingSandMaps | null> {
  const base = await loadSharedFallingSandMaps();
  if (!base) return null;

  const curtain = configureTexture(base.curtain.clone(), THREE.ClampToEdgeWrapping, THREE.RepeatWrapping);
  const grains = configureTexture(base.grains.clone(), THREE.RepeatWrapping, THREE.RepeatWrapping);
  const plume = configureTexture(base.plume.clone(), THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping);

  return {
    curtain,
    grains,
    plume,
    dispose() {
      curtain.dispose();
      grains.dispose();
      plume.dispose();
    },
  };
}
