// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 5 (The blade bridge).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { getBridgeTierConfig, type BridgeTier } from './spec';

export interface BridgePbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly normalMap: THREE.Texture;
  readonly byteSize: number;
}

export interface BridgeTextureAtlas {
  readonly chasmWall: BridgePbrTextureSet;
  readonly bridgeDeck: BridgePbrTextureSet;
  readonly hammeredGold: BridgePbrTextureSet;
  readonly paintedPillar: BridgePbrTextureSet;
  readonly bladeBronze: BridgePbrTextureSet;
  readonly forgedIron: BridgePbrTextureSet;
  readonly cobwebWisp: THREE.Texture;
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
  const heights = new Float32Array(count);
  const norm = new Uint8Array(count * 4);
  const rgb: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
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

      heights[y * width + x] = clamp01(h);
    }
  }

  // Sobel tangent-space normal map from wrapped heightfield (crisp directional relief on joints, pits, gouges & bronze rays without grazing-light black blotches)
  const strength = 2.2;
  for (let y = 0; y < height; y++) {
    const ym = (y - 1 + height) % height;
    const yp = (y + 1) % height;
    for (let x = 0; x < width; x++) {
      const xm = (x - 1 + width) % width;
      const xp = (x + 1) % width;
      const h00 = heights[ym * width + xm]!;
      const h10 = heights[ym * width + x]!;
      const h20 = heights[ym * width + xp]!;
      const h01 = heights[y * width + xm]!;
      const h21 = heights[y * width + xp]!;
      const h02 = heights[yp * width + xm]!;
      const h12 = heights[yp * width + x]!;
      const h22 = heights[yp * width + xp]!;
      const dX = (h20 + 2 * h21 + h22 - (h00 + 2 * h01 + h02)) * strength;
      const dY = (h02 + 2 * h12 + h22 - (h00 + 2 * h10 + h20)) * strength;
      const invLen = 1.0 / Math.hypot(-dX, -dY, 1.0);
      const idx = (y * width + x) * 4;
      norm[idx] = clampByte((-dX * invLen * 0.5 + 0.5) * 255);
      norm[idx + 1] = clampByte((-dY * invLen * 0.5 + 0.5) * 255);
      norm[idx + 2] = clampByte((invLen * 0.5 + 0.5) * 255);
      norm[idx + 3] = 255;
    }
  }

  const map = createTextureFromRgba(albedo, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(
    rough,
    width,
    height,
    THREE.NoColorSpace,
    repeatX,
    repeatY,
  );
  const normalMap = createTextureFromRgba(
    norm,
    width,
    height,
    THREE.NoColorSpace,
    repeatX,
    repeatY,
  );

  return {
    map,
    roughnessMap,
    normalMap,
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

  // 1. Rough weathered sandstone in ~12-13 courses up the 8.0 m wall (~0.62 m block height), blocks of unequal length,
  //    chipped edges, deeply pitted faces, shadowed recessed mortar gaps, and neutral grey-tan stone albedo (S06)
  const chasmWall = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const strata = fbmTiled(seed, hWall ^ 0x4121, u * 0.5, v * 3.0, 4);
    const grain = fbmTiled(seed, hWall, u, v, 10);
    const macro = fbmTiled(seed, hWall ^ 0x1b37, u, v, 4);
    const micro = tiledNoise2D(seed, hWall ^ 0x3a19, u, v, 40);

    // 4 courses per 2.60 m UV tile -> 0.65 m block height (~12.3 courses over 8.0 m chamber wall, matching S06!)
    const rows = 4;
    const rowF = v * rows;
    const rowIdx = Math.floor(rowF) % rows;
    const rowV = rowF - Math.floor(rowF);
    // Unequal horizontal sandstone ashlar blocks (2:1 average width:height, 2 staggered blocks per 2.60 m tile, S06)
    const rowJoints: readonly (readonly number[])[] = [
      [0.0, 0.43, 1.0],
      [0.0, 0.64, 1.0],
      [0.0, 0.34, 1.0],
      [0.0, 0.56, 1.0],
    ];
    const joints = rowJoints[rowIdx]!;
    let colIdx = 0;
    let distV = 1.0;
    for (let j = 0; j < joints.length - 1; j++) {
      const a = joints[j]!;
      const b = joints[j + 1]!;
      if (u >= a && u < b) {
        colIdx = j;
        distV = Math.min(u - a, b - u) / Math.max(0.28, b - a);
        break;
      }
    }

    // Chipped rough arris wobble along horizontal & vertical joints -> recessed shadowed gaps, NOT drawn thin lines
    const chipWobble = (grain - 0.5) * 0.036 + (micro - 0.5) * 0.018;
    const distH = Math.min(rowV, 1 - rowV) + chipWobble * 0.52;
    const distVAdj = distV + chipWobble * 0.45;
    const jointDist = Math.min(distH * 1.0, distVAdj * 0.85);
    const isMortar = jointDist < 0.024;
    const arrisBevel = !isMortar && jointDist < 0.095 ? (0.095 - jointDist) / 0.071 : 0.0;
    const extraChip = arrisBevel > 0 && micro < 0.36 ? arrisBevel * (0.36 - micro) * 1.4 : 0.0;

    // Fine weathered sandstone pitting, light spalls & subtle vertical patina (clean sandstone faces, no camo blotches)
    const pit = micro < 0.16 && grain < 0.48 ? (0.16 - micro) * 1.6 : 0.0;
    const spall = macro < 0.24 && grain < 0.44 ? (0.24 - macro) * 0.75 : 0.0;
    const streak = tiledNoise2D(seed, hWall ^ 0x991b, u * 3.0, v * 0.5, 6);
    const grime = streak > 0.52 ? (streak - 0.52) * 0.28 : 0;

    // Per-block tonal & height variation (rough uneven sandstone courses)
    const bHash = toUnit(hashInts(seed, hWall ^ 0x71e3, rowIdx, colIdx));
    const bTone = 0.86 + bHash * 0.28;

    if (isMortar) {
      out[0] = 68 + grain * 18;
      out[1] = 63 + grain * 16;
      out[2] = 56 + grain * 14;
      return {
        roughness: 0.98,
        height: 0.10 + micro * 0.04,
      };
    }

    const shade =
      bTone *
      (0.96 +
        (macro - 0.5) * 0.16 +
        (strata - 0.5) * 0.10 +
        (grain - 0.5) * 0.10 -
        grime -
        pit * 0.18 -
        spall * 0.12 -
        arrisBevel * 0.14 -
        extraChip * 0.16);
    // Neutral desaturated weathered sandstone (darks stay dark & near-neutral; fire bowls supply warmth, S06)
    out[0] = 144 * shade + (micro - 0.5) * 12;
    out[1] = 140 * shade + (micro - 0.5) * 11;
    out[2] = 134 * shade + (micro - 0.5) * 10;
    return {
      roughness: 0.86 + (1 - grain) * 0.10 + pit * 0.05 + arrisBevel * 0.05,
      height: Math.max(
        0.08,
        0.72 +
          (bHash - 0.5) * 0.14 +
          (strata - 0.5) * 0.08 +
          (grain - 0.5) * 0.09 +
          (micro - 0.5) * 0.06 -
          pit * 0.18 -
          spall * 0.12 -
          arrisBevel * 0.30 -
          extraChip * 0.20,
      ),
    };
  });

  // 2. Worn sandstone bridge slabs with chipped edges, pitted faces & shallow pale gouges with a shadowed side (NO black strokes!)
  const bridgeDeck = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hDeck, u, v, 10);
    const mottling = fbmTiled(seed, hDeck ^ 0x2c91, u, v, 3);
    const stainNoise = fbmTiled(seed, hDeck ^ 0x6f19, u, v, 4);
    const grit = tiledNoise2D(seed, hDeck ^ 0x4b21, u, v, 40);
    const micro = tiledNoise2D(seed, hDeck ^ 0x91e7, u, v, 52);

    // Chipped worn outer slab edges (matching S06 worn stone joints)
    const chipNoise = (grain - 0.5) * 0.032 + (mottling - 0.5) * 0.020;
    const edgeDist = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v)) + chipNoise;
    const isEdge = edgeDist < 0.026;
    const edgeBevel = !isEdge && edgeDist < 0.08 ? (0.08 - edgeDist) / 0.054 : 0.0;

    // Clustered pits, spalls & shallow pale sandstone blade-scrape gouges (pale floor + shadowed lip via normal map, NEVER black strokes!)
    const spallField = fbmTiled(seed, hDeck ^ 0x3b71, u * 1.4, v * 1.1, 6);
    const gouge = spallField < 0.28 && grain < 0.48 ? (0.28 - spallField) * 2.4 : 0.0;
    const pit = grit < 0.20 && mottling < 0.58 ? (0.20 - grit) * 3.0 : 0.0;
    const finePit = micro < 0.16 ? (0.16 - micro) * 2.2 : 0.0;
    const stain = stainNoise > 0.62 ? (stainNoise - 0.62) * 0.42 : 0.0;

    let paleGouge = 0.0;
    let gougeDepth = 0.0;
    const wShift = (grain - 0.5) * 0.028;
    const arc1 = (v - 0.30) + Math.pow(u - 0.48, 2) * 0.36 + wShift;
    if (Math.abs(arc1) < 0.016 && u > 0.16 && u < 0.78) {
      const f = 1 - Math.abs(arc1) / 0.016;
      paleGouge = Math.max(paleGouge, f * 0.55);
      gougeDepth = Math.max(gougeDepth, f * 0.36);
    }
    const arc2 = (v - 0.66) + Math.pow(u - 0.56, 2) * 0.30 - wShift;
    if (Math.abs(arc2) < 0.013 && u > 0.24 && u < 0.84) {
      const f = 1 - Math.abs(arc2) / 0.013;
      paleGouge = Math.max(paleGouge, f * 0.48);
      gougeDepth = Math.max(gougeDepth, f * 0.30);
    }

    if (isEdge) {
      out[0] = 74 + grain * 16;
      out[1] = 68 + grain * 14;
      out[2] = 60 + grain * 12;
      return { roughness: 0.97, height: 0.08 + grit * 0.06 };
    }

    const base =
      0.94 +
      (mottling - 0.5) * 0.26 +
      (grain - 0.5) * 0.20 -
      gouge * 0.22 -
      pit * 0.34 -
      finePit * 0.20 -
      stain * 0.26 -
      edgeBevel * 0.14 +
      paleGouge * 0.18;
    // Neutral pale weathered sandstone slabs (S06: pale dusty stone, shallow pale gouges with normal-mapped shadowed side)
    out[0] = 166 * base + grit * 12;
    out[1] = 162 * base + grit * 11;
    out[2] = 154 * base + grit * 10;
    return {
      roughness: 0.86 + grit * 0.08 + gouge * 0.05 + stain * 0.04,
      height: Math.max(
        0.10,
        0.74 + grain * 0.12 - gouge * 0.24 - pit * 0.22 - finePit * 0.12 - edgeBevel * 0.28 - gougeDepth,
      ),
    };
  });

  // 3. Aged antique hammered gold leaf: beaten dimples, tarnished bronze hollows, subtle leaf seams (NOT flat bright yellow)
  const hammeredGold = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const dimple = fbmTiled(seed, hGold, u, v, 10);
    const beat = tiledNoise2D(seed, hGold ^ 0x4e21, u, v, 18);
    const macro = fbmTiled(seed, hGold ^ 0x3b15, u, v, 3);
    const fine = tiledNoise2D(seed, hGold ^ 0x71c3, u, v, 36);
    const hollow = dimple < 0.42 ? (0.42 - dimple) / 0.42 : 0;
    const tarnish = macro < 0.48 ? (0.48 - macro) / 0.48 : 0;
    const glint = dimple > 0.66 ? (dimple - 0.66) / 0.34 : 0;
    const leafU = (u * 4) % 1;
    const leafV = (v * 4) % 1;
    const seam = Math.min(Math.min(leafU, 1 - leafU), Math.min(leafV, 1 - leafV)) < 0.024 ? 1.0 : 0.0;

    // True hammered gold leaf: rich warm beaten gold facets, tarnished dimples & leaf seams (NOT orange marble plastic)
    out[0] = 216 - hollow * 56 - tarnish * 40 - seam * 34 + glint * 28 + (beat - 0.5) * 24;
    out[1] = 178 - hollow * 48 - tarnish * 34 - seam * 28 + glint * 22 + (beat - 0.5) * 20;
    out[2] = 94 - hollow * 26 - tarnish * 20 - seam * 16 + glint * 16 + (fine - 0.5) * 12;
    return {
      roughness: 0.22 + hollow * 0.28 + tarnish * 0.18 + seam * 0.16 + (1 - glint) * 0.07,
      height: 0.42 + dimple * 0.46 + (beat - 0.5) * 0.32 - hollow * 0.28 - seam * 0.22,
    };
  });

  // 4. Aged Egyptian painted pillar zones: lattice, chevrons & lotus bands in muted blue, red, teal & antique gold (S06)
  const paintedPillar = buildPbrSet(size, size, 3, 1, (u, v, out) => {
    const flake = fbmTiled(seed, hPillar, u, v, 10);
    const dust = fbmTiled(seed, hPillar ^ 0x31ab, u, v, 4);
    const micro = tiledNoise2D(seed, hPillar ^ 0x5529, u, v, 36);

    let r = 64;
    let g = 92;
    let b = 132;
    let rough = 0.82;
    let height = 0.55;

    if (v < 0.08 || v > 0.92 || (v > 0.26 && v < 0.30) || (v > 0.70 && v < 0.74)) {
      // Aged antique gold beading fillets
      const bead = 0.5 + 0.5 * Math.cos(u * Math.PI * 28);
      r = 190 + bead * 16;
      g = 156 + bead * 14;
      b = 88 + bead * 10;
      rough = 0.44;
      height = 0.76 + bead * 0.08;
    } else if ((v >= 0.08 && v <= 0.26) || (v >= 0.74 && v <= 0.92)) {
      // S06 diagonal chevron & diamond lattice register in aged blue, teal, terracotta & gold lines
      const lu = (u * 12) % 1;
      const lv = ((v < 0.5 ? v - 0.08 : v - 0.74) / 0.18) % 1;
      const d1 = Math.abs(lu - lv);
      const d2 = Math.abs(lu + lv - 1.0);
      const onLattice = d1 < 0.085 || d2 < 0.085;
      if (onLattice) {
        r = 188;
        g = 156;
        b = 88;
        rough = 0.48;
        height = 0.74;
      } else if ((lu < lv) !== (lu + lv < 1.0)) {
        // Aged slate-lapis blue
        r = 62;
        g = 94;
        b = 134;
        rough = 0.84;
        height = 0.54;
      } else {
        // Aged sage-teal
        r = 56;
        g = 108;
        b = 98;
        rough = 0.84;
        height = 0.52;
      }
    } else if ((v >= 0.30 && v < 0.38) || (v > 0.62 && v <= 0.70)) {
      // S06 aged terracotta-red chevron band
      const cu = (u * 16) % 1;
      const cv = ((v < 0.5 ? v - 0.30 : v - 0.62) / 0.08) % 1;
      const chev = Math.abs(Math.abs(cu - 0.5) * 2.0 - cv);
      if (chev < 0.22) {
        r = 186;
        g = 152;
        b = 86;
        rough = 0.50;
        height = 0.70;
      } else {
        r = 150;
        g = 68;
        b = 54;
        rough = 0.84;
        height = 0.58;
      }
    } else {
      // Aged muted Egyptian lotus-petal & chevron register (terracotta, dusty teal, slate-lapis & antique gold outlines, S06)
      const cu = (u * 12) % 1;
      const cv = (v - 0.38) / 0.24;
      const arch = Math.abs(cu - 0.5) * 1.10 + Math.abs(cv - 0.5) * 0.80;
      if (Math.abs(arch - 0.44) < 0.052 || Math.abs(cu - 0.5) < 0.040) {
        r = 186;
        g = 154;
        b = 88;
        rough = 0.46;
        height = 0.72;
      } else if (arch < 0.28) {
        r = 148;
        g = 68;
        b = 54;
        rough = 0.84;
        height = 0.58;
      } else if (cu < 0.5) {
        r = 58;
        g = 108;
        b = 96;
        rough = 0.84;
        height = 0.54;
      } else {
        r = 62;
        g = 94;
        b = 136;
        rough = 0.84;
        height = 0.54;
      }
    }

    // Authentic heavy aged flaking & dusty ochre wash (S06 weathered tomb paint, never candy-bright)
    if (flake < 0.32) {
      const wearBlend = Math.min(1, (0.32 - flake) / 0.26);
      r = r * (1 - wearBlend) + (160 + micro * 18) * wearBlend;
      g = g * (1 - wearBlend) + (138 + micro * 15) * wearBlend;
      b = b * (1 - wearBlend) + (102 + micro * 12) * wearBlend;
      rough = 0.88;
      height = 0.36;
    }
    const sootStreak = tiledNoise2D(seed, hPillar ^ 0x89f3, u * 3.0, v * 0.6, 5);
    const grimeMul = sootStreak > 0.54 ? 1.0 - (sootStreak - 0.54) * 0.28 : 1.0;
    const dustWash = 0.18 + (dust > 0.44 ? (dust - 0.44) * 0.32 : 0);
    out[0] = (r * (1 - dustWash) + 150 * dustWash + (micro - 0.5) * 14) * grimeMul;
    out[1] = (g * (1 - dustWash) + 132 * dustWash + (micro - 0.5) * 12) * grimeMul;
    out[2] = (b * (1 - dustWash) + 108 * dustWash + (micro - 0.5) * 10) * grimeMul;
    return { roughness: rough, height };
  });

  // 5. Heavy dark forged bronze pendulum blades: dark oxidized bronze plate mirroring the fires,
  // pale honed cutting band, finely engraved gold rays, domed polished gold half-disc, heavy forged top bar (S06)
  const bladeBronze = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hBronze, u, v, 8);
    const micro = tiledNoise2D(seed, hBronze ^ 0x8a41, u, v, 32);

    const dx = (u - 0.5) * 2.0;
    const dy = v;
    const rad = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);

    // Dark forged oxidized bronze top spine bar, clamps & ring shackles
    if (
      (u < 0.14 && v < 0.12) ||
      Math.hypot(u - 0.14, v - 0.22) < 0.05 ||
      Math.hypot(u - 0.18, v - 0.24) < 0.04
    ) {
      const wear = 0.84 + grain * 0.24;
      out[0] = 46 * wear + (micro - 0.5) * 8;
      out[1] = 38 * wear + (micro - 0.5) * 6;
      out[2] = 28 * wear + (micro - 0.5) * 5;
      return { roughness: 0.48 + micro * 0.14, height: 0.46 + grain * 0.16 };
    }

    // Domed polished gold half-disc at top centre (rad < 0.23, dy >= 0, S06)
    const isSunHub = rad < 0.23 && dy >= 0;
    if (isSunHub) {
      const bevel = Math.min(1, rad / 0.23);
      const collarRing = rad > 0.205 ? 1.0 : 0.0;
      const innerRing = Math.abs(rad - 0.115) < 0.014 ? 0.24 : 0.0;
      const scratch = micro < 0.18 ? (0.18 - micro) * 0.8 : 0.0;
      const dome = (1.04 - bevel * 0.22 - collarRing * 0.44 - innerRing - scratch * 0.16) * (0.92 + grain * 0.14);
      out[0] = 242 * dome;
      out[1] = 202 * dome;
      out[2] = 104 * dome;
      return { roughness: 0.16 + grain * 0.08 + collarRing * 0.22, height: collarRing > 0 ? 0.24 : 0.88 - bevel * 0.18 - innerRing * 0.2 };
    }

    // Broad bright honed metallic cutting bevel along outer crescent (rad > 0.90 — catches warm firelight cleanly, S06)
    const isCuttingEdge = rad > 0.90 && dy > 0.03;
    if (isCuttingEdge) {
      const edgeT = Math.min(1, (rad - 0.90) / 0.10);
      const bevelLine = rad < 0.909 ? 0.42 : 1.0;
      const polish = (0.82 + edgeT * 0.18 + (micro - 0.5) * 0.08) * bevelLine;
      out[0] = 192 * polish;
      out[1] = 186 * polish;
      out[2] = 172 * polish;
      return { roughness: 0.18 - edgeT * 0.04 + micro * 0.04, height: 0.76 - edgeT * 0.22 };
    }

    // Thick dark aged bronze plate with raised sun rays, dark patina in hollows & warm bronze wear on high parts (NO pale flat yellow, S06)
    const rayCount = 15;
    const rayPhase = ((ang / Math.PI) * rayCount) % 1.0;
    const inRayBand = rad >= 0.22 && rad <= 0.875 && dy > 0.03;
    const grooveW = Math.max(0.055, 0.11 * (1.0 - (rad - 0.22) * 0.35));
    const darkGroove = inRayBand && rayPhase < grooveW ? 1.0 - rayPhase / grooveW : 0.0;
    const catchBevel = inRayBand && rayPhase > 1.0 - grooveW * 0.90 ? (rayPhase - (1.0 - grooveW * 0.90)) / (grooveW * 0.90) : 0.0;

    // Hammer dents, dark patina in hollows & metallic wear on high parts
    const dent = micro < 0.18 && grain < 0.48 ? (0.18 - micro) * 2.0 : 0.0;
    const scuff = tiledNoise2D(seed, hBronze ^ 0x51a7, u * 4.0, v * 1.4, 12);
    const scratchCut = scuff < 0.15 ? (0.15 - scuff) * 2.0 : 0.0;
    const patinaVar = 0.80 + grain * 0.28 - dent * 0.24 - scratchCut * 0.16;
    const verdigris = grain < 0.30 ? (0.30 - grain) * 0.32 : 0.0;
    const edgeDark = 1.0 - Math.max(0, rad - 0.38) * 0.28;
    const k = patinaVar * edgeDark * (1.0 - darkGroove * 0.68);

    // Thick dark aged bronze body (dark patina hollows + worn warm bronze ridges)
    const baseR = (80 - verdigris * 16) * k;
    const baseG = (68 + verdigris * 6) * k;
    const baseB = (48 + verdigris * 10) * k;
    const bevelR = 148 * (0.88 + grain * 0.12 - scratchCut * 0.16);
    const bevelG = 128 * (0.88 + grain * 0.12 - scratchCut * 0.16);
    const bevelB = 88 * (0.88 + micro * 0.10 - scratchCut * 0.14);
    const bevelMix = catchBevel * 0.64;
    out[0] = baseR * (1 - bevelMix) + bevelR * bevelMix;
    out[1] = baseG * (1 - bevelMix) + bevelG * bevelMix;
    out[2] = baseB * (1 - bevelMix) + bevelB * bevelMix;
    return {
      roughness: (0.40 + micro * 0.16 + verdigris * 0.18 + dent * 0.14) * (1 - bevelMix) + 0.22 * bevelMix,
      height: 0.50 + grain * 0.14 + catchBevel * 0.28 - darkGroove * 0.42 - dent * 0.22 - scratchCut * 0.16,
    };
  });
  bladeBronze.map.flipY = false;
  bladeBronze.roughnessMap.flipY = false;
  bladeBronze.normalMap.flipY = false;
  bladeBronze.map.needsUpdate = true;
  bladeBronze.roughnessMap.needsUpdate = true;
  bladeBronze.normalMap.needsUpdate = true;

  // 6. Dark oxidized wrought iron for chains, shackles, and wall sconces
  const forgedIron = buildPbrSet(size, size, 1, 4, (u, v, out) => {
    const scale = fbmTiled(seed, hIron, u, v, 10);
    const pit = tiledNoise2D(seed, hIron ^ 0x62f1, u, v, 32);
    const rust = scale > 0.72 ? (scale - 0.72) * 1.2 : 0;

    out[0] = 68 + scale * 30 + rust * 42;
    out[1] = 64 + scale * 28 + rust * 24;
    out[2] = 60 + scale * 24 + rust * 12;
    return {
      roughness: 0.52 + (1 - pit) * 0.28 + rust * 0.2,
      height: 0.45 + scale * 0.3 + pit * 0.15,
    };
  });

  // 7. Torn irregular cobweb wisps (asymmetric frayed gossamer drapes & hanging threads — NO wagon wheels!)
  const webSize = Math.min(256, size);
  const webRgba = new Uint8Array(webSize * webSize * 4);
  const hWeb = hashString('bridge.tex.cobwebWisp');
  for (let y = 0; y < webSize; y++) {
    const v = (y + 0.5) / webSize;
    for (let x = 0; x < webSize; x++) {
      const u = (x + 0.5) / webSize;
      // Soft falloff strictly to 0 before all 4 card borders so plane edges NEVER show
      const edgeFade =
        Math.min(1, u / 0.16) *
        Math.min(1, (1 - u) / 0.16) *
        Math.min(1, v / 0.14) *
        Math.min(1, (1 - v) / 0.16);
      // Irregular torn gossamer veil draped across a corner (diagonal corner mass + ragged holes)
      const cornerMass = Math.max(0, 1.0 - (u * 0.85 + v * 0.92));
      const tear = fbmTiled(seed, hWeb, u * 1.6, v * 1.6, 5);
      const fine = fbmTiled(seed, hWeb ^ 0x4b13, u * 3.2, v * 2.4, 9);
      const veil = Math.max(0, cornerMass * 1.15 - (tear - 0.35) * 0.95) * (0.45 + 0.55 * fine);

      // Ultra-fine gossamer catenary silk strands (hairline gossamer, zero thick white strokes)
      let strands = 0;
      for (let sIdx = 0; sIdx < 6; sIdx++) {
        const y0 = 0.10 + sIdx * 0.13;
        const sag = 0.06 + (sIdx % 3) * 0.04;
        const warp = (fbmTiled(seed, hWeb ^ (sIdx * 0x1937 + 17), u * 1.1, v * 1.1, 3) - 0.5) * 0.018;
        const curveV = y0 + sag * Math.sin(u * Math.PI) + u * (0.22 - sIdx * 0.03) + warp;
        const dist = Math.abs(v - curveV);
        const broken = fbmTiled(seed, hWeb ^ (sIdx * 0x2b11 + 5), u * 2.2, 0.3, 5);
        if (broken > 0.38) {
          strands = Math.max(strands, Math.exp(-(dist * dist) / 0.0000055) * 0.46);
        }
      }
      // Fine diagonal frayed hanging filaments
      for (let fIdx = 0; fIdx < 5; fIdx++) {
        const diag = Math.abs((u - 0.08 - fIdx * 0.11) * 0.72 - (v - 0.08) * 0.68 + (tear - 0.5) * 0.03);
        strands = Math.max(strands, Math.exp(-(diag * diag) / 0.0000050) * 0.34);
      }

      const alpha = clamp01((veil * 0.34 + strands * 0.42) * edgeFade);
      const idx = (y * webSize + x) * 4;
      webRgba[idx] = 196;
      webRgba[idx + 1] = 186;
      webRgba[idx + 2] = 172;
      webRgba[idx + 3] = clampByte(alpha * 255);
    }
  }
  const cobwebWisp = createTextureFromRgba(webRgba, webSize, webSize, THREE.SRGBColorSpace, 1, 1);
  cobwebWisp.wrapS = THREE.ClampToEdgeWrapping;
  cobwebWisp.wrapT = THREE.ClampToEdgeWrapping;

  const allSets: BridgePbrTextureSet[] = [
    chasmWall,
    bridgeDeck,
    hammeredGold,
    paintedPillar,
    bladeBronze,
    forgedIron,
  ];
  const totalBytes = allSets.reduce((sum, s) => sum + s.byteSize, 0) + webSize * webSize * 4;

  return {
    chasmWall,
    bridgeDeck,
    hammeredGold,
    paintedPillar,
    bladeBronze,
    forgedIron,
    cobwebWisp,
    totalBytes,
    dispose: () => {
      for (const s of allSets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.normalMap.dispose();
      }
      cobwebWisp.dispose();
    },
  };
}
