// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 6 (The key room).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and unit tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { realNowMs } from '../../core/realtime';
import { KEYROOM_TIER_CONFIG, type KeyroomTier } from './spec';
import { readMadeFile } from './madeFiles';

export interface PbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface KeyroomTextureOptions {
  /** When true, generate maps across yielded ticks so no single tick exceeds tickBudgetMs. */
  readonly deferGeneration?: boolean;
  /** Target max work per tick in milliseconds when deferGeneration is true (default 8 ms, well under 16 ms / 50 ms). */
  readonly tickBudgetMs?: number;
  /** Optional custom yield function (defaults to setTimeout(resolve, 4)). */
  readonly yieldFn?: () => Promise<void>;
  /** Optional injectable monotonic clock in ms (defaults to realNowMs from src/core/realtime.ts). */
  readonly clockFn?: () => number;
}

export interface KeyroomTextureAtlas {
  readonly sandstoneBlock: PbrTextureSet;
  readonly roughMonolith: PbrTextureSet;
  readonly flagstoneFloor: PbrTextureSet;
  readonly verdigrisBronze: PbrTextureSet;
  readonly forgedIron: PbrTextureSet;
  readonly torchWood: PbrTextureSet;
  readonly sandCurtain: THREE.Texture;
  readonly exitHaze: THREE.Texture;
  readonly oilStain: THREE.Texture;
  readonly shellAshlarMap: THREE.Texture;
  readonly shellAshlarNormal: THREE.Texture;
  readonly frameStoneMap: THREE.Texture;
  readonly frameStoneNormal: THREE.Texture;
  readonly monolithStoneMap: THREE.Texture;
  readonly monolithStoneNormal: THREE.Texture;
  readonly keyShadowMap: THREE.Texture;
  readonly sandMoundMap: THREE.Texture;
  readonly sootPlumeMap: THREE.Texture;
  readonly totalBytes: number;
  readonly ready: Promise<void>;
  readonly getMaxTickMs: () => number;
  readonly getTickCount: () => number;
  readonly getTickDurationsMs: () => readonly number[];
  readonly dispose: () => void;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

/** Smooth 2D value noise tiled on [0, period) using stateless integer hashing. */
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

/** 3-octave tiled fractal noise in [0, 1]. */
function fbmTiled(seed: number, streamHash: number, u: number, v: number, basePeriod: number): number {
  const n1 = tiledNoise2D(seed, streamHash, u, v, basePeriod);
  const n2 = tiledNoise2D(seed, streamHash ^ 0x2f6e2b1, u, v, basePeriod * 2);
  const n3 = tiledNoise2D(seed, streamHash ^ 0x517cc1b, u, v, basePeriod * 4);
  return n1 * 0.58 + n2 * 0.28 + n3 * 0.14;
}

const DEFAULT_TICK_BUDGET_MS = 8;

function defaultYield(): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 4);
  });
}

function createEmptyTexture(
  width: number,
  height: number,
  colorSpace: THREE.ColorSpace,
  repeatX = 1,
  repeatY = 1,
  clampToEdge = false,
): THREE.Texture {
  let tex: THREE.Texture;
  const hasDomCanvas =
    typeof document !== 'undefined' && typeof document.createElement === 'function';

  if (hasDomCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      tex = new THREE.CanvasTexture(canvas);
    } else {
      tex = new THREE.DataTexture(new Uint8Array(width * height * 4), width, height, THREE.RGBAFormat);
    }
  } else {
    tex = new THREE.DataTexture(new Uint8Array(width * height * 4), width, height, THREE.RGBAFormat);
  }

  const wrap = clampToEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

function commitRgbaToTexture(
  tex: THREE.Texture,
  rgba: Uint8Array,
  width: number,
  height: number,
): void {
  if (tex instanceof THREE.CanvasTexture && tex.image) {
    const canvas = tex.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const imgData = ctx.createImageData(width, height);
      imgData.data.set(rgba);
      ctx.putImageData(imgData, 0, 0);
      tex.needsUpdate = true;
      return;
    }
  }
  const data = (tex.image as { data?: Uint8Array } | undefined)?.data;
  if (data && data.length === rgba.length) {
    data.set(rgba);
  }
  tex.needsUpdate = true;
}

function queueRowStrips(
  tasks: Array<() => void>,
  height: number,
  stripRows: number,
  fn: (yStart: number, yEnd: number) => void,
): void {
  for (let y0 = 0; y0 < height; y0 += stripRows) {
    const yStart = y0;
    const yEnd = Math.min(height, y0 + stripRows);
    tasks.push(() => fn(yStart, yEnd));
  }
}

