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

  // 1. Flat-faced weathered sandstone ashlar in ~12-13 courses up the 8.0 m wall (~0.65 m block height),
  //    nearly planar faces with faint tooling, hairline joints (<= 2 px at fit view), subtle per-block tone variation (S06)
  const chasmWall = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hWall, u, v, 10);
    const fine = tiledNoise2D(seed, hWall ^ 0x3a19, u, v, 40);
    const stainNoise = fbmTiled(seed, hWall ^ 0x991b, u * 4.0, v * 1.0, 6);

    // 4 clear horizontal ashlar courses per 2.40 m vertical UV tile (R24, S06)
    const rows = 4;
    const rowF = v * rows;
    const rowIdx = Math.floor(rowF) % rows;
    const rowV = rowF - Math.floor(rowF);
    // Clean unequal rectangular sandstone ashlar blocks in clear staggered courses (S06)
    const rowJoints: readonly (readonly number[])[] = [
      [0.0, 0.31, 0.78, 1.0],
      [0.0, 0.54, 0.85, 1.0],
      [0.0, 0.22, 0.63, 1.0],
      [0.0, 0.44, 0.88, 1.0],
    ];
    const joints = rowJoints[rowIdx]!;
    let colIdx = 0;
    let distV = 1.0;
    for (let j = 0; j < joints.length - 1; j++) {
      const a = joints[j]!;
      const b = joints[j + 1]!;
      if (u >= a && u < b) {
        colIdx = j;
        distV = Math.min(u - a, b - u) * 3.6;
        break;
      }
    }

    // Crisp continuous ashlar mortar joints with subtle natural stone wobble (NO bumpy quilted noise — R24, S06)
    const wobble = (grain - 0.5) * 0.004 + (fine - 0.5) * 0.002;
    const distH = Math.min(rowV, 1 - rowV) + wobble;
    const distVAdj = distV + wobble;
    const jointDist = Math.min(distH, distVAdj);
    const jointVis = jointDist < 0.011 ? 1.0 - jointDist / 0.011 : 0;
    // Slight chipped edges along joints
    const edgeWear = jointDist < 0.026 ? (1.0 - jointDist / 0.026) * 0.16 * (0.4 + grain * 0.6) : 0;
    const cornerChip =
      distH < 0.048 && distVAdj < 0.055 && grain < 0.52
        ? (1 - distH / 0.048) * (1 - distVAdj / 0.055) * 0.36
        : 0;

    // Dark weathered stains running downward from the horizontal mortar joints (R24, S06)
    // In UV space v increases upward -> top of each block is rowV near 1.0; stains drip downward as (1 - rowV) grows
    const distBelowTopJoint = 1.0 - rowV;
    const dripStreak = Math.max(0, stainNoise - 0.38) / 0.62;
    const jointDrip = Math.exp(-distBelowTopJoint * 3.2) * dripStreak * 0.48;
    const finePit = fine < 0.16 && grain < 0.48 ? (0.16 - fine) * 0.95 : 0;

    // Subtle per-block warm sandstone tone variation (flat dressed ashlar faces — S06)
    const bHash = toUnit(hashInts(seed, hWall ^ 0x71e3, rowIdx, colIdx));
    const bHash2 = toUnit(hashInts(seed, hWall ^ 0x3c97, rowIdx, colIdx));
    const bTone = 0.86 + bHash * 0.24;
    const warmShift = (bHash2 - 0.5) * 0.12;

    const shade =
      bTone *
      (0.98 +
        (grain - 0.5) * 0.07 -
        jointDrip -
        cornerChip * 0.52 -
        edgeWear * 0.36 -
        finePit * 0.20) *
      (1.0 - jointVis * 0.56);

    // Warm sand-coloured dressed sandstone (R24, S06 — ZERO purple-grey)
    out[0] = (168 + warmShift * 22) * shade + (fine - 0.5) * 6;
    out[1] = (138 + warmShift * 14) * shade + (fine - 0.5) * 5;
    out[2] = (102 - warmShift * 6) * shade + (fine - 0.5) * 4;
    return {
      roughness: Math.min(0.98, 0.88 + (1 - grain) * 0.06 + jointVis * 0.08 + jointDrip * 0.06),
      height: Math.max(
        0.30,
        0.82 +
          (bHash - 0.5) * 0.025 +
          (fine - 0.5) * 0.012 -
          cornerChip * 0.36 -
          edgeWear * 0.18 -
          jointVis * 0.38 -
          finePit * 0.16,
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

    // Chipped slab edges & joints with warm desert sand collected in joints and along outer edges (R24, S06)
    const chipNoise = (grain - 0.5) * 0.026 + (mottling - 0.5) * 0.018;
    const edgeDist = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v)) + chipNoise;
    const isJoint = edgeDist < 0.022;
    const sandAccum = edgeDist < 0.11 ? Math.pow(1.0 - Math.max(0, edgeDist) / 0.11, 1.5) * (0.45 + 0.55 * grain) : 0.0;
    const edgeShadow = edgeDist < 0.065 ? (1.0 - Math.max(0, edgeDist) / 0.065) * 0.32 : 0.0;

    // Natural weathered stains, grit pits & branching jagged hairline stone cracks (ZERO sinusoidal squiggles — R24, S06)
    const stain = stainNoise > 0.48 ? Math.pow((stainNoise - 0.48) / 0.52, 1.15) * 0.30 : 0.0;
    const darkPatch = mottling < 0.46 ? ((0.46 - mottling) / 0.46) * 0.24 : 0.0;
    const pitSpeck = grit < 0.24 ? ((0.24 - grit) / 0.24) * 0.26 : 0.0;

    // Fine branching stone fractures via ridged fbm
    const c1 = Math.abs(fbmTiled(seed, hDeck ^ 0x51a7, u * 2.2, v * 2.2, 8) - 0.5);
    const c2 = Math.abs(fbmTiled(seed, hDeck ^ 0x73c9, u * 3.6 + 0.3, v * 3.6 + 0.7, 10) - 0.5);
    const crack1 = c1 < 0.013 ? (1.0 - c1 / 0.013) * 0.55 : 0.0;
    const crack2 = c2 < 0.010 && mottling < 0.54 ? (1.0 - c2 / 0.010) * 0.40 : 0.0;
    const crackDark = Math.max(crack1, crack2);

    if (isJoint) {
      // Dark crevice with warm sand grains settled inside the joint
      out[0] = 88 + grit * 26;
      out[1] = 74 + grit * 22;
      out[2] = 56 + grit * 14;
      return { roughness: 0.96, height: 0.26 + grit * 0.06 };
    }

    const base =
      0.96 +
      (mottling - 0.5) * 0.26 +
      (grain - 0.5) * 0.18 -
      stain * 0.65 -
      darkPatch * 0.55 -
      pitSpeck * 0.58 -
      crackDark * 0.72 -
      edgeShadow * 0.65;

    // Darker worn warm sandstone slabs blended with warm desert sand along edges & joints (R24, S06)
    const stoneR = 124 * base + (fine - 0.5) * 10;
    const stoneG = 106 * base + (fine - 0.5) * 9;
    const stoneB = 82 * base + (fine - 0.5) * 8;
    const sandR = 162 + (grit - 0.5) * 18;
    const sandG = 132 + (grit - 0.5) * 14;
    const sandB = 92 + (grit - 0.5) * 10;
    const sm = Math.min(0.65, sandAccum * 0.75);
    out[0] = stoneR * (1 - sm) + sandR * sm;
    out[1] = stoneG * (1 - sm) + sandG * sm;
    out[2] = stoneB * (1 - sm) + sandB * sm;
    return {
      roughness: Math.min(0.98, 0.88 + fine * 0.06 + sm * 0.08 + stain * 0.06),
      height: Math.max(
        0.24,
        0.78 + (mottling - 0.5) * 0.08 + (grain - 0.5) * 0.06 - pitSpeck * 0.22 - crackDark * 0.34 - edgeShadow * 0.35 + sm * 0.05,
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
    const ang = Math.atan2(dy, dx);

    // Heavy dark forged clamp bar, collars & shackle rings (R24, S06)
    if (
      (u < 0.14 && v < 0.12) ||
      Math.hypot(u - 0.14, v - 0.22) < 0.05 ||
      Math.hypot(u - 0.18, v - 0.24) < 0.04
    ) {
      const wear = 0.84 + grain * 0.20;
      out[0] = 22 * wear + (micro - 0.5) * 4;
      out[1] = 18 * wear + (micro - 0.5) * 3;
      out[2] = 14 * wear + (micro - 0.5) * 3;
      return { roughness: 0.58 + micro * 0.12, height: 0.46 + grain * 0.14 };
    }

    // Raised burnished dark antique bronze-gold central boss (NOT bright cream print — R24, S06)
    const isSunHub = rad < 0.25 && dy >= 0;
    if (isSunHub) {
      const bevel = Math.min(1, rad / 0.25);
      const collarRing = rad > 0.232 ? 1.0 : 0.0;
      const dome = (1.06 - bevel * 0.22 - collarRing * 0.52) * (0.92 + grain * 0.12);
      out[0] = 166 * dome;
      out[1] = 128 * dome;
      out[2] = 62 * dome;
      return { roughness: 0.34 + grain * 0.08 + collarRing * 0.26, height: collarRing > 0 ? 0.28 : 0.90 - bevel * 0.12 };
    }

    // Warm firelight-catching honed bronze bevel along the bottom curved cutting edge ONLY (R24, S06)
    const isCuttingEdge = rad > 0.905 && dy > 0.22;
    if (isCuttingEdge) {
      const edgeT = Math.min(1, (rad - 0.905) / 0.095);
      const isHonedLine = rad > 0.955 ? Math.min(1, (rad - 0.955) / 0.045) : 0.0;
      const hornFade = Math.min(1, (dy - 0.22) / 0.18);
      const polish = (0.58 + edgeT * 0.24 + isHonedLine * 0.22 + (micro - 0.5) * 0.04) * (0.45 + 0.55 * hornFade);
      out[0] = 154 * polish;
      out[1] = 122 * polish;
      out[2] = 78 * polish;
      return { roughness: 0.36 - isHonedLine * 0.06 + micro * 0.05, height: 0.80 - edgeT * 0.14 };
    }

    // Heavy dark oxidized antique bronze metal with subtle bronze patina along carved 3D relief rays (NO cream print — R24, S06)
    const rayCount = 15;
    const rayPhase = ((ang / Math.PI) * rayCount) % 1.0;
    const inRayBand = rad >= 0.25 && rad <= 0.905 && dy > 0.04;
    const distFromRayCenter = Math.abs(rayPhase - 0.5) * 2.0;
    const rayWidth = Math.max(0.14, 0.26 * (1.0 - (rad - 0.25) * 0.30));
    const raisedRay = inRayBand && distFromRayCenter < rayWidth ? Math.pow(1.0 - distFromRayCenter / rayWidth, 0.85) : 0.0;
    const darkChannel = inRayBand && distFromRayCenter > rayWidth ? Math.min(1.0, (distFromRayCenter - rayWidth) / 0.18) : 0.0;

    const dent = micro < 0.14 && grain < 0.44 ? (0.14 - micro) * 0.9 : 0.0;
    const patinaVar = 0.82 + grain * 0.24 - dent * 0.14;
    const edgeDark = 1.0 - Math.max(0, rad - 0.44) * 0.24;
    const k = patinaVar * edgeDark * (1.0 - darkChannel * 0.32);

    const baseR = 54 * k;
    const baseG = 44 * k;
    const baseB = 30 * k;
    const rayR = 128 * (0.92 + grain * 0.08);
    const rayG = 98 * (0.92 + grain * 0.08);
    const rayB = 50 * (0.92 + micro * 0.08);
    const rayMix = Math.min(0.62, raisedRay * 0.62);
    out[0] = baseR * (1 - rayMix) + rayR * rayMix;
    out[1] = baseG * (1 - rayMix) + rayG * rayMix;
    out[2] = baseB * (1 - rayMix) + rayB * rayMix;
    return {
      roughness: (0.64 + micro * 0.08 + dent * 0.06) * (1 - rayMix) + 0.38 * rayMix,
      height: 0.38 + grain * 0.06 + raisedRay * 0.40 - darkChannel * 0.18 - dent * 0.06,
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
