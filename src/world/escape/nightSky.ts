/**
 * Escape exterior night atmosphere (SR4 13b / 13a night exterior).
 *
 * When the player emerges from the collapsing tomb into the exterior canyon
 * (escape progress >= ESCAPE_NIGHT_THRESHOLD while escape is active), switches
 * the scene from afternoon daylight to a deep desert night:
 * - Banding-free analytic midnight sky dome + diagonal Milky Way band
 *   (`escape_night_sky_dome`, single cheap analytic pass with 8-bit dither,
 *   zero per-pixel noise loops) mounted directly on the ancestor `THREE.Scene`.
 * - Crisp `THREE.Points` pinpoint starfield (`escape_night_stars`, 3,800
 *   seeded stars with Milky Way concentration and low-elevation density so
 *   13b's 23 deg telephoto sky strip is rich and razor-sharp).
 * - Cool indigo night fog (`0x0b1526`) replacing flat beige daylight fog.
 * - Afternoon `camp_sunset_sun` turned off (`0`) and `camp_open_sky` shifted
 *   to cool starlight blue so silver-blue moonlight + the warm amber camp oil
 *   lamp pool provide strong warm-vs-cool contrast.
 *
 * Restores every touched scene/fog/light property cleanly whenever escape is
 * inactive or `progress < ESCAPE_NIGHT_THRESHOLD` so earlier daylight scenes
 * stay byte-identical.
 */

import * as THREE from 'three';
import { loadSection, sectionLoadRetry } from '../../core/sectionLoadRetry';
import {
  createExteriorNightFraming,
  type ExteriorNightFramingBundle,
} from './exteriorNightFraming';

export const ESCAPE_NIGHT_SKY_DOME_URL = '/assets/escape/night_sky_dome.png';

/**
 * Loads the Blender 4.5.17 LTS Cycles equirectangular night-sky dome PNG in the browser.
 * Returns null cleanly in headless Node tests (zero DOM/fetch dependency).
 */
export function loadEscapeNightSkyDomeTexture(): Promise<THREE.Texture | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const loadOnce = (): Promise<THREE.Texture> =>
    new Promise<THREE.Texture>((resolve, reject) => {
      new THREE.TextureLoader().load(
        ESCAPE_NIGHT_SKY_DOME_URL,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          tex.needsUpdate = true;
          resolve(tex);
        },
        undefined,
        (err) => reject(err ?? new Error(`failed to load ${ESCAPE_NIGHT_SKY_DOME_URL}`)),
      );
    });
  return sectionLoadRetry()
    ? loadSection('escape', loadOnce)
    : loadOnce().catch(() => null);
}

export const ESCAPE_NIGHT_BLEND_START = 0.58;
export const ESCAPE_NIGHT_BLEND_END = 0.90;
/** Legacy threshold export kept for callers/tests; midpoint of the smooth crossfade. */
export const ESCAPE_NIGHT_THRESHOLD = 0.85;
/** Spatial underground envelope (m): complete the exterior day-to-night crossfade in the Key Room / Bridge
 *  (z = -70..-56 m) before the far tomb doorway becomes visible from the Hall of Pillars and Entry Ramp,
 *  eliminating the daytime sky rectangle over the far tomb doorway as well as any mid-canyon snap. */
export const ESCAPE_NIGHT_Z_START = -70.0;
export const ESCAPE_NIGHT_Z_END = -56.0;

/**
 * Smoothstep night-transition factor in [0, 1] across `progress` in
 * `[ESCAPE_NIGHT_BLEND_START, ESCAPE_NIGHT_BLEND_END]`, and across `eyeZ` in
 * `[ESCAPE_NIGHT_Z_START, ESCAPE_NIGHT_Z_END]` when `eyeZ` is supplied (completes the
 * day-to-night transition underground before the player reaches the tomb doorway, keeping
 * `escape.s12` [z=-105.4, 0.0], `escape.s13a` [z=16.98, 1.0], and `escape.s13b` [z=23.64, 1.0] unchanged).
 */
export function computeEscapeNightBlend(
  active: boolean,
  progress: number,
  eyeZ?: number | null,
): number {
  if (!active) return 0;
  let progressBlend = 0;
  if (progress > ESCAPE_NIGHT_BLEND_START) {
    if (progress >= ESCAPE_NIGHT_BLEND_END) {
      progressBlend = 1;
    } else {
      const u = (progress - ESCAPE_NIGHT_BLEND_START) / (ESCAPE_NIGHT_BLEND_END - ESCAPE_NIGHT_BLEND_START);
      progressBlend = u * u * (3 - 2 * u);
    }
  }
  if (eyeZ === null || eyeZ === undefined || !Number.isFinite(eyeZ)) {
    return progressBlend;
  }
  if (eyeZ <= ESCAPE_NIGHT_Z_START) return 0;
  if (eyeZ >= ESCAPE_NIGHT_Z_END) return 1;
  const uz = (eyeZ - ESCAPE_NIGHT_Z_START) / (ESCAPE_NIGHT_Z_END - ESCAPE_NIGHT_Z_START);
  const zBlend = uz * uz * (3 - 2 * uz);
  return Math.max(progressBlend, zBlend);
}

export const ESCAPE_NIGHT_SPEC = {
  fogColorHex: 0x091120,
  fogNear: 58,
  fogFar: 196,
  fogExpDensity: 0.0082,
  // Deep nocturnal indigo fill for S13a so the high-left moonlit key carves crisp
  // light-and-shadow contrast instead of flat grey-blue (Order 495ff).
  hemiSkyHex: 0x32476b,
  hemiGroundHex: 0x0c121e,
  hemiIntensity: 0.18,
  // Preserved open-desert starlight fill for Dig Camp at night (S13b, eyeZ >= 19 m).
  s13bHemiSkyHex: 0x88ace0,
  s13bHemiGroundHex: 0x5c6d88,
  s13bHemiIntensity: 1.38,
  // Crisp raking high-upper-left moonlit key matching SR4 13a Front Falls Take 2
  // without blowing out the upper cliff rock above the cornice into chalky white.
  moonColorHex: 0xdde8f8,
  moonIntensity: 3.05,
  moonPosition: [-24.0, 24.0, 13.0] as readonly [number, number, number],
  moonTarget: [0.0, 3.0, 2.5] as readonly [number, number, number],
  // Grazing high-viewer-left moon angle for s13b (progress >= 0.93..1.00)
  // so canyon ridges, camp sand, and the camera-facing tent gable catch crisp silver-blue
  // moonlight without backlighting the tent into dark charcoal.
  s13bMoonColorHex: 0xcce0ff,
  s13bMoonIntensity: 2.65,
  s13bMoonPosition: [-34.0, 26.0, 14.0] as readonly [number, number, number],
  s13bMoonTarget: [14.0, 0.0, 48.0] as readonly [number, number, number],
  // Restrained low-intensity distance-attenuated moon accent placed below cornice height
  // so the upper cliff never washes chalky-bright while directional shadows stay crisp.
  facadeSpotColorHex: 0xd4e2f6,
  facadeSpotIntensity: 3.8,
  facadeSpotPosition: [-14.0, 6.0, 14.0] as readonly [number, number, number],
  facadeSpotTarget: [0.5, 2.2, 1.5] as readonly [number, number, number],
  campLampColorHex: 0xffb456,
  campLampIntensity: 25.0,
  campLampDistance: 44.0,
  campLampDecay: 0.72,
  // Soft warm-moonlit bounce on existing camp_tent_ridge_rim_light during S13b night
  // so the front-facing canvas tent catches lantern bounce + silver moonlight instead of dark charcoal.
  tentRimColorHex: 0xf0cfa0,
  tentRimIntensity: 10.5,
  tentRimDistance: 12.0,
  tentRimDecay: 1.25,
} as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Creates a banding-free analytic midnight sky + soft diagonal Milky Way dome.
 * Uses only cheap dot products + exponentials (no noise loops) and draws with
 * `depthTest: true, depthWrite: false, renderOrder: 890` so pixels occluded by
 * terrain/mesas are rejected by depth test.
 */
/**
 * Creates a banding-free pre-baked midnight sky + structured diagonal Milky Way dome.
 * Evaluates the midnight sky, multi-octave galactic star clouds, branching dark cosmic
 * dust rifts, and dense faint background star-dust once into a 1024x256 DataTexture
 * (works in Node & browser) on a MeshBasicMaterial (`toneMapped: false`,
 * `depthTest: true`, `depthWrite: false`, `renderOrder: 890`), giving sharp
 * telephoto detail in s13b while staying L2-cache-friendly with zero extra draw calls.
 */