function buildPbrSet(
  tasks: Array<() => void>,
  width: number,
  height: number,
  repeatX: number,
  repeatY: number,
  pixelFn: (
    u: number,
    v: number,
    outColor: [number, number, number],
    outProps: { roughness: number; height: number },
  ) => void,
): PbrTextureSet {
  const pixelCount = width * height;
  const albedoBytes = new Uint8Array(pixelCount * 4);
  const roughBytes = new Uint8Array(pixelCount * 4);
  const bumpBytes = new Uint8Array(pixelCount * 4);
  const color: [number, number, number] = [0, 0, 0];
  const props = { roughness: 0, height: 0 };

  const map = createEmptyTexture(width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createEmptyTexture(width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createEmptyTexture(width, height, THREE.NoColorSpace, repeatX, repeatY);

  const stripRows = height >= 256 ? 1 : 2;
  const bandW = width >= 512 ? 256 : width;
  for (let y0 = 0; y0 < height; y0 += stripRows) {
    const yStart = y0;
    const yEnd = Math.min(height, y0 + stripRows);
    for (let x0 = 0; x0 < width; x0 += bandW) {
      const xStart = x0;
      const xEnd = Math.min(width, x0 + bandW);
      tasks.push(() => {
        for (let y = yStart; y < yEnd; y++) {
          const v = y / height;
          for (let x = xStart; x < xEnd; x++) {
            const u = x / width;
            const idx = (y * width + x) * 4;
            pixelFn(u, v, color, props);

            albedoBytes[idx] = clampByte(color[0]);
            albedoBytes[idx + 1] = clampByte(color[1]);
            albedoBytes[idx + 2] = clampByte(color[2]);
            albedoBytes[idx + 3] = 255;

            const rByte = clampByte(props.roughness * 255);
            roughBytes[idx] = rByte;
            roughBytes[idx + 1] = rByte;
            roughBytes[idx + 2] = rByte;
            roughBytes[idx + 3] = 255;

            const hByte = clampByte(props.height * 255);
            bumpBytes[idx] = hByte;
            bumpBytes[idx + 1] = hByte;
            bumpBytes[idx + 2] = hByte;
            bumpBytes[idx + 3] = 255;
          }
        }
      });
    }
  }
  tasks.push(() => commitRgbaToTexture(map, albedoBytes, width, height));
  tasks.push(() => commitRgbaToTexture(roughnessMap, roughBytes, width, height));
  tasks.push(() => commitRgbaToTexture(bumpMap, bumpBytes, width, height));

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: albedoBytes.byteLength + roughBytes.byteLength + bumpBytes.byteLength,
  };
}

/**
 * Generates all deterministic PBR texture sets for Area 6 (The key room).
 * Sizes scale with tier (256 for rough/preview, 512 for film) while staying well under 32 MB.
 * When `options.deferGeneration` is true, row strips yield across ticks so no single tick stalls the main thread.
 */
export function createKeyroomTextureAtlas(
  seed: number,
  tier: KeyroomTier = 'rough',
  options: KeyroomTextureOptions = {},
): KeyroomTextureAtlas {
  const size = KEYROOM_TIER_CONFIG[tier].textureSize;
  const tasks: Array<() => void> = [];
  const deferGeneration = options.deferGeneration ?? false;
  const tickBudgetMs = Math.max(1, options.tickBudgetMs ?? DEFAULT_TICK_BUDGET_MS);
  const yieldFn = options.yieldFn ?? defaultYield;
  const clockFn = options.clockFn ?? realNowMs;
  const tickDurationsMs: number[] = [];
  let disposed = false;

  const hSandstone = hashString('keyroom.tex.sandstone');
  const hMonolith = hashString('keyroom.tex.monolith');
  const hFlagstone = hashString('keyroom.tex.flagstone');
  const hBronze = hashString('keyroom.tex.verdigris_bronze');
  const hIron = hashString('keyroom.tex.forged_iron');
  const hWood = hashString('keyroom.tex.torch_wood');
  const hCurtain = hashString('keyroom.tex.sand_curtain');
  const hHaze = hashString('keyroom.tex.exit_haze');

  // 1. Carved pale ashlar sandstone blocks (walls, pedestal, spiked slab, drop doors)
  const sandstoneBlock = buildPbrSet(tasks, size, size, 2, 2, (u, v, out, outProps) => {
    const rows = 5;
    const cols = 3;
    const rowIdx = Math.floor(v * rows);
    const vInRow = (v * rows) - rowIdx;
    const uShift = (rowIdx % 2) * 0.5;
    const uScaled = (u * cols + uShift) % cols;
    const colIdx = Math.floor(uScaled);
    const uInCol = uScaled - colIdx;

    const blockTone = toUnit(hashInts(seed, hSandstone, colIdx, rowIdx)) * 0.14 - 0.07;
    const grain = fbmTiled(seed, hSandstone, u, v, 8);
    const fineGrit = tiledNoise2D(seed, hSandstone ^ 0x41a7, u, v, 32);
    const crack = Math.abs(tiledNoise2D(seed, hSandstone ^ 0x99d1, u * 1.5, v * 1.5, 10) - 0.5);

    const mortarH = vInRow < 0.045 || vInRow > 0.955;
    const mortarV = uInCol < 0.032 || uInCol > 0.968;
    const isMortar = mortarH || mortarV;
    const nearEdge =
      vInRow < 0.09 || vInRow > 0.91 || uInCol < 0.065 || uInCol > 0.935;

    // Warm ochre-buff sandstone matching S07
    let r = 166 + (grain - 0.5) * 34 + (fineGrit - 0.5) * 16 + blockTone * 110;
    let g = 134 + (grain - 0.5) * 28 + (fineGrit - 0.5) * 13 + blockTone * 92;
    let b = 96 + (grain - 0.5) * 22 + (fineGrit - 0.5) * 10 + blockTone * 70;
    let height = 0.62 + (grain - 0.5) * 0.24 + (fineGrit - 0.5) * 0.1;
    let roughness = 0.85 + (fineGrit - 0.5) * 0.08;

    if (crack < 0.018) {
      r *= 0.68;
      g *= 0.66;
      b *= 0.64;
      height -= 0.22;
      roughness = 0.95;
    }

    if (isMortar) {
      // Dark recessed mortar with slight trapped dust
      r = 78 + grain * 24;
      g = 62 + grain * 18;
      b = 44 + grain * 14;
      height = 0.18 + fineGrit * 0.08;
      roughness = 0.96;
    } else if (nearEdge) {
      r *= 0.92;
      g *= 0.92;
      b *= 0.91;
      height -= 0.08;
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    outProps.roughness = Math.min(0.98, Math.max(0.72, roughness));
    outProps.height = Math.min(1, Math.max(0, height));
  });

  // 1b. Rough-hewn pale chiseled sandstone (spiked ceiling slab & pedestal monolith, S07)
  // Fine granular desert limestone with subtle horizontal bedding and pinpoint pits — no contour swirls.
  const roughMonolith = buildPbrSet(tasks, size, size, 2, 2, (u, v, out, outProps) => {
    const cloud = fbmTiled(seed, hMonolith, u, v, 3);
    const strata = fbmTiled(seed, hMonolith ^ 0x3c11, u * 0.85, v * 2.4, 6);
    const fineSand = tiledNoise2D(seed, hMonolith ^ 0x7a49, u, v, 32);
    const microGrit = tiledNoise2D(seed, hMonolith ^ 0x91e5, u, v, 64);
    const pitNoise = tiledNoise2D(seed, hMonolith ^ 0x55d3, u, v, 24);

    const pitDip = pitNoise < 0.14 ? (0.14 - pitNoise) * 2.1 : 0;
    const dustVeil = Math.max(0, cloud - 0.56) * 0.45;

    const r = 198 + (cloud - 0.5) * 28 + (strata - 0.5) * 18 + (fineSand - 0.5) * 14 + (microGrit - 0.5) * 10 - pitDip * 44 + dustVeil * 22;
    const g = 178 + (cloud - 0.5) * 25 + (strata - 0.5) * 16 + (fineSand - 0.5) * 12 + (microGrit - 0.5) * 9 - pitDip * 39 + dustVeil * 20;
    const b = 146 + (cloud - 0.5) * 20 + (strata - 0.5) * 13 + (fineSand - 0.5) * 10 + (microGrit - 0.5) * 7 - pitDip * 32 + dustVeil * 16;
    const height = 0.58 + (cloud - 0.5) * 0.20 + (strata - 0.5) * 0.14 + (fineSand - 0.5) * 0.10 - pitDip * 0.38;
    const roughness = 0.89 + pitDip * 0.09 + (fineSand - 0.5) * 0.07;

    out[0] = r;
    out[1] = g;
    out[2] = b;
    outProps.roughness = Math.min(0.99, Math.max(0.78, roughness));
    outProps.height = Math.min(1, Math.max(0, height));
  });

  // 2. Worn sandstone flagstone floor with pale drifted sand in joints
  const flagstoneFloor = buildPbrSet(tasks, size, size, 3, 3, (u, v, out, outProps) => {
    const grid = 4;
    const gx = Math.floor(u * grid);
    const gy = Math.floor(v * grid);
    const fu = (u * grid) - gx;
    const fv = (v * grid) - gy;

    const tileVar = toUnit(hashInts(seed, hFlagstone, gx, gy)) * 0.14 - 0.07;
    const n = fbmTiled(seed, hFlagstone, u, v, 8);
    const grit = tiledNoise2D(seed, hFlagstone ^ 0x77b3, u, v, 28);

    const isJoint = fu < 0.04 || fu > 0.96 || fv < 0.04 || fv > 0.96;

    let r = 148 + (n - 0.5) * 30 + (grit - 0.5) * 14 + tileVar * 95;
    let g = 119 + (n - 0.5) * 24 + (grit - 0.5) * 12 + tileVar * 78;
    let b = 85 + (n - 0.5) * 18 + (grit - 0.5) * 10 + tileVar * 58;
    let height = 0.6 + (n - 0.5) * 0.22;
    let roughness = 0.86 + (grit - 0.5) * 0.09;

    if (isJoint) {
      // Pale drifted sand packed into flagstone cracks
      r = 168 + grit * 24;
      g = 138 + grit * 20;
      b = 98 + grit * 14;
      height = 0.24 + grit * 0.1;
      roughness = 0.95;
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    outProps.roughness = Math.min(0.98, Math.max(0.74, roughness));
    outProps.height = Math.min(1, Math.max(0, height));
  });

  // 3. Aged dark cast bronze with verdigris patina (spikes, gears, sun-ray key — matches S07)
  const verdigrisBronze = buildPbrSet(tasks, size, size, 1, 1, (u, v, out, outProps) => {
    const patina = fbmTiled(seed, hBronze, u, v, 6);
    const streaks = tiledNoise2D(seed, hBronze ^ 0x3b21, u * 3, v, 12);
    const pitting = tiledNoise2D(seed, hBronze ^ 0x8e47, u, v, 28);

    // Warm antique bronze body with distinct teal-green verdigris oxidation streaks (like S07)
    const ox = Math.max(0, Math.min(0.75, (patina * 0.58 + streaks * 0.42 - 0.32) * 1.65));
    const bronzeR = 136 + pitting * 26;
    const bronzeG = 112 + pitting * 22;
    const bronzeB = 68 + pitting * 14;

    const verdR = 54 + pitting * 18;
    const verdG = 114 + pitting * 24;
    const verdB = 88 + pitting * 18;

    out[0] = bronzeR * (1 - ox) + verdR * ox;
    out[1] = bronzeG * (1 - ox) + verdG * ox;
    out[2] = bronzeB * (1 - ox) + verdB * ox;

    const roughness = 0.36 + ox * 0.30 + (pitting - 0.5) * 0.08;
    const height = 0.58 - ox * 0.12 + (pitting - 0.5) * 0.18;
    outProps.roughness = Math.min(0.84, Math.max(0.28, roughness));
    outProps.height = Math.min(1, Math.max(0, height));
  });

  // 4. Forged dark iron (chains, counterweights, pulleys, torch brackets)
  const forgedIron = buildPbrSet(tasks, size, size, 1, 1, (u, v, out, outProps) => {
    const scale = fbmTiled(seed, hIron, u, v, 8);
    const hammer = tiledNoise2D(seed, hIron ^ 0x5c91, u, v, 24);
    const peen = tiledNoise2D(seed, hIron ^ 0x9b37, u, v, 44);
    const rustHint = Math.max(0, scale - 0.58) * 1.65;
    const burnish = Math.max(0, hammer - 0.58) * 1.35;

    out[0] = 24 + scale * 18 + burnish * 26 + rustHint * 44;
    out[1] = 22 + scale * 16 + burnish * 22 + rustHint * 18;
    out[2] = 21 + scale * 15 + burnish * 20 + rustHint * 6;

    const roughness = 0.42 + (1 - hammer) * 0.24 + rustHint * 0.26 - burnish * 0.14;
    const height = 0.5 + (hammer - 0.5) * 0.36 + (peen - 0.5) * 0.16 + (scale - 0.5) * 0.14;
    outProps.roughness = Math.min(0.90, Math.max(0.28, roughness));
    outProps.height = Math.min(1, Math.max(0, height));
  });

  // 5. Weathered desert-cedar torch shaft with pitch-soaked linen wrap and charred charcoal ember rim (S07)
  const torchWood = buildPbrSet(tasks, size, size, 1, 1, (u, v, out, outProps) => {
    const grain = tiledNoise2D(seed, hWood, u * 5, v * 0.45, 12);
    const fine = fbmTiled(seed, hWood ^ 0x1a7f, u, v, 16);
    const splitWave = tiledNoise2D(seed, hWood ^ 0x43d1, u * 9, v * 0.25, 14);
    const splitCrack = splitWave < 0.24 ? (0.24 - splitWave) / 0.24 : 0;
    const wrapBand = Math.max(0, Math.min(1, (v - 0.56) / 0.05)) * (1 - Math.max(0, Math.min(1, (v - 0.88) / 0.05)));
    const wrapRib = 0.5 + 0.5 * Math.sin(v * 72.0 + u * 6.28318 * 3.0);
    const pitchSoak = Math.max(0, Math.min(1, (v - 0.72) / 0.18)) * (0.48 + 0.52 * fine);
    const topChar = 1 - Math.pow(Math.max(0, (v - 0.82) / 0.18), 1.35) * 0.64;

    const woodR = (116 + grain * 42 + (fine - 0.5) * 18) * (1 - splitCrack * 0.54);
    const woodG = (94 + grain * 34 + (fine - 0.5) * 15) * (1 - splitCrack * 0.56);
    const woodB = (70 + grain * 24 + (fine - 0.5) * 12) * (1 - splitCrack * 0.58);

    const wrapR = (134 + wrapRib * 34 + (fine - 0.5) * 16) * (1 - pitchSoak * 0.46);
    const wrapG = (112 + wrapRib * 28 + (fine - 0.5) * 14) * (1 - pitchSoak * 0.50);
    const wrapB = (82 + wrapRib * 20 + (fine - 0.5) * 11) * (1 - pitchSoak * 0.54);

    out[0] = (woodR * (1 - wrapBand) + wrapR * wrapBand) * topChar;
    out[1] = (woodG * (1 - wrapBand) + wrapG * wrapBand) * topChar;
    out[2] = (woodB * (1 - wrapBand) + wrapB * wrapBand) * topChar;

    outProps.roughness = Math.min(0.96, Math.max(0.70, 0.88 + wrapBand * 0.05 - pitchSoak * 0.12 + (fine - 0.5) * 0.08));
    outProps.height = Math.min(1, Math.max(0, 0.50 + (grain - 0.5) * 0.34 - splitCrack * 0.26 + wrapBand * (wrapRib - 0.5) * 0.36));
  });

  // 6. Pale chalky limestone falling sand curtains (powdery top-lip dust plumes + fine filaments + pale grains & dark pebble specks, S07)
  const curtainBytes = new Uint8Array(size * size * 4);
  const sandCurtain = createEmptyTexture(size, size, THREE.SRGBColorSpace, 1, 1, true);
  queueRowStrips(tasks, size, 1, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const v = y / size; // 0 = top (slab lip), 1 = bottom (floor)
      const fadeTop = Math.min(1, v / 0.07);
      const fadeBot = Math.pow(Math.max(0, 1 - Math.max(0, v - 0.08) / 0.92), 1.55);
      const envY = fadeTop * fadeBot;
      // Powdery limestone dust plume right below the descending slab lip (gated by envY so top edge stays 0)
      const topPlume = Math.exp(-Math.pow((v - 0.16) / 0.20, 2)) * envY;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const dx = Math.abs(u - 0.5) * 2;
        const envX = Math.pow(Math.max(0, 1 - dx), 1.75);

        // Fine vertical pouring limestone sand filaments + soft powdery wisp
        const streamNarrow = tiledNoise2D(seed, hCurtain, u, v * 0.08, 24);
        const streamMicro = tiledNoise2D(seed, hCurtain ^ 0x2a71, u, v * 0.15, 62);
        const wisp = fbmTiled(seed, hCurtain ^ 0x6b19, u * 1.1, v * 0.45, 5);
        const filament = Math.pow(Math.max(0, streamNarrow * 0.50 + streamMicro * 0.50 - 0.21) / 0.79, 1.72);

        // Fine vertical motion-streaked limestone powder grains & subtle stone-chip specks inside pouring filaments
        const grainRand = toUnit(hashInts(seed, hCurtain ^ 0x9f33, x, Math.floor(y * 0.5)));
        const grainBand = envX * envY * (0.20 + 0.80 * filament + 0.34 * topPlume);
        const isBrightGrain = grainRand > 0.976 && grainBand > 0.14 && filament > 0.18;
        const isDarkGrain = grainRand < 0.016 && grainBand > 0.15 && v < 0.52;

        const plumeAlpha = envX * topPlume * (0.18 + 0.30 * wisp);
        const baseAlpha = envX * envY * (0.16 * wisp + 0.68 * filament) + plumeAlpha;
        const alpha = Math.min(0.90, Math.max(0, baseAlpha + (isBrightGrain ? 0.16 : 0) + (isDarkGrain ? 0.22 : 0)));

        const idx = (y * size + x) * 4;
        if (isDarkGrain) {
          curtainBytes[idx] = 86;
          curtainBytes[idx + 1] = 76;
          curtainBytes[idx + 2] = 64;
        } else if (isBrightGrain) {
          curtainBytes[idx] = 244;
          curtainBytes[idx + 1] = 230;
          curtainBytes[idx + 2] = 200;
        } else {
          curtainBytes[idx] = clampByte(242 + (wisp - 0.5) * 18);
          curtainBytes[idx + 1] = clampByte(228 + (wisp - 0.5) * 18);
          curtainBytes[idx + 2] = clampByte(198 + (wisp - 0.5) * 16);
        }
        curtainBytes[idx + 3] = clampByte(alpha * 255);
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(sandCurtain, curtainBytes, size, size));

  // 7. Volumetric diagonal torchlight shafts from the right-wall torch & billowing floor mist over the exit doorway (S07)
  const hazeBytes = new Uint8Array(size * size * 4);
  const exitHaze = createEmptyTexture(size, size, THREE.SRGBColorSpace, 1, 1, true);
  const smoothstep01 = (t: number): number => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  queueRowStrips(tasks, size, 1, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const v = 1 - y / size; // 0 = bottom, 1 = top (createTextureFromRgba flips Y)
      // Strictly zero at card edges (no rectangular seam on walls or lintel)
      const envY = Math.pow(smoothstep01((v - 0.04) / 0.22) * smoothstep01((0.95 - v) / 0.24), 1.35);
      // Soft billowing dust mist pooling near the lower doorway threshold
      const floorMistV = Math.exp(-Math.pow((v - 0.24) / 0.26, 2));
      for (let x = 0; x < size; x++) {
        const u = x / size; // 0 = left, 1 = right
        const envX = Math.pow(smoothstep01((u - 0.05) / 0.24) * smoothstep01((0.95 - u) / 0.22), 1.35);
        const floorMistU = Math.exp(-Math.pow((u - 0.50) / 0.38, 2));

        // Three soft smoky diagonal torchlight shafts fanning down-left from the right-wall torch (u=1.18, v=0.88)
        const dx = u - 1.18;
        const dy = v - 0.88;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const radialFalloff = Math.exp(-dist * 0.68) * (0.36 + 0.64 * smoothstep01(u / 0.85));
        const rayUpper = Math.exp(-Math.pow((angle + 2.66) / 0.095, 2));
        const rayMid = Math.exp(-Math.pow((angle + 2.40) / 0.105, 2));
        const rayLower = Math.exp(-Math.pow((angle + 2.13) / 0.115, 2));
        const softHalo = Math.exp(-Math.pow((angle + 2.40) / 0.38, 2));
        const softRays = (rayUpper * 0.76 + rayMid * 0.88 + rayLower * 0.70 + softHalo * 0.24) * radialFalloff;

        const cloudCoarse = fbmTiled(seed, hHaze, u * 0.95, v * 0.95, 4);
        const cloudFine = fbmTiled(seed + 19, hHaze, u * 2.3 + 0.17, v * 2.3 + 0.31, 3);
        const dustCloud = 0.58 * cloudCoarse + 0.42 * cloudFine;

        const rayContrib = 0.90 * softRays * (0.58 + 0.54 * dustCloud);
        const mistContrib = 0.64 * floorMistV * floorMistU * (0.32 + 0.88 * dustCloud);
        const mist = Math.max(0, envX * envY * (rayContrib + mistContrib));

        // Warm golden-ivory tint in the diagonal shafts, cooler pale smoky limestone dust in the low floor mist
        const rayShare = rayContrib / Math.max(1e-4, rayContrib + mistContrib);
        const idx = (y * size + x) * 4;
        hazeBytes[idx] = clampByte(206 + rayShare * 32 + dustCloud * 10);
        hazeBytes[idx + 1] = clampByte(200 + rayShare * 16 + dustCloud * 9);
        hazeBytes[idx + 2] = clampByte(192 - rayShare * 24 + dustCloud * 8);
        hazeBytes[idx + 3] = clampByte(Math.min(0.92, mist) * 255);
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(exitHaze, hazeBytes, size, size));

  // 8. Feathered smeared oil & grease stain decal for the gear-recess stone sill (S07 — no sharp black oval)
  const oilSize = 128;
  const oilBytes = new Uint8Array(oilSize * oilSize * 4);
  const oilStain = createEmptyTexture(oilSize, oilSize, THREE.SRGBColorSpace, 1, 1, true);
  const hOil = hashString('keyroom.oilStain');
  queueRowStrips(tasks, oilSize, 4, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const v = y / oilSize;
      for (let x = 0; x < oilSize; x++) {
        const u = x / oilSize;
        const dx = (u - 0.5) * 2;
        const dy = (v - 0.5) * 2;
        const n1 = fbmTiled(seed, hOil, u, v, 5);
        const n2 = fbmTiled(seed, hOil ^ 0x5c3a, u, v, 11);
        // Irregular radial distance warped by noise so edges feather organically into stone pores
        const dist = Math.hypot(dx * 1.04, dy * 0.98) + (n1 - 0.5) * 0.62 + (n2 - 0.5) * 0.28;
        const body = Math.max(0, Math.min(1, (0.90 - dist) / 0.36));
        const corePool = Math.max(0, Math.min(1, (0.62 - dist) / 0.26));
        const splatter = Math.max(0, (n2 - 0.60) * 2.6) * Math.max(0, 1 - Math.hypot(dx, dy) * 0.86);
        const alpha = Math.min(0.92, Math.pow(body, 1.32) * 0.66 + corePool * 0.34 + splatter * 0.42);
        const idx = (y * oilSize + x) * 4;
        // Rich glossy pitch-black machine oil core with feathered dark-umber stone-soak rim and wet torchlight glints (S07)
        const rippleRidge = Math.max(0, Math.sin(u * 26.0 + n1 * 7.5) * Math.cos(v * 22.0 - n2 * 6.5));
        const glintSpot = Math.pow(Math.max(0, rippleRidge * 0.74 + (n2 - 0.48) * 0.98), 3.6) * corePool;
        const edgeMeniscus = Math.pow(Math.max(0, 1 - Math.abs(body - 0.68) / 0.16), 2.8) * Math.max(0, n1 - 0.38) * 0.85;
        const wetGlint = Math.min(1.0, glintSpot * 2.5 + edgeMeniscus * 0.75);
        const soak = (1 - corePool) * 11 + n2 * 8;
        oilBytes[idx] = clampByte(7 + soak * 1.10 + wetGlint * 172);
        oilBytes[idx + 1] = clampByte(5 + soak * 0.82 + wetGlint * 144);
        oilBytes[idx + 2] = clampByte(4 + soak * 0.58 + wetGlint * 108);
        oilBytes[idx + 3] = clampByte(alpha * 255);
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(oilStain, oilBytes, oilSize, oilSize));

  // 9. Rough-hewn chipped desert-tomb ashlar (albedo + tangent-space normal) for bk_keyroom_shell (S07)
  // 1 UV unit = 3.0 m on bk_keyroom_shell -> 5 courses x 4 staggered blocks = heavy ~0.60 m x 0.75 m ashlar blocks
  // with wobbly irregular mortar, chipped spalled edges, pitted limestone faces, and dusty mineral patina.
  const ashlarSize = Math.max(size, 512);
  const hShellAshlar = hashString('keyroom.tex.shell_ashlar');
  const ashlarAlbedo = new Uint8Array(ashlarSize * ashlarSize * 4);
  const ashlarHeight = new Float32Array(ashlarSize * ashlarSize);
  const ashlarNormal = new Uint8Array(ashlarSize * ashlarSize * 4);
  const shellAshlarMap = createEmptyTexture(ashlarSize, ashlarSize, THREE.SRGBColorSpace, 1, 1);
  const shellAshlarNormal = createEmptyTexture(ashlarSize, ashlarSize, THREE.NoColorSpace, 1, 1);
  const courses = 5;
  const blocksPerRow = 4;

  const ashlarBandW = 256;
  for (let y = 0; y < ashlarSize; y++) {
    const rowY = y;
    for (let x0 = 0; x0 < ashlarSize; x0 += ashlarBandW) {
      const xStart = x0;
      const xEnd = Math.min(ashlarSize, x0 + ashlarBandW);
      tasks.push(() => {
        const v = rowY / ashlarSize;
        for (let x = xStart; x < xEnd; x++) {
          const y = rowY;
        const u = x / ashlarSize;

        // Subtle hand-hewn joint irregularity (not wavy jelly)
        const warpU = (fbmTiled(seed, hShellAshlar ^ 0x11c3, u, v, 10) - 0.5) * 0.010;
        const warpV = (fbmTiled(seed, hShellAshlar ^ 0x29a7, u, v, 10) - 0.5) * 0.009;
        const uw = ((u + warpU) % 1 + 1) % 1;
        const vw = ((v + warpV) % 1 + 1) % 1;

        const vScaled = vw * courses;
        const rowIdx = Math.floor(vScaled) % courses;
        const vInRow = vScaled - Math.floor(vScaled);

        const rowOffset = toUnit(hashInts(seed, hShellAshlar ^ 0x4411, rowIdx, 0)) * 0.65 + (rowIdx % 2) * 0.5;
        const uScaled = ((uw * blocksPerRow + rowOffset) % blocksPerRow + blocksPerRow) % blocksPerRow;
        const colIdx = Math.floor(uScaled) % blocksPerRow;
        const uInCol = uScaled - Math.floor(uScaled);

        // Per-block tone, warm/cool geological temperature, and slight face step so adjacent stones vary naturally (S07)
        const blockTone = (toUnit(hashInts(seed, hShellAshlar, colIdx, rowIdx)) - 0.5) * 0.54;
        const blockWarm = (toUnit(hashInts(seed, hShellAshlar ^ 0x77b1, colIdx, rowIdx)) - 0.5) * 0.42;
        const blockCoolDust = toUnit(hashInts(seed, hShellAshlar ^ 0x3c9d, colIdx, rowIdx)) * 0.18;
        const blockRelief = (toUnit(hashInts(seed, hShellAshlar ^ 0x51e9, colIdx, rowIdx)) - 0.5) * 0.09;
        const blockStrataPhase = toUnit(hashInts(seed, hShellAshlar ^ 0x6a2f, colIdx, rowIdx));

        // Flat-faced granular desert limestone (horizontal strata + fine chisel/sand grit + pinpoint pits, NO contour worms)
        const broad = fbmTiled(seed, hShellAshlar ^ 0x3105, u, v, 5);
        const strata = fbmTiled(seed, hShellAshlar ^ 0x6219, u * 0.8 + blockStrataPhase * 0.35, v * 3.0, 10);
        const sandGrain = tiledNoise2D(seed, hShellAshlar ^ 0x89f1, u, v, 48);
        const microGrit = tiledNoise2D(seed, hShellAshlar ^ 0x9b21, u, v, 96);
        const chipNoise = fbmTiled(seed, hShellAshlar ^ 0xa33d, u, v, 28);
        const pitNoise = tiledNoise2D(seed, hShellAshlar ^ 0xc773, u, v, 64);

        // Distance to nearest horizontal & vertical joint
        const dH = Math.min(vInRow, 1 - vInRow);
        const dV = Math.min(uInCol, 1 - uInCol);
        const dJoint = Math.min(dH * 1.15, dV * 0.92);

        // Irregular recessed mortar seams + weathered chipped stone edges (flat faces, never pillowed)
        const mortarW = 0.017 + (chipNoise - 0.5) * 0.012;
        const cornerFactor = Math.max(0, 1 - Math.hypot(dH * 5.0, dV * 4.5));
        const chipBite = Math.max(0, (chipNoise - 0.46) * 0.052 + cornerFactor * 0.028);
        const isMortar = dJoint < mortarW;
        const bevelMask = isMortar ? 0 : Math.max(0, Math.min(1, (dJoint - mortarW) / (0.034 + chipBite)));

        // Crisp pinpoint limestone pitting (no giant dimples)
        const pitDip = pitNoise < 0.14 ? (0.14 - pitNoise) * 2.1 : 0;

        // Sun-bleached dusty desert limestone palette matching S07 (richer block-to-block sandstone & warm-ochre variation)
        let r = 165 + blockTone * 92 + blockWarm * 42 - blockCoolDust * 24 + (broad - 0.5) * 28 + (strata - 0.5) * 24 + (sandGrain - 0.5) * 17 + (microGrit - 0.5) * 13 - pitDip * 38;
        let g = 156 + blockTone * 84 + blockWarm * 18 - blockCoolDust * 14 + (broad - 0.5) * 25 + (strata - 0.5) * 21 + (sandGrain - 0.5) * 16 + (microGrit - 0.5) * 12 - pitDip * 34;
        let b = 140 + blockTone * 72 - blockWarm * 24 + blockCoolDust * 18 + (broad - 0.5) * 21 + (strata - 0.5) * 18 + (sandGrain - 0.5) * 14 + (microGrit - 0.5) * 11 - pitDip * 28;

        let height = 0.72 + blockRelief + (broad - 0.5) * 0.09 + (strata - 0.5) * 0.09 + (sandGrain - 0.5) * 0.07 + (microGrit - 0.5) * 0.05 - pitDip * 0.25;

        if (isMortar) {
          // Recessed shadow-catching mortar joints with fine desert sand dust settled in the seams (S07)
          const mortarSand = strata * 22 + broad * 16 + sandGrain * 10;
          r = 112 + mortarSand;
          g = 104 + mortarSand * 0.94;
          b = 93 + mortarSand * 0.88;
          height = 0.44 + sandGrain * 0.09;
        } else if (bevelMask < 1) {
          // Chiseled weathered stone edge meeting the recessed mortar joint
          const bevelShade = 0.80 + 0.20 * Math.pow(bevelMask, 0.70);
          r *= bevelShade;
          g *= bevelShade;
          b *= bevelShade;
          height = 0.44 + (height - 0.44) * Math.pow(bevelMask, 0.56);
        }

        const px = y * ashlarSize + x;
        ashlarHeight[px] = Math.min(1, Math.max(0, height));
        const idx = px * 4;
        ashlarAlbedo[idx] = clampByte(r);
        ashlarAlbedo[idx + 1] = clampByte(g);
        ashlarAlbedo[idx + 2] = clampByte(b);
        ashlarAlbedo[idx + 3] = 255;
      }
    });
    }
  }

  // Wrapped 3x3 Sobel tangent-space normal map from ashlarHeight
  const normalStrength = 0.96;
  queueRowStrips(tasks, ashlarSize, 2, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const ym = (y - 1 + ashlarSize) % ashlarSize;
      const yp = (y + 1) % ashlarSize;
      for (let x = 0; x < ashlarSize; x++) {
        const xm = (x - 1 + ashlarSize) % ashlarSize;
        const xp = (x + 1) % ashlarSize;

        const tl = ashlarHeight[ym * ashlarSize + xm];
        const t = ashlarHeight[ym * ashlarSize + x];
        const tr = ashlarHeight[ym * ashlarSize + xp];
        const l = ashlarHeight[y * ashlarSize + xm];
        const rVal = ashlarHeight[y * ashlarSize + xp];
        const bl = ashlarHeight[yp * ashlarSize + xm];
        const bVal = ashlarHeight[yp * ashlarSize + x];
        const br = ashlarHeight[yp * ashlarSize + xp];

        const dx = (tr + 2 * rVal + br - (tl + 2 * l + bl)) * normalStrength;
        const dy = (bl + 2 * bVal + br - (tl + 2 * t + tr)) * normalStrength;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);

        const idx = (y * ashlarSize + x) * 4;
        ashlarNormal[idx] = clampByte((-dx * invLen * 0.5 + 0.5) * 255);
        ashlarNormal[idx + 1] = clampByte((-dy * invLen * 0.5 + 0.5) * 255);
        ashlarNormal[idx + 2] = clampByte((dz * invLen * 0.5 + 0.5) * 255);
        ashlarNormal[idx + 3] = 255;
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(shellAshlarMap, ashlarAlbedo, ashlarSize, ashlarSize));
  tasks.push(() => commitRgbaToTexture(shellAshlarNormal, ashlarNormal, ashlarSize, ashlarSize));

  // 10. Rough-hewn dressed limestone trim (albedo + tangent-space normal) for gear-alcove and doorway frames (S07)
  // Monolithic chiseled stone grain + pinpoint pits + subtle weathered strata (no small brick grid on narrow jambs).
  const frameSize = 256;
  const hFrameStone = hashString('keyroom.tex.frame_stone');
  const frameAlbedo = new Uint8Array(frameSize * frameSize * 4);
  const frameHeight = new Float32Array(frameSize * frameSize);
  const frameNormal = new Uint8Array(frameSize * frameSize * 4);
  const frameStoneMap = createEmptyTexture(frameSize, frameSize, THREE.SRGBColorSpace, 1, 1);
  const frameStoneNormal = createEmptyTexture(frameSize, frameSize, THREE.NoColorSpace, 1, 1);

  queueRowStrips(tasks, frameSize, 1, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const v = y / frameSize;
      for (let x = 0; x < frameSize; x++) {
        const u = x / frameSize;

        const broad = fbmTiled(seed, hFrameStone ^ 0x1047, u, v, 4);
        const strata = fbmTiled(seed, hFrameStone ^ 0x2b19, u * 0.75, v * 2.2, 8);
        const chisel = tiledNoise2D(seed, hFrameStone ^ 0x4e21, u * 2.0, v * 0.6, 28);
        const sandGrain = tiledNoise2D(seed, hFrameStone ^ 0x71c9, u, v, 42);
        const microGrit = tiledNoise2D(seed, hFrameStone ^ 0x93a5, u, v, 84);
        const pitNoise = tiledNoise2D(seed, hFrameStone ^ 0xb553, u, v, 48);

        // Subtle hairline stone header/course seam at v=0/1 and a delicate mid-lintel hairline at v=0.50
        const dCourse = Math.min(v, 1 - v);
        const dHeader = Math.abs(v - 0.5);
        const dSeam = Math.min(dCourse, dHeader * 1.15);
        const seamW = 0.0075 + (chisel - 0.5) * 0.004;
        const isSeam = dSeam < seamW;
        const seamBevel = isSeam ? 0 : Math.max(0, Math.min(1, (dSeam - seamW) / 0.018));

        const pitDip = pitNoise < 0.13 ? (0.13 - pitNoise) * 1.8 : 0;

        // Sun-bleached pale dusty desert limestone harmonized with shellAshlarMap (cool enough to stay limestone under warm torchlight)
        let r = 166 + (broad - 0.5) * 22 + (strata - 0.5) * 16 + (chisel - 0.5) * 13 + (sandGrain - 0.5) * 13 + (microGrit - 0.5) * 9 - pitDip * 32;
        let g = 162 + (broad - 0.5) * 20 + (strata - 0.5) * 15 + (chisel - 0.5) * 12 + (sandGrain - 0.5) * 12 + (microGrit - 0.5) * 9 - pitDip * 28;
        let b = 152 + (broad - 0.5) * 17 + (strata - 0.5) * 13 + (chisel - 0.5) * 10 + (sandGrain - 0.5) * 10 + (microGrit - 0.5) * 8 - pitDip * 24;

        let height = 0.72 + (broad - 0.5) * 0.09 + (strata - 0.5) * 0.08 + (chisel - 0.5) * 0.07 + (sandGrain - 0.5) * 0.06 + (microGrit - 0.5) * 0.05 - pitDip * 0.24;

        if (isSeam) {
          // Crisp dust-packed hairline limestone header seam
          r = 108 + strata * 16;
          g = 104 + strata * 15;
          b = 96 + strata * 14;
          height = 0.38 + sandGrain * 0.06;
        } else if (seamBevel < 1) {
          const s = 0.90 + 0.10 * Math.pow(seamBevel, 0.75);
          r *= s;
          g *= s;
          b *= s;
          height = 0.54 + (height - 0.54) * Math.pow(seamBevel, 0.6);
        }

        const px = y * frameSize + x;
        frameHeight[px] = Math.min(1, Math.max(0, height));
        const idx = px * 4;
        frameAlbedo[idx] = clampByte(r);
        frameAlbedo[idx + 1] = clampByte(g);
        frameAlbedo[idx + 2] = clampByte(b);
        frameAlbedo[idx + 3] = 255;
      }
    }
  });

  const frameNormalStrength = 1.02;
  queueRowStrips(tasks, frameSize, 4, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const ym = (y - 1 + frameSize) % frameSize;
      const yp = (y + 1) % frameSize;
      for (let x = 0; x < frameSize; x++) {
        const xm = (x - 1 + frameSize) % frameSize;
        const xp = (x + 1) % frameSize;

        const tl = frameHeight[ym * frameSize + xm];
        const t = frameHeight[ym * frameSize + x];
        const tr = frameHeight[ym * frameSize + xp];
        const l = frameHeight[y * frameSize + xm];
        const rVal = frameHeight[y * frameSize + xp];
        const bl = frameHeight[yp * frameSize + xm];
        const bVal = frameHeight[yp * frameSize + x];
        const br = frameHeight[yp * frameSize + xp];

        const dx = (tr + 2 * rVal + br - (tl + 2 * l + bl)) * frameNormalStrength;
        const dy = (bl + 2 * bVal + br - (tl + 2 * t + tr)) * frameNormalStrength;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);

        const idx = (y * frameSize + x) * 4;
        frameNormal[idx] = clampByte((-dx * invLen * 0.5 + 0.5) * 255);
        frameNormal[idx + 1] = clampByte((-dy * invLen * 0.5 + 0.5) * 255);
        frameNormal[idx + 2] = clampByte((dz * invLen * 0.5 + 0.5) * 255);
        frameNormal[idx + 3] = 255;
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(frameStoneMap, frameAlbedo, frameSize, frameSize));
  tasks.push(() => commitRgbaToTexture(frameStoneNormal, frameNormal, frameSize, frameSize));

  // 11. Rough-hewn chiseled monolith sandstone (albedo + tangent-space normal) for pedestal & ceiling slab (S07)
  // Seam-free coarse desert limestone with horizontal sedimentary strata, chisel scoring, spalled pits, and mineral grain.
  const monoSize = 256;
  const hMonoStone = hashString('keyroom.tex.monolith_stone');
  const monoAlbedo = new Uint8Array(monoSize * monoSize * 4);
  const monoHeight = new Float32Array(monoSize * monoSize);
  const monoNormal = new Uint8Array(monoSize * monoSize * 4);
  const monolithStoneMap = createEmptyTexture(monoSize, monoSize, THREE.SRGBColorSpace, 2, 2);
  const monolithStoneNormal = createEmptyTexture(monoSize, monoSize, THREE.NoColorSpace, 2, 2);

  queueRowStrips(tasks, monoSize, 1, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const v = y / monoSize;
      for (let x = 0; x < monoSize; x++) {
        const u = x / monoSize;

        const broad = fbmTiled(seed, hMonoStone ^ 0x1327, u, v, 4);
        const strata = fbmTiled(seed, hMonoStone ^ 0x3b71, u * 0.85, v * 3.8, 12);
        const chisel = tiledNoise2D(seed, hMonoStone ^ 0x5c19, u * 2.4, v * 0.9, 42);
        const chiselFine = tiledNoise2D(seed, hMonoStone ^ 0x6f23, u * 1.1, v * 2.6, 56);
        const coarseGrit = tiledNoise2D(seed, hMonoStone ^ 0x7e41, u, v, 68);
        const microGrit = tiledNoise2D(seed, hMonoStone ^ 0x99a3, u, v, 116);
        const pitNoise = tiledNoise2D(seed, hMonoStone ^ 0xb129, u, v, 64);
        const spallNoise = fbmTiled(seed, hMonoStone ^ 0xd417, u, v, 20);

        const pitDip = pitNoise < 0.15 ? (0.15 - pitNoise) * 3.2 : 0;
        const spallDip = spallNoise < 0.25 ? (0.25 - spallNoise) * 1.35 : 0;

        // Crisp dressed desert limestone matching ashlar walls (tighter chisel tooling & micro-pitting, minimal broad blotching)
        const r = 150 + (broad - 0.5) * 16 + (strata - 0.5) * 24 + (chisel - 0.5) * 24 + (chiselFine - 0.5) * 16 + (coarseGrit - 0.5) * 20 + (microGrit - 0.5) * 18 - pitDip * 60 - spallDip * 28;
        const g = 145 + (broad - 0.5) * 15 + (strata - 0.5) * 22 + (chisel - 0.5) * 22 + (chiselFine - 0.5) * 15 + (coarseGrit - 0.5) * 19 + (microGrit - 0.5) * 17 - pitDip * 56 - spallDip * 26;
        const b = 135 + (broad - 0.5) * 14 + (strata - 0.5) * 20 + (chisel - 0.5) * 20 + (chiselFine - 0.5) * 14 + (coarseGrit - 0.5) * 17 + (microGrit - 0.5) * 15 - pitDip * 50 - spallDip * 23;

        const height = 0.68 + (broad - 0.5) * 0.08 + (strata - 0.5) * 0.13 + (chisel - 0.5) * 0.15 + (chiselFine - 0.5) * 0.09 + (coarseGrit - 0.5) * 0.11 + (microGrit - 0.5) * 0.08 - pitDip * 0.44 - spallDip * 0.22;

        const px = y * monoSize + x;
        monoHeight[px] = Math.min(1, Math.max(0, height));
        const idx = px * 4;
        monoAlbedo[idx] = clampByte(r);
        monoAlbedo[idx + 1] = clampByte(g);
        monoAlbedo[idx + 2] = clampByte(b);
        monoAlbedo[idx + 3] = 255;
      }
    }
  });

  const monoNormalStrength = 1.85;
  queueRowStrips(tasks, monoSize, 4, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const ym = (y - 1 + monoSize) % monoSize;
      const yp = (y + 1) % monoSize;
      for (let x = 0; x < monoSize; x++) {
        const xm = (x - 1 + monoSize) % monoSize;
        const xp = (x + 1) % monoSize;

        const tl = monoHeight[ym * monoSize + xm];
        const t = monoHeight[ym * monoSize + x];
        const tr = monoHeight[ym * monoSize + xp];
        const l = monoHeight[y * monoSize + xm];
        const rVal = monoHeight[y * monoSize + xp];
        const bl = monoHeight[yp * monoSize + xm];
        const bVal = monoHeight[yp * monoSize + x];
        const br = monoHeight[yp * monoSize + xp];

        const dx = (tr + 2 * rVal + br - (tl + 2 * l + bl)) * monoNormalStrength;
        const dy = (bl + 2 * bVal + br - (tl + 2 * t + tr)) * monoNormalStrength;
        const dz = 1.0;
        const invLen = 1 / Math.hypot(dx, dy, dz);

        const idx = (y * monoSize + x) * 4;
        monoNormal[idx] = clampByte((-dx * invLen * 0.5 + 0.5) * 255);
        monoNormal[idx + 1] = clampByte((-dy * invLen * 0.5 + 0.5) * 255);
        monoNormal[idx + 2] = clampByte((dz * invLen * 0.5 + 0.5) * 255);
        monoNormal[idx + 3] = 255;
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(monolithStoneMap, monoAlbedo, monoSize, monoSize));
  tasks.push(() => commitRgbaToTexture(monolithStoneNormal, monoNormal, monoSize, monoSize));

  // 12. Soft feathered hero-key contact shadow (128x64, strictly zero at all edges)
  const keyShadowW = 128;
  const keyShadowH = 64;
  const keyShadowBytes = new Uint8Array(keyShadowW * keyShadowH * 4);
  const keyShadowMap = createEmptyTexture(keyShadowW, keyShadowH, THREE.SRGBColorSpace, 1, 1, true);
  queueRowStrips(tasks, keyShadowH, 4, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      // World offset in plane coordinates: x in [-0.25, +0.25], z in [-0.13, +0.13]
      const v = (y + 0.5) / keyShadowH;
      const pz = (v - 0.5) * 0.26;
      const edgeV = Math.min(v, 1 - v);
      const fadeV = Math.min(1, edgeV / 0.14);
      for (let x = 0; x < keyShadowW; x++) {
        const u = (x + 0.5) / keyShadowW;
        const px = (u - 0.5) * 0.50;
        const edgeU = Math.min(u, 1 - u);
        const fadeU = Math.min(1, edgeU / 0.10);
        const edgeMask = fadeU * fadeU * (3 - 2 * fadeU) * fadeV * fadeV * (3 - 2 * fadeV);

        // Sun-ring bow centered at (-0.115, 0.00): ring contact + soft inner/outer penumbra
        const dBowCenter = Math.hypot(px + 0.115, pz);
        const dBowRing = Math.abs(dBowCenter - 0.052);
        const bowCore = Math.exp(-Math.pow(dBowRing / 0.026, 2)) * 0.92;
        const bowFill = Math.exp(-Math.pow(dBowCenter / 0.088, 2)) * 0.42;

        // Cylindrical shaft from x = -0.065 to +0.155 along z = 0.00
        const shaftClampedX = Math.max(-0.065, Math.min(0.155, px));
        const dShaft = Math.hypot(px - shaftClampedX, pz);
        const shaftCore = Math.exp(-Math.pow(dShaft / 0.022, 2)) * 0.94;
        const shaftPenumbra = Math.exp(-Math.pow(dShaft / 0.052, 2)) * 0.46;

        // Stepped bit protruding toward +z around x = +0.135, z = +0.032
        const bitDx = Math.max(0, Math.abs(px - 0.138) - 0.032);
        const bitDz = Math.max(0, Math.abs(pz - 0.034) - 0.024);
        const dBit = Math.hypot(bitDx, bitDz);
        const bitCore = Math.exp(-Math.pow(dBit / 0.020, 2)) * 0.92;
        const bitPenumbra = Math.exp(-Math.pow(dBit / 0.048, 2)) * 0.45;

        const shadowAlpha = Math.min(1, Math.max(bowCore, bowFill, shaftCore, shaftPenumbra, bitCore, bitPenumbra));
        // Whisper of settled limestone dust tucked along the outer shaft & bow contact fringe
        const dustGrain = 0.65 + 0.35 * toUnit(hashInts(hSandstone, x, y, 77));
        const shaftDustRing = Math.exp(-Math.pow((dShaft - 0.036) / 0.022, 2)) * 0.30;
        const bowDustRing = Math.exp(-Math.pow((dBowRing - 0.034) / 0.020, 2)) * 0.22;
        const dustAlpha = Math.max(shaftDustRing, bowDustRing) * dustGrain * (1 - Math.min(1, shadowAlpha * 1.15));

        const totalAlpha = Math.min(1, shadowAlpha + dustAlpha) * edgeMask;
        const dustMix = totalAlpha > 1e-4 ? dustAlpha / (shadowAlpha + dustAlpha) : 0;
        const idx = (y * keyShadowW + x) * 4;
        keyShadowBytes[idx] = clampByte(20 * (1 - dustMix) + 194 * dustMix);
        keyShadowBytes[idx + 1] = clampByte(14 * (1 - dustMix) + 168 * dustMix);
        keyShadowBytes[idx + 2] = clampByte(8 * (1 - dustMix) + 132 * dustMix);
        keyShadowBytes[idx + 3] = clampByte(totalAlpha * 255);
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(keyShadowMap, keyShadowBytes, keyShadowW, keyShadowH));

  // Radial alpha-feathered grainy pale limestone sand drift texture (128x128 = 64 KB)
  const moundSize = 128;
  const moundBytes = new Uint8Array(moundSize * moundSize * 4);
  const sandMoundMap = createEmptyTexture(moundSize, moundSize, THREE.SRGBColorSpace, 1, 1, true);
  const moundHash = hashString('keyroom_sand_mound_grain');
  const smoothNoise2D = (salt: number, px: number, py: number): number => {
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const fx = px - ix;
    const fy = py - iy;
    const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const v00 = toUnit(hashInts(seed, salt, ix, iy));
    const v10 = toUnit(hashInts(seed, salt, ix + 1, iy));
    const v01 = toUnit(hashInts(seed, salt, ix, iy + 1));
    const v11 = toUnit(hashInts(seed, salt, ix + 1, iy + 1));
    const vx0 = v00 + (v10 - v00) * ux;
    const vx1 = v01 + (v11 - v01) * ux;
    return vx0 + (vx1 - vx0) * uy;
  };
  const moundOctaves: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [6.5, 0.42, Math.cos(11 * Math.PI / 180), Math.sin(11 * Math.PI / 180), moundHash + 41],
    [13.3, 0.28, Math.cos(43 * Math.PI / 180), Math.sin(43 * Math.PI / 180), moundHash + 53],
    [25.7, 0.19, Math.cos(89 * Math.PI / 180), Math.sin(89 * Math.PI / 180), moundHash + 67],
    [49.1, 0.11, Math.cos(137 * Math.PI / 180), Math.sin(137 * Math.PI / 180), moundHash + 79],
  ];
  const wCosA = Math.cos(23 * Math.PI / 180), wSinA = Math.sin(23 * Math.PI / 180);
  const wCosB = Math.cos(53 * Math.PI / 180), wSinB = Math.sin(53 * Math.PI / 180);
  const lCosA = Math.cos(17 * Math.PI / 180), lSinA = Math.sin(17 * Math.PI / 180);
  const lCosB = Math.cos(61 * Math.PI / 180), lSinB = Math.sin(61 * Math.PI / 180);
  queueRowStrips(tasks, moundSize, 4, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      const ny = (y + 0.5) / moundSize * 2 - 1;
      const v = y / moundSize;
      for (let x = 0; x < moundSize; x++) {
        const nx = (x + 0.5) / moundSize * 2 - 1;
        const u = x / moundSize;
        const r = Math.hypot(nx, ny);
        const theta = Math.atan2(ny, nx);

        // Organic wind-sifted skirt lobes so the outer dust apron has no circular/oval rim
        const lobe =
          0.13 * Math.sin(theta * 2 + 0.5) +
          0.09 * Math.cos(theta * 3 - 0.8) +
          0.06 * Math.sin(theta * 5 + 1.3);
        // Domain-warped multi-octave rotated noise (breaks axis-aligned grid; 8381)
        const warpX = smoothNoise2D(moundHash + 5, (u * wCosA - v * wSinA) * 3.7, (u * wSinA + v * wCosA) * 3.7) - 0.5;
        const warpY = smoothNoise2D(moundHash + 11, (u * wCosB - v * wSinB) * 4.1, (u * wSinB + v * wCosB) * 4.1) - 0.5;
        const uw = u + warpX * 0.085;
        const vw = v + warpY * 0.085;
        const lowNoise =
          0.60 * smoothNoise2D(moundHash + 19, (uw * lCosA - vw * lSinA) * 3.2, (uw * lSinA + vw * lCosA) * 3.2) +
          0.40 * smoothNoise2D(moundHash + 23, (uw * lCosB - vw * lSinB) * 6.7, (uw * lSinB + vw * lCosB) * 6.7);
        let midNoise = 0;
        for (let oi = 0; oi < moundOctaves.length; oi++) {
          const [freq, amp, ca, sa, salt] = moundOctaves[oi];
          midNoise += amp * smoothNoise2D(salt, (uw * ca - vw * sa) * freq, (uw * sa + vw * ca) * freq);
        }
        const fineGrain = toUnit(hashInts(seed, moundHash + 31, x, y));

        // Effective feathered radius
        const rEff = r / Math.max(0.55, 0.86 + lobe + (lowNoise - 0.5) * 0.16);
        let alpha = 0;
        if (rEff < 1.0) {
          // Dense sifted pile in the center tapering softly to airy dust grains at the floor skirt
          const baseFeather = Math.pow(1 - rEff, 1.65);
          const grainDust = fineGrain > 0.72 && rEff > 0.55 ? 0.14 * (1 - rEff) : 0;
          alpha = Math.min(0.92, baseFeather * (0.82 + 0.24 * midNoise) + grainDust);
        }

        // Pale chalky desert limestone sand grains + fine golden catchlight quartz specks + occasional dark pebble specks (Re-Judge 204 Gap #1)
        const isPebble = fineGrain > 0.965 && rEff < 0.82;
        const isSparkleGrain = fineGrain < 0.06 && rEff < 0.88;
        const isBrightGrain = fineGrain < 0.20;
        const tone = isPebble
          ? 0.54
          : isSparkleGrain
            ? 1.32
            : isBrightGrain
              ? 1.18
              : 0.88 + midNoise * 0.20 + (fineGrain - 0.5) * 0.12;

        const idx = (y * moundSize + x) * 4;
        moundBytes[idx] = clampByte(208 * tone);
        moundBytes[idx + 1] = clampByte(192 * tone);
        moundBytes[idx + 2] = clampByte(164 * tone);
        moundBytes[idx + 3] = clampByte(alpha * 255);
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(sandMoundMap, moundBytes, moundSize, moundSize));

  // Soft feathered rising charcoal soot plume decal for wall-torch sconces (128x128 RGBA)
  const sootSize = 128;
  const sootBytes = new Uint8Array(sootSize * sootSize * 4);
  const sootPlumeMap = createEmptyTexture(sootSize, sootSize, THREE.SRGBColorSpace, 1, 1, true);
  const sootHash = hashString('keyroom-soot-plume');
  queueRowStrips(tasks, sootSize, 4, (yStart, yEnd) => {
    for (let y = yStart; y < yEnd; y++) {
      // v = 0 at bottom (near flame), v = 1 at top (rising smoke fan)
      const v = 1 - y / (sootSize - 1);
      for (let x = 0; x < sootSize; x++) {
        const u = x / (sootSize - 1) - 0.5; // [-0.5, 0.5]
        // Organic smoke meander + rising fan width
        const wispLow = tiledNoise2D(seed, sootHash, (x / sootSize) * 5, (y / sootSize) * 5, 5);
        const wispMid = tiledNoise2D(seed, sootHash + 19, (x / sootSize) * 11, (y / sootSize) * 11, 11);
        const wispNoise = wispLow * 0.65 + wispMid * 0.35;
        const fineGrain = tiledNoise2D(seed, sootHash + 37, (x / sootSize) * 18, (y / sootSize) * 18, 18);
        const drift = (wispNoise - 0.5) * 0.14 * v;
        const halfW = 0.13 + Math.pow(v, 0.72) * 0.28;
        const dx = Math.abs(u - drift) / halfW;
        const horiz = dx >= 1 ? 0 : Math.pow(1 - dx * dx, 2.2);
        // Rise smoothly from flame base (v=0.04..0.28) and feather softly out toward top (v=0.30..0.98)
        const vRise = Math.min(1, Math.max(0, (v - 0.03) / 0.24));
        const vFade = Math.max(0, 1 - Math.max(0, v - 0.22) / 0.76);
        const vert = Math.pow(vRise, 1.3) * Math.pow(vFade, 1.45);
        // Outer edge safety margin so quad edges are guaranteed alpha=0
        const edgeMask = Math.min(
          1,
          Math.min(x / 10, (sootSize - 1 - x) / 10, y / 10, (sootSize - 1 - y) / 10),
        );
        const density = horiz * vert * (0.72 + wispNoise * 0.36) * (0.86 + fineGrain * 0.20) * Math.max(0, edgeMask);
        const alpha = Math.min(0.66, density * 0.78);
        const idx = (y * sootSize + x) * 4;
        // Deep warm charcoal soot (#18130f) with subtle stone-ash variation
        const ash = 0.85 + fineGrain * 0.3;
        sootBytes[idx] = clampByte(24 * ash);
        sootBytes[idx + 1] = clampByte(19 * ash);
        sootBytes[idx + 2] = clampByte(15 * ash);
        sootBytes[idx + 3] = clampByte(alpha * 255);
      }
    }
  });
  tasks.push(() => commitRgbaToTexture(sootPlumeMap, sootBytes, sootSize, sootSize));

  let ready: Promise<void>;
  if (!deferGeneration) {
    const t0 = clockFn();
    for (let i = 0; i < tasks.length; i++) {
      tasks[i]();
    }
    tickDurationsMs.push(clockFn() - t0);
    ready = Promise.resolve();
  } else {
    ready = (async () => {
      await yieldFn();
      let idx = 0;
      while (idx < tasks.length) {
        if (disposed) return;
        const sliceStart = clockFn();
        let sliceNow = sliceStart;
        do {
          tasks[idx++]();
          sliceNow = clockFn();
        } while (idx < tasks.length && sliceNow - sliceStart < tickBudgetMs);
        const sliceDt = sliceNow - sliceStart;
        tickDurationsMs.push(sliceDt);
        try {
          if (typeof performance !== 'undefined' && typeof performance.measure === 'function') {
            performance.measure('keyroom.textures.tick', { start: sliceStart, duration: sliceDt });
          }
        } catch {
          // Environments without start/duration measure options ignore telemetry silently.
        }
        if (idx < tasks.length && !disposed) {
          await yieldFn();
        }
      }
    })();
  }

  const sets: PbrTextureSet[] = [
    sandstoneBlock,
    roughMonolith,
    flagstoneFloor,
    verdigrisBronze,
    forgedIron,
    torchWood,
  ];
  const totalBytes =
    sets.reduce((sum, s) => sum + s.byteSize, 0) +
    curtainBytes.byteLength +
    hazeBytes.byteLength +
    oilBytes.byteLength +
    ashlarAlbedo.byteLength +
    ashlarNormal.byteLength +
    frameAlbedo.byteLength +
    frameNormal.byteLength +
    monoAlbedo.byteLength +
    monoNormal.byteLength +
    keyShadowBytes.byteLength +
    moundBytes.byteLength +
    sootBytes.byteLength;

  let activeShellAshlarMap: THREE.Texture = shellAshlarMap;
  let activeShellAshlarNormal: THREE.Texture = shellAshlarNormal;
  let activeFrameStoneMap: THREE.Texture = frameStoneMap;
  let activeFrameStoneNormal: THREE.Texture = frameStoneNormal;
  let activeMonolithStoneMap: THREE.Texture = monolithStoneMap;
  let activeMonolithStoneNormal: THREE.Texture = monolithStoneNormal;

  // In browser runtimes, upgrade the 6 shell/frame/monolith maps to the pre-baked static WebP files
  // under public/assets/keyroom/ (Ruling 537e: identical look, 0 new shaders, deferred behind tomb door).
  const loadStaticWebpMap = (
    loader: THREE.TextureLoader,
    url: string,
    colorSpace: THREE.ColorSpace,
    repeatX: number,
    repeatY: number,
  ): Promise<THREE.Texture | null> =>
    // Read under the section rule (./madeFiles.ts): in live play a refused map is asked again without end and
    // `ready` stays open; with no rule set it is one try and the map made in code stays on (the fallback).
    readMadeFile(() => loader.loadAsync(url), { wanted: () => !disposed })
      .then((tex) => {
        if (!tex) return null;
        if (disposed) {
          tex.dispose();
          return null;
        }
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.colorSpace = colorSpace;
        tex.flipY = true;
        tex.needsUpdate = true;
        return tex;
      })
      .catch(() => null);

  const readyWithWebp: Promise<void> =
    typeof window !== 'undefined'
      ? ready.then(async () => {
          if (disposed) return;
          const loader = new THREE.TextureLoader();
          const [saA, saN, fsA, fsN, msA, msN] = await Promise.all([
            loadStaticWebpMap(loader, '/assets/keyroom/shell_ashlar_albedo.webp', THREE.SRGBColorSpace, 1, 1),
            loadStaticWebpMap(loader, '/assets/keyroom/shell_ashlar_normal.webp', THREE.NoColorSpace, 1, 1),
            loadStaticWebpMap(loader, '/assets/keyroom/frame_stone_albedo.webp', THREE.SRGBColorSpace, 1, 1),
            loadStaticWebpMap(loader, '/assets/keyroom/frame_stone_normal.webp', THREE.NoColorSpace, 1, 1),
            loadStaticWebpMap(loader, '/assets/keyroom/monolith_stone_albedo.webp', THREE.SRGBColorSpace, 2, 2),
            loadStaticWebpMap(loader, '/assets/keyroom/monolith_stone_normal.webp', THREE.NoColorSpace, 2, 2),
          ]);
          if (disposed) {
            saA?.dispose();
            saN?.dispose();
            fsA?.dispose();
            fsN?.dispose();
            msA?.dispose();
            msN?.dispose();
            return;
          }
          if (saA) {
            activeShellAshlarMap.dispose();
            activeShellAshlarMap = saA;
          }
          if (saN) {
            activeShellAshlarNormal.dispose();
            activeShellAshlarNormal = saN;
          }
          if (fsA) {
            activeFrameStoneMap.dispose();
            activeFrameStoneMap = fsA;
          }
          if (fsN) {
            activeFrameStoneNormal.dispose();
            activeFrameStoneNormal = fsN;
          }
          if (msA) {
            activeMonolithStoneMap.dispose();
            activeMonolithStoneMap = msA;
          }
          if (msN) {
            activeMonolithStoneNormal.dispose();
            activeMonolithStoneNormal = msN;
          }
        })
      : ready;

  return {
    sandstoneBlock,
    roughMonolith,
    flagstoneFloor,
    verdigrisBronze,
    forgedIron,
    torchWood,
    sandCurtain,
    exitHaze,
    oilStain,
    get shellAshlarMap() {
      return activeShellAshlarMap;
    },
    get shellAshlarNormal() {
      return activeShellAshlarNormal;
    },
    get frameStoneMap() {
      return activeFrameStoneMap;
    },
    get frameStoneNormal() {
      return activeFrameStoneNormal;
    },
    get monolithStoneMap() {
      return activeMonolithStoneMap;
    },
    get monolithStoneNormal() {
      return activeMonolithStoneNormal;
    },
    keyShadowMap,
    sandMoundMap,
    sootPlumeMap,
    totalBytes,
    ready: readyWithWebp,
    getMaxTickMs: () => (tickDurationsMs.length === 0 ? 0 : Math.max(...tickDurationsMs)),
    getTickCount: () => tickDurationsMs.length,
    getTickDurationsMs: () => tickDurationsMs.slice(),
    dispose: () => {
      disposed = true;
      for (const s of sets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.bumpMap.dispose();
      }
      sandCurtain.dispose();
      exitHaze.dispose();
      oilStain.dispose();
      activeShellAshlarMap.dispose();
      activeShellAshlarNormal.dispose();
      activeFrameStoneMap.dispose();
      activeFrameStoneNormal.dispose();
      activeMonolithStoneMap.dispose();
      activeMonolithStoneNormal.dispose();
      keyShadowMap.dispose();
      sandMoundMap.dispose();
      sootPlumeMap.dispose();
    },
  };
}
