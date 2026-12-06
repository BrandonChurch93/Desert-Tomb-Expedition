// Reusable standalone art module for hand-turned Egyptian clay offering jars,
// tied flax-linen mouth covers with knotted hemp cord, and floor-seated feet.
// Zero dependency on chests, room lights, boundaries, or pickup logic.
// Supports two distinct silhouette/surface treatments for direct A/B visual and
// resource-cost comparison:
//   - 'hand_turned_ovoid': S05-matched handleless ovoid storage trio with
//     kiln-blush ochre/terracotta/ash-buff clay, branching hairline fissures,
//     trimmed flat-seated ring feet, and 4-corner gravity-draped linen covers
//     bound by 3-turn braided hemp cord + reef knot + hanging tails.
//   - 'lugged_amphora_limewash': Broad-shouldered tapered amphorae with compact
//     hand-pinched shoulder ear-lugs, flared pedestal feet, calcareous pale
//     lime-slip patina over red clay, and shorter scalloped round cloth caps.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { TREASURY_TIER_CONFIG, type AmphoraSpec, type TreasuryTier } from './spec';
import type { PbrTextureSet } from './textures';

export type ClayJarTreatment = 'hand_turned_ovoid' | 'lugged_amphora_limewash';

/** Selected treatment for the integrated treasury offering jars (toggled during A/B comparison). */
export const ACTIVE_CLAY_JAR_TREATMENT: ClayJarTreatment = 'hand_turned_ovoid';

export interface ClayJarBuildOptions {
  readonly specs: readonly AmphoraSpec[];
  readonly floorLevel: number;
  readonly tier: TreasuryTier;
  readonly seed: number;
  readonly treatment: ClayJarTreatment;
}

export interface ClayJarFootContactSample {
  readonly id: string;
  readonly minY: number;
  readonly floorLevel: number;
  readonly gapMm: number;
  readonly footVertexCount: number;
  readonly footRadiusMin: number;
  readonly footRadiusMax: number;
  readonly maxRadialIrregularityMm: number;
}

export interface ClayJarResourceStats {
  readonly treatment: ClayJarTreatment;
  readonly jarTriangles: number;
  readonly jarVertices: number;
  readonly clothTriangles: number;
  readonly clothVertices: number;
  readonly totalTriangles: number;
  readonly totalVertices: number;
  readonly drawCalls: number;
  readonly textureBytes: number;
}

export interface ClayJarGeometryBundle {
  readonly jarsGeometry: THREE.BufferGeometry;
  readonly clothsGeometry: THREE.BufferGeometry;
  readonly contactShadowGeometry: THREE.BufferGeometry;
  readonly footContacts: readonly ClayJarFootContactSample[];
  readonly minClothClearanceMm: number;
  readonly stats: Omit<ClayJarResourceStats, 'textureBytes'>;
}

interface JarPart {
  readonly geometry: THREE.BufferGeometry;
  readonly matrix?: THREE.Matrix4;
}

interface JarIndividualProfile {
  readonly heightScale: number;
  readonly radiusScale: number;
  readonly bellyBias: number;
  readonly neckScale: number;
  readonly tiltX: number;
  readonly tiltZ: number;
  readonly phase: number;
  readonly tintRgb: readonly [number, number, number];
  readonly blushRgb: readonly [number, number, number];
  readonly clothTintRgb: readonly [number, number, number];
}

// Per-jar craft variation so no two jars share identical proportions, lean, or firing tone.
const OVOID_PROFILES: readonly JarIndividualProfile[] = [
  {
    // amphora_fg: sturdy ovoid, warm dusty sandstone-ochre with subtle terracotta kiln blush
    heightScale: 0.96,
    radiusScale: 0.98,
    bellyBias: 0.0,
    neckScale: 1.0,
    tiltX: 0.022,
    tiltZ: -0.015,
    phase: 0.4,
    tintRgb: [0.96, 0.87, 0.74],
    blushRgb: [0.84, 0.56, 0.39],
    clothTintRgb: [0.95, 0.91, 0.84],
  },
  {
    // amphora_mid: slightly taller & slimmer waist, warmer kiln-fired terracotta ochre
    heightScale: 1.04,
    radiusScale: 0.95,
    bellyBias: 0.03,
    neckScale: 0.96,
    tiltX: -0.018,
    tiltZ: 0.020,
    phase: 2.35,
    tintRgb: [0.92, 0.72, 0.55],
    blushRgb: [0.76, 0.45, 0.30],
    clothTintRgb: [0.90, 0.86, 0.79],
  },
  {
    // amphora_rear: squatter broader belly, cooler dusty ash-buff limestone clay
    heightScale: 0.92,
    radiusScale: 1.02,
    bellyBias: -0.025,
    neckScale: 1.04,
    tiltX: 0.014,
    tiltZ: 0.018,
    phase: 4.15,
    tintRgb: [0.83, 0.80, 0.73],
    blushRgb: [0.72, 0.62, 0.51],
    clothTintRgb: [0.87, 0.84, 0.78],
  },
];