export function createNightSkyDome(existingTexture?: THREE.Texture | null): THREE.Mesh {
  const thetaMax = Math.PI * 0.56;
  const geo = new THREE.SphereGeometry(190, 20, 10, 0, Math.PI * 2, 0, thetaMax);

  let tex: THREE.Texture;
  if (existingTexture) {
    tex = existingTexture;
  } else {
  const W = 2048;
  const H = 512;
  const data = new Uint8Array(W * H * 4);
  const mwNx = 0.6777965, mwNy = -0.6458061, mwNz = -0.3518944;
  const mwAx = -0.5255025, mwAy = -0.7607274, mwAz = 0.3843675;
  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
  const hash2 = (ix: number, iy: number): number => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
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
  const fbm2 = (x: number, y: number): number =>
    0.54 * vnoise2(x, y) +
    0.30 * vnoise2(x * 2.07 + 13.4, y * 2.03 - 7.1) +
    0.16 * vnoise2(x * 4.19 - 5.2, y * 4.11 + 19.3);
  const toSrgbByte = (lin: number): number => {
    const c = Math.max(0, Math.min(1, lin));
    const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.max(0, Math.min(255, Math.round(s * 255)));
  };

  for (let iy = 0; iy < H; iy++) {
    const uvY = (iy + 0.5) / H;
    const v = 1 - uvY;
    const theta = v * thetaMax;
    const sinT = Math.sin(theta);
    const dy = Math.cos(theta);
    const h = Math.max(0, Math.min(1, dy));
    const sMid = smoothstep(0.0, 0.22, h);
    const sZen = smoothstep(0.18, 0.76, h);
    // Crisp deep midnight-navy sky gradient matching SR4 13b Last View Take 3
    const baseR = lerp(lerp(0.015, 0.0045, sMid), 0.0022, sZen);
    const baseG = lerp(lerp(0.032, 0.0115, sMid), 0.0058, sZen);
    const baseB = lerp(lerp(0.078, 0.0340, sMid), 0.0190, sZen);
    const sBandH = smoothstep(0.015, 0.11, h);
    const sHaloH = smoothstep(0.01, 0.09, h);
    const sDustH = smoothstep(0.025, 0.13, h);

    for (let ix = 0; ix < W; ix++) {
      const phi = ((ix + 0.5) / W) * Math.PI * 2;
      const dx = -Math.cos(phi) * sinT;
      const dz = Math.sin(phi) * sinT;

      let r = baseR;
      let g = baseG;
      let b = baseB;

      const signedDist = dx * mwNx + dy * mwNy + dz * mwNz;
      const distBand = Math.abs(signedDist);
      const db2 = distBand * distBand;

      // Restrained blue-indigo outer galactic halo (crisp starry sky, not hazy fog)
      const halo = Math.exp(-db2 * 34.0) * sHaloH;
      r += 0.08 * halo * 0.09;
      g += 0.15 * halo * 0.09;
      b += 0.36 * halo * 0.09;

      // Structured Milky Way star clouds & fine filamentous knots (only compute fbm near band)
      let dustKeep = 1.0;
      let bandStrength = 0.0;
      if (distBand < 0.28 && sBandH > 0.001) {
        const along = dx * mwAx + dy * mwAy + dz * mwAz;
        const nWarp = fbm2(along * 9.5 + 3.1, signedDist * 11.5 - 1.7) - 0.5;
        const warpedDist = signedDist + nWarp * 0.042;
        const wdb2 = warpedDist * warpedDist;
        const band = Math.exp(-wdb2 * 220.0) * sBandH;

        const cloudMacro = fbm2(along * 14.5 + nWarp * 2.6, warpedDist * 26.0 + 4.3);
        const cloudDetail = fbm2(along * 38.0 - 5.1, warpedDist * 54.0 + nWarp * 3.4);
        const cloudFine = fbm2(along * 76.0 + 11.7, warpedDist * 96.0 - 8.3);
        const knots = smoothstep(0.50, 0.88, cloudMacro * 0.38 + cloudDetail * 0.36 + cloudFine * 0.26);
        const aShift = along + 0.07;
        const core = Math.exp(-aShift * aShift * 28.0);

        // Luminous silver-blue outer star clouds + warm ivory-gold galactic core (never muddy orange)
        const blueCloud = band * (0.20 + 1.10 * knots) * 0.34;
        const warmCore = band * core * (0.18 + 1.25 * knots) * 0.42;
        const mwR = 0.19 * blueCloud + 0.68 * warmCore;
        const mwG = 0.31 * blueCloud + 0.54 * warmCore;
        const mwB = 0.64 * blueCloud + 0.45 * warmCore;

        // Translucent dark cosmic dust rifts carving ONLY through the Milky Way glow (never blacker than midnight sky)
        const riftNoise = fbm2(along * 20.0 + 9.2, signedDist * 30.0 - 4.4) - 0.5;
        const dOff = signedDist - 0.004 + riftNoise * 0.036;
        const dustMain = Math.exp(-dOff * dOff * 1650.0) * (0.58 + 0.42 * core) * sDustH;
        const dBranch = signedDist + 0.022 - riftNoise * 0.028;
        const dustBranch = Math.exp(-dBranch * dBranch * 2600.0) * (0.48 + 0.40 * cloudDetail) * sDustH;
        const dustMottle = 0.72 + 0.58 * cloudFine;
        dustKeep = Math.max(0.22, 1.0 - (0.72 * dustMain + 0.50 * dustBranch) * dustMottle);
        r += mwR * dustKeep;
        g += mwG * dustKeep;
        b += mwB * dustKeep;
        bandStrength = Math.min(1.0, (blueCloud + warmCore) * 1.65 * dustKeep);
      }

      // Fine resolved galactic stardust grain strictly inside the 2048x512 Milky Way band
      if (bandStrength > 0.18 && h > 0.04) {
        const starHash = hash2(ix * 3 + 17, iy * 5 + 31);
        const starThresh = 0.985 - bandStrength * 0.014;
        if (starHash > starThresh) {
          const starMag = (starHash - starThresh) / (1.0 - starThresh);
          const lum = Math.pow(starMag, 2.4) * 0.11 * bandStrength * dustKeep * smoothstep(0.04, 0.12, h);
          const tint = hash2(ix + 101, iy + 211);
          const sr = tint > 0.78 ? 1.0 : tint < 0.30 ? 0.78 : 0.92;
          const sg = tint > 0.78 ? 0.89 : tint < 0.30 ? 0.89 : 0.96;
          const sb = tint > 0.78 ? 0.74 : 1.0;
          r += sr * lum;
          g += sg * lum;
          b += sb * lum;
        }
      }

      const hVal = Math.sin(ix * 12.9898 + iy * 78.233) * 43758.5453;
      const dither = (hVal - Math.floor(hVal) - 0.5) / 255.0;

      const off = (iy * W + ix) * 4;
      data[off]     = toSrgbByte(r + dither);
      data[off + 1] = toSrgbByte(g + dither);
      data[off + 2] = toSrgbByte(b + dither);
      data[off + 3] = 255;
    }
  }

  const dataTex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  dataTex.colorSpace = THREE.SRGBColorSpace;
  dataTex.wrapS = THREE.RepeatWrapping;
  dataTex.wrapT = THREE.ClampToEdgeWrapping;
  dataTex.minFilter = THREE.LinearFilter;
  dataTex.magFilter = THREE.LinearFilter;
  dataTex.generateMipmaps = false;
  dataTex.needsUpdate = true;
  tex = dataTex;
  }

  const mat = new THREE.MeshBasicMaterial({
    name: 'escape_night_sky_dome_mat',
    map: tex,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'escape_night_sky_dome';
  mesh.position.set(0, 0, 30);
  mesh.frustumCulled = false;
  mesh.renderOrder = 890;
  mesh.userData = {
    unit: 'escape',
    areaId: '9',
    partId: 'escape.night-sky-with-the-band-of-the-galaxy',
    isStandIn: false,
    standin: false,
  };
  return mesh;
}

/**
 * Creates a crisp, low-cost `THREE.Points` starfield on the upper celestial
 * hemisphere (radius 185, centered near the canyon mouth). Includes a dense
 * Milky Way arc and low-elevation stars so both the 23 deg telephoto s13b view
 * and the wide walking view show a rich, sharp desert night sky.
 */
export function createNightStarfieldPoints(seed = 1): THREE.Points {
  const rand = mulberry32((seed ^ 42913013) >>> 0);
  const starCount = 7200;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const radius = 184;

  const mwNormal = new THREE.Vector3(0.678, -0.646, -0.352).normalize();
  const dir = new THREE.Vector3();

  let idx = 0;
  while (idx < starCount) {
    const inCanyonExitSector = idx < 1750;
    const inTombFrontSector = idx >= 1750 && idx < 2110;
    const inBand = idx >= 2110 && idx < Math.floor(starCount * 0.78);
    const u = rand();
    const v = rand();
    let theta: number;
    let sinPhi: number;
    if (inCanyonExitSector) {
      // Concentrate crisp pinpoint stars into the canyon-mouth night sky window
      // (s13b & walking exit azimuth ≈ +0.94 rad, low-to-mid elevations; 0 extra draw calls)
      theta = 0.36 + u * 1.16;
      sinPhi = 0.036 + Math.pow(v, 1.30) * 0.44;
    } else if (inTombFrontSector) {
      // Concentrate pinpoint stars directly into the visible Tomb Front sky notch above
      // the carved brow cornice (s13a azimuth ≈ -1.57 rad, elevation ≈ 12..26 deg; Order 495gf).
      theta = -1.76 + u * 0.38;
      sinPhi = 0.21 + Math.pow(v, 1.15) * 0.23;
    } else {
      theta = u * Math.PI * 2;
      // Bias toward lower-to-mid elevations (2..45 deg) where horizon cameras look.
      sinPhi = 0.032 + Math.pow(v, 1.55) * 0.968;
    }
    const cosPhi = Math.sqrt(Math.max(0, 1 - sinPhi * sinPhi));
    dir.set(Math.cos(theta) * cosPhi, sinPhi, Math.sin(theta) * cosPhi);

    if (inBand) {
      const bandDist = Math.abs(dir.dot(mwNormal));
      if (bandDist > 0.13) continue;
    }

    positions[idx * 3] = dir.x * radius;
    positions[idx * 3 + 1] = dir.y * radius;
    positions[idx * 3 + 2] = 30 + dir.z * radius;

    const mag = rand();
    const size =
      inCanyonExitSector
        ? mag > 0.945
          ? 3.15 + rand() * 1.15
          : mag > 0.76
            ? 1.95 + rand() * 0.70
            : 1.00 + rand() * 0.62
        : inTombFrontSector
          ? mag > 0.965
            ? 2.7 + rand() * 0.85
            : mag > 0.80
              ? 1.75 + rand() * 0.60
              : 0.92 + rand() * 0.58
          : mag > 0.968
            ? 3.3 + rand() * 1.2
            : mag > 0.82
              ? 2.0 + rand() * 0.80
              : 1.05 + rand() * 0.68;
    sizes[idx] = size;

    const brightness = (
      inCanyonExitSector
        ? mag > 0.945 ? 1.0 : mag > 0.76 ? 0.92 : 0.48 + rand() * 0.42
        : mag > 0.965 ? 1.0 : mag > 0.80 ? 0.88 : 0.42 + rand() * 0.38
    ) * THREE.MathUtils.smoothstep(dir.y, 0.022, 0.10);
    const tint = rand();
    let r = 0.93;
    let g = 0.96;
    let b = 1.0;
    if (tint < 0.28) {
      r = 0.75; g = 0.88; b = 1.0; // cool blue-white
    } else if (tint > 0.82) {
      r = 1.0; g = 0.90; b = 0.75; // warm gold-white
    }
    colors[idx * 3] = r * brightness;
    colors[idx * 3 + 1] = g * brightness;
    colors[idx * 3 + 2] = b * brightness;
    idx++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d2 = dot(p, p);
        if (d2 > 0.25) discard;
        float t = 1.0 - 4.0 * d2;
        float t2 = t * t;
        float core = t2 * t2 * t2;
        float halo = t2 * 0.22;
        gl_FragColor = vec4(vColor * (core + halo), 1.0);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  mat.name = 'escape_night_stars_mat';
  points.name = 'escape_night_stars';
  points.frustumCulled = false;
  points.renderOrder = 900;
  points.userData = {
    unit: 'escape',
    areaId: '9',
    partId: 'escape.night-sky-with-the-band-of-the-galaxy',
    isStandIn: false,
    standin: false,
  };
  return points;
}

interface SavedMaterialColor {
  mat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  color: THREE.Color;
}

interface SavedBasicMaterialColor {
  mat: THREE.MeshBasicMaterial;
  color: THREE.Color;
  nightBlendUniform: { value: number };
}

interface SavedUnlitSandMaterial {
  mat: THREE.MeshBasicMaterial | THREE.MeshLambertMaterial | THREE.MeshStandardMaterial;
  nightBlendUniform: { value: number };
}

/**
 * Order 495ea (b): two small helpers for the night rock grade (a hash and a smooth 2D noise built on it).
 * They go into the fragment stage of the unlit rock material once, beside the uniform.
 */
export const ESCAPE_ROCK_NIGHT_HELPERS_GLSL = `float escRockHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float escRockNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(escRockHash(i), escRockHash(i + vec2(1.0, 0.0)), u.x),
    mix(escRockHash(i + vec2(0.0, 1.0)), escRockHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`;

/**
 * Order 495ea (b): what the moon adds to the unlit slot-canyon walls at night, in linear light.
 *
 *  - beds: level layers of rock, each with its own tone, a dark seam at its foot and a lit lip above the seam;
 *    the layers rise and fall a little along the wall, thin sheets run inside each layer, and faint upright
 *    joints break a layer into blocks;
 *  - grain: a fine mottling (per picture point) and a broad one (per wall point), so a bed is not one flat tone;
 *  - moon face: faces turned to the moon (the same way the night light `camp_sunset_sun` shines);
 *  - rim: faces seen edge-on, so ribs and the lip of the gap carry a cool line;
 *  - height: the upper wall takes more than the foot, which stays in the canyon's shadow.
 * The day picture's own detail (`rockLuma`) scales all of it, so the rock picture still shows through.
 *
 * To keep the frame time where it was, everything that changes slowly over the wall is worked out once per wall
 * point (`ESCAPE_ROCK_NIGHT_VERTEX_GLSL`: the broad mottling, where the beds lie, and how much the moon gives:
 * moon face, rim and height) and handed on; only the fine parts are worked out per picture point
 * (`ESCAPE_ROCK_NIGHT_RELIEF_GLSL`), which only ever adds to `moonLuma`.
 */
export const ESCAPE_ROCK_NIGHT_VERTEX_GLSL = `{
  vec3 escWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vec3 escWnRaw = mat3(modelMatrix) * normal;
  float escWnLen = length(escWnRaw);
  vec3 escWn = escWnLen > 0.0001 ? escWnRaw / escWnLen : vec3(0.0, 1.0, 0.0);
  vec3 escToEye = normalize(cameraPosition - escWp);
  vec2 escUv = vec2(escWp.z + escWp.x * 0.62, escWp.y);
  float escBroad = escRockNoise(escUv * vec2(0.35, 0.90));
  float escBedY = escWp.y * 0.85 + escBroad * 0.65;
  // High-upper-left raking moon direction matching ESCAPE_NIGHT_SPEC.moonPosition -> moonTarget.
  float escMoonDot = dot(escWn, vec3(-0.715, 0.626, 0.313));
  float escMoonFace = max(escMoonDot, 0.0);
  // Half-Lambert moon/sky wrap so shadowed canyon walls separate cleanly around bends (Order 205).
  float escMoonWrap = max(escMoonDot * 0.5 + 0.5, 0.0);
  // Moonlit rim along protruding inner canyon ridges and bend corners.
  float escRim = pow(1.0 - abs(dot(escWn, escToEye)), 2.6);
  float escHeight = smoothstep(-0.8, 9.0, escWp.y);
  // Soft moonlit sand-floor bounce along the lower wall so the floor line reads at eye height.
  float escFloorBounce = 1.0 - smoothstep(-1.4, 2.4, escWp.y);
  float escLift = 0.0032 + 0.0040 * escHeight
    + 0.0055 * escMoonWrap * (0.50 + 0.50 * escHeight)
    + 0.0036 * escFloorBounce
    + 0.0240 * escMoonFace * (0.35 + 0.65 * escHeight)
    + 0.0560 * escRim * (0.45 + 0.55 * escHeight);
  vEscRockUv = escUv;
  vEscRockBed = vec3(escBedY, escBroad, escLift);
}`;

export const ESCAPE_ROCK_NIGHT_RELIEF_GLSL = `  {
    vec2 escUv = vEscRockUv;
    float escBedY = vEscRockBed.x;
    float escBroad = vEscRockBed.y;
    float escGrain = escRockNoise(escUv * vec2(4.60, 13.0) + 17.0);
    // Natural broken rock grain and broad mottling without artificial horizontal stripe bands (Order 495ff).
    float escRock = (0.55 + 0.90 * escGrain) * (0.72 + 0.56 * escBroad) * (0.94 + 0.06 * fract(escBedY));
    float escDetail = clamp(0.45 + rockLuma * 18.0, 0.45, 1.25);
    moonLuma += vEscRockBed.z * escRock * escDetail;
  }`;

/**
 * Installs a reversible night-only shader hook on unlit MeshBasicMaterial exterior
 * canyon rock walls or canyon floor sand (or Camp's custom-shader cliff sandstone)
 * so warm daytime vertex-lit / sunset-atmosphere textures convert cleanly to moonlit
 * blue-grey rock/sand at night without crushing shadowed rock crevices to pure black
 * (0 extra draw calls; byte-identical at blend = 0).
 */
function ensureUnlitNightMoonlight(
  mat: THREE.MeshBasicMaterial | THREE.MeshLambertMaterial | THREE.MeshStandardMaterial,
  mode: 'rock' | 'sand' | 'farSand' | 'campCliff',
): { value: number } {
  const key =
    mode === 'rock'
      ? 'escapeUnlitRockNightBlend'
      : mode === 'farSand'
        ? 'escapeFarSandNightBlend'
        : mode === 'campCliff'
          ? 'escapeCampCliffNightBlend'
          : 'escapeUnlitSandNightBlend';
  const existing = mat.userData[key] as { value: number } | undefined;
  if (existing) return existing;
  // Guard against cross-mode double wrapping on a shared material instance (Ruling 538hq #2):
  // re-wrapping onBeforeCompile would inject `uniform float uEscapeUnlitNightBlend;` twice
  // and cause WebGL shader compilation to fail.
  const existingShared = mat.userData.escapeUnlitNightUniform as { value: number } | undefined;
  if (existingShared) {
    mat.userData[key] = existingShared;
    return existingShared;
  }

  const nightBlendUniform = { value: 0 };
  mat.userData[key] = nightBlendUniform;
  mat.userData.escapeUnlitNightUniform = nightBlendUniform;
  const prevCompile = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  // Order 495ea: the rock grade changed (strata and a moon rim), so its program key moved on (v7); the others keep v4.
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : 'mat'}-escape-unlit-${mode}-night-${mode === 'rock' ? 'v7' : 'v4'}`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uEscapeUnlitNightBlend = nightBlendUniform;
    if (mode === 'campCliff') {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uEscapeUnlitNightBlend;`,
        )
        .replace(
          '#include <tonemapping_fragment>',
          `if (uEscapeUnlitNightBlend > 0.001) {
  float cliffLuma = dot(gl_FragColor.rgb, vec3(0.32, 0.56, 0.12));
  float moonCliffLuma = max(cliffLuma * 0.42 + 0.036, 0.034);
  vec3 moonCliff = moonCliffLuma * vec3(0.62, 0.72, 0.98);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, moonCliff, uEscapeUnlitNightBlend);
}
#include <tonemapping_fragment>`,
        );
      return;
    }
    if (mode === 'farSand') {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying float vEscapeNightWorldZ;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vEscapeNightWorldZ = (modelMatrix * vec4(transformed, 1.0)).z;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uEscapeUnlitNightBlend;
varying float vEscapeNightWorldZ;`,
        )
        .replace(
          '#include <tonemapping_fragment>',
          `if (uEscapeUnlitNightBlend > 0.001) {
  float farSandMask = smoothstep(13.0, 16.5, vEscapeNightWorldZ) * uEscapeUnlitNightBlend;
  if (farSandMask > 0.001) {
    float sandLuma = dot(gl_FragColor.rgb, vec3(0.32, 0.56, 0.12));
    float moonSandLuma = max(sandLuma * 0.34 + 0.044, 0.040);
    vec3 moonSand = moonSandLuma * vec3(0.70, 0.76, 0.90);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, moonSand, farSandMask);
  }
}
#include <tonemapping_fragment>`,
        );
      return;
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
uniform float uEscapeUnlitNightBlend;`,
    );
    if (mode === 'rock') {
      // Order 495ea (b): the walls carried no light of their own at night and read as flat black. Where the beds
      // lie and how much the moon gives are worked out per wall point and handed to the fragment stage, so the
      // night grade can lay bedding and a moon rim on the walls.
      // They are read only inside `uEscapeUnlitNightBlend > 0.001`: the day picture does not change.
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec2 vEscRockUv;
varying vec3 vEscRockBed;
${ESCAPE_ROCK_NIGHT_HELPERS_GLSL}`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
${ESCAPE_ROCK_NIGHT_VERTEX_GLSL}`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec2 vEscRockUv;
varying vec3 vEscRockBed;
${ESCAPE_ROCK_NIGHT_HELPERS_GLSL}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
if (uEscapeUnlitNightBlend > 0.001) {
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb / max(diffuse, vec3(0.02)), uEscapeUnlitNightBlend);
}`,
        )
        .replace(
          '#include <tonemapping_fragment>',
          `if (uEscapeUnlitNightBlend > 0.001) {
  float rockLuma = dot(gl_FragColor.rgb, vec3(0.32, 0.56, 0.12));
  float moonLuma = max(rockLuma * 0.085 + 0.0042, 0.0038);
${ESCAPE_ROCK_NIGHT_RELIEF_GLSL}
  vec3 moonRock = moonLuma * vec3(0.58, 0.72, 1.00);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, moonRock, uEscapeUnlitNightBlend);
}
#include <tonemapping_fragment>`,
        );
    } else {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        `if (uEscapeUnlitNightBlend > 0.001) {
  float sandLuma = dot(gl_FragColor.rgb, vec3(0.32, 0.56, 0.12));
  float moonSandLuma = max(sandLuma * 0.34 + 0.044, 0.040);
  vec3 moonSand = moonSandLuma * vec3(0.70, 0.76, 0.90);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, moonSand, uEscapeUnlitNightBlend);
}
#include <tonemapping_fragment>`,
      );
    }
  };
  mat.needsUpdate = true;
  return nightBlendUniform;
}

