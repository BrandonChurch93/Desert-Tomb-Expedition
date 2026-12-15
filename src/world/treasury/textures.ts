// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 4a (The side room / treasury).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and unit tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { realNowMs } from '../../core/realtime';
import { TREASURY_TIER_CONFIG, type TreasuryTier } from './spec';
import { ACTIVE_CLAY_JAR_TREATMENT, enqueueClayJarTextures } from './clayJars';

export interface PbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface TreasuryTextureOptions {
  /**
   * When true, pixel-fill and canvas/data-texture commits run asynchronously across
   * clock-budgeted macrotask slices (~8 ms each) so the main thread is never blocked
   * by a single ~455 ms burst during live area loading (Ruling 504x).
   * Defaults to false so direct Node/Vitest callers remain synchronous unless requested.
   */
  readonly deferGeneration?: boolean;
  /** Target work budget per main-thread slice in milliseconds (default 8 ms). */
  readonly tickBudgetMs?: number;
  /** Override async yield between slices (tests can supply a deterministic yield). */
  readonly yieldFn?: () => Promise<void>;
  /** Override monotonic clock in ms (defaults to realNowMs, never Date.now or virtual time). */
  readonly clockFn?: () => number;
}

export interface TreasuryTextureAtlas {
  readonly limestoneFloor: PbrTextureSet;
  readonly carvedReliefWall: PbrTextureSet;
  readonly roughRockCeiling: PbrTextureSet;
  readonly chestWood: PbrTextureSet;
  readonly clayAmphora: PbrTextureSet;
  readonly jarLinen: PbrTextureSet;
  readonly hammeredGold: PbrTextureSet;
  readonly patinatedBronze: PbrTextureSet;
  readonly chestCloth: PbrTextureSet;
  readonly totalBytes: number;
  /** Resolves once all procedural PBR maps have been filled and committed. */
  readonly ready: Promise<void>;
  /** Longest single main-thread slice duration in ms (recorded across generation). */
  readonly getMaxTickMs: () => number;
  /** Number of main-thread slices used to generate the atlas. */
  readonly getTickCount: () => number;
  /** Per-slice durations in ms. */
  readonly getTickDurationsMs: () => readonly number[];
  readonly dispose: () => void;
}

const DEFAULT_TICK_BUDGET_MS = 8;

function defaultYield(): Promise<void> {
  if (
    typeof requestAnimationFrame === 'function' &&
    !(typeof document !== 'undefined' && document.hidden)
  ) {
    return new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  }
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 4);
  });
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

function createEmptyTexture(
  width: number,
  height: number,
  colorSpace: THREE.ColorSpace,
  repeatX = 1,
  repeatY = 1,
): THREE.Texture {
  let tex: THREE.Texture;
  const hasDomCanvas =
    typeof document !== 'undefined' && typeof document.createElement === 'function';

  if (hasDomCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    tex = new THREE.CanvasTexture(canvas);
  } else {
    tex = new THREE.DataTexture(new Uint8Array(width * height * 4), width, height, THREE.RGBAFormat);
  }

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = colorSpace;
  return tex;
}

