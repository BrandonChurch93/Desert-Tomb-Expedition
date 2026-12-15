// Shared PBR material palette for Area 1 (The dig camp) matching kit/04-LOOK.md and config/look.json.
// All textures come from createCampTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { isPlayOnlyBuild } from '../../core/playableWebp';
import { getSharedFlameMaps } from '../../hands/flameMaps';
import type { CampTier } from './spec';
import type { CampTextureAtlas } from './textures';

export interface CampMaterials {
  readonly groundShadow: THREE.MeshBasicMaterial;
  readonly sunsetSky: THREE.MeshBasicMaterial;
  readonly sunsetSkyReady: Promise<boolean>;
  readonly sunbeam: THREE.MeshBasicMaterial;
  readonly flameCore: THREE.MeshBasicMaterial;
  readonly flameOuter: THREE.MeshBasicMaterial;
  readonly desertHaze: THREE.MeshBasicMaterial;
  readonly desertHazeReady: Promise<boolean>;
  readonly dustMotes: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
}

export function createCampMaterials(
  atlas: CampTextureAtlas,
  tier: CampTier = 'rough',
): CampMaterials {
  const groundShadow = new THREE.MeshBasicMaterial({
    name: 'camp_ground_shadow',
    map: atlas.groundShadowMap,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    toneMapped: false,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Baked golden-dusk sky backdrop with thin high cirrus cloud wisps & mesa silhouettes
  // (pipeline/camp/bake_sunset_sky.py -> /assets/camp/camp_sunset_sky.webp)
  const fallbackSky = new THREE.DataTexture(new Uint8Array([218, 156, 128, 0]), 1, 1, THREE.RGBAFormat);
  fallbackSky.colorSpace = THREE.SRGBColorSpace;
  fallbackSky.needsUpdate = true;

  const sunsetSky = new THREE.MeshBasicMaterial({
    name: 'camp_sunset_sky',
    map: fallbackSky,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });

  let loadedSkyTex: THREE.Texture | null = null;
  let disposedSky = false;
  const canLoadBrowserTexture =
    typeof window !== 'undefined' && typeof document !== 'undefined';

  const sunsetSkyReady: Promise<boolean> = canLoadBrowserTexture
    ? new Promise<boolean>((resolve) => {
        const loader = new THREE.TextureLoader();
        loader.load(
          '/assets/camp/camp_sunset_sky.webp',
          (tex) => {
            if (disposedSky) {
              tex.dispose();
              resolve(false);
              return;
            }
            tex.flipY = false;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.magFilter = THREE.LinearFilter;
            tex.minFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            tex.needsUpdate = true;
            loadedSkyTex = tex;
            sunsetSky.map = tex;
            sunsetSky.needsUpdate = true;
            resolve(true);
          },
          undefined,
          () => {
            resolve(false);
          },
        );
      })
    : Promise.resolve(false);

  // Combined sunset bloom (u in [0..0.48]) + feathered crepuscular shafts (u in [0.52..1.0]) in one compact texture (0 extra draw calls)
  const beamW = 128;
  const beamH = 64;
  const beamRgba = new Uint8Array(beamW * beamH * 4);
  for (let y = 0; y < beamH; y++) {
    const v = y / (beamH - 1); // 0 = far tip / bottom, 1 = sun origin / top
    const tipFade = Math.pow(v, 1.42);
    // Gentle root rolloff where multiple rays converge over the bloom so additive stacking stays warm gold instead of clipping white
    const topCap = v > 0.70 ? Math.pow(Math.max(0, (1 - v) / 0.30), 0.75) : 1.0;
    const lenFade = tipFade * (0.18 + 0.82 * topCap);
    for (let x = 0; x < beamW; x++) {
      const u = x / (beamW - 1);
      const idx = (y * beamW + x) * 4;
      if (u < 0.48) {
        // Left half: warm golden-apricot upper-right sunset bloom (capped below white clip)
        const bx = (u / 0.48) * 2 - 1;
        const by = v * 2 - 1;
        const r = Math.hypot(bx, by);
        const edgeFade = Math.pow(Math.max(0, 1 - r * r), 1.65);
        const core = Math.exp(-r * r * 8.0);
        const corona = Math.exp(-r * 2.3) * 0.66;
        const a = Math.min(1, (core * 0.60 + corona) * edgeFade);
        // Warm golden solar glow transitioning into rich apricot-amber corona (never bleaching to plain white)
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = Math.round(Math.min(232, 182 + core * 36));
        beamRgba[idx + 2] = Math.round(Math.min(168, 86 + core * 58));
        beamRgba[idx + 3] = Math.round(a * 255);
      } else if (u > 0.52) {
        // Right half: ultra-feathered diagonal golden-hour crepuscular shafts (S01)
        const nx = ((u - 0.52) / 0.48) * 2 - 1;
        const edgeFeather = Math.pow(Math.max(0, 1 - nx * nx), 2.4);
        const envelope = Math.exp(-nx * nx * 2.1) * edgeFeather;
        // Silky, low-contrast internal atmospheric drift so adjacent shafts blend seamlessly without hard stripe edges
        const rayMod =
          0.86 +
          0.10 * Math.cos(nx * Math.PI * 1.35) +
          0.04 * Math.sin(nx * Math.PI * 2.6 + 0.6);
        const a = envelope * rayMod * lenFade;
        // Warm golden-apricot shafts sweeping down across cliffs, table & sand without white washout
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = Math.round(180 + v * 28);
        beamRgba[idx + 2] = Math.round(86 + v * 42);
        beamRgba[idx + 3] = Math.round(Math.min(1, a) * 255);
      } else {
        // Guard gutter between bloom and shaft halves
        beamRgba[idx] = 255;
        beamRgba[idx + 1] = 200;
        beamRgba[idx + 2] = 115;
        beamRgba[idx + 3] = 0;
      }
    }
  }
  const beamTex = new THREE.DataTexture(beamRgba, beamW, beamH, THREE.RGBAFormat);
  beamTex.colorSpace = THREE.SRGBColorSpace;
  beamTex.magFilter = THREE.LinearFilter;
  beamTex.minFilter = THREE.LinearFilter;
  beamTex.generateMipmaps = false;
  beamTex.needsUpdate = true;

  const sunbeam = new THREE.MeshBasicMaterial({
    name: 'camp_sunset_sunbeam',
    map: beamTex,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
    fog: false,
  });

  // Shared Blender-rendered flame & glow maps (page-lifetime cache; do not dispose here)
  const flameMaps = getSharedFlameMaps();

  const flameCore = new THREE.MeshBasicMaterial({
    name: 'camp_flame_core',
    map: flameMaps.tongue,
    color: 0xfffef4,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    name: 'camp_flame_outer',
    map: flameMaps.glow,
    color: 0xffb648,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Baked wind-sheared golden desert sand-drift plume texture (pipeline/camp/bake_desert_haze.py)
  const fallbackHaze = new THREE.DataTexture(new Uint8Array([232, 184, 118, 0]), 1, 1, THREE.RGBAFormat);
  fallbackHaze.colorSpace = THREE.SRGBColorSpace;
  fallbackHaze.needsUpdate = true;

  const desertHaze = new THREE.MeshBasicMaterial({
    name: 'camp_desert_haze',
    map: fallbackHaze,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  let loadedHazeTex: THREE.Texture | null = null;
  let disposedHaze = false;
  const hazeUrl =
    tier === 'rough' || isPlayOnlyBuild()
      ? '/assets/camp/camp_desert_haze_playable.webp'
      : '/assets/camp/camp_desert_haze.png';

  const desertHazeReady: Promise<boolean> = canLoadBrowserTexture
    ? new Promise<boolean>((resolve) => {
        const loader = new THREE.TextureLoader();
        loader.load(
          hazeUrl,
          (tex) => {
            if (disposedHaze) {
              tex.dispose();
              resolve(false);
              return;
            }
            tex.flipY = false;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.ClampToEdgeWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.magFilter = THREE.LinearFilter;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.needsUpdate = true;
            loadedHazeTex = tex;
            desertHaze.map = tex;
            desertHaze.needsUpdate = true;
            resolve(true);
          },
          undefined,
          () => {
            resolve(false);
          },
        );
      })
    : Promise.resolve(false);

  const dustMotes = new THREE.MeshBasicMaterial({
    name: 'camp_dust_motes',
    color: 0xf6dca8,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  const all: THREE.Material[] = [
    groundShadow,
    sunsetSky,
    sunbeam,
    flameCore,
    flameOuter,
    desertHaze,
    dustMotes,
  ];

  return {
    groundShadow,
    sunsetSky,
    sunsetSkyReady,
    sunbeam,
    flameCore,
    flameOuter,
    desertHaze,
    desertHazeReady,
    dustMotes,
    dispose: () => {
      disposedSky = true;
      disposedHaze = true;
      fallbackSky.dispose();
      loadedSkyTex?.dispose();
      fallbackHaze.dispose();
      loadedHazeTex?.dispose();
      beamTex.dispose();
      for (const m of all) m.dispose();
    },
  };
}