/**
 * Desaturates warm daylight-brown lit sand drift shoulders (`front_sand_drifts_lambert`)
 * into the moonlit blue-grey night sand palette while preserving lit luminance and normal
 * relief (Ruling 538hq #3). Byte-identical at blend = 0 (daylight).
 */
function ensureLitSandNightMoonlight(mat: THREE.MeshLambertMaterial): { value: number } {
  const existing = mat.userData.escapeLitSandNightBlend as { value: number } | undefined;
  if (existing) return existing;

  const nightBlendUniform = { value: 0 };
  mat.userData.escapeLitSandNightBlend = nightBlendUniform;
  const prevCompile = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : 'mat'}-escape-lit-sand-night-v2`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uEscapeLitSandNightBlend = nightBlendUniform;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uEscapeLitSandNightBlend;`,
      )
      .replace(
        '#include <tonemapping_fragment>',
        `if (uEscapeLitSandNightBlend > 0.001) {
  float litSandLuma = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  vec3 coolLitSand = litSandLuma * vec3(0.92, 0.96, 1.10);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, coolLitSand, uEscapeLitSandNightBlend);
}
#include <tonemapping_fragment>`,
      );
  };
  mat.needsUpdate = true;
  return nightBlendUniform;
}

interface SavedHorizonMaterial {
  mat: THREE.MeshStandardMaterial;
  color: THREE.Color;
  normalScale: THREE.Vector2;
  roughness: number;
  nightBlendUniform: { value: number };
}

/**
 * Installs a reversible night-only shader hook on distant desert-horizon mesa
 * materials that breaks uniform horizontal texture stripe bands into natural
 * warped sedimentary strata with vertical rain-cut erosion gullies and talus
 * grounding (0 extra draw calls or textures; byte-identical at blend = 0).
 */
