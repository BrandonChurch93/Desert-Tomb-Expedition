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

  // 1. Weathered grey-brown limestone ashlar in mixed block sizes & irregular courses:
  //    chipped corners, hairline cracks, dark vertical runoff stains, pitted stone grain (R25, S06)
  const chasmWall = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hWall, u, v, 10);
    const fine = tiledNoise2D(seed, hWall ^ 0x3a19, u, v, 40);
    const stainNoise = fbmTiled(seed, hWall ^ 0x991b, u * 4.0, v * 1.0, 6);
    const crackNoise = Math.abs(fbmTiled(seed, hWall ^ 0x4f71, u * 3.0, v * 3.0, 10) - 0.5);

    // 4 uneven large courses per 3.40 m UV tile (~0.71–0.99 m tall) with irregular block widths & soft weathered joints (R28 Item 3, S06)
    const rowBounds = [0.0, 0.29, 0.50, 0.78, 1.0];
    let rowIdx = 0;
    let rowV = 0;
    let rowH = 0.25;
    for (let r = 0; r < rowBounds.length - 1; r++) {
      const a = rowBounds[r]!;
      const b = rowBounds[r + 1]!;
      if (v >= a && v < b) {
        rowIdx = r;
        rowH = b - a;
        rowV = (v - a) / rowH;
        break;
      }
    }
    const rowJoints: readonly (readonly number[])[] = [
      [0.0, 0.38, 0.74, 1.0],
      [0.0, 0.24, 0.68, 1.0],
      [0.0, 0.45, 0.82, 1.0],
      [0.0, 0.31, 0.63, 1.0],
    ];
    const joints = rowJoints[rowIdx]!;
    let colIdx = 0;
    let distV = 1.0;
    for (let j = 0; j < joints.length - 1; j++) {
      const a = joints[j]!;
      const b = joints[j + 1]!;
      if (u >= a && u < b) {
        colIdx = j;
        distV = Math.min(u - a, b - u) * 3.2;
        break;
      }
    }

    // Soft weathered ashlar joints (NO hard even brickwork grid!), uneven worn edges, chipped corners & vertical stains (R28 Item 3, S06)
    const wobble = (grain - 0.5) * 0.026 + (fine - 0.5) * 0.009;
    const distH = Math.min(rowV, 1 - rowV) * (rowH / 0.24) + wobble;
    const distVAdj = distV + wobble;
    const jointDist = Math.min(distH, distVAdj);
    const jointSoftW = 0.026 + grain * 0.012;
    const jointT = Math.max(0, Math.min(1, 1.0 - jointDist / jointSoftW));
    const jointVis = jointT * jointT * (3 - 2 * jointT); // soft weathered mortar rolloff
    const edgeWear = jointDist < 0.070 ? (1.0 - jointDist / 0.070) * 0.34 * (0.30 + grain * 0.70) : 0;
    const cornerChip =
      distH < 0.105 && distVAdj < 0.110 && grain < 0.66
        ? (1 - distH / 0.105) * (1 - distVAdj / 0.110) * 0.62
        : 0;
    const blockCrack = crackNoise < 0.018 && grain < 0.64 ? (1 - crackNoise / 0.018) * 0.52 : 0;

    // Prominent dark weathered vertical runoff stains & soot streaks running down the worn blocks (R28 Item 3, S06)
    const distBelowTopJoint = 1.0 - rowV;
    const dripStreak = Math.max(0, stainNoise - 0.30) / 0.70;
    const jointDrip = Math.exp(-distBelowTopJoint * 1.9) * dripStreak * 0.68;
    const vertStain = Math.pow(Math.max(0, stainNoise - 0.36) / 0.64, 1.25) * 0.42;
    const finePit = fine < 0.20 && grain < 0.54 ? (0.20 - fine) * 1.15 : 0;

    // Per-block weathered grey-brown limestone tone variation (S06)
    const bHash = toUnit(hashInts(seed, hWall ^ 0x71e3, rowIdx, colIdx));
    const bHash2 = toUnit(hashInts(seed, hWall ^ 0x3c97, rowIdx, colIdx));
    const bTone = 0.74 + bHash * 0.38;
    const warmShift = (bHash2 - 0.5) * 0.07;

    const shade =
      bTone *
      (0.96 +
        (grain - 0.5) * 0.14 -
        jointDrip -
        vertStain -
        cornerChip * 0.50 -
        edgeWear * 0.34 -
        blockCrack * 0.44 -
        finePit * 0.24) *
      (1.0 - jointVis * 0.44);

    // Neutral dark grey-brown stone (low chroma so firelights supply warmth ONLY near the fires — R28 Item 3, S06)
    out[0] = (122 + warmShift * 14) * shade + (fine - 0.5) * 8;
    out[1] = (114 + warmShift * 9) * shade + (fine - 0.5) * 7;
    out[2] = (104 - warmShift * 4) * shade + (fine - 0.5) * 6;
    return {
      roughness: Math.min(0.98, 0.90 + (1 - grain) * 0.06 + jointVis * 0.06 + jointDrip * 0.06),
      height: Math.max(
        0.26,
        0.82 +
          (bHash - 0.5) * 0.045 +
          (fine - 0.5) * 0.020 -
          cornerChip * 0.38 -
          edgeWear * 0.20 -
          blockCrack * 0.24 -
          jointVis * 0.28 -
          finePit * 0.18,
      ),
    };
  });

  // 2. Worn uneven warm sandstone bridge slabs: dark stains & pits, broken shadowed edges, short crooked clustered gouges (NO ruled white lines! S06)
  const bridgeDeck = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hDeck, u, v, 10);
    const mottling = fbmTiled(seed, hDeck ^ 0x2c91, u, v, 3);
    const stainNoise = fbmTiled(seed, hDeck ^ 0x6f19, u, v, 5);
    const grit = tiledNoise2D(seed, hDeck ^ 0x4b21, u, v, 40);
    const fine = tiledNoise2D(seed, hDeck ^ 0x91d3, u, v, 24);

    // Chipped slab edges & dark recessed joints with dust and grit settled along cracks (R28 Item 5, S06)
    const chipNoise = (grain - 0.5) * 0.032 + (mottling - 0.5) * 0.022;
    const edgeDist = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v)) + chipNoise;
    const isJoint = edgeDist < 0.028;
    const sandAccum = edgeDist < 0.12 ? Math.pow(1.0 - Math.max(0, edgeDist) / 0.12, 1.45) * (0.40 + 0.60 * grain) : 0.0;
    const edgeShadow = edgeDist < 0.085 ? (1.0 - Math.max(0, edgeDist) / 0.085) * 0.48 : 0.0;

    // Stronger weathered stains, grit pits & branching jagged stone cracks (R28 Item 5, S06)
    const stain = stainNoise > 0.42 ? Math.pow((stainNoise - 0.42) / 0.58, 1.10) * 0.42 : 0.0;
    const darkPatch = mottling < 0.48 ? ((0.48 - mottling) / 0.48) * 0.34 : 0.0;
    const pitSpeck = grit < 0.26 ? ((0.26 - grit) / 0.26) * 0.34 : 0.0;

    // Prominent branching stone fractures via ridged fbm
    const c1 = Math.abs(fbmTiled(seed, hDeck ^ 0x51a7, u * 2.2, v * 2.2, 8) - 0.5);
    const c2 = Math.abs(fbmTiled(seed, hDeck ^ 0x73c9, u * 3.6 + 0.3, v * 3.6 + 0.7, 10) - 0.5);
    const crack1 = c1 < 0.020 ? (1.0 - c1 / 0.020) * 0.78 : 0.0;
    const crack2 = c2 < 0.015 && mottling < 0.58 ? (1.0 - c2 / 0.015) * 0.58 : 0.0;
    const crackDark = Math.max(crack1, crack2);

    if (isJoint) {
      // Deep dark shadowed joint crevice between worn slabs (R28 Item 5, S06)
      out[0] = 36 + grit * 18;
      out[1] = 31 + grit * 15;
      out[2] = 26 + grit * 12;
      return { roughness: 0.97, height: 0.18 + grit * 0.05 };
    }

    const base =
      0.94 +
      (mottling - 0.5) * 0.28 +
      (grain - 0.5) * 0.20 -
      stain * 0.80 -
      darkPatch * 0.66 -
      pitSpeck * 0.62 -
      crackDark * 0.84 -
      edgeShadow * 0.76;

    // Darker worn grey-brown weathered stone slabs with dust & stains (R28 Item 5, S06)
    const stoneR = 88 * base + (fine - 0.5) * 11;
    const stoneG = 82 * base + (fine - 0.5) * 10;
    const stoneB = 75 * base + (fine - 0.5) * 9;
    const dustR = 104 + (grit - 0.5) * 14;
    const dustG = 95 + (grit - 0.5) * 12;
    const dustB = 82 + (grit - 0.5) * 10;
    const sm = Math.min(0.42, sandAccum * 0.50);
    out[0] = stoneR * (1 - sm) + dustR * sm;
    out[1] = stoneG * (1 - sm) + dustG * sm;
    out[2] = stoneB * (1 - sm) + dustB * sm;
    return {
      roughness: Math.min(0.98, 0.90 + fine * 0.06 + sm * 0.07 + stain * 0.06),
      height: Math.max(
        0.18,
        0.78 + (mottling - 0.5) * 0.09 + (grain - 0.5) * 0.07 - pitSpeck * 0.26 - crackDark * 0.42 - edgeShadow * 0.42 + sm * 0.05,
      ),
    };
  });

  // 3. Matt beaten antique gold leaf for far columns & doorway surround (NO bright yellow mirror reflections — S06)
  const hammeredGold = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const dimple = fbmTiled(seed, hGold, u, v, 10);
    const beat = tiledNoise2D(seed, hGold ^ 0x4e21, u, v, 20);
    const macro = fbmTiled(seed, hGold ^ 0x3b15, u, v, 3);
    const fine = tiledNoise2D(seed, hGold ^ 0x71c3, u, v, 36);
    const hollow = dimple < 0.42 ? (0.42 - dimple) / 0.42 : 0;
    const tarnish = macro < 0.48 ? (0.48 - macro) / 0.48 : 0;
    const glint = dimple > 0.68 ? (dimple - 0.68) / 0.32 : 0;

    // Matt beaten antique gold leaf with warm aged patina
    out[0] = 202 - hollow * 28 - tarnish * 30 + glint * 14 + (beat - 0.5) * 10;
    out[1] = 166 - hollow * 24 - tarnish * 26 + glint * 12 + (beat - 0.5) * 9;
    out[2] = 88 - hollow * 16 - tarnish * 16 + glint * 8 + (fine - 0.5) * 6;
    return {
      roughness: 0.56 + hollow * 0.14 + tarnish * 0.14 + (1 - glint) * 0.06,
      height: 0.56 + (dimple - 0.5) * 0.08 + (beat - 0.5) * 0.06 - hollow * 0.05,
    };
  });

  // 4. Aged Egyptian painted column shaft registers in horizontal bands of blue, terracotta red, and antique gold (measured from S06, Item B)
  const paintedPillar = buildPbrSet(size, size, 2, 1, (u, v, out) => {
    const flake = fbmTiled(seed, hPillar, u, v, 10);
    const dust = fbmTiled(seed, hPillar ^ 0x31ab, u, v, 4);
    const micro = tiledNoise2D(seed, hPillar ^ 0x5529, u, v, 36);

    let r = 68;
    let g = 92;
    let b = 128;
    let rough = 0.80;
    let height = 0.56;

    // 10 distinct horizontal Egyptian bands along the full shaft height (blue, red, gold fillets & lotus chevrons, S06)
    const bandF = v * 6.0;
    const bandIdx = Math.floor(bandF) % 6;
    const bv = bandF - Math.floor(bandF);
    const isGoldFillet = bv < 0.14 || bv > 0.86;
    if (isGoldFillet) {
      // Raised antique gold beading ring separating painted registers
      const bead = 0.5 + 0.5 * Math.cos(u * Math.PI * 24);
      r = 198 + bead * 18;
      g = 158 + bead * 14;
      b = 82 + bead * 8;
      rough = 0.44;
      height = 0.78 + bead * 0.06;
    } else if (bandIdx === 0 || bandIdx === 3) {
      // Aged Egyptian lapis-blue register with fine gold diamond lattice
      const lu = (u * 10) % 1;
      const lv = ((bv - 0.14) / 0.72) % 1;
      const onGold = Math.abs(lu - lv) < 0.08 || Math.abs(lu + lv - 1.0) < 0.08;
      if (onGold) {
        r = 194; g = 154; b = 82; rough = 0.48; height = 0.72;
      } else {
        r = 56; g = 86; b = 132; rough = 0.82; height = 0.54;
      }
    } else if (bandIdx === 1 || bandIdx === 4) {
      // Aged terracotta-red chevron band with antique gold accent lines
      const cu = (u * 12) % 1;
      const cv = (bv - 0.14) / 0.72;
      const chev = Math.abs(Math.abs(cu - 0.5) * 2.0 - cv);
      if (chev < 0.18) {
        r = 196; g = 154; b = 80; rough = 0.48; height = 0.70;
      } else {
        r = 156; g = 66; b = 48; rough = 0.82; height = 0.58;
      }
    } else {
      // Warm antique gold & muted lapis-red lotus petal band
      const cu = (u * 10) % 1;
      const cv = (bv - 0.14) / 0.72;
      const arch = Math.abs(cu - 0.5) * 1.15 + Math.abs(cv - 0.5) * 0.85;
      if (Math.abs(arch - 0.42) < 0.06 || Math.abs(cu - 0.5) < 0.04) {
        r = 202; g = 160; b = 84; rough = 0.46; height = 0.72;
      } else if (arch < 0.30) {
        r = 152; g = 68; b = 50; rough = 0.82; height = 0.56;
      } else {
        r = 58; g = 92; b = 128; rough = 0.82; height = 0.54;
      }
    }

    // Authentic weathered tomb paint flaking & ochre dust wash (never neon!)
    if (flake < 0.26) {
      const wearBlend = Math.min(1, (0.26 - flake) / 0.22);
      r = r * (1 - wearBlend) + (152 + micro * 16) * wearBlend;
      g = g * (1 - wearBlend) + (128 + micro * 14) * wearBlend;
      b = b * (1 - wearBlend) + (92 + micro * 10) * wearBlend;
      rough = 0.88;
      height = 0.38;
    }
    const sootStreak = tiledNoise2D(seed, hPillar ^ 0x89f3, u * 3.0, v * 0.6, 5);
    const grimeMul = sootStreak > 0.54 ? 1.0 - (sootStreak - 0.54) * 0.24 : 1.0;
    const dustWash = 0.14 + (dust > 0.46 ? (dust - 0.46) * 0.24 : 0);
    out[0] = (r * (1 - dustWash) + 148 * dustWash + (micro - 0.5) * 12) * grimeMul;
    out[1] = (g * (1 - dustWash) + 126 * dustWash + (micro - 0.5) * 10) * grimeMul;
    out[2] = (b * (1 - dustWash) + 98 * dustWash + (micro - 0.5) * 9) * grimeMul;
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

    // Sleek dark forged cylindrical top bar, collars & shackle rings (R25, S06)
    if (
      (u < 0.14 && v < 0.12) ||
      Math.hypot(u - 0.14, v - 0.22) < 0.05 ||
      Math.hypot(u - 0.18, v - 0.24) < 0.04
    ) {
      const wear = 0.86 + grain * 0.18;
      out[0] = 36 * wear + (micro - 0.5) * 4;
      out[1] = 30 * wear + (micro - 0.5) * 3;
      out[2] = 24 * wear + (micro - 0.5) * 3;
      return { roughness: 0.46 + micro * 0.10, height: 0.48 + grain * 0.12 };
    }

    // Compact inset aged-gold half-sun medallion & fine engraved rays UV zone (R26 Item 1, S06)
    const isSunHub = rad < 0.19 && dy >= 0;
    if (isSunHub) {
      const bevel = Math.min(1, rad / 0.19);
      const collarRing = rad > 0.175 ? 1.0 : 0.0;
      const gleam = (0.98 - bevel * 0.16 - collarRing * 0.68) * (0.92 + grain * 0.12);
      out[0] = 212 * gleam;
      out[1] = 162 * gleam;
      out[2] = 64 * gleam;
      return { roughness: 0.28 + grain * 0.08 + collarRing * 0.30, height: collarRing > 0 ? 0.28 : 0.82 - bevel * 0.08 };
    }

    // Narrow bright honed ground cutting edge ONLY at the very outer 3-4 cm (rad > 0.955 — R28 Item 1, S06)
    const isCuttingEdge = rad > 0.955 && dy > 0.12;
    if (isCuttingEdge) {
      const edgeT = Math.min(1, (rad - 0.955) / 0.045);
      const sharp = Math.pow(edgeT, 1.45);
      const hornFade = Math.min(1, (dy - 0.12) / 0.14);
      const blend = sharp * (0.65 + 0.35 * hornFade);
      out[0] = 28 + 158 * blend + (micro - 0.5) * 4;
      out[1] = 24 + 148 * blend + (micro - 0.5) * 4;
      out[2] = 20 + 132 * blend + (micro - 0.5) * 3;
      return { roughness: 0.46 - 0.18 * blend + micro * 0.04, height: 0.48 + 0.24 * blend };
    }

    // Main dead-flat plate: dark, matt, nearly black oxidized bronze (NO glossy orange-brown! R28 Item 1, S06)
    const dent = micro < 0.14 && grain < 0.44 ? (0.14 - micro) * 0.8 : 0.0;
    const patinaVar = 0.84 + grain * 0.20 - dent * 0.10;
    const edgeDark = 1.0 - Math.max(0, rad - 0.36) * 0.24;
    const k = patinaVar * edgeDark;

    out[0] = 26 * k + (micro - 0.5) * 3;
    out[1] = 23 * k + (micro - 0.5) * 3;
    out[2] = 19 * k + (micro - 0.5) * 2;
    return {
      roughness: 0.78 + micro * 0.08 + dent * 0.05,
      height: 0.40 + grain * 0.06 - dent * 0.05,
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
      // Torn corner cobweb veil with fine silk anchor strands & sagging catenary threads (S06)
      const cornerMass = Math.max(0, 1.0 - (u * 0.96 + v * 1.02));
      const tear = fbmTiled(seed, hWeb, u * 2.2, v * 2.2, 6);
      const fine = fbmTiled(seed, hWeb ^ 0x4b13, u * 4.2, v * 3.4, 10);
      const veil = Math.max(0, cornerMass * 0.82 - (tear - 0.36) * 0.95) * (0.28 + 0.72 * fine);

      // Fine sagging catenary silk threads + frayed diagonal anchor strands
      let strands = 0;
      for (let sIdx = 0; sIdx < 6; sIdx++) {
        const y0 = 0.10 + sIdx * 0.12;
        const sag = 0.09 + sIdx * 0.035;
        const warp = (fbmTiled(seed, hWeb ^ (sIdx * 0x1937 + 17), u * 1.6, v * 1.6, 3) - 0.5) * 0.022;
        const curveV = y0 + sag * Math.sin(u * Math.PI) + u * (0.16 - sIdx * 0.03) + warp;
        const dist = Math.abs(v - curveV);
        const broken = fbmTiled(seed, hWeb ^ (sIdx * 0x2b11 + 5), u * 2.6, 0.35, 5);
        if (broken > 0.38 && u < 0.86) {
          strands = Math.max(strands, Math.exp(-(dist * dist) / 0.0000045) * 0.36);
        }
      }
      for (let rIdx = 0; rIdx < 4; rIdx++) {
        const slope = 0.28 + rIdx * 0.36;
        const warp = (fbmTiled(seed, hWeb ^ (rIdx * 0x3119 + 41), u * 1.8, v * 1.8, 3) - 0.5) * 0.022;
        const dist = Math.abs(v - (u * slope + 0.06 + warp));
        const rLen = Math.hypot(u, v);
        if (rLen < 0.82) {
          strands = Math.max(strands, Math.exp(-(dist * dist) / 0.0000040) * 0.28 * (1 - rLen * 0.65));
        }
      }

      const alpha = clamp01((veil * 0.22 + strands * 0.48) * edgeFade);
      const idx = (y * webSize + x) * 4;
      webRgba[idx] = 214;
      webRgba[idx + 1] = 208;
      webRgba[idx + 2] = 198;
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
