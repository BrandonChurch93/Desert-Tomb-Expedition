// Baked sunset ground-shadow and sunset sky backdrop loaders for Area 1 (The dig camp).
// Maps are deterministically baked by pipeline/camp/bake_ground_shadows.py and
// pipeline/camp/bake_sunset_sky.py into public/assets/camp/:
//   - camp_ground_shadows.png / camp_ground_shadows_playable.webp
//   - camp_sunset_sky.png / camp_sunset_sky_playable.webp

import * as THREE from 'three';
import { isPlayOnlyBuild } from '../../core/playableWebp';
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
  readonly sunsetSkyMap: THREE.Texture;
  readonly sunsetSkyReady: Promise<void>;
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

export const CAMP_SUNSET_SKY_URLS = {
  film: '/assets/camp/camp_sunset_sky.png',
  playable: '/assets/camp/camp_sunset_sky_playable.webp',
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

function createNodeFallbackSunsetSkyMap(): THREE.DataTexture {
  // Minimal warm-dusk fallback for headless Node/Vitest where HTMLImageElement is unavailable.
  const data = new Uint8Array([
    240, 182, 128, 255,
    240, 182, 128, 255,
    106, 113, 148, 0,
    106, 113, 148, 0,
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
 * Loads the pre-baked Dig Camp ground shadow multiply map and sunset sky backdrop
 * for the active detail tier. Safe in both Browser and headless Node/Vitest environments.
 */
export function createCampTextureAtlas(_seed: number, tier: CampTier = 'rough'): CampTextureAtlas {
  const usePlayable = tier === 'rough' || isPlayOnlyBuild();
  const shadowUrl = usePlayable ? CAMP_GROUND_SHADOW_URLS.playable : CAMP_GROUND_SHADOW_URLS.film;
  const skyUrl = usePlayable ? CAMP_SUNSET_SKY_URLS.playable : CAMP_SUNSET_SKY_URLS.film;
  const approxGpuBytes = 512 * 512 * 4 + 384 * 192 * 4;

  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    const tex = createNodeFallbackShadowMap();
    const skyTex = createNodeFallbackSunsetSkyMap();
    return {
      groundShadowMap: tex,
      groundShadowReady: Promise.resolve(),
      sunsetSkyMap: skyTex,
      sunsetSkyReady: Promise.resolve(),
      totalBytes: approxGpuBytes,
      dispose: () => {
        tex.dispose();
        skyTex.dispose();
      },
    };
  }

  let resolveShadowReady!: () => void;
  const groundShadowReady = new Promise<void>((resolve) => {
    resolveShadowReady = resolve;
  });

  let resolveSkyReady!: () => void;
  const sunsetSkyReady = new Promise<void>((resolve) => {
    resolveSkyReady = resolve;
  });

  const loader = new THREE.TextureLoader();
  const tex = loader.load(
    shadowUrl,
    () => resolveShadowReady(),
    undefined,
    () => resolveShadowReady(),
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.flipY = false;

  const skyTex = loader.load(
    skyUrl,
    () => resolveSkyReady(),
    undefined,
    () => resolveSkyReady(),
  );
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.wrapS = THREE.ClampToEdgeWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;
  skyTex.minFilter = THREE.LinearFilter;
  skyTex.magFilter = THREE.LinearFilter;
  skyTex.generateMipmaps = false;
  skyTex.flipY = true;

  return {
    groundShadowMap: tex,
    groundShadowReady,
    sunsetSkyMap: skyTex,
    sunsetSkyReady,
    totalBytes: approxGpuBytes,
    dispose: () => {
      tex.dispose();
      skyTex.dispose();
    },
  };
}