function ensureHorizonStrataBreakup(mat: THREE.MeshStandardMaterial): { value: number } {
  const existing = mat.userData.escapeHorizonNightBlend as { value: number } | undefined;
  if (existing) return existing;

  const nightBlendUniform = { value: 0 };
  mat.userData.escapeHorizonNightBlend = nightBlendUniform;
  const prevCompile = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${prevKey ? prevKey() : 'std'}-escape-horizon-strata-v15`;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.uniforms.uEscapeHorizonNightBlend = nightBlendUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uEscapeHorizonNightBlend;
varying vec3 vEhWorldPos;
varying vec4 vEhPackA;
varying vec3 vEhPackB;
varying vec3 vEhFlatViewN;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 ehWp0 = modelMatrix * vec4(transformed, 1.0);
float ehAz = 0.0;
if (uEscapeHorizonNightBlend > 0.001 && ehWp0.z >= 20.0 && ehWp0.y > 20.0) {
  // Subtle organic caprock skyline variation only (Ruling 538cx Item 2):
  // zero mid-flank radial hourglass pinching so desert_horizon.glb keeps its
  // grounded, monotonically tapering talus skirts (0 displacement when blend == 0).
  float rimMask = smoothstep(21.5, 25.5, ehWp0.y);
  float rimWave = sin(ehWp0.x * 0.085 + ehWp0.z * 0.042) * 0.65 + sin(ehWp0.x * 0.19 - ehWp0.z * 0.095) * 0.35;
  float rimStep = rimWave * 0.55 * rimMask * uEscapeHorizonNightBlend;
  vec3 worldDelta = vec3(0.0, rimStep, 0.0);
  transformed += (inverse(modelMatrix) * vec4(worldDelta, 0.0)).xyz;
}
vec4 ehWp = modelMatrix * vec4(transformed, 1.0);
vEhWorldPos = ehWp.xyz;
{
  vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
  float wallMask = 1.0 - smoothstep(0.45, 0.80, wn.y);
  float talusAO = mix(0.76, 1.06, smoothstep(-1.5, 16.0, ehWp.y));
  float capSlope = smoothstep(0.42, 0.84, wn.y);
  vec2 bhD = ehWp.xz - vec2(12.0, 40.0);
  float basinHaze = (1.0 - smoothstep(-1.0, 15.0, ehWp.y)) * smoothstep(676.0, 5184.0, dot(bhD, bhD));
  vEhPackA = vec4(wallMask, talusAO, capSlope, basinHaze);

  float rimHeight = smoothstep(18.0, 24.8, ehWp.y);
  float moonFace = clamp(dot(wn, vec3(-0.7219, 0.4813, -0.5013)), 0.0, 1.0);
  float starlitBase = rimHeight * (capSlope * 0.92 + moonFace * 0.78);
  float overhangMask = wallMask * smoothstep(6.0, 15.0, ehWp.y);
  float azOut = ehWp.z >= 20.0 ? (ehAz != 0.0 ? ehAz : atan(ehWp.z - 52.0, ehWp.x - 18.0)) : 0.0;
  vEhPackB = vec3(azOut, starlitBase, overhangMask);

  float smoothY = mix(0.14, 0.24, smoothstep(0.0, 26.0, ehWp.y));
  float butteNormKeep = 1.0 - 0.85 * smoothstep(18.5, 23.0, ehWp.y) * smoothstep(26.0, 40.0, ehWp.x) * smoothstep(95.0, 115.0, ehWp.z);
  vec3 flatWallN = normalize(vec3(wn.x, mix(wn.y, smoothY, wallMask * 0.92 * butteNormKeep), wn.z));
  float baseUp = 1.0 - smoothstep(-0.5, 8.5, ehWp.y);
  flatWallN = normalize(mix(flatWallN, vec3(0.0, 1.0, 0.0), baseUp * 0.88));
  vEhFlatViewN = normalize((viewMatrix * vec4(flatWallN, 0.0)).xyz);
}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uEscapeHorizonNightBlend;
varying vec3 vEhWorldPos;
varying vec4 vEhPackA;
varying vec3 vEhPackB;
varying vec3 vEhFlatViewN;
float ehCapRimGlow = 0.0;
vec3 ehMesaReliefGlow = vec3(0.0);
vec2 ehReliefSlope = vec2(0.0);
float ehHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float ehNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(ehHash(i), ehHash(i + vec2(1.0, 0.0)), f.x),
    mix(ehHash(i + vec2(0.0, 1.0)), ehHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}`,
      )
      .replace(
        '#include <map_fragment>',
        `if (uEscapeHorizonNightBlend < 0.99) {
#include <map_fragment>
}
ehCapRimGlow = 0.0;
ehMesaReliefGlow = vec3(0.0);
ehReliefSlope = vec2(0.0);
if (uEscapeHorizonNightBlend > 0.001) {
  vec3 wp = vEhWorldPos;
  if (wp.z < 20.0) {
    // Fast silhouette path for far southern ridge behind tomb in s13a (0 noise calls)
    float talusAO = mix(0.65, 1.04, smoothstep(-1.5, 16.0, wp.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.048, 0.049, 0.062) * talusAO, uEscapeHorizonNightBlend);
  } else {
    float wallMask = vEhPackA.x;
    float talusAO = vEhPackA.y;
    float capSlope = vEhPackA.z;
    float basinHaze = vEhPackA.w;
    float ang = vEhPackB.x;
    float starlitBase = vEhPackB.y;
    float overhangMask = vEhPackB.z;

    // Shared dark moonlit desert valley floor tone so distant mesas ground seamlessly
    // into the valley floor without a bright sky-colored gap underneath (Ruling 538cx Item 2).
    vec3 valleyFloorCol = mix(vec3(0.022, 0.027, 0.042), vec3(0.036, 0.046, 0.070), basinHaze * 0.24);

    // Fast path for flat distant desert floor (0 noise calls, 0 trig calls)
    if (wallMask < 0.005 && starlitBase < 0.005 && capSlope < 0.005 && (wp.x <= 26.0 || wp.z <= 95.0)) {
      diffuseColor.rgb = mix(diffuseColor.rgb, valleyFloorCol, uEscapeHorizonNightBlend);
    } else {
      // Vertical cliff buttresses, angular fractured rock blocks, and isotropic sandstone grain
      // (zero horizontally-stretched stripe noise so distant mesas never read as soft/banded)
      float hButtress = wp.x * 0.24 - wp.z * 0.19;
      float hFlute = wp.x * 0.52 + wp.z * 0.44;
      float colNoiseA = ehNoise(vec2(hButtress * 1.15, wp.y * 0.085));
      float colNoiseB = ehNoise(vec2(hFlute * 0.95 + (colNoiseA - 0.5) * 0.65, wp.y * 0.19));
      float ridgeBroad = 1.0 - abs(colNoiseA * 2.0 - 1.0);
      float ridgeFine = 1.0 - abs(colNoiseB * 2.0 - 1.0);
      float rockGrain = ehNoise(vec2(hFlute * 1.75 + wp.y * 0.35, wp.y * 0.95 - hButtress * 0.45));
      float rockFacet = ehNoise(vec2(hButtress * 2.1 + wp.y * 0.42, wp.y * 0.48 - hFlute * 0.35));

      float gullyCarve = smoothstep(0.18, 0.84, ridgeBroad * 0.50 + ridgeFine * 0.34 + rockGrain * 0.16);
      float fissureCrevice = 1.0 - smoothstep(0.12, 0.36, ridgeBroad * 0.52 + ridgeFine * 0.48);
      float rockVar = smoothstep(0.16, 0.86, rockFacet * 0.60 + rockGrain * 0.40);
      float wallReliefMask = wallMask * smoothstep(1.5, 8.5, wp.y);

      // Subtle cool moonlight catch strictly on the true upward-facing caprock bevel (no horizontal collar bands)
      float capTopEdge = smoothstep(20.5, 24.8, wp.y) * smoothstep(0.22, 0.62, capSlope);

      // Cohesive nocturnal desert-sandstone slate with crisp vertical cliff buttresses & angular rock grain
      float gullyAO = mix(1.0, 0.62 + 0.52 * gullyCarve, wallReliefMask);
      float fissureAO = mix(1.0, 0.64, fissureCrevice * wallReliefMask);
      float starlitRim = starlitBase * (0.42 + 0.58 * gullyCarve);

      vec3 darkBed = vec3(0.022, 0.026, 0.042);
      vec3 lightBed = vec3(0.068, 0.075, 0.102);
      float bedTone = mix(0.28, clamp(gullyCarve * 0.52 + rockVar * 0.34 + rockGrain * 0.14, 0.0, 1.0), wallMask);
      vec3 erodedCol = mix(darkBed, lightBed, bedTone);
      erodedCol *= talusAO * gullyAO * fissureAO * (0.86 + 0.24 * rockVar);
      erodedCol += vec3(0.032, 0.042, 0.066) * starlitRim;
      erodedCol += vec3(0.030, 0.040, 0.064) * capTopEdge;
      erodedCol += vec3(0.012, 0.017, 0.028) * capSlope * (0.55 + 0.45 * rockVar);

      // Crisp moonlit vertical cliff-buttress & fractured rock relief (zero horizontal banding)
      float cliffRidgeLight = (gullyCarve * 0.62 + rockFacet * 0.24 + rockGrain * 0.14) * (1.0 - 0.72 * fissureCrevice) * wallReliefMask;
      ehMesaReliefGlow = vec3(0.012, 0.016, 0.028) * cliffRidgeLight;
      ehReliefSlope = vec2((colNoiseA - 0.5) * 0.68 + (colNoiseB - 0.5) * 0.32, (rockFacet - 0.5) * 0.24 + (rockGrain - 0.5) * 0.18) * wallReliefMask;

      // Subtle cool starlit bevel strictly along the upward-facing plateau rim
      ehCapRimGlow = clamp(capTopEdge * 0.75, 0.0, 1.0);

      // Ground lower mesa talus seamlessly into the moonlit valley floor (eliminates floating-cut seam)
      float talusGroundBlend = 1.0 - smoothstep(0.5, 9.5, wp.y);
      erodedCol = mix(erodedCol, valleyFloorCol, talusGroundBlend * 0.78);

      diffuseColor.rgb = mix(diffuseColor.rgb, erodedCol, uEscapeHorizonNightBlend);
    }
  }
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
if (uEscapeHorizonNightBlend > 0.001) {
  totalEmissiveRadiance += (ehMesaReliefGlow + vec3(0.026, 0.036, 0.058) * ehCapRimGlow) * uEscapeHorizonNightBlend;
}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `if (uEscapeHorizonNightBlend < 0.99) {
#include <normal_fragment_maps>
}
if (uEscapeHorizonNightBlend > 0.001 && vEhWorldPos.z >= 20.0 && vEhPackA.x > 0.02) {
  float normalKeep = (vEhWorldPos.x > 26.0 && vEhWorldPos.z > 95.0 && vEhWorldPos.y > 19.5)
    ? (1.0 - 0.80 * smoothstep(19.5, 23.5, vEhWorldPos.y) * smoothstep(26.0, 40.0, vEhWorldPos.x) * smoothstep(95.0, 115.0, vEhWorldPos.z))
    : 1.0;
  vec3 baseMesaN = normalize(mix(normal, normalize(vEhFlatViewN), uEscapeHorizonNightBlend * normalKeep));
  normal = normalize(baseMesaN + vec3(ehReliefSlope.x, ehReliefSlope.y, 0.0) * uEscapeHorizonNightBlend);
}`,
      );
  };
  mat.needsUpdate = true;
  return nightBlendUniform;
}

interface SavedHorizonNormals {
  geo: THREE.BufferGeometry;
  origNormals: THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
  smoothNormals: THREE.BufferAttribute;
  applied: boolean;
}

/**
 * Computes position-welded, area-weighted smooth vertex normals with one gentle
 * adjacency smoothing pass so low-poly distant mesas shade smoothly under
 * grazing night moonlight instead of showing hard triangular crease facets.
 */
function computeWeldedSmoothNormals(geo: THREE.BufferGeometry): THREE.BufferAttribute | null {
  const pos = geo.getAttribute('position');
  if (!pos || pos.count < 3) return null;

  const vertCount = pos.count;
  const keyToBucket = new Map<string, number>();
  const vertBucket = new Int32Array(vertCount);
  const bx: number[] = [];
  const by: number[] = [];
  const bz: number[] = [];

  for (let i = 0; i < vertCount; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 200)},${Math.round(y * 200)},${Math.round(z * 200)}`;
    let b = keyToBucket.get(key);
    if (b === undefined) {
      b = bx.length;
      keyToBucket.set(key, b);
      bx.push(0);
      by.push(0);
      bz.push(0);
    }
    vertBucket[i] = b;
  }

  const bucketCount = bx.length;
  const adj: Set<number>[] = Array.from({ length: bucketCount }, () => new Set<number>());
  const index = geo.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(vertCount / 3);

  const ax = new THREE.Vector3();
  const bVec = new THREE.Vector3();
  const cx = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    ax.fromBufferAttribute(pos, i0);
    bVec.fromBufferAttribute(pos, i1);
    cx.fromBufferAttribute(pos, i2);
    e1.subVectors(bVec, ax);
    e2.subVectors(cx, ax);
    fn.crossVectors(e1, e2); // area-weighted face normal

    const b0 = vertBucket[i0];
    const b1 = vertBucket[i1];
    const b2 = vertBucket[i2];
    bx[b0] += fn.x; by[b0] += fn.y; bz[b0] += fn.z;
    bx[b1] += fn.x; by[b1] += fn.y; bz[b1] += fn.z;
    bx[b2] += fn.x; by[b2] += fn.y; bz[b2] += fn.z;

    if (b0 !== b1) { adj[b0].add(b1); adj[b1].add(b0); }
    if (b1 !== b2) { adj[b1].add(b2); adj[b2].add(b1); }
    if (b2 !== b0) { adj[b2].add(b0); adj[b0].add(b2); }
  }

  // Normalize welded normals
  for (let b = 0; b < bucketCount; b++) {
    const len = Math.hypot(bx[b], by[b], bz[b]) || 1;
    bx[b] /= len;
    by[b] /= len;
    bz[b] /= len;
  }

  // Two gentle adjacency smoothing passes to eliminate low-poly diagonal facets on distant mesas
  let curX = Float32Array.from(bx);
  let curY = Float32Array.from(by);
  let curZ = Float32Array.from(bz);
  for (let pass = 0; pass < 2; pass++) {
    const nxtX = new Float32Array(bucketCount);
    const nxtY = new Float32Array(bucketCount);
    const nxtZ = new Float32Array(bucketCount);
    for (let b = 0; b < bucketCount; b++) {
      let sx = curX[b] * 1.4;
      let sy = curY[b] * 1.4;
      let sz = curZ[b] * 1.4;
      for (const nb of adj[b]) {
        sx += curX[nb] * 0.45;
        sy += curY[nb] * 0.45;
        sz += curZ[nb] * 0.45;
      }
      const len = Math.hypot(sx, sy, sz) || 1;
      nxtX[b] = sx / len;
      nxtY[b] = sy / len;
      nxtZ[b] = sz / len;
    }
    curX = nxtX;
    curY = nxtY;
    curZ = nxtZ;
  }

  const out = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount; i++) {
    const b = vertBucket[i];
    out[i * 3] = curX[b];
    out[i * 3 + 1] = curY[b];
    out[i * 3 + 2] = curZ[b];
  }
  return new THREE.BufferAttribute(out, 3);
}

