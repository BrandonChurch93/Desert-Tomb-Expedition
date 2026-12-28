// Shared PBR material palette for Area 1 (The dig camp) matching kit/04-LOOK.md and config/look.json.
// All textures come from createCampTextureAtlas (procedural, deterministic, zero external URLs).

import * as THREE from 'three';
import { isPlayOnlyBuild } from '../../core/playableWebp';
import { attachSessionBlendOverlay } from '../../core/sessionBlendOverlay';
import { getSharedFlameMaps } from '../../hands/flameMaps';
import { readCampMadeFile } from './madeFiles';
import type { CampTier } from './spec';
import type { CampTextureAtlas } from './textures';

export interface CampMaterials {
  readonly groundShadow: THREE.MeshBasicMaterial;
  readonly sunsetSky: THREE.MeshBasicMaterial;
  readonly sunsetSkyReady: Promise<boolean>;
  readonly sunbeam: THREE.MeshBasicMaterial;
  readonly sunbeamReady: Promise<boolean>;
  readonly flameCore: THREE.MeshBasicMaterial;
  readonly flameOuter: THREE.MeshBasicMaterial;
  readonly desertHaze: THREE.MeshBasicMaterial;
  readonly desertHazeReady: Promise<boolean>;
  readonly dustMotes: THREE.MeshBasicMaterial;
  readonly dustMotesReady: Promise<boolean>;
  readonly dispose: () => void;
}

export function createCampMaterials(
  atlas: CampTextureAtlas,
  tier: CampTier = 'rough',
): CampMaterials {
  const groundShadow = new THREE.MeshBasicMaterial({
    name: 'camp_ground_shadow',
    map: atlas.groundShadowMap,
    vertexColors: true,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.ZeroFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    toneMapped: false,
    fog: false,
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
    ? readCampMadeFile(() => new Promise<boolean>((resolve, reject) => {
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
          (err) => {
            reject(err);
          },
        );
      }), () => !disposedSky).then((ok) => ok === true, () => false)
    : Promise.resolve(false);

  // Baked sunset bloom (u in [0..0.48]) + feathered crepuscular shafts (u in [0.52..1.0]) texture
  // (pipeline/camp/bake_sunset_sunbeam.py -> /assets/camp/camp_sunset_sunbeam.webp)
  const fallbackBeam = new THREE.DataTexture(new Uint8Array([255, 200, 115, 0]), 1, 1, THREE.RGBAFormat);
  fallbackBeam.colorSpace = THREE.SRGBColorSpace;
  fallbackBeam.needsUpdate = true;

  const sunbeam = new THREE.MeshBasicMaterial({
    name: 'camp_sunset_sunbeam',
    map: fallbackBeam,
    color: 0xffc970,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
    fog: false,
  });
  attachSessionBlendOverlay(sunbeam, { referenceBackground: [0.115, 0.044, 0.013] });

  let loadedBeamTex: THREE.Texture | null = null;
  let disposedBeam = false;

  const sunbeamReady: Promise<boolean> = canLoadBrowserTexture
    ? readCampMadeFile(() => new Promise<boolean>((resolve, reject) => {
        const loader = new THREE.TextureLoader();
        loader.load(
          '/assets/camp/camp_sunset_sunbeam.webp',
          (tex) => {
            if (disposedBeam) {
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
            loadedBeamTex = tex;
            sunbeam.map = tex;
            sunbeam.needsUpdate = true;
            resolve(true);
          },
          undefined,
          (err) => {
            reject(err);
          },
        );
      }), () => !disposedBeam).then((ok) => ok === true, () => false)
    : Promise.resolve(false);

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
    color: 0xffc168,
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  attachSessionBlendOverlay(desertHaze, { referenceBackground: [0.495, 0.23, 0.06] });

  let loadedHazeTex: THREE.Texture | null = null;
  let disposedHaze = false;
  const hazeUrl =
    tier === 'rough' || isPlayOnlyBuild()
      ? '/assets/camp/camp_desert_haze_playable.webp'
      : '/assets/camp/camp_desert_haze.png';

  const desertHazeReady: Promise<boolean> = canLoadBrowserTexture
    ? readCampMadeFile(() => new Promise<boolean>((resolve, reject) => {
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
          (err) => {
            reject(err);
          },
        );
      }), () => !disposedHaze).then((ok) => ok === true, () => false)
    : Promise.resolve(false);

  // Baked sunlit golden dust-grain shimmer texture (pipeline/camp/bake_dust_motes.py -> /assets/camp/camp_dust_mote.webp)
  const fallbackMote = new THREE.DataTexture(new Uint8Array([246, 220, 168, 255]), 1, 1, THREE.RGBAFormat);
  fallbackMote.colorSpace = THREE.SRGBColorSpace;
  fallbackMote.needsUpdate = true;

  const dustMotes = new THREE.MeshBasicMaterial({
    name: 'camp_dust_motes',
    map: fallbackMote,
    color: 0xffd17a,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });

  let loadedMoteTex: THREE.Texture | null = null;
  let disposedMote = false;
  const dustMotesReady: Promise<boolean> = canLoadBrowserTexture
    ? readCampMadeFile(() => new Promise<boolean>((resolve, reject) => {
        const loader = new THREE.TextureLoader();
        loader.load(
          '/assets/camp/camp_dust_mote.webp',
          (tex) => {
            if (disposedMote) {
              tex.dispose();
              resolve(false);
              return;
            }
            tex.flipY = false;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.magFilter = THREE.LinearFilter;
            tex.minFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            tex.needsUpdate = true;
            loadedMoteTex = tex;
            dustMotes.map = tex;
            dustMotes.needsUpdate = true;
            resolve(true);
          },
          undefined,
          (err) => {
            reject(err);
          },
        );
      }), () => !disposedMote).then((ok) => ok === true, () => false)
    : Promise.resolve(false);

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
    sunbeamReady,
    flameCore,
    flameOuter,
    desertHaze,
    desertHazeReady,
    dustMotes,
    dustMotesReady,
    dispose: () => {
      disposedSky = true;
      disposedBeam = true;
      disposedHaze = true;
      disposedMote = true;
      fallbackSky.dispose();
      loadedSkyTex?.dispose();
      fallbackBeam.dispose();
      loadedBeamTex?.dispose();
      fallbackHaze.dispose();
      loadedHazeTex?.dispose();
      fallbackMote.dispose();
      loadedMoteTex?.dispose();
      for (const m of all) m.dispose();
    },
  };
}
