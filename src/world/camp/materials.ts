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
  readonly sunbeam: THREE.MeshBasicMaterial;
  readonly sunbeamReady: Promise<boolean>;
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

  // Procedural golden-dusk sky backdrop with thin high cirrus cloud wisps (DataTexture flipY=false: v=0 bottom, v=1 top)
  const skyW = 256;
  const skyH = 128;
  const skyRgba = new Uint8Array(skyW * skyH * 4);
  const hash2 = (ix: number, iy: number): number => {
    const h = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  };
  const vnoise2 = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbmSky = (x: number, y: number): number =>
    vnoise2(x, y) * 0.54 + vnoise2(x * 2.07 + 13.4, y * 2.03 + 7.1) * 0.30 + vnoise2(x * 4.31 + 5.2, y * 4.19 + 19.8) * 0.16;

  for (let y = 0; y < skyH; y++) {
    const v = y / (skyH - 1); // 0 = bottom (-8m), 1 = top (+44m); canyon gap & cliff crest see v ~ 0.25..0.68
    for (let x = 0; x < skyW; x++) {
      const u = x / (skyW - 1);
      // Natural 4-stop desert dusk gradient (no magenta cast):
      // horizon apricot-gold -> low peach-coral -> mid dusty rose-taupe -> upper twilight slate-blue
      const smoothstep = (e0: number, e1: number, t: number): number => {
        const c = Math.max(0, Math.min(1, (t - e0) / (e1 - e0)));
        return c * c * (3 - 2 * c);
      };
      const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

      const tLow = smoothstep(0.24, 0.38, v);
      const tMid = smoothstep(0.36, 0.52, v);
      const tHigh = smoothstep(0.50, 0.74, v);

      let r = lerp(240, 218, tLow);
      let g = lerp(182, 156, tLow);
      let b = lerp(128, 128, tLow);

      r = lerp(r, 156, tMid);
      g = lerp(g, 132, tMid);
      b = lerp(b, 148, tMid);

      r = lerp(r, 108, tHigh);
      g = lerp(g, 114, tHigh);
      b = lerp(b, 148, tHigh);

      // Warm golden sunset bloom centered low in the upper-right notch (keeps upper sky gradient & wisps unclipped)
      const dx = (u - 0.61) * 1.95;
      const dy = (v - 0.29) * 2.15;
      const d = Math.hypot(dx, dy);
      const sunCore = Math.exp(-d * d * 15.0);
      const sunHalo = Math.exp(-d * 2.65) * 0.64;
      r += sunHalo * 52 + sunCore * 70;
      g += sunHalo * 44 + sunCore * 82;
      b += sunHalo * 22 + sunCore * 76;

      // Thin high-altitude cirrus cloud wisps sweeping above the cliff crest & canyon gap (v ~ 0.33..0.86)
      const cloudBand = smoothstep(0.30, 0.36, v) * (1 - smoothstep(0.82, 0.94, v));
      if (cloudBand > 0.001) {
        // Gently tilted wind-sheared cirrus coordinates stretched ~7:1 horizontally
        const tiltV = v + (u - 0.55) * 0.095;
        const warp = (vnoise2(u * 4.5 + 2.1, v * 10.0 + 1.3) - 0.5) * 0.030;
        const tv = tiltV + warp;

        // Four delicate high cirrus ribbons at staggered elevations above the cliff crest & canyon gap
        const band1 = Math.exp(-Math.pow((tv - 0.395) / 0.018, 2));
        const band2 = Math.exp(-Math.pow((tv - 0.465) / 0.021, 2));
        const band3 = Math.exp(-Math.pow((tv - 0.555) / 0.024, 2));
        const band4 = Math.exp(-Math.pow((tv - 0.675) / 0.028, 2));
        const band5 = Math.exp(-Math.pow((tv - 0.775) / 0.026, 2));
        const ribbon = Math.min(1, band1 * 0.92 + band2 * 1.0 + band3 * 0.90 + band4 * 0.95 + band5 * 0.85);

        // Organic wispy breakup + fine wind-streaked filaments along each ribbon
        const fbmA = fbmSky(u * 6.8 + tv * 3.2, tv * 34.0 + 4.1);
        const fbmB = fbmSky(u * 13.5 - tv * 2.4 + 9.2, tv * 56.0 + 1.7);
        const breakup = smoothstep(0.32, 0.64, fbmA * 0.68 + fbmB * 0.32);
        const filament = smoothstep(0.42, 0.76, 1.0 - Math.abs(fbmB - 0.52) * 3.8);
        const wispDensity = cloudBand * ribbon * (breakup * 0.82 + breakup * filament * 0.40) * (1 - sunCore * 0.85);

        if (wispDensity > 0.004) {
          // Sunlit golden-peach undersides & warm apricot-rose wisps contrasting softly against dusk slate-blue
          const sunLit = Math.exp(-d * 1.65);
          const underGlow = smoothstep(0.76, 0.36, v);
          const wr = 234 + sunLit * 21 + underGlow * 12;
          const wg = 176 + sunLit * 38 + underGlow * 14;
          const wb = 152 + sunLit * 26 - underGlow * 10;
          const alpha = Math.min(0.78, wispDensity * 0.82);
          r = r * (1 - alpha) + wr * alpha;
          g = g * (1 - alpha) + wg * alpha;
          b = b * (1 - alpha) + wb * alpha;
        }
      }

      // Soft far-horizon layered mesa silhouettes in cool dusty rose-lavender mist (visible through canyon gap)
      const farRidgeH =
        0.275 +
        0.032 * Math.sin(u * Math.PI * 3.4 + 0.7) +
        0.016 * Math.sin(u * Math.PI * 8.2 - 0.4) +
        0.008 * Math.cos(u * Math.PI * 15.0);
      const ridgeMask = Math.max(0, Math.min(1, (farRidgeH - v) / 0.022)) * (1 - sunCore * 0.92) * (1 - sunHalo * 0.45);
      if (ridgeMask > 0.001) {
        const ridgeWeight = ridgeMask * 0.28;
        r = r * (1 - ridgeWeight) + 162 * ridgeWeight;
        g = g * (1 - ridgeWeight) + 126 * ridgeWeight;
        b = b * (1 - ridgeWeight) + 118 * ridgeWeight;
      }

      // Feather horizontal and top edges smoothly over wide margins so the sunset sky arc dissolves seamlessly into the sky without a visible curved rim or side cutoff
      const edgeU = Math.max(0, Math.min(1, Math.min(u / 0.28, (1 - u) / 0.28)));
      const edgeUSmooth = Math.pow(edgeU * edgeU * (3 - 2 * edgeU), 1.25);
      const edgeTop = Math.max(0, Math.min(1, (0.98 - v) / 0.34));
      const edgeTopSmooth = Math.pow(edgeTop * edgeTop * (3 - 2 * edgeTop), 1.35);
      const skyAlpha = edgeUSmooth * edgeTopSmooth;

      const idx = (y * skyW + x) * 4;
      skyRgba[idx] = Math.max(0, Math.min(255, Math.round(r)));
      skyRgba[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      skyRgba[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      skyRgba[idx + 3] = Math.round(skyAlpha * 255);
    }
  }
  const skyTex = new THREE.DataTexture(skyRgba, skyW, skyH, THREE.RGBAFormat);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skyTex.magFilter = THREE.LinearFilter;
  skyTex.minFilter = THREE.LinearFilter;
  skyTex.generateMipmaps = false;
  skyTex.needsUpdate = true;

  const sunsetSky = new THREE.MeshBasicMaterial({
    name: 'camp_sunset_sky',
    map: skyTex,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });

  // Baked sunset bloom (u in [0..0.48]) + feathered crepuscular shafts (u in [0.52..1.0]) texture
  // (pipeline/camp/bake_sunset_sunbeam.py -> /assets/camp/camp_sunset_sunbeam.webp)
  const fallbackBeam = new THREE.DataTexture(new Uint8Array([255, 200, 115, 0]), 1, 1, THREE.RGBAFormat);
  fallbackBeam.colorSpace = THREE.SRGBColorSpace;
  fallbackBeam.needsUpdate = true;

  const sunbeam = new THREE.MeshBasicMaterial({
    name: 'camp_sunset_sunbeam',
    map: fallbackBeam,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
    fog: false,
  });

  let loadedBeamTex: THREE.Texture | null = null;
  let disposedBeam = false;
  const canLoadBrowserTexture =
    typeof window !== 'undefined' && typeof document !== 'undefined';

  const sunbeamReady: Promise<boolean> = canLoadBrowserTexture
    ? new Promise<boolean>((resolve) => {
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
          () => {
            resolve(false);
          },
        );
      })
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
    sunbeam,
    sunbeamReady,
    flameCore,
    flameOuter,
    desertHaze,
    desertHazeReady,
    dustMotes,
    dispose: () => {
      disposedBeam = true;
      disposedHaze = true;
      fallbackBeam.dispose();
      loadedBeamTex?.dispose();
      fallbackHaze.dispose();
      loadedHazeTex?.dispose();
      skyTex.dispose();
      for (const m of all) m.dispose();
    },
  };
}