interface SavedDaytimeHaze {
  obj: THREE.Object3D;
  visible: boolean;
  mat: THREE.Material | null;
  opacity: number;
}

interface SavedSceneState {
  scene: THREE.Scene;
  background: THREE.Color | THREE.Texture | THREE.CubeTexture | null;
  fog: THREE.Fog | THREE.FogExp2 | null;
  sunLight: THREE.DirectionalLight | null;
  sunColor: THREE.Color | null;
  sunPosition: THREE.Vector3 | null;
  sunTargetPosition: THREE.Vector3 | null;
  sunIntensity: number | null;
  sunVisible: boolean | null;
  sunCastShadow: boolean | null;
  sunShadowBounds: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    near: number;
    far: number;
  } | null;
  hemiLight: THREE.HemisphereLight | null;
  hemiColor: THREE.Color | null;
  hemiGroundColor: THREE.Color | null;
  hemiIntensity: number | null;
  lampLight: THREE.PointLight | null;
  lampIntensity: number | null;
  lampDistance: number | null;
  lampDecay: number | null;
  lampColor: THREE.Color | null;
  tentRimLight: THREE.PointLight | null;
  tentRimIntensity: number | null;
  tentRimDistance: number | null;
  tentRimDecay: number | null;
  tentRimColor: THREE.Color | null;
  savedGroundColors: SavedMaterialColor[];
  savedUnlitRockColors: SavedBasicMaterialColor[];
  savedUnlitSandMats: SavedUnlitSandMaterial[];
  savedHorizonMats: SavedHorizonMaterial[];
  savedHorizonNormals: SavedHorizonNormals[];
  savedDaytimeHaze: SavedDaytimeHaze[];
}

function findAncestorScene(obj: THREE.Object3D): THREE.Scene | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if ((cur as THREE.Scene).isScene) return cur as THREE.Scene;
    cur = cur.parent;
  }
  return null;
}

/**
 * Stateful controller that applies and cleanly restores exterior night
 * atmosphere on the ancestor THREE.Scene without modifying any other unit.
 */
export class EscapeNightAtmosphereController {
  private readonly seed: number;
  private skyBgColor: THREE.Color | null = null;
  private skyDome: THREE.Mesh | null = null;
  private skyDomeBakedTex: THREE.Texture | null = null;
  private starfield: THREE.Points | null = null;
  private framing: ExteriorNightFramingBundle | null = null;
  private nightFog: THREE.Fog | null = null;
  private nightApplied = false;
  private currentBlend = 0;
  private currentOutdoorFactor = 1;
  private currentS13bSwing = 0;
  private lateFrontSandRegistered = false;
  private saved: SavedSceneState | null = null;
  private readonly tmpNightFogColor = new THREE.Color(ESCAPE_NIGHT_SPEC.fogColorHex);
  private readonly tmpNightHemiSky = new THREE.Color(ESCAPE_NIGHT_SPEC.hemiSkyHex);
  private readonly tmpNightHemiGround = new THREE.Color(ESCAPE_NIGHT_SPEC.hemiGroundHex);
  private readonly tmpS13bHemiSky = new THREE.Color(ESCAPE_NIGHT_SPEC.s13bHemiSkyHex);
  private readonly tmpS13bHemiGround = new THREE.Color(ESCAPE_NIGHT_SPEC.s13bHemiGroundHex);
  private readonly tmpTargetHemiSky = new THREE.Color();
  private readonly tmpTargetHemiGround = new THREE.Color();
  private readonly tmpNightLampColor = new THREE.Color(ESCAPE_NIGHT_SPEC.campLampColorHex);
  private readonly tmpNightTentRimColor = new THREE.Color(ESCAPE_NIGHT_SPEC.tentRimColorHex);
  private readonly tmpNightGroundColor = new THREE.Color(0x6d788b);
  private readonly tmpNightUnlitRockColor = new THREE.Color(0x365ce0);
  private readonly tmpNightHorizonColor = new THREE.Color(0x647ca4);
  private readonly tmpDayBgFallback = new THREE.Color(0xd8b88c);

  constructor(seed = 1) {
    this.seed = seed;
  }

  public isApplied(): boolean {
    return this.nightApplied;
  }

  /**
   * Returns true when the ancestor scene already owns `camp_sunset_sun`
   * (DirectionalLight), so Escape can reuse that single DirectionalLight for
   * night moonlight without changing NUM_DIR_LIGHTS or recompiling shaders.
   */
  public hasSceneSunLight(anchor: THREE.Object3D): boolean {
    if (this.saved) return this.saved.sunLight !== null;
    const scene = findAncestorScene(anchor);
    if (!scene) return false;
    return scene.getObjectByName('camp_sunset_sun') instanceof THREE.DirectionalLight;
  }

  public setSkyDomeTexture(tex: THREE.Texture | null): void {
    if (!tex) return;
    if (this.skyDomeBakedTex && this.skyDomeBakedTex !== tex) {
      this.skyDomeBakedTex.dispose();
    }
    this.skyDomeBakedTex = tex;
    if (this.skyDome) {
      const skyMat = this.skyDome.material as THREE.MeshBasicMaterial;
      if (skyMat.map && skyMat.map !== tex) {
        skyMat.map.dispose();
      }
      skyMat.map = tex;
      skyMat.needsUpdate = true;
    }
  }

  public getBlend(): number {
    return this.currentBlend;
  }

  private ensureNightObjects(): void {
    if (!this.skyDome) {
      this.skyDome = createNightSkyDome(this.skyDomeBakedTex);
      const initMat = this.skyDome.material as THREE.MeshBasicMaterial;
      initMat.transparent = true;
      initMat.needsUpdate = true;
      this.skyDome.visible = false;
      this.skyDome.userData.warmupWhenHidden = true;
      this.skyDome.userData.standin = false;
      this.skyDome.userData.isStandIn = false;
    }
    if (!this.starfield) {
      this.starfield = createNightStarfieldPoints(this.seed);
      this.starfield.visible = false;
      this.starfield.userData.warmupWhenHidden = true;
      this.starfield.userData.standin = false;
      this.starfield.userData.isStandIn = false;
    }
    if (!this.framing) {
      this.framing = createExteriorNightFraming(this.seed);
      this.framing.group.visible = false;
      this.framing.group.userData.warmupWhenHidden = true;
      this.framing.group.userData.standin = false;
      this.framing.group.userData.isStandIn = false;
      this.framing.group.traverse((node) => {
        node.userData.warmupWhenHidden = true;
        node.userData.standin = false;
        node.userData.isStandIn = false;
        if (!(node instanceof THREE.Mesh)) return;
        const mat = node.material;
        if (!(mat instanceof THREE.Material)) return;
        if (node.name.includes('collapse_dust') || node.name.includes('mist') || node.name.includes('shadow')) {
          return;
        }
        mat.transparent = true;
      });
    }
  }

  private collectNightRenderables(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    if (this.skyDome) out.push(this.skyDome);
    if (this.starfield) out.push(this.starfield);
    if (this.framing) {
      this.framing.group.traverse((node) => {
        if (node instanceof THREE.Mesh || node instanceof THREE.Points) {
          out.push(node);
        }
      });
    }
    return out;
  }

  private isAttachedToScene(obj: THREE.Object3D, scene: THREE.Scene): boolean {
    let cur: THREE.Object3D | null = obj.parent;
    while (cur) {
      if (cur === scene) return true;
      cur = cur.parent;
    }
    return false;
  }

  /**
   * Order 495bu Part B (Ruling 538zt): Pre-build skyDome, starfield, and exterior
   * framing off the walking frame and attach them hidden (`visible = false`) under
   * `hostGroup` (escapeUnit.group / area 9) so background warmup (`xrAheadAllRoomsK14`
   * / `xrEscapeSunHemiK14` with `includeHidden: true`) compiles all 7 shaders 1 mesh/frame
   * well before the Key Room run-out at z = -68.13.
   */
  public prebuild(hostGroup?: THREE.Object3D): THREE.Object3D[] {
    this.ensureNightObjects();
    if (hostGroup) {
      if (this.skyDome && this.skyDome.parent !== hostGroup) {
        this.skyDome.visible = false;
        hostGroup.add(this.skyDome);
      }
      if (this.starfield && this.starfield.parent !== hostGroup) {
        this.starfield.visible = false;
        hostGroup.add(this.starfield);
      }
      if (this.framing && this.framing.group.parent !== hostGroup) {
        this.framing.group.visible = false;
        hostGroup.add(this.framing.group);
      }
    }
    return this.collectNightRenderables();
  }