function commitRgbaToTexture(
  tex: THREE.Texture,
  rgba: Uint8Array,
  width: number,
  height: number,
): void {
  const hasDomCanvas =
    typeof document !== 'undefined' && typeof document.createElement === 'function';
  if (hasDomCanvas && tex instanceof THREE.CanvasTexture) {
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
  const dataTex = tex as THREE.DataTexture;
  if (dataTex.image && dataTex.image.data instanceof Uint8Array && dataTex.image.data.length === rgba.length) {
    dataTex.image.data.set(rgba);
  } else {
    dataTex.image = { data: rgba, width, height };
  }
  tex.needsUpdate = true;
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
  ) => { roughness: number; height: number },
): PbrTextureSet {
  const count = width * height;
  const albedo = new Uint8Array(count * 4);
  const rough = new Uint8Array(count * 4);
  const bump = new Uint8Array(count * 4);
  const map = createEmptyTexture(width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createEmptyTexture(width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createEmptyTexture(width, height, THREE.NoColorSpace, repeatX, repeatY);

  // Fine-grained horizontal bands so every single task stays well under the 8 ms slice budget
  // even on slow software-rendered main threads (Ruling 504x).
  const stripRows = height >= 256 ? 1 : 2;
  const bandW = width >= 512 ? 256 : width;
  for (let yStart = 0; yStart < height; yStart += stripRows) {
    const yEnd = Math.min(height, yStart + stripRows);
    for (let xStart = 0; xStart < width; xStart += bandW) {
      const xEnd = Math.min(width, xStart + bandW);
      tasks.push(() => {
        const rgb: [number, number, number] = [0, 0, 0];
        for (let y = yStart; y < yEnd; y++) {
          const v = y / height;
          for (let x = xStart; x < xEnd; x++) {
            const u = x / width;
            const { roughness, height: h } = pixelFn(u, v, rgb);
            const idx = (y * width + x) * 4;
            albedo[idx] = clampByte(rgb[0]);
            albedo[idx + 1] = clampByte(rgb[1]);
            albedo[idx + 2] = clampByte(rgb[2]);
            albedo[idx + 3] = 255;

            const rb = clampByte(roughness * 255);
            rough[idx] = rb;
            rough[idx + 1] = rb;
            rough[idx + 2] = rb;
            rough[idx + 3] = 255;

            const hb = clampByte(h * 255);
            bump[idx] = hb;
            bump[idx + 1] = hb;
            bump[idx + 2] = hb;
            bump[idx + 3] = 255;
          }
        }
      });
    }
  }

  tasks.push(() => commitRgbaToTexture(map, albedo, width, height));
  tasks.push(() => commitRgbaToTexture(roughnessMap, rough, width, height));
  tasks.push(() => commitRgbaToTexture(bumpMap, bump, width, height));

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: count * 4 * 3,
  };
}

/**
 * Generates the complete deterministic PBR texture atlas for Area 4a (treasury).
 * Texture dimensions scale cleanly by tier (`rough`, `preview`, `film`).
 */
export function createTreasuryTextureAtlas(
  seed: number,
  tier: TreasuryTier = 'rough',
  options: TreasuryTextureOptions = {},
): TreasuryTextureAtlas {
  const size = TREASURY_TIER_CONFIG[tier].textureSize;
  const deferGeneration = options.deferGeneration === true;
  const tickBudgetMs =
    typeof options.tickBudgetMs === 'number' && options.tickBudgetMs > 0
      ? options.tickBudgetMs
      : DEFAULT_TICK_BUDGET_MS;
  const yieldFn = options.yieldFn ?? defaultYield;
  const clockFn = options.clockFn ?? realNowMs;

  const tasks: Array<() => void> = [];
  const tickDurationsMs: number[] = [];
  let disposed = false;

  const hFloor = hashString('treasury.tex.floor');
  const hRelief = hashString('treasury.tex.relief');
  const hCeiling = hashString('treasury.tex.ceiling');
  const hWood = hashString('treasury.tex.wood');
  const hClay = hashString('treasury.tex.clay');
  const hGold = hashString('treasury.tex.gold');
  const hBronze = hashString('treasury.tex.bronze');

  // 1. Worn buff limestone flagstone floor with drifted sand in mortar joints
  const limestoneFloor = buildPbrSet(tasks, size, size, 4, 3, (u, v, out) => {
    const row = Math.floor(v * 4);
    const uShift = (u + (row % 2) * 0.25) % 1;
    const fu = (uShift * 4) % 1;
    const fv = (v * 4) % 1;
    const joint = fu < 0.035 || fu > 0.965 || fv < 0.04 || fv > 0.96;

    const grain = fbmTiled(seed, hFloor, u, v, 8);
    const grit = tiledNoise2D(seed, hFloor ^ 0x1234, u, v, 24);
    const slabTone = toUnit(hashInts(seed, hFloor, Math.floor(uShift * 4), row)) * 22 - 11;

    if (joint) {
      // Pale drifted sand filling recessed slab seams
      out[0] = 192 + grain * 18;
      out[1] = 166 + grain * 15;
      out[2] = 124 + grain * 12;
      return { roughness: 0.96, height: 0.18 + grit * 0.08 };
    }

    out[0] = 138 + slabTone + grain * 26 + grit * 8;
    out[1] = 119 + slabTone * 0.9 + grain * 22 + grit * 6;
    out[2] = 94 + slabTone * 0.75 + grain * 16 + grit * 5;
    return { roughness: 0.84 + grain * 0.1, height: 0.58 + grain * 0.28 - grit * 0.06 };
  });

  // 2. Carved 6-panel north relief wall: stars, sun disc, carved scorpions + blue/gold painted scorpion
  const carvedReliefWall = buildPbrSet(tasks, size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hRelief, u, v, 10);
    const crack = Math.abs(fbmTiled(seed, hRelief ^ 0x9e37, u, v, 6) - 0.5);
    const isCrack = crack < 0.012;

    // 6 panels horizontally across u ∈ [0.06, 0.94], v ∈ [0.12, 0.88]
    const inField = u >= 0.06 && u <= 0.94 && v >= 0.12 && v <= 0.88;
    const pu = (u - 0.06) / 0.88;
    const pv = (v - 0.12) / 0.76;
    const panelIdx = Math.min(5, Math.max(0, Math.floor(pu * 6)));
    const lu = pu * 6 - panelIdx;
    const lv = pv;

    // Base grey-brown carved limestone
    let r = 116 + grain * 24;
    let g = 101 + grain * 20;
    let b = 83 + grain * 16;
    let roughness = 0.86 + grain * 0.08;
    let height = 0.52 + grain * 0.18;

    if (inField) {
      const border = lu < 0.07 || lu > 0.93 || lv < 0.06 || lv > 0.94;
      if (border) {
        r -= 18;
        g -= 16;
        b -= 14;
        height = 0.34;
      } else {
        const dx = lu - 0.5;
        const dy = lv - 0.5;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        if (panelIdx === 1) {
          // Carved rayed sun disc
          const rays = Math.cos(angle * 12) * 0.08;
          if (dist < 0.18 || (dist < 0.36 + rays && Math.cos(angle * 12) > 0.45)) {
            r += 22;
            g += 18;
            b += 10;
            height = 0.78;
          }
        } else if (panelIdx === 3) {
          // Highlighted scorpion picked out in deep lapis blue and gold paint
          const body = Math.abs(dx) < 0.12 && Math.abs(dy + 0.05) < 0.22;
          const tail = Math.abs(dx - 0.14 * Math.sin((lv - 0.5) * 6)) < 0.05 && lv > 0.52 && lv < 0.84;
          const claws = Math.abs(Math.abs(dx) - 0.22) < 0.06 && lv > 0.18 && lv < 0.4;
          if (body || tail || claws) {
            const goldEdge = Math.abs(dx) > 0.08 || tail;
            if (goldEdge) {
              r = 224 + grain * 18;
              g = 178 + grain * 14;
              b = 68 + grain * 10;
              roughness = 0.36;
            } else {
              r = 26 + grain * 16;
              g = 58 + grain * 20;
              b = 122 + grain * 24;
              roughness = 0.54;
            }
            height = 0.84;
          }
        } else if (panelIdx === 2 || panelIdx === 4) {
          // Unpainted carved scorpion silhouette
          const body = Math.abs(dx) < 0.11 && Math.abs(dy) < 0.2;
          const claws = Math.abs(Math.abs(dx) - 0.2) < 0.05 && lv > 0.2 && lv < 0.42;
          if (body || claws) {
            r += 14;
            g += 12;
            b += 9;
            height = 0.74;
          }
        } else {
          // Carved star field panels (panels 0 and 5)
          const su = (lu * 3) % 1 - 0.5;
          const sv = (lv * 4) % 1 - 0.5;
          const star = Math.abs(su) + Math.abs(sv) < 0.14;
          if (star) {
            r += 24;
            g += 20;
            b += 12;
            height = 0.76;
          }
        }
      }
    }

    if (isCrack) {
      r *= 0.62;
      g *= 0.62;
      b *= 0.62;
      height = 0.14;
      roughness = 0.95;
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    return { roughness, height };
  });

  // 3. Dark rough hewn rock ceiling
  const roughRockCeiling = buildPbrSet(tasks, size, size, 3, 2, (u, v, out) => {
    const n1 = fbmTiled(seed, hCeiling, u, v, 6);
    const n2 = fbmTiled(seed, hCeiling ^ 0x7777, u, v, 14);
    const ridge = Math.abs(n1 - 0.5) * 2;
    out[0] = 44 + ridge * 32 + n2 * 14;
    out[1] = 38 + ridge * 27 + n2 * 12;
    out[2] = 33 + ridge * 22 + n2 * 10;
    return { roughness: 0.93 + n2 * 0.06, height: 0.2 + ridge * 0.65 + n2 * 0.15 };
  });

  // 4. Dry aged grey-brown chest wood with varied planks, weathered grain, knots, and settled dust
  const chestWood = buildPbrSet(tasks, size, size, 2, 2, (u, v, out) => {
    const plankIdx = Math.floor(v * 5);
    const plank = (v * 5) % 1;
    const seam = plank < 0.055 || plank > 0.945;
    const bevel = !seam && (plank < 0.11 || plank > 0.89);
    const plankTone = 0.80 + 0.36 * tiledNoise2D(seed, hWood ^ 0x5511, plankIdx * 0.23, 0.37, 5);
    const grain = fbmTiled(seed, hWood, u * 0.45 + plankIdx * 0.17, v * 4.5, 8);
    const streak = tiledNoise2D(seed, hWood ^ 0x2277, u * 0.8 + plankIdx * 0.31, v * 12, 6);
    const dust = tiledNoise2D(seed, hWood ^ 0x3333, u, v, 6);
    if (seam) {
      out[0] = 30;
      out[1] = 23;
      out[2] = 17;
      return { roughness: 0.96, height: 0.12 };
    }
    const edgeShade = bevel ? 0.82 : 1.0;
    const tone = plankTone * edgeShade * (0.86 + streak * 0.24);
    out[0] = (94 + grain * 30 + dust * 24) * tone;
    out[1] = (76 + grain * 24 + dust * 21) * tone;
    out[2] = (57 + grain * 18 + dust * 17) * tone;
    return { roughness: 0.86 + dust * 0.10 + (bevel ? 0.03 : 0), height: 0.42 + grain * 0.36 - (bevel ? 0.1 : 0) };
  });

  // 5. Hand-turned weathered clay offering jars & matte woven flax linen wraps (R11 Jar-Contact-Only)
  const jarTex = enqueueClayJarTextures(tasks, seed, tier, ACTIVE_CLAY_JAR_TREATMENT);
  const clayAmphora = jarTex.clay;
  const jarLinen = jarTex.linen;

  // 6. Hammered polished yellow gold (config/look.json gold recipe)
  const hammeredGold = buildPbrSet(tasks, size, size, 2, 2, (u, v, out) => {
    const dimple = fbmTiled(seed, hGold, u, v, 12);
    const scratch = tiledNoise2D(seed, hGold ^ 0x4444, u * 3, v, 16);
    out[0] = 228 + dimple * 22;
    out[1] = 180 + dimple * 22;
    out[2] = 66 + dimple * 16;
    return {
      roughness: 0.18 + dimple * 0.12 + scratch * 0.06,
      height: 0.48 + dimple * 0.34 - scratch * 0.06,
    };
  });

  // 7. Burnished aged bronze with hammered patina & light tomb dust (spoked wheel, chest bands, sun disc, wall sconce)
  const patinatedBronze = buildPbrSet(tasks, size, size, 2, 2, (u, v, out) => {
    const n = fbmTiled(seed, hBronze, u, v, 8);
    const patina = fbmTiled(seed, hBronze ^ 0x8888, u, v, 6);
    const dust = tiledNoise2D(seed, hBronze ^ 0x4422, u, v, 7);
    const burnish = n > 0.5 ? (n - 0.5) * 1.9 : 0;
    const verdigris = patina > 0.68 ? (patina - 0.68) * 1.6 : 0;
    const dustVeil = dust > 0.62 ? (dust - 0.62) * 0.85 : 0;
    out[0] = 134 + n * 28 + burnish * 24 - verdigris * 20 + dustVeil * 20;
    out[1] = 118 + n * 24 + burnish * 20 + verdigris * 10 + dustVeil * 18;
    out[2] = 84 + n * 18 + burnish * 12 + verdigris * 12 + dustVeil * 16;
    return {
      roughness: Math.max(0.32, 0.52 + n * 0.14 - burnish * 0.16 + verdigris * 0.20 + dustVeil * 0.18),
      height: 0.44 + n * 0.34 + burnish * 0.12,
    };
  });

  // 8. Fine woven ancient linen lining cloth for hero chest interior (scaled ~1.8 mm thread pitch, S05)
  const hCloth = hashString('chestCloth');
  const chestCloth = buildPbrSet(tasks, size, size, 8, 16, (u, v, out) => {
    const warpPhase = u * Math.PI * 16;
    const weftPhase = v * Math.PI * 16;
    const warp = Math.sin(warpPhase) * 0.5 + 0.5;
    const weft = Math.sin(weftPhase) * 0.5 + 0.5;
    const slubU = tiledNoise2D(seed, hCloth ^ 0x1357, u * 0.5, v * 4, 8);
    const slubV = tiledNoise2D(seed, hCloth ^ 0x2468, u * 4, v * 0.5, 8);
    const overUnder = Math.sin(warpPhase) * Math.sin(weftPhase) * 0.14;
    const weave = (warp * 0.48 + weft * 0.52) * 0.22 + overUnder + (slubU + slubV - 1.0) * 0.06;
    const mottle = fbmTiled(seed, hCloth, u, v, 4);
    const stain = Math.max(0, mottle - 0.54) * 1.3;
    // Cool dusty stone-flax linen (#9a968e..#bcb8ae) so under warm hero light it matches SR2 05 taupe cloth & pops the gold scorpion
    const base = 0.74 + mottle * 0.18 + weave * 0.22 - stain * 0.20;
    out[0] = 158 * base;
    out[1] = 160 * base;
    out[2] = 156 * base;
    return {
      roughness: Math.min(0.99, 0.91 + (1 - weave) * 0.05 + stain * 0.04),
      height: 0.40 + weave * 0.46 - stain * 0.08,
    };
  });

  const sets = [
    limestoneFloor,
    carvedReliefWall,
    roughRockCeiling,
    chestWood,
    clayAmphora,
    jarLinen,
    hammeredGold,
    patinatedBronze,
    chestCloth,
  ];
  const totalBytes = sets.reduce((sum, s) => sum + s.byteSize, 0);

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
            performance.measure('treasury.textures.tick', { start: sliceStart, duration: sliceDt });
          }
        } catch {
          // ignore if custom clockFn does not match performance.now() epoch
        }
        if (idx < tasks.length) {
          await yieldFn();
        }
      }
    })();
  }

  return {
    limestoneFloor,
    carvedReliefWall,
    roughRockCeiling,
    chestWood,
    clayAmphora,
    jarLinen,
    hammeredGold,
    patinatedBronze,
    chestCloth,
    totalBytes,
    ready,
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
    },
  };
}
