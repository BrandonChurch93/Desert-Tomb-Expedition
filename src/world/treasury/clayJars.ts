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

export type ClayJarTreatment =
  | 'hand_turned_ovoid'
  | 'lugged_amphora_limewash'
  | 'hand_turned_ovoid_r7';

/** Selected treatment for the integrated treasury offering jars (R6 variants preserved as independent controls). */
export const ACTIVE_CLAY_JAR_TREATMENT: ClayJarTreatment = 'hand_turned_ovoid_r7';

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
    // amphora_fg: sturdy ovoid, pale dusty buff-sandstone clay contrasting against the richer terracotta right jar (SR2 05)
    heightScale: 0.96,
    radiusScale: 0.98,
    bellyBias: 0.0,
    neckScale: 1.0,
    tiltX: 0.022,
    tiltZ: -0.015,
    phase: 0.4,
    tintRgb: [0.98, 1.05, 1.12],
    blushRgb: [0.84, 0.86, 0.88],
    clothTintRgb: [1.00, 1.00, 1.00],
  },
  {
    // amphora_mid: slightly taller & slimmer waist, richer warm terracotta kiln tone (SR2 05 front-right jar)
    heightScale: 1.04,
    radiusScale: 0.95,
    bellyBias: 0.03,
    neckScale: 0.96,
    tiltX: -0.018,
    tiltZ: 0.020,
    phase: 2.35,
    tintRgb: [0.82, 0.70, 0.60],
    blushRgb: [0.68, 0.50, 0.40],
    clothTintRgb: [0.93, 0.93, 0.92],
  },
  {
    // amphora_rear: squatter broader belly, cooler dusty ash-grey limestone clay
    heightScale: 0.92,
    radiusScale: 1.02,
    bellyBias: -0.025,
    neckScale: 1.04,
    tiltX: 0.014,
    tiltZ: 0.018,
    phase: 4.15,
    tintRgb: [0.72, 0.74, 0.76],
    blushRgb: [0.58, 0.58, 0.58],
    clothTintRgb: [0.87, 0.87, 0.88],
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

function createEmptyTexture(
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
    tex = new THREE.CanvasTexture(canvas);
  } else {
    tex = new THREE.DataTexture(new Uint8Array(size * size * 4), size, size, THREE.RGBAFormat);
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

function commitRgbaToTexture(tex: THREE.Texture, rgba: Uint8Array, size: number): void {
  if (typeof document !== 'undefined' && tex instanceof THREE.CanvasTexture) {
    const canvas = tex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(size, size);
      img.data.set(rgba);
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
      return;
    }
  }
  const dataTex = tex as THREE.DataTexture;
  if (dataTex.image && dataTex.image.data instanceof Uint8Array && dataTex.image.data.length === rgba.length) {
    dataTex.image.data.set(rgba);
  } else {
    dataTex.image = { data: rgba, width: size, height: size };
  }
  tex.needsUpdate = true;
}

function makeTexture(
  rgba: Uint8Array,
  size: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.Texture {
  const tex = createEmptyTexture(size, isColor, repeatX, repeatY);
  commitRgbaToTexture(tex, rgba, size);
  return tex;
}

function downsampleRgbaSquare(src: Uint8Array, srcSize: number, dstSize: number): Uint8Array {
  if (dstSize >= srcSize) return src;
  const out = new Uint8Array(dstSize * dstSize * 4);
  const scale = srcSize / dstSize;
  for (let y = 0; y < dstSize; y++) {
    const sy0 = Math.floor(y * scale);
    const sy1 = Math.max(sy0 + 1, Math.min(srcSize, Math.floor((y + 1) * scale)));
    for (let x = 0; x < dstSize; x++) {
      const sx0 = Math.floor(x * scale);
      const sx1 = Math.max(sx0 + 1, Math.min(srcSize, Math.floor((x + 1) * scale)));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          const i = (sy * srcSize + sx) * 4;
          r += src[i]; g += src[i + 1]; b += src[i + 2]; a += src[i + 3]; n++;
        }
      }
      const o = (y * dstSize + x) * 4;
      out[o] = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = Math.round(a / n);
    }
  }
  return out;
}