  /**
   * Belt-and-suspenders warmup helper for desktop/lid-open warmup queues: ensures
   * skyDome, starfield, and framing exist and are reachable from `scene` (kept hidden
   * until `apply()` runs) and returns their renderable Mesh/Points objects.
   */
  public ensureHiddenWarmupMeshes(scene: THREE.Scene): THREE.Object3D[] {
    this.ensureNightObjects();
    if (this.skyDome && !this.isAttachedToScene(this.skyDome, scene)) {
      this.skyDome.visible = false;
      scene.add(this.skyDome);
    }
    if (this.starfield && !this.isAttachedToScene(this.starfield, scene)) {
      this.starfield.visible = false;
      scene.add(this.starfield);
    }
    if (this.framing && !this.isAttachedToScene(this.framing.group, scene)) {
      this.framing.group.visible = false;
      scene.add(this.framing.group);
    }
    return this.collectNightRenderables();
  }

  public apply(
    anchor: THREE.Object3D,
    enableOrBlend: boolean | number,
    t = 0,
    escapeProgress?: number,
    outdoorFactor = 1,
    eyeZ?: number | null,
  ): void {
    const raw = typeof enableOrBlend === 'boolean' ? (enableOrBlend ? 1 : 0) : enableOrBlend;
    const blend = Math.max(0, Math.min(1, raw));
    const clampedOutdoor = Math.max(0, Math.min(1, outdoorFactor));
    const s13bSwing =
      eyeZ !== null && eyeZ !== undefined
        ? Math.max(0, Math.min(1, (eyeZ - 19.0) / 4.5))
        : 0;
    if (blend <= 0.001) {
      this.restore();
      return;
    }
    if (
      this.nightApplied &&
      Math.abs(blend - this.currentBlend) < 1e-4 &&
      Math.abs(clampedOutdoor - this.currentOutdoorFactor) < 1e-4 &&
      Math.abs(s13bSwing - this.currentS13bSwing) < 1e-4
    ) {
      if (!this.lateFrontSandRegistered && this.saved) {
        const lateScene = findAncestorScene(anchor);
        if (lateScene) {
          this.registerLateFrontSandMaterials(lateScene, this.saved, blend);
        }
      }
      this.framing?.update(t);
      if (this.framing) {
        const progressForSeal = escapeProgress !== undefined ? escapeProgress : blend;
        this.framing.setDoorwayCollapseProgress(progressForSeal, eyeZ);
      }
      return;
    }

    const scene = findAncestorScene(anchor);
    if (!scene) return;

    if (!this.saved) {
      const sunObj = scene.getObjectByName('camp_sunset_sun');
      const sunLight = sunObj instanceof THREE.DirectionalLight ? sunObj : null;
      const hemiObj = scene.getObjectByName('camp_open_sky');
      const hemiLight = hemiObj instanceof THREE.HemisphereLight ? hemiObj : null;
      const lampObj = scene.getObjectByName('camp_oil_lamp_light');
      const lampLight = lampObj instanceof THREE.PointLight ? lampObj : null;
      const tentRimObj = scene.getObjectByName('camp_tent_ridge_rim_light');
      const tentRimLight = tentRimObj instanceof THREE.PointLight ? tentRimObj : null;

      // Register unlit slot-canyon rock walls FIRST so if any fallback sand mesh ever
      // shares the same MeshBasicMaterial, rock-wall night shading takes precedence and
      // ensureUnlitNightMoonlight never double-wraps the shader (Ruling 538hq #2).
      const savedUnlitRockColors: SavedBasicMaterialColor[] = [];
      const seenBasicRockMats = new Set<THREE.MeshBasicMaterial>();
      const registerUnlitRockMesh = (node: THREE.Object3D): void => {
        if (!(node instanceof THREE.Mesh)) return;
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshBasicMaterial && !seenBasicRockMats.has(m)) {
            seenBasicRockMats.add(m);
            savedUnlitRockColors.push({
              mat: m,
              color: m.color.clone(),
              nightBlendUniform: ensureUnlitNightMoonlight(m, 'rock'),
            });
          }
        }
      };
      for (const rockName of ['front_slot_canyon_walls', 'front_cliff_tie_ins']) {
        const rockObj = scene.getObjectByName(rockName);
        if (rockObj) {
          rockObj.traverse(registerUnlitRockMesh);
        }
      }

