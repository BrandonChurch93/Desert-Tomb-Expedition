// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 5 (The blade bridge).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { commitRgbaToTexture, fillRowsBudgeted } from '../../core/deferUpload';
import { getBridgeTierConfig, type BridgeTier } from './spec';

export interface BridgePbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface BridgeTextureAtlas {
  readonly chasmWall: BridgePbrTextureSet;
  readonly bridgeDeck: BridgePbrTextureSet;
  readonly deckPaving: BridgePbrTextureSet;
  readonly hammeredGold: BridgePbrTextureSet;
  readonly paintedPillar: BridgePbrTextureSet;
  readonly bladeBronze: BridgePbrTextureSet;
  readonly forgedIron: BridgePbrTextureSet;
  readonly totalBytes: number;
  readonly dispose: () => void;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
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
  return n1 * 0.58 + n2 * 0.28 + n3 * 0.14;
}

function createTextureFromRgba(
  rgba: Uint8Array,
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
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const imgData = ctx.createImageData(width, height);
      imgData.data.set(rgba);
      ctx.putImageData(imgData, 0, 0);
      tex = new THREE.CanvasTexture(canvas);
    } else {
      tex = new THREE.DataTexture(rgba, width, height, THREE.RGBAFormat);
    }
  } else {
    tex = new THREE.DataTexture(rgba, width, height, THREE.RGBAFormat);
  }

  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildPbrSet(
  width: number,
  height: number,
  repeatX: number,
  repeatY: number,
  pixelFn: (
    u: number,
    v: number,
    outColor: [number, number, number],
  ) => { roughness: number; height: number },
): BridgePbrTextureSet {
  const count = width * height;
  const albedo = new Uint8Array(count * 4);
  const rough = new Uint8Array(count * 4);
  const bump = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];

  const map = createTextureFromRgba(albedo, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(
    rough,
    width,
    height,
    THREE.NoColorSpace,
    repeatX,
    repeatY,
  );
  const bumpMap = createTextureFromRgba(
    bump,
    width,
    height,
    THREE.NoColorSpace,
    repeatX,
    repeatY,
  );

  fillRowsBudgeted(
    height,
    (y) => {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const { roughness, height: h } = pixelFn(u, v, rgb);
        const idx = (y * width + x) * 4;

        albedo[idx] = clampByte(rgb[0]);
        albedo[idx + 1] = clampByte(rgb[1]);
        albedo[idx + 2] = clampByte(rgb[2]);
        albedo[idx + 3] = 255;

        const rb = clampByte(clamp01(roughness) * 255);
        rough[idx] = rb;
        rough[idx + 1] = rb;
        rough[idx + 2] = rb;
        rough[idx + 3] = 255;

        const hb = clampByte(clamp01(h) * 255);
        bump[idx] = hb;
        bump[idx + 1] = hb;
        bump[idx + 2] = hb;
        bump[idx + 3] = 255;
      }
    },
    () => {
      commitRgbaToTexture(map, albedo, width, height);
      commitRgbaToTexture(roughnessMap, rough, width, height);
      commitRgbaToTexture(bumpMap, bump, width, height);
    },
  );

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: count * 4 * 3,
  };
}

