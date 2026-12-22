// Baked sunset ground-shadow map loader for Area 1 (The dig camp).
// Maps are ray-projected from the 10 shipped camp prop GLBs by
// pipeline/camp/bake_ground_shadows.py into public/assets/camp/:
//   - camp_ground_shadows.png (film/preview)
//   - camp_ground_shadows_playable.webp (rough/playable)

import * as THREE from 'three';
import { isPlayOnlyBuild } from '../../core/playableWebp';
import { readCampMadeFile } from './madeFiles';
import type { CampTier } from './spec';

export interface CampPbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly normalMap?: THREE.Texture;
  readonly byteSize: number;
}

export interface CampTextureAtlas {
  readonly groundShadowMap: THREE.Texture;
  readonly groundShadowReady: Promise<void>;
  readonly totalBytes: number;
  readonly dispose: () => void;
}

export const CAMP_SHADOW_BOUNDS = {
  minX: 11.0,
  maxX: 29.0,
  minZ: 45.0,
  maxZ: 61.0,
} as const;

export const CAMP_GROUND_SHADOW_URLS = {
  film: '/assets/camp/camp_ground_shadows.png',
  playable: '/assets/camp/camp_ground_shadows_playable.webp',
} as const;

function createNodeFallbackShadowMap(): THREE.DataTexture {
  // Neutral-white multiply fallback for headless Node/Vitest where HTMLImageElement is unavailable.
  const data = new Uint8Array([
    255, 255, 255, 255,
    248, 245, 240, 255,
    248, 245, 240, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 2, 2, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads the pre-baked Dig Camp ground shadow multiply map for the active detail tier.
 * Safe in both Browser and headless Node/Vitest environments.
 */
export function createCampTextureAtlas(_seed: number, tier: CampTier = 'rough'): CampTextureAtlas {
  const usePlayable = tier === 'rough' || isPlayOnlyBuild();
  const url = usePlayable ? CAMP_GROUND_SHADOW_URLS.playable : CAMP_GROUND_SHADOW_URLS.film;
  const approxGpuBytes = 512 * 512 * 4;

  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    const tex = createNodeFallbackShadowMap();
    return {
      groundShadowMap: tex,
      groundShadowReady: Promise.resolve(),
      totalBytes: approxGpuBytes,
      dispose: () => {
        tex.dispose();
      },
    };
  }

  // Ruling 538pa: read under the section rule. In live play a refused picture is asked again without end and
  // `groundShadowReady` stays open; with no rule set it is one try and ready either way, as before.
  let disposedShadow = false;
  const tex = new THREE.Texture();
  const groundShadowReady = readCampMadeFile(
    () =>
      new Promise<void>((resolve, reject) => {
        new THREE.TextureLoader().load(
          url,
          (loaded) => {
            tex.image = loaded.image;
            tex.needsUpdate = true;
            resolve();
          },
          undefined,
          (err) => reject(err),
        );
      }),
    () => !disposedShadow,
  ).then(
    () => undefined,
    () => undefined,
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.flipY = false;

  return {
    groundShadowMap: tex,
    groundShadowReady,
    totalBytes: approxGpuBytes,
    dispose: () => {
      disposedShadow = true;
      tex.dispose();
    },
  };
}