const LUGGED_PROFILES: readonly JarIndividualProfile[] = [
  {
    heightScale: 0.98,
    radiusScale: 1.0,
    bellyBias: 0.05,
    neckScale: 0.94,
    tiltX: 0.019,
    tiltZ: -0.014,
    phase: 0.9,
    tintRgb: [0.92, 0.88, 0.80],
    blushRgb: [0.78, 0.49, 0.34],
    clothTintRgb: [0.93, 0.90, 0.83],
  },
  {
    heightScale: 1.05,
    radiusScale: 0.96,
    bellyBias: 0.07,
    neckScale: 0.91,
    tiltX: -0.016,
    tiltZ: 0.018,
    phase: 2.8,
    tintRgb: [0.88, 0.82, 0.73],
    blushRgb: [0.74, 0.44, 0.30],
    clothTintRgb: [0.89, 0.85, 0.78],
  },
  {
    heightScale: 0.93,
    radiusScale: 1.03,
    bellyBias: 0.04,
    neckScale: 0.97,
    tiltX: 0.013,
    tiltZ: 0.017,
    phase: 4.7,
    tintRgb: [0.85, 0.83, 0.77],
    blushRgb: [0.69, 0.50, 0.38],
    clothTintRgb: [0.86, 0.83, 0.77],
  },
];

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function tiledNoise2D(
  seed: number,
  streamHash: number,
  u: number,
  v: number,
  period: number,
): number {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;
  const n00 = toUnit(hashInts(seed, streamHash, ix0, iy0));
  const n10 = toUnit(hashInts(seed, streamHash, ix1, iy0));
  const n01 = toUnit(hashInts(seed, streamHash, ix0, iy1));
  const n11 = toUnit(hashInts(seed, streamHash, ix1, iy1));
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmTiled(
  seed: number,
  streamHash: number,
  u: number,
  v: number,
  basePeriod: number,
): number {
  const n1 = tiledNoise2D(seed, streamHash, u, v, basePeriod);
  const n2 = tiledNoise2D(seed, streamHash ^ 0x2f6e2b1, u, v, basePeriod * 2);
  const n3 = tiledNoise2D(seed, streamHash ^ 0x517cc1b, u, v, basePeriod * 4);
  return n1 * 0.56 + n2 * 0.30 + n3 * 0.14;
}

function makeTexture(
  rgba: Uint8Array,
  size: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.Texture {
  let tex: THREE.Texture;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(size, size);
      img.data.set(rgba);
      ctx.putImageData(img, 0, 0);
      tex = new THREE.CanvasTexture(canvas);
    } else {
      tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
      tex.needsUpdate = true;
    }
  } else {
    tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
    tex.needsUpdate = true;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildPbrSet(
  size: number,
  fill: (u: number, v: number) => {
    r: number;
    g: number;
    b: number;
    rough: number;
    bump: number;
  },
  repeatX = 1,
  repeatY = 1,
): PbrTextureSet {
  const pixels = size * size;
  const colorData = new Uint8Array(pixels * 4);
  const roughData = new Uint8Array(pixels * 4);
  const bumpData = new Uint8Array(pixels * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const s = fill(u, v);
      const idx = (y * size + x) * 4;
      colorData[idx] = clampByte(s.r);
      colorData[idx + 1] = clampByte(s.g);
      colorData[idx + 2] = clampByte(s.b);
      colorData[idx + 3] = 255;

      const rb = clampByte(s.rough * 255);
      roughData[idx] = rb;
      roughData[idx + 1] = rb;
      roughData[idx + 2] = rb;
      roughData[idx + 3] = 255;

      const bb = clampByte(s.bump * 255);
      bumpData[idx] = bb;
      bumpData[idx + 1] = bb;
      bumpData[idx + 2] = bb;
      bumpData[idx + 3] = 255;
    }
  }

  return {
    map: makeTexture(colorData, size, true, repeatX, repeatY),
    roughnessMap: makeTexture(roughData, size, false, repeatX, repeatY),
    bumpMap: makeTexture(bumpData, size, false, repeatX, repeatY),
    byteSize: pixels * 4 * 3,
  };
}

/**
 * Procedural PBR textures for hand-turned clay jars and fine woven flax linen.
 * Both treatments share the same texture budget footprint (2 PBR sets).
 */
export function createClayJarTextures(
  seed: number,
  tier: TreasuryTier,
  treatment: ClayJarTreatment,
): {
  readonly clay: PbrTextureSet;
  readonly linen: PbrTextureSet;
  readonly contactShadowMap: THREE.Texture;
  readonly contactShadowBytes: number;
  readonly totalBytes: number;
  readonly dispose: () => void;
} {
  const size = TREASURY_TIER_CONFIG[tier].textureSize;
  const hClay = hashString(`r6_clay_${treatment}`);
  const hLinen = hashString(`r6_linen_${treatment}`);

  const clay = buildPbrSet(size, (u, v) => {
    const mottle = fbmTiled(seed, hClay, u, v, 5);
    const fineGrit = fbmTiled(seed, hClay ^ 0x193a, u, v, 28);
    const temper = tiledNoise2D(seed, hClay ^ 0x2b19, u, v, 64);
    const kilnPatch = fbmTiled(seed, hClay ^ 0x6c21, u, v, 3);

    // Rich horizontal potter's wheel throwing striations (fine finger-pull rings)
    const wheelWave =
      Math.sin(v * Math.PI * 58 + fbmTiled(seed, hClay ^ 0x812, u, v, 4) * 1.9) * 0.55 +
      Math.sin(v * Math.PI * 128 + u * Math.PI * 2) * 0.25 +
      Math.sin(v * Math.PI * 24 + fbmTiled(seed, hClay ^ 0x317, u, v, 3) * 1.4) * 0.20;
    const wheelBand = wheelWave * 0.085;

    // Directional branching kiln hairline fissures (stretched vertically, crisp tapered cracks, zero closed blobs)
    const crackField1 = fbmTiled(seed, hClay ^ 0x9931, u * 1.6, v * 0.55, 7);
    const crackField2 = fbmTiled(seed, hClay ^ 0xaa47, u * 2.2 + 0.31, v * 0.8 + 0.17, 10);
    const crackMask = smoothstep(0.46, 0.72, fbmTiled(seed, hClay ^ 0x77c1, u, v, 3));
    const c1 = Math.abs(crackField1 - 0.5);
    const c2 = Math.abs(crackField2 - 0.5);
    const crackMain = c1 < 0.0065 ? (1.0 - c1 / 0.0065) * crackMask : 0;
    const crackBranch = c2 < 0.0048 ? (1.0 - c2 / 0.0048) * crackMask * 0.65 : 0;
    const crack =
      Math.max(crackMain, crackBranch) *
      smoothstep(0.05, 0.16, v) *
      (1 - smoothstep(0.82, 0.94, v));

    // Pale calcareous desert dust & mineral salt settling in wheel grooves and upper shoulder
    const dustMask =
      clamp01((fineGrit - 0.46) * 1.7 + Math.max(0, -wheelWave) * 0.35) *
      (0.32 + 0.48 * smoothstep(0.55, 0.88, v));
    const footGrime = 1 - smoothstep(0.0, 0.12, v);
    const temperSpeck = temper > 0.86 ? 18 : temper < 0.12 ? -16 : 0;

    let r: number;
    let g: number;
    let b: number;

    if (treatment === 'hand_turned_ovoid') {
      // Authentic dusty desert ochre-buff & weathered aged terracotta (matching S05, never bright orange)
      const clayTone = 0.5 + (mottle - 0.5) * 0.58 + (kilnPatch - 0.5) * 0.42;
      r = 158 + clayTone * 32 + wheelBand * 30 + (fineGrit - 0.5) * 16 + temperSpeck;
      g = 126 + clayTone * 28 + wheelBand * 25 + (fineGrit - 0.5) * 14 + temperSpeck * 0.85;
      b = 94 + clayTone * 22 + wheelBand * 18 + (fineGrit - 0.5) * 11 + temperSpeck * 0.7;

      // Pale sandy desert dust settling into throwing grooves
      r = lerp(r, 194, dustMask * 0.40);
      g = lerp(g, 174, dustMask * 0.40);
      b = lerp(b, 140, dustMask * 0.40);
    } else {
      // Calcareous pale lime-slip wash weathered away in patches over raw weathered terracotta
      const slipMask = smoothstep(
        0.34,
        0.60,
        mottle * 0.68 + kilnPatch * 0.32 + smoothstep(0.42, 0.86, v) * 0.28,
      );
      const rawR = 154 + (fineGrit - 0.5) * 18 + temperSpeck;
      const rawG = 104 + (fineGrit - 0.5) * 15 + temperSpeck * 0.8;
      const rawB = 76 + (fineGrit - 0.5) * 12 + temperSpeck * 0.65;
      const slipR = 202 + wheelBand * 26 + (fineGrit - 0.5) * 16;
      const slipG = 188 + wheelBand * 22 + (fineGrit - 0.5) * 14;
      const slipB = 160 + wheelBand * 18 + (fineGrit - 0.5) * 12;
      r = lerp(rawR, slipR, slipMask);
      g = lerp(rawG, slipG, slipMask);
      b = lerp(rawB, slipB, slipMask);
    }

    // Darken base foot contact & crisp recessed hairline cracks
    const grimeFactor = 1 - footGrime * 0.30;
    const crackFactor = 1 - crack * 0.62;
    r = r * grimeFactor * crackFactor;
    g = g * grimeFactor * crackFactor;
    b = b * grimeFactor * crackFactor;

    const bump = clamp01(0.54 + wheelBand * 1.75 + (fineGrit - 0.5) * 0.24 - crack * 0.48);
    const rough = clamp01(0.87 + (1 - fineGrit) * 0.10 + crack * 0.08 + dustMask * 0.05);
    return { r, g, b, rough, bump };
  });

  // Fine ancient Egyptian flax linen (high-frequency ~1.5-2 mm threads, NO coarse gingham checkerboard!)
  const linen = buildPbrSet(
    size,
    (u, v) => {
      const mottle = fbmTiled(seed, hLinen, u, v, 5);
      const stain = fbmTiled(seed, hLinen ^ 0x3b17, u, v, 3);
      const fine = fbmTiled(seed, hLinen ^ 0x7719, u, v, 18);

      // Fine warp/weft thread grain (~56 threads per repeat with natural linen slubs)
      const warpPhase = u * Math.PI * 112 + (fine - 0.5) * 0.9;
      const weftPhase = v * Math.PI * 112 + (mottle - 0.5) * 0.9;
      const warp = Math.sin(warpPhase) * 0.5 + 0.5;
      const weft = Math.sin(weftPhase) * 0.5 + 0.5;
      const slub =
        smoothstep(0.68, 0.92, tiledNoise2D(seed, hLinen ^ 0x91e, u * 0.5, v * 2.0, 20)) * 0.16;
      const weave = (warp * 0.52 + weft * 0.48 - 0.5) * 0.16 + slub;

      // Dusty aged unbleached flax taupe-ochre
      const baseTone = 0.86 + (mottle - 0.5) * 0.18 + (stain - 0.5) * 0.14;
      const r = (182 + weave * 46) * baseTone;
      const g = (164 + weave * 42) * baseTone;
      const b = (134 + weave * 34) * baseTone;

      const bump = clamp01(0.5 + weave * 1.45 + (fine - 0.5) * 0.18);
      const rough = clamp01(0.92 + (1 - mottle) * 0.06);
      return { r, g, b, rough, bump };
    },
    2,
    2,
  );

  // Soft-feathered 64x64 radial floor contact shadow texture (16 KB, zero hard edge)
  const shSize = 64;
  const shData = new Uint8Array(shSize * shSize * 4);
  for (let y = 0; y < shSize; y++) {
    const dy = (y + 0.5) / shSize * 2 - 1;
    for (let x = 0; x < shSize; x++) {
      const dx = (x + 0.5) / shSize * 2 - 1;
      const dist = Math.hypot(dx, dy);
      // Darkest right under and around the ring foot (dist <= 0.56), fading smoothly to 0 by dist = 1.0
      const core = 1 - smoothstep(0.45, 0.98, dist);
      const alpha = core * core * 0.62;
      const idx = (y * shSize + x) * 4;
      shData[idx] = 28;
      shData[idx + 1] = 21;
      shData[idx + 2] = 14;
      shData[idx + 3] = clampByte(alpha * 255);
    }
  }
  const contactShadowMap = makeTexture(shData, shSize, true, 1, 1);
  contactShadowMap.wrapS = THREE.ClampToEdgeWrapping;
  contactShadowMap.wrapT = THREE.ClampToEdgeWrapping;
  const contactShadowBytes = shSize * shSize * 4;

  const dispose = (): void => {
    clay.map.dispose();
    clay.roughnessMap.dispose();
    clay.bumpMap.dispose();
    linen.map.dispose();
    linen.roughnessMap.dispose();
    linen.bumpMap.dispose();
    contactShadowMap.dispose();
  };

  return {
    clay,
    linen,
    contactShadowMap,
    contactShadowBytes,
    totalBytes: clay.byteSize + linen.byteSize + contactShadowBytes,
    dispose,
  };
}

/**
 * Create paired MeshStandardMaterials for the clay jars, tied flax-linen covers,
 * and soft feathered floor contact shadow discs.
 */
export function createClayJarMaterials(textures: {
  readonly clay: PbrTextureSet;
  readonly linen: PbrTextureSet;
  readonly contactShadowMap: THREE.Texture;
}): {
  readonly clayMaterial: THREE.MeshStandardMaterial;
  readonly clothMaterial: THREE.MeshStandardMaterial;
  readonly contactShadowMaterial: THREE.MeshBasicMaterial;
  readonly dispose: () => void;
} {
  const clayMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_clay_amphora',
    color: 0xffffff,
    map: textures.clay.map,
    roughnessMap: textures.clay.roughnessMap,
    bumpMap: textures.clay.bumpMap,
    bumpScale: 0.055,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.01,
  });

  const clothMaterial = new THREE.MeshStandardMaterial({
    name: 'treasury_linen_cloth',
    color: 0xffffff,
    map: textures.linen.map,
    roughnessMap: textures.linen.roughnessMap,
    bumpMap: textures.linen.bumpMap,
    bumpScale: 0.028,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const contactShadowMaterial = new THREE.MeshBasicMaterial({
    name: 'treasury_amphora_contact_shadow',
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

  return {
    clayMaterial,
    clothMaterial,
    contactShadowMaterial,
    dispose: () => {
      clayMaterial.dispose();
      clothMaterial.dispose();
      contactShadowMaterial.dispose();
    },
  };
}

/** Smoothly evaluates the base normalized radial profile r(v) for v in [0, 1]. */
function evalBaseProfileRadius(
  v: number,
  maxR: number,
  bellyBias: number,
  neckScale: number,
  treatment: ClayJarTreatment,
): number {
  const pts: ReadonlyArray<readonly [number, number]> =
    treatment === 'hand_turned_ovoid'
      ? [
          [0.0, 0.54], // flat trimmed ring foot resting flush on floor
          [0.025, 0.56], // slight foot-ring lip
          [0.055, 0.53], // subtle foot undercut
          [0.14, 0.67], // lower belly flare
          [0.28, 0.85], // mid-lower wall
          [0.44 + bellyBias, 0.99], // full ovoid belly
          [0.58 + bellyBias * 0.7, 1.0], // upper belly
          [0.72, 0.87], // rounded shoulder
          [0.82, 0.63 * neckScale], // shoulder-to-neck transition
          [0.88, 0.52 * neckScale], // concave neck groove where hemp cord cinches
          [0.94, 0.55 * neckScale], // neck flare
          [0.98, 0.61 * neckScale], // rolled mouth lip outer
          [1.0, 0.54 * neckScale], // mouth rim top
        ]
      : [
          [0.0, 0.58], // flared pedestal ring foot
          [0.03, 0.59], // pedestal edge
          [0.065, 0.50], // narrow pedestal waist
          [0.18, 0.62], // tapered lower amphora body
          [0.36, 0.80], // rising conical wall
          [0.54 + bellyBias * 0.6, 0.98], // high broad shoulder
          [0.68 + bellyBias * 0.5, 1.02], // shoulder ridge
          [0.78, 0.82], // sharp shoulder turn
          [0.85, 0.53 * neckScale], // narrow neck
          [0.91, 0.49 * neckScale], // cord cinch waist
          [0.96, 0.55 * neckScale], // flared mouth collar
          [1.0, 0.50 * neckScale], // rim top
        ];

  if (v <= pts[0][0]) return pts[0][1] * maxR;
  for (let i = 0; i < pts.length - 1; i++) {
    const [v0, r0] = pts[i];
    const [v1, r1] = pts[i + 1];
    if (v <= v1) {
      const t = smoothstep(v0, v1, v);
      return lerp(r0, r1, t) * maxR;
    }
  }
  return pts[pts.length - 1][1] * maxR;
}

/**
 * Evaluates the exact hand-thrown 3D jar surface point at (theta, v) in jar-local coordinates
 * where y = 0 is the exact floor plane.
 * Crucial: lean and organic radial wobble smoothly damp to 0 at v = 0 so the entire ring foot
 * sits 100% flat and flush on the limestone floor with zero floating or sinking.
 */
function evalJarSurface(
  theta: number,
  v: number,
  height: number,
  maxR: number,
  profile: JarIndividualProfile,
  treatment: ClayJarTreatment,
  jarIndex: number,
): { x: number; y: number; z: number; r: number; rib: number } {
  const baseR = evalBaseProfileRadius(v, maxR, profile.bellyBias, profile.neckScale, treatment);

  // Hand-thrown organic irregularity (zero wobble at floor plane v=0; visible in belly & shoulder)
  const bodyWeight = smoothstep(0.04, 0.16, v) * (1 - 0.55 * smoothstep(0.86, 0.98, v));
  const ph = profile.phase + jarIndex * 1.13;

  // 1. Subtle ovality & off-center wheel pull
  const ovality = Math.cos(theta * 2 + ph) * 0.028 + Math.sin(theta * 3 - ph * 1.4) * 0.015;
  // 2. Helical upward pull-mark & thumb/palm indentations on the belly
  const handDents =
    Math.sin(theta + v * 7.5 + ph) * 0.017 +
    Math.cos(theta * 4 - v * 11.0 + ph * 0.7) * 0.010;
  // 3. Visibly irregular horizontal potter's wheel ribs (uneven pitch & amplitude)
  const ribAmp = treatment === 'hand_turned_ovoid' ? 0.014 : 0.018;
  const rib =
    (Math.sin(v * Math.PI * 22 + ph + Math.sin(theta + ph) * 0.35) * 0.6 +
      Math.sin(v * Math.PI * 39 + ph * 1.7) * 0.4) *
    ribAmp *
    smoothstep(0.06, 0.14, v) *
    (1 - smoothstep(0.82, 0.94, v));

  const r = baseR * (1 + bodyWeight * (ovality + handDents) + rib);

  // Gentle hand-thrown lean that starts above the flat foot ring (foot stays flush on y = 0!)
  const leanFactor = smoothstep(0.05, 0.35, v) * v;
  const offX = profile.tiltX * height * leanFactor;
  const offZ = profile.tiltZ * height * leanFactor;

  return {
    x: Math.cos(theta) * r + offX,
    y: v * height,
    z: Math.sin(theta) * r + offZ,
    r,
    rib,
  };
}

/** Builds one visibly irregular hand-thrown clay jar + flat-seated foot + floor contact grit collar. */
function buildSingleClayJar(
  spec: AmphoraSpec,
  jarIndex: number,
  floorLevel: number,
  radialSegs: number,
  verticalSegs: number,
  profile: JarIndividualProfile,
  treatment: ClayJarTreatment,
): {
  readonly parts: JarPart[];
  readonly height: number;
  readonly maxR: number;
  readonly contact: ClayJarFootContactSample;
} {
  const height = spec.height * profile.heightScale;
  const maxR = spec.radius * profile.radiusScale;
  const [cx, , cz] = spec.centre;
  const yawRad = (spec.turnYDeg * Math.PI) / 180;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);

  const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
    cx + lx * cosY + lz * sinY,
    floorLevel + ly,
    cz - lx * sinY + lz * cosY,
  ];

  const cols = radialSegs;
  const rows = verticalSegs;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  let minY = Number.POSITIVE_INFINITY;
  let footVertexCount = 0;
  let footRadiusMin = Number.POSITIVE_INFINITY;
  let footRadiusMax = 0;
  let maxRadialIrregularityM = 0;

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const baseRAtV = evalBaseProfileRadius(v, maxR, profile.bellyBias, profile.neckScale, treatment);
    for (let col = 0; col <= cols; col++) {
      const u = col / cols;
      const theta = u * Math.PI * 2;
      const pt = evalJarSurface(theta, v, height, maxR, profile, treatment, jarIndex);
      const [wx, wy, wz] = toWorld(pt.x, pt.y, pt.z);
      positions.push(wx, wy, wz);
      uvs.push(u, v);

      if (wy < minY) minY = wy;
      if (row === 0) {
        footVertexCount++;
        const fr = Math.hypot(pt.x, pt.z);
        if (fr < footRadiusMin) footRadiusMin = fr;
        if (fr > footRadiusMax) footRadiusMax = fr;
      } else {
        const diff = Math.abs(pt.r - baseRAtV);
        if (diff > maxRadialIrregularityM) maxRadialIrregularityM = diff;
      }

      // Per-jar firing blush, foot-contact AO, and neck-under-cloth shadow baked into vertex colors
      const blushSide = clamp01(0.5 + 0.5 * Math.cos(theta - profile.phase - 0.8));
      const blushAmt = blushSide * smoothstep(0.18, 0.65, v) * (1 - smoothstep(0.75, 0.92, v)) * 0.42;
      const footAO = lerp(0.52, 1.0, smoothstep(0.0, 0.14, v));
      const neckShadow = lerp(1.0, 0.66, smoothstep(0.76, 0.90, v));
      const ribShade = 1.0 + pt.rib * 3.8;
      const ao = footAO * neckShadow * ribShade;

      const cr = clamp01(lerp(profile.tintRgb[0], profile.blushRgb[0], blushAmt) * ao);
      const cg = clamp01(lerp(profile.tintRgb[1], profile.blushRgb[1], blushAmt) * ao);
      const cb = clamp01(lerp(profile.tintRgb[2], profile.blushRgb[2], blushAmt) * ao);
      colors.push(cr, cg, cb);
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = row * (cols + 1) + col;
      const b = a + 1;
      const c = a + (cols + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Flat bottom base closure disc seated cleanly at y = floorLevel
  const centerIdx = positions.length / 3;
  positions.push(cx, floorLevel, cz);
  uvs.push(0.5, 0.0);
  colors.push(0.35, 0.28, 0.22);
  for (let col = 0; col < cols; col++) {
    indices.push(centerIdx, col, col + 1);
  }

  const jarGeom = new THREE.BufferGeometry();
  jarGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  jarGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  jarGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  jarGeom.setIndex(indices);
  jarGeom.computeVertexNormals();

  const parts: JarPart[] = [{ geometry: jarGeom }];

  // Treatment B adds two compact hand-pinched ear-lugs on the upper shoulder
  if (treatment === 'lugged_amphora_limewash') {
    for (const side of [-1, 1]) {
      const theta = side > 0 ? 0.0 : Math.PI;
      const pTop = evalJarSurface(theta, 0.77, height, maxR, profile, treatment, jarIndex);
      const pBot = evalJarSurface(theta, 0.64, height, maxR, profile, treatment, jarIndex);
      const midX = (pTop.x + pBot.x) * 0.5 + side * maxR * 0.14;
      const midY = (pTop.y + pBot.y) * 0.5 + 0.01;
      const midZ = (pTop.z + pBot.z) * 0.5;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...toWorld(pTop.x - side * 0.008, pTop.y, pTop.z)),
        new THREE.Vector3(...toWorld(midX, midY + 0.015, midZ)),
        new THREE.Vector3(...toWorld(pBot.x - side * 0.008, pBot.y, pBot.z)),
      ]);
      const lugGeom = new THREE.TubeGeometry(curve, 10, 0.017, 7, false);
      const lCount = lugGeom.attributes.position.count;
      const lCol = new Float32Array(lCount * 3);
      for (let i = 0; i < lCount; i++) {
        lCol[i * 3] = profile.tintRgb[0] * 0.88;
        lCol[i * 3 + 1] = profile.tintRgb[1] * 0.88;
        lCol[i * 3 + 2] = profile.tintRgb[2] * 0.88;
      }
      lugGeom.setAttribute('color', new THREE.BufferAttribute(lCol, 3));
      parts.push({ geometry: lugGeom });
    }
  }

  return {
    parts,
    height,
    maxR,
    contact: {
      id: spec.id,
      minY,
      floorLevel,
      gapMm: (minY - floorLevel) * 1000,
      footVertexCount,
      footRadiusMin,
      footRadiusMax,
      maxRadialIrregularityMm: maxRadialIrregularityM * 1000,
    },
  };
}