export function createBridgeTextureAtlas(seed: number, tier: BridgeTier): BridgeTextureAtlas {
  const { textureSize: size } = getBridgeTierConfig(tier);

  const hWall = hashString('bridge.tex.chasmWall');
  const hDeck = hashString('bridge.tex.bridgeDeck');
  const hGold = hashString('bridge.tex.hammeredGold');
  const hPillar = hashString('bridge.tex.paintedPillar');
  const hBronze = hashString('bridge.tex.bladeBronze');
  const hIron = hashString('bridge.tex.forgedIron');

  // 1. Coursed warm sandstone chasm wall blocks with recessed mortar & weathered grime
  const chasmWall = buildPbrSet(size, size, 3, 5, (u, v, out) => {
    const rows = 8;
    const cols = 4;
    const row = Math.floor(v * rows);
    const stagger = (row & 1) * 0.5;
    const fx = (u * cols + stagger) % 1;
    const fy = (v * rows) % 1;
    const col = Math.floor(u * cols + stagger) % cols;

    const blockTint = toUnit(hashInts(seed, hWall, col, row)) * 0.18 - 0.09;
    const grain = fbmTiled(seed, hWall, u, v, 8);
    const micro = tiledNoise2D(seed, hWall ^ 0x3a19, u, v, 32);

    const mortarH = fy < 0.045 || fy > 0.955;
    const mortarV = fx < 0.025 || fx > 0.975;
    const isMortar = mortarH || mortarV;

    // Slight soot streaks vertically
    const streak = tiledNoise2D(seed, hWall ^ 0x991b, u * 2, v * 0.5, 6);
    const grime = streak > 0.65 ? (streak - 0.65) * 0.5 : 0;

    if (isMortar) {
      out[0] = 68 + grain * 18;
      out[1] = 55 + grain * 14;
      out[2] = 40 + grain * 10;
      return { roughness: 0.96, height: 0.15 + micro * 0.08 };
    }

    const shade = 1.0 + blockTint + (grain - 0.5) * 0.22 - grime;
    out[0] = 152 * shade;
    out[1] = 126 * shade;
    out[2] = 94 * shade;
    return {
      roughness: 0.84 + (1 - grain) * 0.12,
      height: 0.56 + grain * 0.28 + micro * 0.1,
    };
  });

  // 2. Worn pale sandstone bridge deck slabs with diagonal blade scratch marks & grit
  const bridgeDeck = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hDeck, u, v, 6);
    const mottling = fbmTiled(seed, hDeck ^ 0x2c91, u, v, 3);
    const grit = tiledNoise2D(seed, hDeck ^ 0x4b21, u, v, 32);

    // Chipped rough outer border of each individual slab (repeatY=1 so only real slab joints exist)
    const chipNoise = (grain - 0.5) * 0.018;
    const edgeV = v < 0.018 + chipNoise || v > 0.982 + chipNoise;
    const edgeU = u < 0.022 + chipNoise || u > 0.978 + chipNoise;

    // Deep weathered diagonal pendulum-blade scar gouges across the stone slabs (as in S06)
    const d1 = Math.abs((u * 1.35 - v * 0.85 + 0.16) % 0.42 - 0.21);
    const d2 = Math.abs((u * 1.05 + v * 0.65 - 0.28) % 0.58 - 0.29);
    const d3 = Math.abs((u * 0.8 - v * 1.1 + 0.44) % 0.71 - 0.355);
    const scratch1 = d1 < 0.010 && grain > 0.38 ? 1.0 : 0.0;
    const scratch2 = d2 < 0.008 && grit > 0.48 ? 0.85 : 0.0;
    const scratch3 = d3 < 0.007 && mottling > 0.52 ? 0.65 : 0.0;
    const scratch = Math.max(scratch1, scratch2, scratch3);

    if (edgeV || edgeU) {
      out[0] = 104 + grain * 24;
      out[1] = 96 + grain * 20;
      out[2] = 84 + grain * 16;
      return { roughness: 0.95, height: 0.18 + grit * 0.08 };
    }

    // Pale weathered desert limestone/sandstone slab (grey-buff, never orange, matching S06)
    const base = 0.88 + (mottling - 0.5) * 0.24 + (grain - 0.5) * 0.16 - scratch * 0.34;
    out[0] = 208 * base + grit * 14;
    out[1] = 196 * base + grit * 12;
    out[2] = 176 * base + grit * 10;
    return {
      roughness: 0.84 + grit * 0.12 + scratch * 0.1,
      height: 0.66 + grain * 0.22 - scratch * 0.45,
    };
  });

  // 2b. Dedicated weathered limestone relief & fissure paving for the 5 bridge deck slabs (R8)
  // Holds mean albedo brightness matched to atlas.bridgeDeck (preserving film-s06 luminance)
  // while replacing smooth low-contrast grain + straight ruler-lines with multi-scale stone
  // grain, mineral pitting, noise-warped fissures, and deeper height relief.
  // Leaves atlas.bridgeDeck untouched for abutment ledges (ledgeStone).
  const hPave = hashString('bridge.tex.deckPaving');
  const deckPaving = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const macro = fbmTiled(seed, hPave ^ 0x1a3f, u, v, 4);
    const med = fbmTiled(seed, hPave ^ 0x2c91, u, v, 10);
    const fine = tiledNoise2D(seed, hPave ^ 0x4b21, u, v, 28);
    const micro = tiledNoise2D(seed, hPave ^ 0x71d3, u, v, 56);

    // Chipped irregular broken stone border along real slab edges (matching S06's scarred flagstone edges)
    const chipNoise = (macro - 0.5) * 0.042 + (med - 0.5) * 0.036 + (fine - 0.5) * 0.014;
    const edgeV = v < 0.032 + chipNoise || v > 0.968 + chipNoise;
    const edgeU = u < 0.036 + chipNoise || u > 0.964 + chipNoise;
    // Inner chamfered spall band right inside the chipped edges
    const spallBand = !edgeV && !edgeU && (v < 0.075 + chipNoise || v > 0.925 + chipNoise || u < 0.085 + chipNoise || u > 0.915 + chipNoise);

    // Clustered dark weathered limestone pits & spall pores
    const pitField =
      tiledNoise2D(seed, hPave ^ 0x5e17, u, v, 20) * 0.62 +
      tiledNoise2D(seed, hPave ^ 0x9b31, u, v, 42) * 0.38;
    const pit = pitField < 0.28 ? (0.28 - pitField) / 0.28 : 0;

    // Noise-warped deep organic stone fractures & worn transverse pendulum-blade gouge scars
    const wu = u + (med - 0.5) * 0.10 + (fine - 0.5) * 0.03;
    const wv = v + (macro - 0.5) * 0.09 + (fine - 0.5) * 0.03;
    const f1 = Math.abs((((wu * 1.15 - wv * 0.72 + 0.19) % 0.53) + 0.53) % 0.53 - 0.265);
    const f2 = Math.abs((((wu * 0.85 + wv * 1.25 - 0.31) % 0.67) + 0.67) % 0.67 - 0.335);
    const crack1 = f1 < 0.014 && med > 0.36 ? 1.0 - f1 / 0.014 : 0;
    const crack2 = f2 < 0.011 && macro > 0.42 ? 0.88 * (1.0 - f2 / 0.011) : 0;
    // Transverse blade-arc scrape scar across the slab face
    const scarDist = Math.abs(v - 0.52 + (u - 0.5) * 0.18 + (med - 0.5) * 0.035);
    const bladeScar = scarDist < 0.012 && Math.abs(u - 0.5) < 0.36 ? 0.65 * (1.0 - scarDist / 0.012) : 0;
    const fissure = Math.max(crack1, crack2, bladeScar);

    if (edgeV || edgeU) {
      const eShade = 0.72 + med * 0.26 - pit * 0.25;
      out[0] = 92 * eShade;
      out[1] = 82 * eShade;
      out[2] = 70 * eShade;
      return { roughness: 0.97, height: 0.08 + fine * 0.10 };
    }

    // Warm desert sand & weathered ochre variation while holding mean luminance matched to atlas.bridgeDeck (R8)
    const sandDust = spallBand ? 0.08 : 0;
    const base =
      1.01 +
      (macro - 0.5) * 0.34 +
      (med - 0.5) * 0.26 +
      (fine - 0.5) * 0.16 +
      (micro - 0.5) * 0.07 -
      pit * 0.42 -
      fissure * 0.46 -
      (spallBand ? 0.10 * (1 - fine) : 0);
    out[0] = (212 + sandDust * 28) * base;
    out[1] = (197 + sandDust * 18) * base;
    out[2] = (172 - sandDust * 12) * base;
    return {
      roughness: Math.min(0.98, Math.max(0.76, 0.85 + (1 - macro) * 0.08 + fine * 0.06 + pit * 0.09 + fissure * 0.09)),
      height: Math.min(
        0.98,
        Math.max(0.04, 0.60 + (med - 0.5) * 0.40 + (fine - 0.5) * 0.26 + (micro - 0.5) * 0.12 - pit * 0.56 - fissure * 0.52 - (spallBand ? 0.14 : 0)),
      ),
    };
  });

  // 3. Finely beaten burnished antique gold leaf with delicate peening, subtle leaf seams & cohesive metallic patina (matching S06)
  const hammeredGold = buildPbrSet(size, size, 2, 3, (u, v, out) => {
    const dimple = fbmTiled(seed, hGold, u, v, 20);
    const macro = fbmTiled(seed, hGold ^ 0x3b15, u, v, 4);
    const patina = fbmTiled(seed, hGold ^ 0x91d7, u, v, 9);
    const dustPatch = fbmTiled(seed, hGold ^ 0x4e21, u, v, 6);
    const fine = tiledNoise2D(seed, hGold ^ 0x71c3, u, v, 36);

    // Delicate beaten gold-leaf square overlap seams
    const leafU = Math.min((u * 4) % 1, 1 - ((u * 4) % 1));
    const leafV = Math.min((v * 6) % 1, 1 - ((v * 6) % 1));
    const leafSeam = (leafU < 0.018 || leafV < 0.018) ? 0.09 : 0;

    // Fine directional burnishing hairlines
    const scratchA = Math.abs(((u * 10 + v * 3 + macro * 0.18) % 1) - 0.5) < 0.009 ? 0.11 : 0;
    const scratchB = Math.abs(((u * 6 - v * 12 + patina * 0.22) % 1) - 0.5) < 0.008 ? 0.09 : 0;
    const scratch = Math.min(0.18, scratchA + scratchB);

    // Subtle antique bronze-gold patina & light dusty sheen without coarse dark blotches
    const tarnish = patina < 0.40 ? (0.40 - patina) * 0.55 : 0;
    const dustWear = dustPatch > 0.60 ? (dustPatch - 0.60) * 0.50 : 0;
    const sheen = (macro - 0.5) * 18 + (dimple - 0.5) * 20 + (fine - 0.5) * 10;

    // Cohesive burnished antique temple gold (warm champagne-gold, avoiding neon yellow or muddy leopard spots)
    const baseR = 206 - tarnish * 34 - dustWear * 20 - leafSeam * 28 + sheen;
    const baseG = 172 - tarnish * 30 - dustWear * 18 - leafSeam * 24 + sheen * 0.86;
    const baseB = 104 - tarnish * 18 + dustWear * 6 - leafSeam * 14 + (fine - 0.5) * 12;

    out[0] = Math.max(110, Math.min(234, baseR));
    out[1] = Math.max(88, Math.min(202, baseG));
    out[2] = Math.max(52, Math.min(136, baseB));

    return {
      roughness: Math.min(0.62, Math.max(0.20, 0.23 + dimple * 0.11 + scratch * 0.45 + tarnish * 0.22 + dustWear * 0.24 + leafSeam * 0.28)),
      height: 0.52 + dimple * 0.28 + (fine - 0.5) * 0.10 - scratch * 0.22 - leafSeam * 0.20 - tarnish * 0.06,
    };
  });

  // 4. Painted gilded pillar collars: deep indigo star bands, red/green/gold chevrons & flaking pigment
  const paintedPillar = buildPbrSet(size, size, 2, 1, (u, v, out) => {
    const flake = fbmTiled(seed, hPillar, u, v, 12);
    const micro = tiledNoise2D(seed, hPillar ^ 0x5529, u, v, 32);

    // Horizontal decorative bands matching S06 pillars (luminous Egyptian lapis, carnelian terracotta, turquoise & gold)
    let r = 58;
    let g = 108;
    let b = 178;
    let rough = 0.72;
    let height = 0.55;

    if (v < 0.14 || v > 0.86) {
      // Gold trim fillets
      r = 244;
      g = 200;
      b = 90;
      rough = 0.28;
      height = 0.74;
    } else if ((v >= 0.14 && v < 0.3) || (v > 0.7 && v <= 0.86)) {
      // Luminous lapis cobalt band with glinting gold stars
      const su = (u * 8) % 1;
      const sv = ((v < 0.5 ? v - 0.14 : v - 0.7) / 0.16) % 1;
      const dist = Math.hypot(su - 0.5, sv - 0.5);
      if (dist < 0.16) {
        r = 248;
        g = 208;
        b = 98;
        rough = 0.3;
        height = 0.72;
      } else {
        r = 58;
        g = 108;
        b = 178;
        rough = 0.72;
        height = 0.5;
      }
    } else {
      // Central chevron / diamond band in carnelian terracotta, turquoise-malachite, lapis blue, and gold ribs
      const cu = (u * 12) % 1;
      const cv = (v - 0.3) / 0.4;
      const diamond = Math.abs(cu - 0.5) + Math.abs(cv - 0.5);
      if (Math.abs(diamond - 0.48) < 0.055 || Math.abs(cu - 0.5) < 0.042) {
        r = 242;
        g = 198;
        b = 92;
        rough = 0.32;
        height = 0.7;
      } else if (diamond < 0.32) {
        r = 204;
        g = 72;
        b = 46;
        rough = 0.72;
        height = 0.56;
      } else if (cu < 0.5) {
        r = 54;
        g = 144;
        b = 132;
        rough = 0.72;
        height = 0.54;
      } else {
        r = 62;
        g = 114;
        b = 182;
        rough = 0.72;
        height = 0.54;
      }
    }

    // Subtle dusty mineral mottling & aged pigment flaking revealing warm buff stone underneath
    const patinaMod = 0.90 + flake * 0.18;
    r *= patinaMod;
    g *= patinaMod;
    b *= patinaMod;
    if (flake < 0.18) {
      r = 152 + micro * 20;
      g = 128 + micro * 16;
      b = 96 + micro * 12;
      rough = 0.92;
      height = 0.34;
    }

    out[0] = r + (micro - 0.5) * 12;
    out[1] = g + (micro - 0.5) * 10;
    out[2] = b + (micro - 0.5) * 10;
    return { roughness: rough, height };
  });

  // 5. Deep smoked antique bronze with subtle radial hammered sunburst & dark burnished bevel (matching S06)
  const bladeBronze = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hBronze, u, v, 8);
    const macro = fbmTiled(seed, hBronze ^ 0x5c21, u, v, 4);
    const micro = tiledNoise2D(seed, hBronze ^ 0x8a41, u, v, 32);

    // DataTexture uses flipY=false so top spine is v ~ 0.06, bottom curved cutting edge is v ~ 0.94
    const dx = (u - 0.5) * 1.75;
    const dy = (v - 0.06) * 1.05;
    const rad = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const isSunHub = rad < 0.23 && dy >= 0;
    // True elliptical rim radius matching the crescent blade silhouette (rimRad = 1.0 along the entire curved cutting arc)
    const rimRad = Math.hypot((u - 0.5) * 2.0, Math.max(0, (v - 0.05) / 0.93));
    const isCuttingEdge = rimRad > 0.915 && v > 0.14;

    // Dedicated matte dark-patinated forged bronze corner (outside semicircle arc) for top crossbar spine & shackles
    if (u < 0.16 && v > 0.84) {
      const hammer = (grain - 0.5) * 18 + (micro - 0.5) * 10;
      const patina = 0.76 + (macro - 0.5) * 0.22;
      out[0] = (66 + hammer) * patina;
      out[1] = (52 + hammer * 0.85) * patina;
      out[2] = (34 + hammer * 0.65) * patina;
      return {
        roughness: Math.min(0.86, Math.max(0.64, 0.74 + (1 - macro) * 0.08 + micro * 0.06)),
        height: Math.max(0.24, Math.min(0.72, 0.44 + (grain - 0.5) * 0.16 + (micro - 0.5) * 0.08)),
      };
    }

    // Gleaming weathered antique brass half-disc hub at top centre (pale burnished brass dome + patina + dark rim crease, matching S06)
    if (isSunHub) {
      const bevel = Math.min(1, rad / 0.23);
      const dome = Math.cos(bevel * Math.PI * 0.48);
      const rimGroove = bevel > 0.80 ? Math.sin(((bevel - 0.80) / 0.20) * Math.PI) : 0;
      const patina = Math.max(0, (macro - 0.46) * 1.9);
      const hammer = (grain - 0.5) * 26 + (micro - 0.5) * 14;
      const gleam = 0.62 + 0.38 * dome;
      const grooveDark = 1.0 - rimGroove * 0.42;
      // Pale antique brass/gold (high G & B relative to R so after 0xa48c6a tint it gleams brass, not orange-copper)
      out[0] = (232 * gleam - patina * 64 + hammer) * grooveDark;
      out[1] = (212 * gleam - patina * 66 + hammer * 0.92) * grooveDark;
      out[2] = (128 * gleam - patina * 52 + hammer * 0.65) * grooveDark;
      const rough = Math.min(0.68, Math.max(0.12, 0.14 + patina * 0.28 + bevel * 0.12 + rimGroove * 0.18 + (grain - 0.5) * 0.08));
      const height = Math.max(0.45, Math.min(0.98, 0.92 - bevel * bevel * 0.18 - rimGroove * 0.22 + (grain - 0.5) * 0.09));
      return { roughness: rough, height };
    }

    // Sleek, narrow honed worn-steel cutting bevel along the curved arc with close-range ancient edge wear & micro-nicks
    const angNorm = (ang + Math.PI) / (Math.PI * 2);
    if (isCuttingEdge) {
      const edgeGrad = Math.min(1, (rimRad - 0.915) / 0.075);
      const t = edgeGrad * edgeGrad;
      // Sparse deterministic edge nicks & notches concentrated near the sharpened outer arc (rimRad > 0.94)
      const nickFine = tiledNoise2D(seed, hBronze ^ 0x3b71, angNorm, 0.25, 48);
      const nickMed = tiledNoise2D(seed, hBronze ^ 0x71d3, angNorm, 0.75, 19);
      const nickRaw = Math.max(0, (nickFine - 0.78) / 0.22) * 0.75 + Math.max(0, (nickMed - 0.82) / 0.18) * 0.65;
      const nickDepth = Math.min(1, nickRaw * Math.max(0, (edgeGrad - 0.30) / 0.70));
      // Uneven whetstone hone & oxidized patina patches along the cutting arc
      const arcWear = tiledNoise2D(seed, hBronze ^ 0x4e19, angNorm, rimRad * 0.5, 14);
      const scratch = (tiledNoise2D(seed, hBronze ^ 0x2f63, angNorm, rimRad * 4.0, 64) - 0.5) * 18;
      const polish = 0.74 + arcWear * 0.34;
      const hone = (micro - 0.5) * 16 + (grain - 0.5) * 12 + scratch;
      const nickDark = 1.0 - nickDepth * 0.62;
      out[0] = (98 + t * 136 * polish + hone) * nickDark;
      out[1] = (92 + t * 132 * polish + hone) * nickDark;
      out[2] = (82 + t * 126 * polish + hone) * nickDark;
      const rough = Math.min(0.84, Math.max(0.11, 0.30 - t * 0.16 * polish + (1 - arcWear) * 0.10 + micro * 0.05 + nickDepth * 0.48));
      const height = Math.max(0.12, Math.min(0.92, 0.48 + t * 0.28 + scratch * 0.004 - nickDepth * 0.42));
      return { roughness: rough, height };
    }

    // Rich smoked antique bronze sunburst valleys (smooth hammered patina without fake out-of-phase 2D ray stripes, matching S06)
    const dimple = tiledNoise2D(seed, hBronze ^ 0x9c13, u, v, 24);
    const rimZone = Math.max(0, Math.min(1, (rimRad - 0.78) / 0.135));
    const rimScuff = rimZone * Math.max(0, (micro - 0.54) / 0.46);
    const pitDark = dimple < 0.22 ? (0.22 - dimple) / 0.22 : 0.0;
    const patina = (0.80 + grain * 0.18 + (macro - 0.5) * 0.18) * (1.0 - pitDark * 0.18 - rimScuff * 0.22);
    out[0] = 104 * patina;
    out[1] = 84 * patina;
    out[2] = 52 * patina;
    return {
      roughness: Math.min(0.68, Math.max(0.30, 0.39 + micro * 0.09 + pitDark * 0.14 + rimScuff * 0.16)),
      height: Math.max(0.24, Math.min(0.72, 0.44 + grain * 0.08 - pitDark * 0.12 - rimScuff * 0.10)),
    };
  });

  // 6. Dark oxidized wrought iron for chains, shackles, and wall sconces
  const forgedIron = buildPbrSet(size, size, 1, 4, (u, v, out) => {
    const scale = fbmTiled(seed, hIron, u, v, 10);
    const pit = tiledNoise2D(seed, hIron ^ 0x62f1, u, v, 32);
    const rust = scale > 0.72 ? (scale - 0.72) * 1.2 : 0;

    out[0] = 42 + scale * 22 + rust * 48;
    out[1] = 38 + scale * 18 + rust * 24;
    out[2] = 35 + scale * 15;
    return {
      roughness: 0.52 + (1 - pit) * 0.28 + rust * 0.2,
      height: 0.45 + scale * 0.3 + pit * 0.15,
    };
  });

  const allSets: BridgePbrTextureSet[] = [
    chasmWall,
    bridgeDeck,
    deckPaving,
    hammeredGold,
    paintedPillar,
    bladeBronze,
    forgedIron,
  ];
  const totalBytes = allSets.reduce((sum, s) => sum + s.byteSize, 0);

  return {
    chasmWall,
    bridgeDeck,
    deckPaving,
    hammeredGold,
    paintedPillar,
    bladeBronze,
    forgedIron,
    totalBytes,
    dispose: () => {
      for (const s of allSets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.bumpMap.dispose();
      }
    },
  };
}