      const savedGroundColors: SavedMaterialColor[] = [];
      const savedUnlitSandMats: SavedUnlitSandMaterial[] = [];
      const seenMats = new Set<THREE.MeshStandardMaterial | THREE.MeshLambertMaterial>();
      const seenBasicSandMats = new Set<THREE.MeshBasicMaterial>();
      const registerSandMesh = (node: THREE.Object3D): void => {
        if (!(node instanceof THREE.Mesh)) return;
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        for (const m of mats) {
          if (
            (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshLambertMaterial) &&
            !seenMats.has(m)
          ) {
            seenMats.add(m);
            savedGroundColors.push({ mat: m, color: m.color.clone() });
          } else if (
            m instanceof THREE.MeshBasicMaterial &&
            !seenBasicSandMats.has(m) &&
            !seenBasicRockMats.has(m)
          ) {
            seenBasicSandMats.add(m);
            savedUnlitSandMats.push({
              mat: m,
              nightBlendUniform: ensureUnlitNightMoonlight(m, 'sand'),
            });
          }
        }
      };
      for (const groundName of ['front_canyon_court_ground', 'camp_sand_ground']) {
        const groundObj = scene.getObjectByName(groundName);
        if (groundObj) {
          groundObj.traverse(registerSandMesh);
        }
      }
      // Also tint Blender hero sand/ground meshes in camp/front when loaded in browser
      const seenLambertFarSandMats = new Set<THREE.MeshLambertMaterial>();
      scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        if (/^(camp|front|tomb_front).*?(sand|ground|court)/i.test(node.name)) {
          registerSandMesh(node);
        } else if (node.name === 'front_facade_hero') {
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          for (const m of mats) {
            if (m instanceof THREE.MeshLambertMaterial && !seenLambertFarSandMats.has(m)) {
              seenLambertFarSandMats.add(m);
              savedUnlitSandMats.push({
                mat: m,
                nightBlendUniform: ensureUnlitNightMoonlight(m, 'farSand'),
              });
            }
          }
        }
      });

      // Cool Dig Camp's custom-shader cliff sandstone (bent-cliff cheek faces at the canyon
      // mouth) during night escape without editing Camp's geometry or daytime material.
      const seenCampCliffMats = new Set<THREE.MeshStandardMaterial>();
      const campCliffsObj = scene.getObjectByName('camp_red_rock_cliffs');
      if (campCliffsObj) {
        campCliffsObj.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return;
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          for (const m of mats) {
            if (
              m instanceof THREE.MeshStandardMaterial &&
              m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile &&
              !seenCampCliffMats.has(m)
            ) {
              seenCampCliffMats.add(m);
              savedUnlitSandMats.push({
                mat: m,
                nightBlendUniform: ensureUnlitNightMoonlight(m, 'campCliff'),
              });
            }
          }
        });
      }

      // Cool warm daylight-brown lit sand drift shoulders (`front_sand_drifts_lambert`)
      // into the moonlit night sand palette if already loaded (Ruling 538hq #3).
      for (const entry of savedGroundColors) {
        if (
          entry.mat instanceof THREE.MeshLambertMaterial &&
          entry.mat.name === 'front_sand_drifts_lambert'
        ) {
          savedUnlitSandMats.push({
            mat: entry.mat,
            nightBlendUniform: ensureLitSandNightMoonlight(entry.mat),
          });
        }
      }

      // Fade out sunlit daytime desert haze wisps & motes during night escape so
      // the 32x32 golden sunset haze ribbons never paint vertical bands across s13b sand.
      const savedDaytimeHaze: SavedDaytimeHaze[] = [];
      for (const hazeName of [
        'camp_desert_haze_wisps',
        'camp_sunlit_dust_motes',
        'front_canyon_exit_haze',
      ]) {
        const hazeObj = scene.getObjectByName(hazeName);
        if (hazeObj) {
          const mat =
            hazeObj instanceof THREE.Mesh && hazeObj.material instanceof THREE.Material
              ? hazeObj.material
              : null;
          savedDaytimeHaze.push({
            obj: hazeObj,
            visible: hazeObj.visible,
            mat,
            opacity: mat ? mat.opacity : 1,
          });
        }
      }

      this.saved = {
        scene,
        background: scene.background,
        fog: scene.fog,
        sunLight,
        sunColor: sunLight ? sunLight.color.clone() : null,
        sunPosition: sunLight ? sunLight.position.clone() : null,
        sunTargetPosition: sunLight ? sunLight.target.position.clone() : null,
        sunIntensity: sunLight ? sunLight.intensity : null,
        sunVisible: sunLight ? sunLight.visible : null,
        sunCastShadow: sunLight ? sunLight.castShadow : null,
        sunShadowBounds: sunLight
          ? {
              left: sunLight.shadow.camera.left,
              right: sunLight.shadow.camera.right,
              top: sunLight.shadow.camera.top,
              bottom: sunLight.shadow.camera.bottom,
              near: sunLight.shadow.camera.near,
              far: sunLight.shadow.camera.far,
            }
          : null,
        hemiLight,
        hemiColor: hemiLight ? hemiLight.color.clone() : null,
        hemiGroundColor: hemiLight ? hemiLight.groundColor.clone() : null,
        hemiIntensity: hemiLight ? hemiLight.intensity : null,
        lampLight,
        lampIntensity: lampLight ? lampLight.intensity : null,
        lampDistance: lampLight ? lampLight.distance : null,
        lampDecay: lampLight ? lampLight.decay : null,
        lampColor: lampLight ? lampLight.color.clone() : null,
        tentRimLight,
        tentRimIntensity: tentRimLight ? tentRimLight.intensity : null,
        tentRimDistance: tentRimLight ? tentRimLight.distance : null,
        tentRimDecay: tentRimLight ? tentRimLight.decay : null,
        tentRimColor: tentRimLight ? tentRimLight.color.clone() : null,
        savedGroundColors,
        savedUnlitRockColors,
        savedUnlitSandMats,
        savedHorizonMats: [],
        savedHorizonNormals: [],
        savedDaytimeHaze,
      };
    }

    const s = this.saved;
    // Register exterior_desert_horizon whenever it finishes mounting asynchronously in browser
    if (s.savedHorizonMats.length === 0) {
      const horizonObj = scene.getObjectByName('exterior_desert_horizon');
      if (horizonObj) {
        const seenHorizon = new Set<THREE.MeshStandardMaterial>();
        const seenGeos = new Set<THREE.BufferGeometry>();
        horizonObj.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return;
          if (node.geometry instanceof THREE.BufferGeometry && !seenGeos.has(node.geometry)) {
            seenGeos.add(node.geometry);
            const origNormals = node.geometry.getAttribute('normal');
            if (origNormals) {
              // Order 367: Cache the welded smooth-normal BufferAttribute on the geometry so
              // subsequent apply() calls after restore() reuse the already-computed and
              // GPU-uploaded VBO instead of re-welding and uploading ~57 KB on the first
              // outdoor night frame.
              let smoothNormals = node.geometry.userData.__escapeWeldedSmoothNormals as
                | THREE.BufferAttribute
                | null
                | undefined;
              if (smoothNormals === undefined) {
                smoothNormals = computeWeldedSmoothNormals(node.geometry);
                node.geometry.userData.__escapeWeldedSmoothNormals = smoothNormals;
              }
              if (smoothNormals) {
                s.savedHorizonNormals.push({
                  geo: node.geometry,
                  origNormals,
                  smoothNormals,
                  applied: false,
                });
              }
            }
          }
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          for (const m of mats) {
            if (m instanceof THREE.MeshStandardMaterial && !seenHorizon.has(m)) {
              seenHorizon.add(m);
              const nightBlendUniform = ensureHorizonStrataBreakup(m);
              s.savedHorizonMats.push({
                mat: m,
                color: m.color.clone(),
                normalScale: m.normalScale.clone(),
                roughness: m.roughness,
                nightBlendUniform,
              });
            }
          }
        });
      }
    }
    // Register async-swapped Tomb Front Lambert court/sand-drift materials whenever they finish loading
    if (!this.lateFrontSandRegistered) {
      this.registerLateFrontSandMaterials(scene, s, blend);
    }
    const dayBg = s.background instanceof THREE.Color ? s.background : this.tmpDayBgFallback;
    if (!this.skyBgColor) {
      this.skyBgColor = new THREE.Color();
    }
    this.skyBgColor.lerpColors(dayBg, this.tmpNightFogColor, blend);
    scene.background = this.skyBgColor;

    const dayFogColor =
      s.fog && 'color' in s.fog && s.fog.color instanceof THREE.Color
        ? s.fog.color
        : dayBg;
    const dayFogNear = s.fog instanceof THREE.Fog ? s.fog.near : 60;
    const dayFogFar = s.fog instanceof THREE.Fog ? s.fog.far : 280;
    if (!this.nightFog) {
      this.nightFog = new THREE.Fog(
        ESCAPE_NIGHT_SPEC.fogColorHex,
        ESCAPE_NIGHT_SPEC.fogNear,
        ESCAPE_NIGHT_SPEC.fogFar,
      );
    }
    this.nightFog.color.lerpColors(dayFogColor, this.tmpNightFogColor, blend);
    this.nightFog.near = dayFogNear + (ESCAPE_NIGHT_SPEC.fogNear - dayFogNear) * blend;
    this.nightFog.far = dayFogFar + (ESCAPE_NIGHT_SPEC.fogFar - dayFogFar) * blend;
    scene.fog = this.nightFog;

    this.ensureNightObjects();
    if (this.skyDome) {
      if (!this.isAttachedToScene(this.skyDome, scene)) {
        scene.add(this.skyDome);
      }
      this.skyDome.visible = true;
      const skyMat = this.skyDome.material as THREE.MeshBasicMaterial;
      skyMat.opacity = blend;
    }

    if (this.starfield) {
      if (!this.isAttachedToScene(this.starfield, scene)) {
        scene.add(this.starfield);
      }
      this.starfield.visible = true;
      const starMat = this.starfield.material as THREE.PointsMaterial;
      starMat.opacity = blend;
    }

    if (this.framing) {
      this.framing.update(t);
      if (!this.isAttachedToScene(this.framing.group, scene)) {
        scene.add(this.framing.group);
      }
      this.framing.group.visible = true;
      this.framing.group.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        const mat = node.material;
        if (!(mat instanceof THREE.Material)) return;
        if (node.name.includes('collapse_dust')) {
          // Opacity & transparency owned exclusively by setDoorwayCollapseProgress().
          return;
        }
        if (node.name.includes('mist') || node.name.includes('shadow')) {
          if (mat.userData.baseOpacity === undefined) {
            mat.userData.baseOpacity = mat.opacity;
          }
          mat.opacity = (mat.userData.baseOpacity as number) * blend;
        } else {
          mat.opacity = blend;
        }
      });
    }

    for (const entry of s.savedGroundColors) {
      entry.mat.color.lerpColors(entry.color, this.tmpNightGroundColor, blend);
    }
    for (const entry of s.savedUnlitRockColors) {
      entry.mat.color.lerpColors(entry.color, this.tmpNightUnlitRockColor, blend);
      entry.nightBlendUniform.value = blend;
    }
    for (const entry of s.savedUnlitSandMats) {
      entry.nightBlendUniform.value = blend;
    }
    scene.userData.escapeNightBlend = blend;
    for (const entry of s.savedHorizonMats) {
      entry.mat.color.lerpColors(entry.color, this.tmpNightHorizonColor, blend);
      entry.mat.normalScale.set(
        entry.normalScale.x + (0.03 - entry.normalScale.x) * blend,
        entry.normalScale.y + (0.03 - entry.normalScale.y) * blend,
      );
      entry.mat.roughness = entry.roughness + (0.95 - entry.roughness) * blend;
      entry.nightBlendUniform.value = blend;
    }
    for (const entry of s.savedHorizonNormals) {
      if (!entry.applied) {
        entry.geo.setAttribute('normal', entry.smoothNormals);
        entry.applied = true;
      }
    }

    // Job 494xg: Keep camp_sunset_sun visible and castShadow constant across the
    // entire escape walk so NUM_DIR_LIGHTS and NUM_DIR_LIGHT_SHADOWS never change
    // (avoiding a full-scene shader recompile at Tomb Front / Canyon Mouth).
    // Crossfade the single DirectionalLight from afternoon sun (blend <= 0.5) to
    // exterior night moonlight (blend > 0.5, confined outdoors by clampedOutdoor).
    if (s.sunLight && s.sunIntensity !== null) {
      if (s.sunVisible !== null) {
        s.sunLight.visible = s.sunVisible;
      }
      if (s.sunCastShadow !== null) {
        s.sunLight.castShadow = s.sunCastShadow;
      }
      if (blend <= 0.5) {
        const dayFade = Math.max(0, 1 - blend * 2);
        s.sunLight.intensity = s.sunIntensity * dayFade;
        if (s.sunColor) s.sunLight.color.copy(s.sunColor);
        if (s.sunPosition) s.sunLight.position.copy(s.sunPosition);
        if (s.sunTargetPosition) s.sunLight.target.position.copy(s.sunTargetPosition);
        if (s.sunShadowBounds) {
          const cam = s.sunLight.shadow.camera;
          cam.left = s.sunShadowBounds.left;
          cam.right = s.sunShadowBounds.right;
          cam.top = s.sunShadowBounds.top;
          cam.bottom = s.sunShadowBounds.bottom;
          cam.near = s.sunShadowBounds.near;
          cam.far = s.sunShadowBounds.far;
          cam.updateProjectionMatrix();
        }
      } else {
        const moonFade = Math.min(1, (blend - 0.5) * 2);
        const moonColorHex =
          s13bSwing > 0.5 ? ESCAPE_NIGHT_SPEC.s13bMoonColorHex : ESCAPE_NIGHT_SPEC.moonColorHex;
        const moonIntensity =
          ESCAPE_NIGHT_SPEC.moonIntensity +
          (ESCAPE_NIGHT_SPEC.s13bMoonIntensity - ESCAPE_NIGHT_SPEC.moonIntensity) * s13bSwing;
        s.sunLight.color.setHex(moonColorHex);
        s.sunLight.intensity = moonIntensity * moonFade * clampedOutdoor;
        s.sunLight.position.set(
          ESCAPE_NIGHT_SPEC.moonPosition[0] +
            (ESCAPE_NIGHT_SPEC.s13bMoonPosition[0] - ESCAPE_NIGHT_SPEC.moonPosition[0]) * s13bSwing,
          ESCAPE_NIGHT_SPEC.moonPosition[1] +
            (ESCAPE_NIGHT_SPEC.s13bMoonPosition[1] - ESCAPE_NIGHT_SPEC.moonPosition[1]) * s13bSwing,
          ESCAPE_NIGHT_SPEC.moonPosition[2] +
            (ESCAPE_NIGHT_SPEC.s13bMoonPosition[2] - ESCAPE_NIGHT_SPEC.moonPosition[2]) * s13bSwing,
        );
        s.sunLight.target.position.set(
          ESCAPE_NIGHT_SPEC.moonTarget[0] +
            (ESCAPE_NIGHT_SPEC.s13bMoonTarget[0] - ESCAPE_NIGHT_SPEC.moonTarget[0]) * s13bSwing,
          ESCAPE_NIGHT_SPEC.moonTarget[1] +
            (ESCAPE_NIGHT_SPEC.s13bMoonTarget[1] - ESCAPE_NIGHT_SPEC.moonTarget[1]) * s13bSwing,
          ESCAPE_NIGHT_SPEC.moonTarget[2] +
            (ESCAPE_NIGHT_SPEC.s13bMoonTarget[2] - ESCAPE_NIGHT_SPEC.moonTarget[2]) * s13bSwing,
        );
        if (s.sunShadowBounds) {
          const cam = s.sunLight.shadow.camera;
          cam.left = -12 + (s.sunShadowBounds.left + 12) * s13bSwing;
          cam.right = 12 + (s.sunShadowBounds.right - 12) * s13bSwing;
          cam.top = 14 + (s.sunShadowBounds.top - 14) * s13bSwing;
          cam.bottom = -6 + (s.sunShadowBounds.bottom + 6) * s13bSwing;
          cam.near = 1 + (s.sunShadowBounds.near - 1) * s13bSwing;
          cam.far = 75 + (s.sunShadowBounds.far - 75) * s13bSwing;
          cam.updateProjectionMatrix();
        }
      }
    }
    // Confine cool sky-blue hemisphere shift on scene-global `camp_open_sky` to outdoors
    // (`outdoorFactor` ramps 0->1 across the tomb doorway z in [-2.0, +0.5]) so closed
    // interior rooms like the Treasury never pick up cool sky-blue tint (Ruling 538cp).
    // Blend from S13a's deep nocturnal shadow fill into S13b's open-desert starlight fill via `s13bSwing`.
    const hemiBlend = blend * clampedOutdoor;
    if (s.hemiLight && s.hemiColor && s.hemiGroundColor && s.hemiIntensity !== null) {
      this.tmpTargetHemiSky.lerpColors(this.tmpNightHemiSky, this.tmpS13bHemiSky, s13bSwing);
      this.tmpTargetHemiGround.lerpColors(this.tmpNightHemiGround, this.tmpS13bHemiGround, s13bSwing);
      const targetHemiIntensity =
        ESCAPE_NIGHT_SPEC.hemiIntensity +
        (ESCAPE_NIGHT_SPEC.s13bHemiIntensity - ESCAPE_NIGHT_SPEC.hemiIntensity) * s13bSwing;
      s.hemiLight.color.lerpColors(s.hemiColor, this.tmpTargetHemiSky, hemiBlend);
      s.hemiLight.groundColor.lerpColors(s.hemiGroundColor, this.tmpTargetHemiGround, hemiBlend);
      s.hemiLight.intensity =
        s.hemiIntensity + (targetHemiIntensity - s.hemiIntensity) * hemiBlend;
    }
    if (s.lampLight && s.lampIntensity !== null && s.lampDistance !== null && s.lampDecay !== null && s.lampColor) {
      s.lampLight.intensity =
        s.lampIntensity + (ESCAPE_NIGHT_SPEC.campLampIntensity - s.lampIntensity) * blend;
      s.lampLight.distance =
        s.lampDistance + (ESCAPE_NIGHT_SPEC.campLampDistance - s.lampDistance) * blend;
      s.lampLight.decay =
        s.lampDecay + (ESCAPE_NIGHT_SPEC.campLampDecay - s.lampDecay) * blend;
      s.lampLight.color.lerpColors(s.lampColor, this.tmpNightLampColor, blend);
    }
    if (
      s.tentRimLight &&
      s.tentRimIntensity !== null &&
      s.tentRimDistance !== null &&
      s.tentRimDecay !== null &&
      s.tentRimColor
    ) {
      const tentNightBlend = blend * clampedOutdoor * s13bSwing;
      s.tentRimLight.intensity =
        s.tentRimIntensity + (ESCAPE_NIGHT_SPEC.tentRimIntensity - s.tentRimIntensity) * tentNightBlend;
      s.tentRimLight.distance =
        s.tentRimDistance + (ESCAPE_NIGHT_SPEC.tentRimDistance - s.tentRimDistance) * tentNightBlend;
      s.tentRimLight.decay =
        s.tentRimDecay + (ESCAPE_NIGHT_SPEC.tentRimDecay - s.tentRimDecay) * tentNightBlend;
      s.tentRimLight.color.lerpColors(s.tentRimColor, this.tmpNightTentRimColor, tentNightBlend);
    }

    for (const entry of s.savedDaytimeHaze) {
      if (entry.mat) {
        // Ramp daytime haze cleanly to 0 before blend = 0.95 so the visibility
        // cutoff never drops a visible haze layer in one tick.
        const hazeFade = Math.max(0, Math.min(1, 1 - blend / 0.95));
        entry.mat.opacity = entry.opacity * hazeFade;
      }
      entry.obj.visible = entry.visible && blend < 0.95;
    }

    if (this.framing) {
      const progressForSeal = escapeProgress !== undefined ? escapeProgress : blend;
      this.framing.setDoorwayCollapseProgress(progressForSeal, eyeZ);
    }

    this.nightApplied = true;
    this.currentBlend = blend;
    this.currentOutdoorFactor = clampedOutdoor;
    this.currentS13bSwing = s13bSwing;
  }

  public restore(): void {
    if (!this.nightApplied || !this.saved) return;
    const s = this.saved;
    s.scene.background = s.background;
    s.scene.fog = s.fog;
    if (this.skyDome) {
      this.skyDome.visible = false;
      if (this.skyDome.parent === s.scene) {
        s.scene.remove(this.skyDome);
      }
    }
    if (this.starfield) {
      this.starfield.visible = false;
      if (this.starfield.parent === s.scene) {
        s.scene.remove(this.starfield);
      }
    }
    if (this.framing) {
      this.framing.group.visible = false;
      if (this.framing.group.parent === s.scene) {
        s.scene.remove(this.framing.group);
      }
    }
    for (const entry of s.savedGroundColors) {
      entry.mat.color.copy(entry.color);
    }
    for (const entry of s.savedUnlitRockColors) {
      entry.mat.color.copy(entry.color);
      entry.nightBlendUniform.value = 0;
    }
    for (const entry of s.savedUnlitSandMats) {
      entry.nightBlendUniform.value = 0;
    }
    s.scene.userData.escapeNightBlend = 0;
    for (const entry of s.savedHorizonMats) {
      entry.mat.color.copy(entry.color);
      entry.mat.normalScale.copy(entry.normalScale);
      entry.mat.roughness = entry.roughness;
      entry.nightBlendUniform.value = 0;
    }
    for (const entry of s.savedHorizonNormals) {
      if (entry.applied) {
        entry.geo.setAttribute('normal', entry.origNormals);
        entry.applied = false;
      }
    }
    if (s.sunLight && s.sunIntensity !== null) {
      s.sunLight.intensity = s.sunIntensity;
      if (s.sunColor) s.sunLight.color.copy(s.sunColor);
      if (s.sunPosition) s.sunLight.position.copy(s.sunPosition);
      if (s.sunTargetPosition) s.sunLight.target.position.copy(s.sunTargetPosition);
      if (s.sunVisible !== null) s.sunLight.visible = s.sunVisible;
      if (s.sunCastShadow !== null) s.sunLight.castShadow = s.sunCastShadow;
      if (s.sunShadowBounds) {
        const cam = s.sunLight.shadow.camera;
        cam.left = s.sunShadowBounds.left;
        cam.right = s.sunShadowBounds.right;
        cam.top = s.sunShadowBounds.top;
        cam.bottom = s.sunShadowBounds.bottom;
        cam.near = s.sunShadowBounds.near;
        cam.far = s.sunShadowBounds.far;
        cam.updateProjectionMatrix();
      }
    }
    if (s.hemiLight && s.hemiColor && s.hemiGroundColor && s.hemiIntensity !== null) {
      s.hemiLight.color.copy(s.hemiColor);
      s.hemiLight.groundColor.copy(s.hemiGroundColor);
      s.hemiLight.intensity = s.hemiIntensity;
    }
    if (s.lampLight && s.lampIntensity !== null && s.lampDistance !== null && s.lampDecay !== null && s.lampColor) {
      s.lampLight.intensity = s.lampIntensity;
      s.lampLight.distance = s.lampDistance;
      s.lampLight.decay = s.lampDecay;
      s.lampLight.color.copy(s.lampColor);
    }
    if (
      s.tentRimLight &&
      s.tentRimIntensity !== null &&
      s.tentRimDistance !== null &&
      s.tentRimDecay !== null &&
      s.tentRimColor
    ) {
      s.tentRimLight.intensity = s.tentRimIntensity;
      s.tentRimLight.distance = s.tentRimDistance;
      s.tentRimLight.decay = s.tentRimDecay;
      s.tentRimLight.color.copy(s.tentRimColor);
    }
    for (const entry of s.savedDaytimeHaze) {
      entry.obj.visible = entry.visible;
      if (entry.mat) {
        entry.mat.opacity = entry.opacity;
      }
    }
    if (this.framing) {
      this.framing.setDoorwayCollapseProgress(0);
    }
    this.saved = null;
    this.nightApplied = false;
    this.currentBlend = 0;
    this.currentOutdoorFactor = 1;
    this.currentS13bSwing = 0;
    this.lateFrontSandRegistered = false;
  }

  private registerLateFrontSandMaterials(
    scene: THREE.Scene,
    s: SavedSceneState,
    blend: number,
  ): void {
    let foundLambert = false;
    for (const lateName of ['front_canyon_court_ground', 'front_sand_drifts_hero']) {
      const lateObj = scene.getObjectByName(lateName);
      if (!(lateObj instanceof THREE.Mesh)) continue;
      const mats = Array.isArray(lateObj.material) ? lateObj.material : [lateObj.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshLambertMaterial) {
          foundLambert = true;
          if (!s.savedGroundColors.some((entry) => entry.mat === m)) {
            const origColor = m.color.clone();
            s.savedGroundColors.push({ mat: m, color: origColor });
            m.color.lerpColors(origColor, this.tmpNightGroundColor, blend);
          }
          if (!s.savedUnlitSandMats.some((entry) => entry.mat === m)) {
            const nightBlendUniform = ensureLitSandNightMoonlight(m);
            nightBlendUniform.value = blend;
            s.savedUnlitSandMats.push({ mat: m, nightBlendUniform });
          }
        }
      }
    }
    if (foundLambert) {
      this.lateFrontSandRegistered = true;
    }
  }

  public isDoorwaySealLatched(): boolean {
    return this.framing?.isDoorwaySealLatched() ?? false;
  }

  public dispose(): void {
    this.restore();
    if (this.skyDome) {
      this.skyDome.parent?.remove(this.skyDome);
      this.skyDome.geometry.dispose();
      const skyMat = this.skyDome.material as THREE.MeshBasicMaterial;
      if (skyMat.map && skyMat.map !== this.skyDomeBakedTex) {
        skyMat.map.dispose();
      }
      skyMat.dispose();
      this.skyDome = null;
    }
    if (this.skyDomeBakedTex) {
      this.skyDomeBakedTex.dispose();
      this.skyDomeBakedTex = null;
    }
    if (this.starfield) {
      this.starfield.parent?.remove(this.starfield);
      this.starfield.geometry.dispose();
      (this.starfield.material as THREE.Material).dispose();
      this.starfield = null;
    }
    if (this.framing) {
      this.framing.group.parent?.remove(this.framing.group);
      this.framing.dispose();
      this.framing = null;
    }
    this.skyBgColor = null;
    this.nightFog = null;
  }
}