function buildPbrSet(
  tasks: Array<() => void> | null,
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
  roughSize = size,
  bumpSize = size,
): PbrTextureSet {
  const pixels = size * size;
  const colorData = new Uint8Array(pixels * 4);
  const roughData = new Uint8Array(pixels * 4);
  const bumpData = new Uint8Array(pixels * 4);
  const byteSize = (size * size + roughSize * roughSize + bumpSize * bumpSize) * 4;

  const fillBand = (yStart: number, yEnd: number, xStart: number, xEnd: number): void => {
    for (let y = yStart; y < yEnd; y++) {
      const v = y / size;
      for (let x = xStart; x < xEnd; x++) {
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
  };

  if (!tasks) {
    fillBand(0, size, 0, size);
    const finalRough = downsampleRgbaSquare(roughData, size, roughSize);
    const finalBump = downsampleRgbaSquare(bumpData, size, bumpSize);
    return {
      map: makeTexture(colorData, size, true, repeatX, repeatY),
      roughnessMap: makeTexture(finalRough, roughSize, false, repeatX, repeatY),
      bumpMap: makeTexture(finalBump, bumpSize, false, repeatX, repeatY),
      byteSize,
    };
  }

  const map = createEmptyTexture(size, true, repeatX, repeatY);
  const roughnessMap = createEmptyTexture(roughSize, false, repeatX, repeatY);
  const bumpMap = createEmptyTexture(bumpSize, false, repeatX, repeatY);

  const stripRows = size >= 256 ? 1 : 2;
  const bandW = size >= 512 ? 256 : size;
  for (let yStart = 0; yStart < size; yStart += stripRows) {
    const yEnd = Math.min(size, yStart + stripRows);
    for (let xStart = 0; xStart < size; xStart += bandW) {
      const xEnd = Math.min(size, xStart + bandW);
      tasks.push(() => fillBand(yStart, yEnd, xStart, xEnd));
    }
  }
  tasks.push(() => commitRgbaToTexture(map, colorData, size));
  tasks.push(() => {
    const finalRough = downsampleRgbaSquare(roughData, size, roughSize);
    commitRgbaToTexture(roughnessMap, finalRough, roughSize);
  });
  tasks.push(() => {
    const finalBump = downsampleRgbaSquare(bumpData, size, bumpSize);
    commitRgbaToTexture(bumpMap, finalBump, bumpSize);
  });

  return { map, roughnessMap, bumpMap, byteSize };
}

function createClayAndLinenSets(
  tasks: Array<() => void> | null,
  seed: number,
  tier: TreasuryTier,
  treatment: ClayJarTreatment,
): { readonly clay: PbrTextureSet; readonly linen: PbrTextureSet } {
  // Keep clay & linen weave maps at 256x256 on rough/preview (and 512x512 on film) so the
  // linen close-up stays crisp while the whole rough treasury room + mipmaps stays under 16 MB.
  const size = tier === 'film' ? 512 : 256;
  const isR7 = treatment === 'hand_turned_ovoid_r7';
  const hClay = hashString(`r6_clay_${isR7 ? 'hand_turned_ovoid' : treatment}`);
  const hLinen = hashString(`r6_linen_${isR7 ? 'hand_turned_ovoid' : treatment}`);

  const clay = buildPbrSet(tasks, size, (u, v) => {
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

    // Directional branching kiln hairline fissures (bold dark weathered cracks matching S05, zero closed blobs)
    const crackField1 = fbmTiled(seed, hClay ^ 0x9931, u * 1.4, v * 0.65, 6);
    const crackField2 = fbmTiled(seed, hClay ^ 0xaa47, u * 2.1 + 0.31, v * 0.85 + 0.17, 9);
    const crackMask = smoothstep(0.36, 0.64, fbmTiled(seed, hClay ^ 0x77c1, u, v, 3));
    const c1 = Math.abs(crackField1 - 0.5);
    const c2 = Math.abs(crackField2 - 0.5);
    const crackMain = c1 < 0.0155 ? (1.0 - c1 / 0.0155) * crackMask : 0;
    const crackBranch = c2 < 0.0105 ? (1.0 - c2 / 0.0105) * crackMask * 0.72 : 0;
    const crack =
      Math.max(crackMain, crackBranch) *
      smoothstep(0.06, 0.18, v) *
      (1 - smoothstep(0.80, 0.93, v));

    // Pale calcareous desert dust & mineral salt settling smoothly on upper shoulders and lower feet
    const vDust = v + (mottle - 0.5) * 0.14 + (kilnPatch - 0.5) * 0.08;
    const shoulderDust = smoothstep(0.44, 0.88, vDust);
    const footDust = 1 - smoothstep(0.02, 0.36, vDust);
    const dustMask = clamp01(
      (fineGrit - 0.5) * 0.22 +
        Math.max(0, -wheelWave) * 0.24 +
        shoulderDust * 0.78 +
        footDust * 0.48,
    );
    const footGrime = 1 - smoothstep(0.0, isR7 ? 0.08 : 0.10, v + (mottle - 0.5) * 0.05);
    const temperSpeck = temper > 0.86 ? 6 : temper < 0.14 ? -6 : 0;

    // Subtle kiln-fired clay micro-pores & fine weathered surface variation (natural earthenware, no blotches)
    const pitRawA = tiledNoise2D(seed, hClay ^ 0x4f3b, u, v, 56);
    const pitRawB = tiledNoise2D(seed, hClay ^ 0x8d27, u * 1.3 + 0.19, v * 1.3 + 0.43, 88);
    const microPit =
      isR7
        ? clamp01(smoothstep(0.86, 0.97, pitRawA) * 0.65 + smoothstep(0.88, 0.98, pitRawB) * 0.45)
        : 0;
    const spallField = isR7 ? fbmTiled(seed, hClay ^ 0x5e13, u, v, 8) : 0;
    const spallPocket = isR7 ? smoothstep(0.66, 0.84, spallField) * (1 - dustMask * 0.5) : 0;
    // Soft kiln-blush terracotta variation
    const glazePatch = isR7
      ? smoothstep(0.35, 0.75, kilnPatch * 0.56 + mottle * 0.44) *
        smoothstep(0.14, 0.44, v) *
        (1 - smoothstep(0.80, 0.94, v)) *
        (1 - dustMask * 0.65) *
        (1 - crack * 0.6)
      : 0;

    let r: number;
    let g: number;
    let b: number;

    if (treatment === 'hand_turned_ovoid' || treatment === 'hand_turned_ovoid_r7') {
      // Smooth weathered matte terracotta & chalky desert buff (even kiln tone, tactile wheel rings, natural dust gradient)
      const clayTone = 0.5 + (mottle - 0.5) * 0.28 + (kilnPatch - 0.5) * 0.24;
      r = 142 + clayTone * 20 + wheelBand * 28 + (fineGrit - 0.5) * 11 + temperSpeck;
      g = 130 + clayTone * 18 + wheelBand * 25 + (fineGrit - 0.5) * 10 + temperSpeck * 0.92;
      b = 116 + clayTone * 16 + wheelBand * 22 + (fineGrit - 0.5) * 9 + temperSpeck * 0.84;

      if (isR7) {
        // Gentle warm kiln-blush terracotta variation + very soft surface wear
        r = lerp(r, r * 1.09 + 8, glazePatch * 0.36);
        g = lerp(g, g * 1.02 + 2, glazePatch * 0.36);
        b = lerp(b, b * 0.94 - 2, glazePatch * 0.36);
        const spallDark = 1 - spallPocket * 0.07;
        r *= spallDark;
        g *= spallDark * 0.98;
        b *= spallDark * 0.96;
      }

      // Smooth calcareous limestone dust settling on upper shoulders, lower feet, and wheel grooves
      const dustBlend = dustMask * (isR7 ? 0.58 : 0.50);
      r = lerp(r, 196, dustBlend);
      g = lerp(g, 188, dustBlend);
      b = lerp(b, 172, dustBlend);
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

    // Subtle tight foot contact shadow, kiln-fire soot mottling, fine clay pores & crisp hairline crazing (SR2 05)
    const grimeFactor = 1 - footGrime * (isR7 ? 0.38 : 0.26);
    const sootFactor = isR7 ? 1 - smoothstep(0.54, 0.84, kilnPatch) * 0.28 : 1;
    const crackFactor = 1 - crack * (isR7 ? 0.56 : 0.36);
    const pitFactor = 1 - microPit * 0.14;
    r = r * grimeFactor * sootFactor * crackFactor * pitFactor;
    g = g * grimeFactor * sootFactor * crackFactor * pitFactor;
    b = b * grimeFactor * sootFactor * crackFactor * pitFactor;

    const bump = clamp01(
      0.54 +
        wheelBand * 2.05 +
        (fineGrit - 0.5) * 0.32 -
        crack * 0.54 -
        microPit * 0.36 -
        spallPocket * 0.24,
    );
    const baseRough = isR7
      ? lerp(0.95, 0.56, glazePatch) + (1 - fineGrit) * 0.05 + crack * 0.07 + microPit * 0.08 + dustMask * 0.06
      : 0.92 + (1 - fineGrit) * 0.06 + crack * 0.06 + dustMask * 0.04;
    const rough = clamp01(baseRough);
    return { r, g, b, rough, bump };
  }, 1, 1, tier === 'rough' ? 128 : size, tier === 'rough' ? 128 : size);

  // Fine ancient Egyptian flax linen (high-frequency ~1.5-2 mm threads, NO coarse gingham checkerboard!)
  const linen = buildPbrSet(
    tasks,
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
        smoothstep(0.68, 0.92, tiledNoise2D(seed, hLinen ^ 0x91e, u * 0.5, v * 2.0, 20)) * 0.20;
      const weave = (warp * 0.52 + weft * 0.48 - 0.5) * 0.24 + slub;

      // Dusty aged unbleached flax linen (dry woven stone-flax on R7 so it reads as authentic woven cloth)
      const baseTone = isR7
        ? 0.96 + (mottle - 0.5) * 0.20 + (stain - 0.5) * 0.14
        : 0.86 + (mottle - 0.5) * 0.18 + (stain - 0.5) * 0.14;
      const r = ((isR7 ? 205 : 166) + weave * 54) * baseTone;
      const g = ((isR7 ? 204 : 162) + weave * 50) * baseTone;
      const b = ((isR7 ? 197 : 152) + weave * 44) * baseTone;

      const bump = clamp01(0.5 + weave * 1.45 + (fine - 0.5) * 0.18);
      const rough = clamp01(0.92 + (1 - mottle) * 0.06);
      return { r, g, b, rough, bump };
    },
    2,
    2,
    tier === 'rough' ? 128 : size,
    size,
  );

  return { clay, linen };
}

/**
 * Enqueue procedural clay-jar and flax-linen PBR texture generation onto a shared
 * time-sliced task queue (Ruling 504x). Allocates empty THREE.Texture shells immediately
 * with identical dimensions and formats, and fills/commits pixel rows via `tasks`.
 */
export function enqueueClayJarTextures(
  tasks: Array<() => void>,
  seed: number,
  tier: TreasuryTier,
  treatment: ClayJarTreatment,
): { readonly clay: PbrTextureSet; readonly linen: PbrTextureSet } {
  return createClayAndLinenSets(tasks, seed, tier, treatment);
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
  const isR7 = treatment === 'hand_turned_ovoid_r7';
  const { clay, linen } = createClayAndLinenSets(null, seed, tier, treatment);

  // Soft-feathered 64x64 radial floor contact shadow texture (16 KB, zero hard edge)
  const shSize = 64;
  const shData = new Uint8Array(shSize * shSize * 4);
  for (let y = 0; y < shSize; y++) {
    const dy = (y + 0.5) / shSize * 2 - 1;
    for (let x = 0; x < shSize; x++) {
      const dx = (x + 0.5) / shSize * 2 - 1;
      const dist = Math.hypot(dx, dy);
      let alpha: number;
      if (isR7) {
        // R7: softer, subtler Gaussian ambient contact shadow (no dark solid ring around feet)
        const falloff = 1 - smoothstep(0.32, 0.96, dist);
        alpha = Math.exp(-2.6 * dist * dist) * falloff * 0.30;
      } else {
        // R6 control preserved verbatim
        const core = 1 - smoothstep(0.45, 0.98, dist);
        alpha = core * core * 0.62;
      }
      const idx = (y * shSize + x) * 4;
      shData[idx] = 34;
      shData[idx + 1] = 26;
      shData[idx + 2] = 17;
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
export function createClayJarMaterials(
  textures: {
    readonly clay: PbrTextureSet;
    readonly linen: PbrTextureSet;
    readonly contactShadowMap?: THREE.Texture;
  },
  tier: TreasuryTier = 'film',
): {
  readonly clayMaterial: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  readonly clothMaterial: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  readonly contactShadowMaterial: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
  readonly dispose: () => void;
} {
  const isRough = tier === 'rough';
  const clayMaterial = isRough
    ? new THREE.MeshLambertMaterial({
        name: 'treasury_clay_amphora',
        color: 0xcad4de,
        map: textures.clay.map,
        vertexColors: true,
      })
    : new THREE.MeshStandardMaterial({
        name: 'treasury_clay_amphora',
        color: 0xcad4de,
        map: textures.clay.map,
        roughnessMap: textures.clay.roughnessMap,
        bumpMap: textures.clay.bumpMap,
        bumpScale: 0.118,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.0,
      });

  const clothMaterial = isRough
    ? new THREE.MeshLambertMaterial({
        name: 'treasury_linen_cloth',
        color: 0xd8e4ea,
        map: textures.linen.map,
        vertexColors: true,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshStandardMaterial({
        name: 'treasury_linen_cloth',
        color: 0xd8e4ea,
        map: textures.linen.map,
        roughnessMap: textures.linen.roughnessMap,
        bumpMap: textures.linen.bumpMap,
        bumpScale: 0.036,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });

  // Grounded dark contact shadow collars hugging each amphora foot onto the limestone flagstones
  const contactShadowMaterial = isRough
    ? new THREE.MeshLambertMaterial({
        name: 'treasury_amphora_dust_drift',
        color: 0x2e261e,
        vertexColors: true,
      })
    : new THREE.MeshStandardMaterial({
        name: 'treasury_amphora_dust_drift',
        color: 0x2e261e,
        vertexColors: true,
        roughness: 0.98,
        metalness: 0.0,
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
      : treatment === 'hand_turned_ovoid_r7'
        ? [
            [0.0, 0.54], // flat trimmed ring foot resting flush on floor
            [0.025, 0.555], // gentle foot-ring lip
            [0.055, 0.535], // soft foot transition
            [0.14, 0.67], // lower belly flare
            [0.28, 0.85], // mid-lower wall
            [0.44 + bellyBias, 0.99], // full ovoid belly
            [0.58 + bellyBias * 0.7, 1.0], // upper belly
            [0.72, 0.87], // rounded shoulder
            [0.82, 0.62 * neckScale], // soft shoulder-to-neck curve
            [0.88, 0.505 * neckScale], // concave neck waist where cord cinches
            [0.94, 0.525 * neckScale], // gentle upper neck
            [0.978, 0.552 * neckScale], // modest rounded clay lip (avoids mushroom hat!)
            [1.0, 0.515 * neckScale], // soft rounded mouth rim top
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
  const ribAmp = treatment === 'lugged_amphora_limewash' ? 0.018 : 0.014;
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

      // Per-jar firing blush, soft warped shoulder/foot dust gradient, and feathered under-cloth shadow
      const vWarp =
        v +
        0.055 * Math.sin(theta * 3 + profile.phase) +
        0.032 * Math.cos(theta * 5 - profile.phase * 1.3);
      const blushSide = clamp01(0.5 + 0.5 * Math.cos(theta - profile.phase - 0.8));
      const blushAmt = blushSide * smoothstep(0.18, 0.65, vWarp) * (1 - smoothstep(0.74, 0.92, vWarp)) * 0.38;
      const footAO =
        treatment === 'hand_turned_ovoid_r7'
          ? lerp(0.92, 1.0, smoothstep(0.0, 0.08, v))
          : lerp(0.52, 1.0, smoothstep(0.0, 0.14, v));
      const neckShadow = lerp(1.0, 0.82, smoothstep(0.74, 0.94, vWarp));
      const ribShade = 1.0 + pt.rib * 3.8;
      const ao = footAO * neckShadow * ribShade;

      // Settled limestone silt brightening shoulders & lower feet smoothly into the clay belly
      const vDust =
        treatment === 'hand_turned_ovoid_r7'
          ? clamp01(smoothstep(0.46, 0.88, vWarp) * 0.30 + (1 - smoothstep(0.04, 0.32, vWarp)) * 0.18)
          : 0;
      const baseR = lerp(profile.tintRgb[0], profile.blushRgb[0], blushAmt);
      const baseG = lerp(profile.tintRgb[1], profile.blushRgb[1], blushAmt);
      const baseB = lerp(profile.tintRgb[2], profile.blushRgb[2], blushAmt);
      const cr = clamp01(lerp(baseR, 0.92, vDust) * ao);
      const cg = clamp01(lerp(baseG, 0.89, vDust) * ao);
      const cb = clamp01(lerp(baseB, 0.83, vDust) * ao);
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

  // Flat bottom base closure disc seated cleanly at y = floorLevel.
  // In R7, duplicate the bottom ring vertices so the downward-facing base disc does NOT
  // pull the outer foot wall's smooth vertex normals downward into a dark solid edge.
  if (treatment === 'hand_turned_ovoid_r7') {
    const centerIdx = positions.length / 3;
    positions.push(cx, floorLevel, cz);
    uvs.push(0.5, 0.0);
    colors.push(0.45, 0.36, 0.28);
    const ringStart = positions.length / 3;
    for (let col = 0; col <= cols; col++) {
      const src = col * 3;
      positions.push(positions[src], positions[src + 1], positions[src + 2]);
      uvs.push(uvs[col * 2], uvs[col * 2 + 1]);
      colors.push(colors[src], colors[src + 1], colors[src + 2]);
    }
    for (let col = 0; col < cols; col++) {
      indices.push(centerIdx, ringStart + col, ringStart + col + 1);
    }
  } else {
    const centerIdx = positions.length / 3;
    positions.push(cx, floorLevel, cz);
    uvs.push(0.5, 0.0);
    colors.push(0.35, 0.28, 0.22);
    for (let col = 0; col < cols; col++) {
      indices.push(centerIdx, col, col + 1);
    }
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

      // 4 square-cloth corner lobes (longer hanging corners vs shorter mid-edges; R7 uses organic 4-corner drape instead of a 5-lobe sine wave)
      const cornerWave =
        treatment === 'hand_turned_ovoid'
          ? Math.pow(Math.abs(Math.cos(theta * 2 + ph * 0.45)), 1.6)
          : treatment === 'hand_turned_ovoid_r7'
            ? clamp01(
                Math.pow(Math.abs(Math.cos(theta * 2 + ph * 0.45)), 1.45) * 0.82 +
                  0.18 * (0.5 + 0.5 * Math.sin(theta * 3 - ph * 0.9)),
              )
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
            : treatment === 'hand_turned_ovoid_r7'
              ? lerp(0.095, 0.185, cornerWave)
              : lerp(0.085, 0.135, cornerWave);
        const vJar = vCord - skirtT * maxDropV;
        const jarPt = evalJarSurface(theta, vJar, height, maxR, profile, treatment, jarIndex);
        const jOffX = jarPt.x - Math.cos(theta) * jarPt.r;
        const jOffZ = jarPt.z - Math.sin(theta) * jarPt.r;

        // Cloth flares gently out right below the tight cord, then gravity pulls it down near the shoulder!
        const baseClearance =
          treatment === 'hand_turned_ovoid' || treatment === 'hand_turned_ovoid_r7'
            ? 0.007 + Math.sin(skirtT * Math.PI * 0.75) * 0.017 + skirtT * 0.011
            : 0.007 + skirtT * 0.028;
        const foldDepth = (0.006 + skirtT * 0.017) * (0.65 + 0.35 * cornerWave);
        const clearance = baseClearance + (pleat * 0.5 + 0.5) * foldDepth;

        if (clearance < minClearanceM) minClearanceM = clearance;

        const rCloth = jarPt.r + clearance;
        lx = jOffX + Math.cos(theta) * rCloth;
        lz = jOffZ + Math.sin(theta) * rCloth;
        // Slight scalloped hem wave along the draped edge
        ly = jarPt.y + Math.sin(skirtT * Math.PI) * pleat * 0.004;

        // Deep AO right under the cord, brightening over convex pleat crests; sun-bleached dusty hem on R7
        const underCordAO = lerp(0.60, 0.98, smoothstep(0.0, 0.36, skirtT));
        const hemDust =
          treatment === 'hand_turned_ovoid_r7'
            ? lerp(0.96, 1.06, smoothstep(0.55, 1.0, skirtT))
            : lerp(1.0, 0.84, smoothstep(0.70, 1.0, skirtT));
        creaseAO = underCordAO * hemDust * (0.92 + pleat * 0.14);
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
 * R7 cloth mouth & modest twine fastening builder:
 * - Eliminates the flat-topped drum hat by rounding thin linen smoothly over the clay rim
 *   with a gentle hollow mouth sag and crisp radial tension creases.
 * - Makes cord pressure legible via a tight neck pinch + soft fabric gathers immediately above/below.
 * - Softens the neck-to-shoulder drop into a gravity-hugging drape with thin visible perimeter.
 * - Breaks repeated hems with distinct per-jar asymmetric corner angles & unequal drop lengths.
 * - Keeps the twine and knot a modest, compact fastening with short gravity-drooping ends.
 * - Scales invisible tiny thread subdivisions down on 'rough' tier while preserving silhouette & draw count.
 */
function buildTiedJarClothAndCordR7(
  spec: AmphoraSpec,
  jarIndex: number,
  floorLevel: number,
  height: number,
  maxR: number,
  profile: JarIndividualProfile,
  radialSegs: number,
  tier: TreasuryTier,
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

  const isRough = tier === 'rough';
  const cols = isRough ? 14 : Math.max(28, radialSegs * 2);
  const capRows = isRough ? 2 : 7;
  const neckRows = isRough ? 1 : 4;
  const skirtRows = isRough ? 3 : 9;
  const totalRows = capRows + neckRows + skirtRows;

  const ph = profile.phase + jarIndex * 1.19;
  const vCord = 0.878;

  // Distinct per-jar asymmetric corner angles & drop weights so no two hems repeat
  const hemConfigs: ReadonlyArray<{
    readonly angles: readonly [number, number, number, number];
    readonly drops: readonly [number, number, number, number];
    readonly tuckAngle: number;
    readonly baseDrop: number;
  }> = [
    {
      // amphora_fg: skewed square linen with one long front-left corner and a tucked rear edge
      angles: [0.32, 1.88, 3.55, 5.02],
      drops: [0.195, 0.135, 0.175, 0.118],
      tuckAngle: 2.65,
      baseDrop: 0.082,
    },
    {
      // amphora_mid: higher draped front corner, longer right-side hang, softer diagonal bias
      angles: [0.88, 2.38, 3.92, 5.58],
      drops: [0.128, 0.205, 0.145, 0.180],
      tuckAngle: 0.18,
      baseDrop: 0.074,
    },
    {
      // amphora_rear: slightly shorter overall cloth with irregular folded corner
      angles: [0.55, 2.15, 3.68, 5.24],
      drops: [0.165, 0.115, 0.190, 0.132],
      tuckAngle: 4.45,
      baseDrop: 0.078,
    },
  ];
  const hem = hemConfigs[jarIndex % hemConfigs.length];

  const evalHemDropV = (theta: number): number => {
    let drop = hem.baseDrop;
    for (let k = 0; k < 4; k++) {
      let d = theta - hem.angles[k];
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const lobe = Math.exp(-d * d * 2.8);
      drop += (hem.drops[k] - hem.baseDrop) * lobe;
    }
    // Irregular tucked-up pinch on one side breaks periodic symmetry
    let dt = theta - hem.tuckAngle;
    dt = Math.atan2(Math.sin(dt), Math.cos(dt));
    drop -= Math.exp(-dt * dt * 5.2) * 0.026;
    // Fine organic linen hem ripple
    drop += Math.sin(theta * 5 + ph) * 0.008 + Math.cos(theta * 9 - ph * 1.4) * 0.005;
    return Math.max(0.064, drop);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const localGrid: Array<[number, number, number]> = [];
  // Track true physical surface arc-length along each radial column so planar linen UVs stay
  // 1:1 isotropic across the mouth cap, rim rollover, neck, and skirt (eliminating pole UV pinch).
  const colArcLen = new Float64Array(cols + 1);
  const clothSpanM = 0.86;
  let minClearanceM = Number.POSITIVE_INFINITY;

  for (let row = 0; row <= totalRows; row++) {
    const s = row / totalRows;
    for (let col = 0; col <= cols; col++) {
      const u = col / cols;
      const theta = u * Math.PI * 2;

      // Single phase-warped pinched-ridge field modulated multiplicatively by cloth corner
      // proximity: guarantees true 0.0 tucked valleys between sharp asymmetric linen crests
      // (8 organic gathers resolved cleanly at both rough cols=26 and film cols=64) so live
      // torchlight catches bright ridge flanks against deep shadowed tuck valleys on entry & return.
      const warpedTheta =
        theta + Math.sin(theta * 2 + ph) * 0.24 + Math.cos(theta * 3 - ph * 0.7) * 0.14;
      const basePleat = Math.pow(1 - Math.abs(Math.sin(warpedTheta * 4.0 + ph * 0.5)), 2.1);
      let cornerWeight = 0.62;
      for (let k = 0; k < 4; k++) {
        let dc = theta - hem.angles[k];
        dc = Math.atan2(Math.sin(dc), Math.cos(dc));
        const lobe =
          Math.exp(-dc * dc * 3.6) * (0.55 + 0.45 * ((hem.drops[k] - hem.baseDrop) / 0.13));
        cornerWeight = Math.max(cornerWeight, 0.62 + lobe * 0.52);
      }
      // Suppress ridge right inside the irregular tucked-up pinch so that tuck reads as a deep crease
      let dtuck = theta - hem.tuckAngle;
      dtuck = Math.atan2(Math.sin(dtuck), Math.cos(dtuck));
      const tuckSuppress = 1 - Math.exp(-dtuck * dtuck * 7.5) * 0.76;
      const ridgePleat = clamp01(basePleat * cornerWeight * tuckSuppress);
      const pleat = ridgePleat * 2 - 1; // signed [-1, +1] for cap & neck gather continuity

      let lx: number;
      let ly: number;
      let lz: number;
      let creaseAO: number;

      if (row <= capRows) {
        // Continuous rounded mouth-to-neck rollover with concave central gravity sag:
        // - Inside the hollow jar mouth (r < innerMouthR), thin linen sags gently downward (-16 mm).
        // - Over the clay rim (v = 0.978..1.00), the cloth crests cleanly +5 mm ABOVE the clay lip
        //   and rolls smoothly around a rounded arc OUTSIDE the lip (+4 mm radial clearance)
        //   with radial tension gathers that break up the rigid drumhead highlight.
        const t = row / capRows;
        const rimPt = evalJarSurface(theta, 0.978, height, maxR, profile, 'hand_turned_ovoid_r7', jarIndex);
        const topOffX = rimPt.x - Math.cos(theta) * rimPt.r;
        const topOffZ = rimPt.z - Math.sin(theta) * rimPt.r;
        const lipOuterR = rimPt.r + 0.0042; // thin ~4 mm fabric outside clay lip
        const rollRadius = 0.016; // smooth rounded lip rollover centered safely inside the clay lip
        const rollVertScale = 1.15;
        const arcCenterR = Math.max(0.02, lipOuterR - rollRadius);
        const arcCenterY = height + 0.005 - rollRadius * rollVertScale; // exact C0 match at f=0 (+5 mm above clay top!)

        let rCap: number;
        let yCap: number;
        if (t <= 0.48) {
          // Concave gravity sag inside the open hollow mouth, rising smoothly to the rounded lip crest
          const f = t / 0.48;
          rCap = arcCenterR * f;
          const sag = -(1 - f * f) * 0.016; // 16 mm hollow mouth sag inside open neck
          const radialFlute = f * (1 - f * 0.20) * pleat * 0.0042;
          yCap = height + 0.005 + sag + radialFlute;
          // R19 pole-shading-only treatment: lift inner-cap center AO from dark 0.70 bullseye and
          // attenuate azimuthal pleat shading to 0 at the rCap=0 pole so coincident pole vertices share one shade.
          creaseAO =
            lerp(0.92, 0.98, smoothstep(0.0, 0.90, f)) +
            (ridgePleat - 0.35) * 0.14 * smoothstep(0.25, 0.95, f);
        } else {
          // Smooth rounded rollover over the clay rim down into upper neck (0° -> 108°)
          const f = (t - 0.48) / 0.52;
          const arcAngle = f * (Math.PI * 0.60);
          rCap = arcCenterR + Math.sin(arcAngle) * rollRadius + f * ridgePleat * 0.0062;
          yCap = arcCenterY + Math.cos(arcAngle) * rollRadius * rollVertScale + pleat * 0.0028 * f;
          // Warmly lit over the rounded lip crest, easing into deeper gather shadow toward the neck cinch
          creaseAO = lerp(0.99, 0.74, smoothstep(0.28, 1.0, f)) * lerp(0.70, 1.06, ridgePleat);
        }

        lx = topOffX + Math.cos(theta) * rCap;
        lz = topOffZ + Math.sin(theta) * rCap;
        ly = yCap;
      } else if (row <= capRows + neckRows) {
        // Upper neck gather tapering smoothly inward from the rollover bottom into the tight cord waist
        const nt = (row - capRows) / neckRows;
        const vJar = lerp(0.972, vCord, nt);
        const jarPt = evalJarSurface(theta, vJar, height, maxR, profile, 'hand_turned_ovoid_r7', jarIndex);
        const jOffX = jarPt.x - Math.cos(theta) * jarPt.r;
        const jOffZ = jarPt.z - Math.sin(theta) * jarPt.r;
        // Soft gather fullness just above the cord, then tight inward pinch directly under the twine
        const neckSagitta = jarPt.r * (1 - Math.cos(Math.PI / cols));
        const aboveCordGather = Math.sin(nt * Math.PI) * 0.0038;
        const cinchClearance =
          neckSagitta + lerp(0.0038, 0.0026, nt) + aboveCordGather + ridgePleat * lerp(0.0072, 0.0034, nt);
        const rCloth = jarPt.r + cinchClearance;
        lx = jOffX + Math.cos(theta) * rCloth;
        lz = jOffZ + Math.sin(theta) * rCloth;
        ly = jarPt.y;
        // Legible cord-cinch crease AO right under the twine with deep valley contrast
        creaseAO = lerp(0.82, 0.28, nt * nt) * lerp(0.54, 1.14, ridgePleat);
      } else {
        // Pinched gravity-draped linen skirt: tucked valleys hug the clay shoulder tightly while
        // crisp corner-aligned ridges flare cleanly outward to catch warm torchlight against shadow.
        const st = (row - capRows - neckRows) / skirtRows;
        const maxDropV = evalHemDropV(theta);
        const vJar = vCord - st * maxDropV;
        const jarPt = evalJarSurface(theta, vJar, height, maxR, profile, 'hand_turned_ovoid_r7', jarIndex);
        const jOffX = jarPt.x - Math.cos(theta) * jarPt.r;
        const jOffZ = jarPt.z - Math.sin(theta) * jarPt.r;

        // Valleys stay tightly seated with sagitta compensation so straight triangle chords never
        // dip into the convex clay shoulder; pinched ridges flare cleanly into the draped hem corners.
        const chordSagitta = jarPt.r * (1 - Math.cos(Math.PI / cols));
        const belowCordRelease = Math.sin(Math.min(1, st * 2.1) * Math.PI) * 0.0044;
        const hemTaper = 1 - smoothstep(0.78, 1.0, st) * 0.16;
        const baseClearance = chordSagitta + (0.0044 + belowCordRelease + st * 0.0012) * hemTaper;
        const foldAmp = (0.0075 + st * 0.0175) * hemTaper * (0.76 + 0.30 * (maxDropV / 0.18));
        const clearance = baseClearance + ridgePleat * foldAmp;

        if (clearance < minClearanceM) minClearanceM = clearance;

        const rCloth = jarPt.r + clearance;
        lx = jOffX + Math.cos(theta) * rCloth;
        lz = jOffZ + Math.sin(theta) * rCloth;
        // Keep ly locked to the evaluated jar surface height so sloped shoulders never poke through
        ly = jarPt.y;

        // Deep under-cord tuck occlusion in valleys; warm torch-catching flax along pinched crests
        const underCordAO = lerp(0.22, 0.98, smoothstep(0.0, 0.38, st));
        const valleyContrast = lerp(0.24, 1.14, Math.pow(ridgePleat, 1.18));
        const hemSoftness = lerp(1.0, 0.78, smoothstep(0.80, 1.0, st));
        creaseAO = underCordAO * valleyContrast * hemSoftness;
      }

      localGrid.push([lx, ly, lz]);
      if (row > 0) {
        const prev = localGrid[(row - 1) * (cols + 1) + col];
        colArcLen[col] += Math.hypot(lx - prev[0], ly - prev[1], lz - prev[2]);
      }
      const uvDist = colArcLen[col] / clothSpanM;
      uvs.push(0.5 + Math.cos(theta) * uvDist, 0.5 + Math.sin(theta) * uvDist);

      const shade = clamp01(creaseAO);
      colors.push(
        clamp01(profile.clothTintRgb[0] * shade),
        clamp01(profile.clothTintRgb[1] * shade),
        clamp01(profile.clothTintRgb[2] * shade),
      );
    }
  }

  // Exact 2-pass triangle-midpoint clearance guarantee across neck & skirt quads:
  // Any horizontal, vertical, or diagonal chord spanning the convex clay shoulder bulge
  // that dips below 2.8 mm clearance pushes its spanning vertices outward by the exact shortfall.
  const stride = cols + 1;
  const minMidpointClearanceM = 0.0028;
  const evalLocalClearance = (px: number, py: number, pz: number): number => {
    const v = Math.max(0.05, Math.min(0.995, py / height));
    const th = Math.atan2(pz, px);
    const jPt = evalJarSurface(th, v, height, maxR, profile, 'hand_turned_ovoid_r7', jarIndex);
    const jOX = jPt.x - Math.cos(th) * jPt.r;
    const jOZ = jPt.z - Math.sin(th) * jPt.r;
    return Math.hypot(px - jOX, pz - jOZ) - jPt.r;
  };
  const pushVertexOut = (idx: number, delta: number): void => {
    const p = localGrid[idx];
    const r = Math.hypot(p[0], p[2]);
    if (r < 1e-5) return;
    const scale = (r + delta) / r;
    p[0] *= scale;
    p[2] *= scale;
  };
  const syncSeamRow = (row: number): void => {
    const a = localGrid[row * stride];
    const b = localGrid[row * stride + cols];
    const ra = Math.hypot(a[0], a[2]);
    const rb = Math.hypot(b[0], b[2]);
    if (rb > ra) {
      a[0] = b[0];
      a[2] = b[2];
    } else {
      b[0] = a[0];
      b[2] = a[2];
    }
  };
  for (let pass = 0; pass < 3; pass++) {
    for (let row = capRows; row < totalRows; row++) {
      for (let col = 0; col < cols; col++) {
        const ia = row * stride + col;
        const ib = ia + 1;
        const ic = ia + stride;
        const id = ic + 1;
        const pa = localGrid[ia];
        const pb = localGrid[ib];
        const pc = localGrid[ic];
        const pd = localGrid[id];
        const checks: ReadonlyArray<readonly [number, number, number, readonly number[]]> = [
          [(pa[0] + pb[0]) * 0.5, (pa[1] + pb[1]) * 0.5, (pa[2] + pb[2]) * 0.5, [ia, ib]],
          [(pc[0] + pd[0]) * 0.5, (pc[1] + pd[1]) * 0.5, (pc[2] + pd[2]) * 0.5, [ic, id]],
          [(pa[0] + pc[0]) * 0.5, (pa[1] + pc[1]) * 0.5, (pa[2] + pc[2]) * 0.5, [ia, ic]],
          [(pb[0] + pd[0]) * 0.5, (pb[1] + pd[1]) * 0.5, (pb[2] + pd[2]) * 0.5, [ib, id]],
          [(pb[0] + pc[0]) * 0.5, (pb[1] + pc[1]) * 0.5, (pb[2] + pc[2]) * 0.5, [ib, ic]],
          [
            (pa[0] + pb[0] + pc[0] + pd[0]) * 0.25,
            (pa[1] + pb[1] + pc[1] + pd[1]) * 0.25,
            (pa[2] + pb[2] + pc[2] + pd[2]) * 0.25,
            [ia, ib, ic, id],
          ],
        ];
        for (const [mx, my, mz, verts] of checks) {
          const gap = evalLocalClearance(mx, my, mz);
          if (gap < minMidpointClearanceM) {
            const shortfall = minMidpointClearanceM - gap + 0.0005;
            for (const vi of verts) pushVertexOut(vi, shortfall);
          }
        }
      }
      syncSeamRow(row);
    }
    syncSeamRow(totalRows);
  }

  // Record true worst-case midpoint clearance across all skirt quads after push-out
  let minMidGapM = Number.POSITIVE_INFINITY;
  for (let row = capRows + neckRows; row < totalRows; row++) {
    for (let col = 0; col < cols; col++) {
      const ia = row * stride + col;
      const ib = ia + 1;
      const ic = ia + stride;
      const id = ic + 1;
      const pa = localGrid[ia];
      const pb = localGrid[ib];
      const pc = localGrid[ic];
      const pd = localGrid[id];
      for (const [mx, my, mz] of [
        [(pa[0] + pb[0]) * 0.5, (pa[1] + pb[1]) * 0.5, (pa[2] + pb[2]) * 0.5],
        [(pc[0] + pd[0]) * 0.5, (pc[1] + pd[1]) * 0.5, (pc[2] + pd[2]) * 0.5],
        [(pa[0] + pc[0]) * 0.5, (pa[1] + pc[1]) * 0.5, (pa[2] + pc[2]) * 0.5],
        [(pb[0] + pc[0]) * 0.5, (pb[1] + pc[1]) * 0.5, (pb[2] + pc[2]) * 0.5],
      ]) {
        const g = evalLocalClearance(mx, my, mz);
        if (g < minMidGapM) minMidGapM = g;
      }
    }
  }
  if (minMidGapM < minClearanceM) minClearanceM = minMidGapM;

  for (const [lx, ly, lz] of localGrid) {
    const [wx, wy, wz] = toWorld(lx, ly, lz);
    positions.push(wx, wy, wz);
  }

  for (let row = 0; row < totalRows; row++) {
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

  // R19 pole-shading-only treatment: unify the coincident row=0 pole vertex normals into one shared
  // smooth average normal so individual wedge normals around rCap=0 cannot form a radial shading star.
  const normAttr = clothGeom.getAttribute('normal') as THREE.BufferAttribute;
  let pnx = 0;
  let pny = 0;
  let pnz = 0;
  for (let col = 0; col < cols; col++) {
    pnx += normAttr.getX(col);
    pny += normAttr.getY(col);
    pnz += normAttr.getZ(col);
  }
  const pnLen = Math.hypot(pnx, pny, pnz) || 1;
  pnx /= pnLen;
  pny /= pnLen;
  pnz /= pnLen;
  for (let col = 0; col <= cols; col++) {
    normAttr.setXYZ(col, pnx, pny, pnz);
  }
  normAttr.needsUpdate = true;

  const parts: JarPart[] = [{ geometry: clothGeom }];

  // Modest slim hemp twine binding (2 crisp tight turns on preview/film; 1 fuller turn on rough) + compact fastening knot
  const cordTurns = isRough ? 1 : 2;
  const cordRadius = isRough ? 0.0068 : 0.0054;
  const cordBaseRgb: readonly [number, number, number] = [0.24, 0.17, 0.11];
  const cordTubularSegs = isRough ? 20 : 28;
  const cordRadialSegs = isRough ? 4 : 6;

  for (let turn = 0; turn < cordTurns; turn++) {
    const turnFrac = cordTurns > 1 ? turn / (cordTurns - 1) - 0.5 : 0;
    const vTurn = vCord + turnFrac * 0.015;
    const loopPts: THREE.Vector3[] = [];
    const loopSteps = isRough ? 20 : 24;
    for (let k = 0; k < loopSteps; k++) {
      const theta = (k / loopSteps) * Math.PI * 2;
      const jarPt = evalJarSurface(theta, vTurn, height, maxR, profile, 'hand_turned_ovoid_r7', jarIndex);
      const jOffX = jarPt.x - Math.cos(theta) * jarPt.r;
      const jOffZ = jarPt.z - Math.sin(theta) * jarPt.r;
      // Continuous cord seated cleanly outside the pinched cloth pleats so it never clips into beads
      const rCord = jarPt.r + 0.0135 + Math.sin(theta * 5 + turn * 2.1 + ph) * 0.0008;
      const yJitter = Math.sin(theta * 3 + turn * 1.7) * 0.0018;
      const [wx, wy, wz] = toWorld(
        jOffX + Math.cos(theta) * rCord,
        jarPt.y + yJitter,
        jOffZ + Math.sin(theta) * rCord,
      );
      loopPts.push(new THREE.Vector3(wx, wy, wz));
    }
    const cordCurve = new THREE.CatmullRomCurve3(loopPts, true);
    const tube = new THREE.TubeGeometry(cordCurve, cordTubularSegs, cordRadius, cordRadialSegs, true);
    const tPos = tube.attributes.position;
    const tCol = new Float32Array(tPos.count * 3);
    for (let i = 0; i < tPos.count; i++) {
      const strand = 0.84 + 0.20 * Math.sin(i * 1.35 + turn * 2.0);
      tCol[i * 3] = clamp01(cordBaseRgb[0] * strand);
      tCol[i * 3 + 1] = clamp01(cordBaseRgb[1] * strand);
      tCol[i * 3 + 2] = clamp01(cordBaseRgb[2] * strand);
    }
    tube.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
    parts.push({ geometry: tube });
  }

  // Modest compact fastening knot + short gravity-drooping twine ends
  const knotTheta = Math.PI * 1.12 - yawRad + (jarIndex - 1) * 0.22;
  const knotJarPt = evalJarSurface(knotTheta, vCord, height, maxR, profile, 'hand_turned_ovoid_r7', jarIndex);
  const kOffX = knotJarPt.x - Math.cos(knotTheta) * knotJarPt.r;
  const kOffZ = knotJarPt.z - Math.sin(knotTheta) * knotJarPt.r;
  const knotR = knotJarPt.r + 0.0115;
  const [kx, ky, kz] = toWorld(
    kOffX + Math.cos(knotTheta) * knotR,
    knotJarPt.y,
    kOffZ + Math.sin(knotTheta) * knotR,
  );

  // Single compact modest knot tie
  const knotGeom = new THREE.SphereGeometry(cordRadius * 1.35, isRough ? 5 : 7, isRough ? 4 : 6);
  knotGeom.scale(1.25, 0.82, 0.90);
  knotGeom.translate(kx, ky, kz);
  const kCount = knotGeom.attributes.position.count;
  const kCol = new Float32Array(kCount * 3);
  for (let i = 0; i < kCount; i++) {
    kCol[i * 3] = clamp01(cordBaseRgb[0] * 0.90);
    kCol[i * 3 + 1] = clamp01(cordBaseRgb[1] * 0.90);
    kCol[i * 3 + 2] = clamp01(cordBaseRgb[2] * 0.90);
  }
  knotGeom.setAttribute('color', new THREE.BufferAttribute(kCol, 3));
  parts.push({ geometry: knotGeom });

  // Two short modest twine ends resting softly down against the pleated cloth
  for (const side of [-1, 1]) {
    const tailLen = side < 0 ? 0.056 : 0.044;
    const tailSpread = side * 0.095;
    const tPts: THREE.Vector3[] = [];
    for (let step = 0; step <= 3; step++) {
      const f = step / 3;
      const tTheta = knotTheta + tailSpread * f;
      const vTail = vCord - (tailLen * f) / height;
      const jPt = evalJarSurface(tTheta, vTail, height, maxR, profile, 'hand_turned_ovoid_r7', jarIndex);
      const jOX = jPt.x - Math.cos(tTheta) * jPt.r;
      const jOZ = jPt.z - Math.sin(tTheta) * jPt.r;
      const tR = jPt.r + 0.0092 + Math.sin(f * Math.PI) * 0.0022 - f * 0.0016;
      const [wx, wy, wz] = toWorld(jOX + Math.cos(tTheta) * tR, jPt.y, jOZ + Math.sin(tTheta) * tR);
      tPts.push(new THREE.Vector3(wx, wy, wz));
    }
    tPts[0].set(kx, ky, kz);
    const tailCurve = new THREE.CatmullRomCurve3(tPts);
    const tailGeom = new THREE.TubeGeometry(tailCurve, isRough ? 4 : 6, cordRadius * 0.68, isRough ? 4 : 5, false);
    const tcCount = tailGeom.attributes.position.count;
    const tcCol = new Float32Array(tcCount * 3);
    for (let i = 0; i < tcCount; i++) {
      tcCol[i * 3] = clamp01(cordBaseRgb[0] * 0.86);
      tcCol[i * 3 + 1] = clamp01(cordBaseRgb[1] * 0.86);
      tcCol[i * 3 + 2] = clamp01(cordBaseRgb[2] * 0.86);
    }
    tailGeom.setAttribute('color', new THREE.BufferAttribute(tcCol, 3));
    parts.push({ geometry: tailGeom });
  }

  return { parts, minClearanceMm: minClearanceM * 1000 };
}

/**
 * Builds the merged clay jars geometry and tied linen+cord geometry for all requested specs.
 * Returns exact foot-contact metrics, cloth-to-shoulder clearance, and triangle/vertex counts.
 */
export function buildClayOfferingJars(options: ClayJarBuildOptions): ClayJarGeometryBundle {
  const { specs, floorLevel, tier, treatment } = options;
  const seg = TREASURY_TIER_CONFIG[tier].radialSegments;
  const isR7 = treatment === 'hand_turned_ovoid_r7';
  // R7 trims invisible tiny subdivisions on 'rough' tier while keeping preview/film smooth
  const radialSegs = isR7 && tier === 'rough' ? 13 : Math.max(18, Math.round(seg * 1.55));
  const verticalSegs = isR7 && tier === 'rough' ? 11 : tier === 'rough' ? 18 : tier === 'preview' ? 24 : 30;

  const profiles = treatment === 'lugged_amphora_limewash' ? LUGGED_PROFILES : OVOID_PROFILES;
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

    // Physically sculpted dusty-sand foot fillet banking tightly against each jar base (zero black decals)
    const footR = builtJar.contact.footRadiusMax;
    const collarSegs = tier === 'rough' ? 14 : 28;
    // Ascending-Y profile from outer floor edge up to jar foot so LatheGeometry normals face up & outward
    const collarProfile = [
      new THREE.Vector2(footR * 1.48, 0.0005),
      new THREE.Vector2(footR * 1.32, 0.006),
      new THREE.Vector2(footR * 1.15, 0.016),
      new THREE.Vector2(footR * 1.01, 0.026),
      new THREE.Vector2(footR * 0.86, 0.022),
    ];
    const collarGeom = new THREE.LatheGeometry(collarProfile, collarSegs);
    const cPos = collarGeom.attributes.position as THREE.BufferAttribute;
    const cCol = new Float32Array(cPos.count * 3);
    for (let vi = 0; vi < cPos.count; vi++) {
      const vx = cPos.getX(vi);
      const vy = cPos.getY(vi);
      const vz = cPos.getZ(vi);
      const r = Math.hypot(vx, vz);
      const ang = Math.atan2(vz, vx);
      // Subtle organic wind-drift undulation hugging the jar base
      const drift = 1.0 + 0.07 * Math.sin(ang * 3 + i * 2.1) + 0.04 * Math.cos(ang * 5 - i * 1.3);
      cPos.setX(vi, vx * drift);
      cPos.setZ(vi, vz * drift);
      // Deep grounded floor contact shadow hugging the jar foot, feathering smoothly outward into the flagstones
      const tOut = Math.max(0, Math.min(1, (r - footR * 0.92) / (footR * 0.56)));
      const crease = 0.14 + 0.86 * Math.pow(tOut, 1.35);
      const grain = 0.96 + 0.04 * Math.sin(ang * 11 + vy * 90);
      cCol[vi * 3] = Math.min(1, 0.34 * crease * grain);
      cCol[vi * 3 + 1] = Math.min(1, 0.25 * crease * grain);
      cCol[vi * 3 + 2] = Math.min(1, 0.15 * crease * grain);
    }
    collarGeom.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
    collarGeom.computeVertexNormals();
    collarGeom.translate(spec.centre[0], floorLevel, spec.centre[2]);
    shadowParts.push({ geometry: collarGeom });

    const builtCloth = isR7
      ? buildTiedJarClothAndCordR7(
          spec,
          i,
          floorLevel,
          builtJar.height,
          builtJar.maxR,
          profile,
          radialSegs,
          tier,
        )
      : buildTiedJarClothAndCord(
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