/**
 * Builds a convincingly tied flax-linen cloth mouth cover + braided hemp cord + reef knot + hanging tails.
 * Every skirt vertex is evaluated directly against the jar's actual 3D shoulder surface so the
 * draped cloth hugs the jar shoulder with gravity-curved folds and verified positive clearance.
 */
function buildTiedJarClothAndCord(
  spec: AmphoraSpec,
  jarIndex: number,
  floorLevel: number,
  height: number,
  maxR: number,
  profile: JarIndividualProfile,
  treatment: ClayJarTreatment,
  radialSegs: number,
): { readonly parts: JarPart[]; readonly minClearanceMm: number } {
  const [cx, , cz] = spec.centre;
  const yawRad = (spec.turnYDeg * Math.PI) / 180;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
    cx + lx * cosY + lz * sinY,
    floorLevel + ly,
    cz - lx * sinY + lz * cosY,
  ];

  const cols = Math.max(24, radialSegs * 2);
  const rows = 14;
  const ph = profile.phase + jarIndex * 0.77;

  // Center of jar neck at cord cinch height (v = 0.88 for ovoid, 0.91 for lugged)
  const vCord = treatment === 'hand_turned_ovoid' ? 0.88 : 0.91;
  const cordLeanFactor = smoothstep(0.05, 0.35, vCord) * vCord;
  const neckOffX = profile.tiltX * height * cordLeanFactor;
  const neckOffZ = profile.tiltZ * height * cordLeanFactor;
  const mouthY = height + 0.008;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  let minClearanceM = Number.POSITIVE_INFINITY;

  // Radial cloth parameterization:
  //   row 0      = center of mouth cap (slightly recessed over hollow jar opening)
  //   row 1..3   = taut/wrinkled cap stretching over rolled rim lip
  //   row 4..6   = cinched neck gather (tightly squeezed under the braided hemp cord)
  //   row 7..14  = gravity-draped skirt hugging the jar shoulder (4 pointed square corners for ovoid,
  //                tighter scalloped round edge for lugged)
  for (let row = 0; row <= rows; row++) {
    const s = row / rows;
    for (let col = 0; col <= cols; col++) {
      const u = col / cols;
      const theta = u * Math.PI * 2;

      // Irregular multi-harmonic pleat folds radiating from the cinched neck
      const pleat1 = Math.sin(theta * 11 + ph * 1.3);
      const pleat2 = Math.sin(theta * 17 - ph * 2.1 + 0.6) * 0.55;
      const pleat3 = Math.cos(theta * 7 + ph * 0.5) * 0.35;
      const pleat = pleat1 * 0.55 + pleat2 * 0.30 + pleat3 * 0.15;

      // 4 square-cloth corner lobes (longer hanging corners vs shorter mid-edges)
      const cornerWave =
        treatment === 'hand_turned_ovoid'
          ? Math.pow(Math.abs(Math.cos(theta * 2 + ph * 0.45)), 1.6)
          : 0.35 + 0.35 * Math.sin(theta * 5 + ph);

      let lx: number;
      let ly: number;
      let lz: number;
      let creaseAO: number;

      if (row <= 3) {
        // Mouth cap: subtle sunken dimple in the center, rising smoothly over the rolled clay rim
        const capT = row / 3;
        const rimPt = evalJarSurface(theta, 0.985, height, maxR, profile, treatment, jarIndex);
        const rimR = Math.hypot(rimPt.x - neckOffX, rimPt.z - neckOffZ);
        const rCap = rimR * capT * (capT === 1 ? 1.04 : 0.96);
        const dimple = (1 - capT * capT) * -0.011;
        const rimCrown = Math.sin(capT * Math.PI) * 0.013;
        const wrinkle = capT * (1 - capT * 0.3) * pleat * 0.0035;
        lx = neckOffX + Math.cos(theta) * rCap;
        lz = neckOffZ + Math.sin(theta) * rCap;
        ly = mouthY + dimple + rimCrown + wrinkle;
        creaseAO = 0.88 + 0.10 * capT + pleat * 0.05;
      } else if (row <= 6) {
        // Upper neck gather tapering sharply down into the cord cinch groove
        const neckT = (row - 3) / 3;
        const vJar = lerp(0.98, vCord, neckT);
        const jarPt = evalJarSurface(theta, vJar, height, maxR, profile, treatment, jarIndex);
        const jOffX = jarPt.x - Math.cos(theta) * jarPt.r;
        const jOffZ = jarPt.z - Math.sin(theta) * jarPt.r;
        // Tight cinch at cord with crisp gathered vertical cloth ridges
        const cinchClearance = lerp(0.012, 0.0055, neckT) + Math.max(0, pleat) * lerp(0.008, 0.0035, neckT);
        const rCloth = jarPt.r + cinchClearance;
        lx = jOffX + Math.cos(theta) * rCloth;
        lz = jOffZ + Math.sin(theta) * rCloth;
        ly = jarPt.y;
        creaseAO = lerp(0.92, 0.56, neckT) + pleat * 0.09;
      } else {
        // Gravity-draped cloth skirt below the cord, curving down ALONG the jar's actual shoulder!
        const skirtT = (row - 6) / (rows - 6);
        // How far down the jar shoulder each angle drapes (square corners hang lower!)
        const maxDropV =
          treatment === 'hand_turned_ovoid'
            ? lerp(0.115, 0.215, cornerWave)
            : lerp(0.085, 0.135, cornerWave);
        const vJar = vCord - skirtT * maxDropV;
        const jarPt = evalJarSurface(theta, vJar, height, maxR, profile, treatment, jarIndex);
        const jOffX = jarPt.x - Math.cos(theta) * jarPt.r;
        const jOffZ = jarPt.z - Math.sin(theta) * jarPt.r;

        // Cloth flares gently out right below the tight cord, then gravity pulls it down near the shoulder!
        const baseClearance =
          treatment === 'hand_turned_ovoid'
            ? 0.007 + Math.sin(skirtT * Math.PI * 0.75) * 0.019 + skirtT * 0.011
            : 0.007 + skirtT * 0.028;
        const foldDepth = (0.006 + skirtT * 0.017) * (0.65 + 0.35 * cornerWave);
        const clearance = baseClearance + (pleat * 0.5 + 0.5) * foldDepth;

        if (clearance < minClearanceM) minClearanceM = clearance;

        const rCloth = jarPt.r + clearance;
        lx = jOffX + Math.cos(theta) * rCloth;
        lz = jOffZ + Math.sin(theta) * rCloth;
        // Slight scalloped hem wave along the draped edge
        ly = jarPt.y + Math.sin(skirtT * Math.PI) * pleat * 0.004;

        // Deep AO right under the cord, brightening over convex pleat crests, dusty edge darkening at hem
        const underCordAO = lerp(0.56, 0.96, smoothstep(0.0, 0.38, skirtT));
        const hemDust = lerp(1.0, 0.84, smoothstep(0.70, 1.0, skirtT));
        creaseAO = underCordAO * hemDust * (0.90 + pleat * 0.14);
      }

      const [wx, wy, wz] = toWorld(lx, ly, lz);
      positions.push(wx, wy, wz);
      // Radial UV mapping keeps linen weave density uniform across cap and skirt
      const uvRad = s * 0.95;
      uvs.push(0.5 + Math.cos(theta) * uvRad * 0.5, 0.5 + Math.sin(theta) * uvRad * 0.5);

      const shade = clamp01(creaseAO);
      colors.push(
        clamp01(profile.clothTintRgb[0] * shade),
        clamp01(profile.clothTintRgb[1] * shade),
        clamp01(profile.clothTintRgb[2] * shade),
      );
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = row * (cols + 1) + col;
      const b = a + 1;
      const c = a + (cols + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const clothGeom = new THREE.BufferGeometry();
  clothGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  clothGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  clothGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  clothGeom.setIndex(indices);
  clothGeom.computeVertexNormals();

  const parts: JarPart[] = [{ geometry: clothGeom }];

  // Braided hemp twine binding wrapped tightly around the neck groove + reef knot + 2 hanging cord tails
  const cordTurns = treatment === 'hand_turned_ovoid' ? 3 : 2;
  const cordRadius = treatment === 'hand_turned_ovoid' ? 0.0085 : 0.011;
  const cordBaseRgb: readonly [number, number, number] =
    treatment === 'hand_turned_ovoid' ? [0.58, 0.42, 0.25] : [0.40, 0.27, 0.17];

  for (let turn = 0; turn < cordTurns; turn++) {
    const turnFrac = turn / (cordTurns - 1) - 0.5;
    const vTurn = vCord + turnFrac * 0.026;
    const loopPts: THREE.Vector3[] = [];
    const loopSteps = 28;
    for (let k = 0; k < loopSteps; k++) {
      const theta = (k / loopSteps) * Math.PI * 2;
      const jarPt = evalJarSurface(theta, vTurn, height, maxR, profile, treatment, jarIndex);
      const jOffX = jarPt.x - Math.cos(theta) * jarPt.r;
      const jOffZ = jarPt.z - Math.sin(theta) * jarPt.r;
      // Slightly organic twine seating & twist ripple
      const rCord = jarPt.r + 0.011 + Math.sin(theta * 5 + turn * 2.1 + ph) * 0.0016;
      const yJitter = Math.sin(theta * 3 + turn * 1.7) * 0.003;
      const [wx, wy, wz] = toWorld(
        jOffX + Math.cos(theta) * rCord,
        jarPt.y + yJitter,
        jOffZ + Math.sin(theta) * rCord,
      );
      loopPts.push(new THREE.Vector3(wx, wy, wz));
    }
    const cordCurve = new THREE.CatmullRomCurve3(loopPts, true);
    const tube = new THREE.TubeGeometry(cordCurve, 32, cordRadius, 6, true);
    const tPos = tube.attributes.position;
    const tCol = new Float32Array(tPos.count * 3);
    for (let i = 0; i < tPos.count; i++) {
      // Subtle twisted hemp strand shading along the cord
      const strand = 0.82 + 0.22 * Math.sin(i * 1.35 + turn * 2.0);
      tCol[i * 3] = clamp01(cordBaseRgb[0] * strand);
      tCol[i * 3 + 1] = clamp01(cordBaseRgb[1] * strand);
      tCol[i * 3 + 2] = clamp01(cordBaseRgb[2] * strand);
    }
    tube.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
    parts.push({ geometry: tube });
  }

  // Sculpted reef knot & two hanging cord tails facing toward the room/walker
  const knotTheta = Math.PI * 1.15 - yawRad; // always faces nicely toward the walker side
  const knotJarPt = evalJarSurface(knotTheta, vCord, height, maxR, profile, treatment, jarIndex);
  const kOffX = knotJarPt.x - Math.cos(knotTheta) * knotJarPt.r;
  const kOffZ = knotJarPt.z - Math.sin(knotTheta) * knotJarPt.r;
  const knotR = knotJarPt.r + 0.020;
  const [kx, ky, kz] = toWorld(
    kOffX + Math.cos(knotTheta) * knotR,
    knotJarPt.y,
    kOffZ + Math.sin(knotTheta) * knotR,
  );

  // Double-lobe reef knot boss
  for (const side of [-1, 1]) {
    const lobeTheta = knotTheta + side * 0.065;
    const [lx, ly, lz] = toWorld(
      kOffX + Math.cos(lobeTheta) * (knotR + 0.003),
      knotJarPt.y + side * 0.004,
      kOffZ + Math.sin(lobeTheta) * (knotR + 0.003),
    );
    const knotGeom = new THREE.SphereGeometry(cordRadius * 1.45, 7, 6);
    knotGeom.scale(1.15, 0.85, 0.95);
    knotGeom.translate(lx, ly, lz);
    const kCount = knotGeom.attributes.position.count;
    const kCol = new Float32Array(kCount * 3);
    for (let i = 0; i < kCount; i++) {
      kCol[i * 3] = clamp01(cordBaseRgb[0] * 0.92);
      kCol[i * 3 + 1] = clamp01(cordBaseRgb[1] * 0.92);
      kCol[i * 3 + 2] = clamp01(cordBaseRgb[2] * 0.92);
    }
    knotGeom.setAttribute('color', new THREE.BufferAttribute(kCol, 3));
    parts.push({ geometry: knotGeom });
  }

  // Two short curved hanging cord tails dangling over the pleated cloth skirt
  for (const side of [-1, 1]) {
    const tailLen = side < 0 ? 0.095 : 0.072;
    const tailSpread = side * 0.14;
    const tPts: THREE.Vector3[] = [];
    for (let step = 0; step <= 4; step++) {
      const f = step / 4;
      const tTheta = knotTheta + tailSpread * f;
      const vTail = vCord - (tailLen * f) / height;
      const jPt = evalJarSurface(tTheta, vTail, height, maxR, profile, treatment, jarIndex);
      const jOX = jPt.x - Math.cos(tTheta) * jPt.r;
      const jOZ = jPt.z - Math.sin(tTheta) * jPt.r;
      const tR = jPt.r + 0.024 + Math.sin(f * Math.PI) * 0.018 + f * 0.012;
      const [wx, wy, wz] = toWorld(jOX + Math.cos(tTheta) * tR, jPt.y, jOZ + Math.sin(tTheta) * tR);
      tPts.push(new THREE.Vector3(wx, wy, wz));
    }
    // Anchor first point cleanly at knot center
    tPts[0].set(kx, ky, kz);
    const tailCurve = new THREE.CatmullRomCurve3(tPts);
    const tailGeom = new THREE.TubeGeometry(tailCurve, 8, cordRadius * 0.72, 5, false);
    const tcCount = tailGeom.attributes.position.count;
    const tcCol = new Float32Array(tcCount * 3);
    for (let i = 0; i < tcCount; i++) {
      tcCol[i * 3] = clamp01(cordBaseRgb[0] * 0.88);
      tcCol[i * 3 + 1] = clamp01(cordBaseRgb[1] * 0.88);
      tcCol[i * 3 + 2] = clamp01(cordBaseRgb[2] * 0.88);
    }
    tailGeom.setAttribute('color', new THREE.BufferAttribute(tcCol, 3));
    parts.push({ geometry: tailGeom });
  }

  return { parts, minClearanceMm: minClearanceM * 1000 };
}

function mergeColorParts(parts: readonly JarPart[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];

  for (const part of parts) {
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    if (part.matrix) g.applyMatrix4(part.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();

    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute | undefined;
    const col = g.attributes.color as THREE.BufferAttribute | undefined;

    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      colors.push(col ? col.getX(i) : 1, col ? col.getY(i) : 1, col ? col.getZ(i) : 1);
    }
    g.dispose();
    part.geometry.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Builds the merged clay jars geometry and tied linen+cord geometry for all requested specs.
 * Returns exact foot-contact metrics, cloth-to-shoulder clearance, and triangle/vertex counts.
 */
export function buildClayOfferingJars(options: ClayJarBuildOptions): ClayJarGeometryBundle {
  const { specs, floorLevel, tier, treatment } = options;
  const seg = TREASURY_TIER_CONFIG[tier].radialSegments;
  // Smooth silhouette while staying well inside unit triangle budget
  const radialSegs = Math.max(18, Math.round(seg * 1.55));
  const verticalSegs = tier === 'rough' ? 18 : tier === 'preview' ? 24 : 30;

  const profiles = treatment === 'hand_turned_ovoid' ? OVOID_PROFILES : LUGGED_PROFILES;
  const jarParts: JarPart[] = [];
  const clothParts: JarPart[] = [];
  const shadowParts: JarPart[] = [];
  const footContacts: ClayJarFootContactSample[] = [];
  let minClothClearanceMm = Number.POSITIVE_INFINITY;

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const profile = profiles[i % profiles.length];
    const builtJar = buildSingleClayJar(
      spec,
      i,
      floorLevel,
      radialSegs,
      verticalSegs,
      profile,
      treatment,
    );
    jarParts.push(...builtJar.parts);
    footContacts.push(builtJar.contact);

    // Soft-feathered floor contact shadow plane directly beneath each jar foot
    const shadowHalf = builtJar.contact.footRadiusMax * 1.95;
    const shPlane = new THREE.PlaneGeometry(shadowHalf * 2, shadowHalf * 2, 1, 1);
    shPlane.rotateX(-Math.PI / 2);
    shPlane.translate(spec.centre[0], floorLevel + 0.002, spec.centre[2]);
    shadowParts.push({ geometry: shPlane });

    const builtCloth = buildTiedJarClothAndCord(
      spec,
      i,
      floorLevel,
      builtJar.height,
      builtJar.maxR,
      profile,
      treatment,
      radialSegs,
    );
    clothParts.push(...builtCloth.parts);
    if (builtCloth.minClearanceMm < minClothClearanceMm) {
      minClothClearanceMm = builtCloth.minClearanceMm;
    }
  }

  const jarsGeometry = mergeColorParts(jarParts);
  const clothsGeometry = mergeColorParts(clothParts);
  const contactShadowGeometry = mergeColorParts(shadowParts);

  const jarVertices = jarsGeometry.attributes.position.count;
  const jarTriangles = Math.floor(jarVertices / 3);
  const clothVertices = clothsGeometry.attributes.position.count;
  const clothTriangles = Math.floor(clothVertices / 3);
  const shadowVertices = contactShadowGeometry.attributes.position.count;
  const shadowTriangles = Math.floor(shadowVertices / 3);

  return {
    jarsGeometry,
    clothsGeometry,
    contactShadowGeometry,
    footContacts,
    minClothClearanceMm,
    stats: {
      treatment,
      jarTriangles,
      jarVertices,
      clothTriangles,
      clothVertices,
      totalTriangles: jarTriangles + clothTriangles + shadowTriangles,
      totalVertices: jarVertices + clothVertices + shadowVertices,
      drawCalls: 3, // 1 merged clay jars + 1 merged tied linen/cord + 1 soft floor contact shadow mesh
    },
  };
}