/**
 * Idempotently installs the reversible `blend = 0` night-escape shader hooks on
 * exterior Camp & Tomb Front materials ahead of time (behind `#loading` and before
 * `escapeK14` warmup slices) so activating Night Escape at mask lift never invalidates
 * compiled shaders on `front_canyon_rock`, `front_sand_drifts_lambert`, or
 * `mat_desert_horizon_baked` (Order 251). All hooks are byte-identical at `blend = 0`.
 */
export function preinstallEscapeNightShaderHooks(scene: THREE.Scene): void {
  const seenBasicRockMats = new Set<THREE.MeshBasicMaterial>();
  for (const rockName of ['front_slot_canyon_walls', 'front_cliff_tie_ins']) {
    const obj = scene.getObjectByName(rockName);
    if (!obj) continue;
    obj.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshBasicMaterial && !seenBasicRockMats.has(m)) {
          seenBasicRockMats.add(m);
          ensureUnlitNightMoonlight(m, 'rock');
        }
      }
    });
  }
  for (const groundName of ['front_canyon_court_ground', 'camp_sand_ground']) {
    const obj = scene.getObjectByName(groundName);
    if (!obj) continue;
    obj.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshBasicMaterial && !seenBasicRockMats.has(m)) {
          ensureUnlitNightMoonlight(m, 'sand');
        }
      }
    });
  }
  const farSand = scene.getObjectByName('exterior_desert_far_sand');
  if (farSand) {
    farSand.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshLambertMaterial) {
          ensureUnlitNightMoonlight(m, 'farSand');
        }
      }
    });
  }
  const campCliff = scene.getObjectByName('camp_cliff_ridge');
  if (campCliff) {
    campCliff.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshLambertMaterial) {
          ensureUnlitNightMoonlight(m, 'campCliff');
        }
      }
    });
  }
  for (const lateName of ['front_canyon_court_ground', 'front_sand_drifts_hero']) {
    const lateObj = scene.getObjectByName(lateName);
    if (!(lateObj instanceof THREE.Mesh)) continue;
    const mats = Array.isArray(lateObj.material) ? lateObj.material : [lateObj.material];
    for (const m of mats) {
      if (m instanceof THREE.MeshLambertMaterial) {
        ensureLitSandNightMoonlight(m);
      }
    }
  }
  const horizonObj = scene.getObjectByName('exterior_desert_horizon');
  if (horizonObj) {
    const seenHorizonGeos = new Set<THREE.BufferGeometry>();
    horizonObj.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      if (node.geometry instanceof THREE.BufferGeometry && !seenHorizonGeos.has(node.geometry)) {
        seenHorizonGeos.add(node.geometry);
        if (node.geometry.userData.__escapeWeldedSmoothNormals === undefined && node.geometry.getAttribute('normal')) {
          node.geometry.userData.__escapeWeldedSmoothNormals = computeWeldedSmoothNormals(node.geometry);
        }
      }
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) {
          ensureHorizonStrataBreakup(m);
        }
      }
    });
  }
}

