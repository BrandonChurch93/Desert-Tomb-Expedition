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
  readonly bumpMap: THREE.Texture;
  readonly byteSize: number;
}

export interface BridgeTextureAtlas {
  readonly chasmWall: BridgePbrTextureSet;
  readonly bridgeDeck: BridgePbrTextureSet;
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

      const hb = clampByte(clamp01(h) * 255);
      bump[idx] = hb;
      bump[idx + 1] = hb;
      bump[idx + 2] = hb;
      bump[idx + 3] = 255;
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
  const bumpMap = createTextureFromRgba(
    bump,
    width,
    height,
    THREE.NoColorSpace,
    repeatX,
    repeatY,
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
  const bridgeDeck = buildPbrSet(size, size, 1, 3, (u, v, out) => {
    const grain = fbmTiled(seed, hDeck, u, v, 6);
    const grit = tiledNoise2D(seed, hDeck ^ 0x4b21, u, v, 32);

    // Subtle transverse slab edge seam
    const edgeV = v < 0.03 || v > 0.97;
    const edgeU = u < 0.03 || u > 0.97;

    // Diagonal blade-gouge scratch grooves across the stone slabs (as in S06)
    const d1 = Math.abs((u * 1.4 - v * 0.9 + 0.18) % 0.45 - 0.225);
    const d2 = Math.abs((u * 1.1 + v * 0.7 - 0.31) % 0.62 - 0.31);
    const scratch1 = d1 < 0.008 && grain > 0.42 ? 1.0 : 0.0;
    const scratch2 = d2 < 0.006 && grit > 0.55 ? 0.7 : 0.0;
    const scratch = Math.max(scratch1, scratch2);

    if (edgeV || edgeU) {
      out[0] = 96 + grain * 24;
      out[1] = 80 + grain * 20;
      out[2] = 60 + grain * 14;
      return { roughness: 0.95, height: 0.22 + grit * 0.08 };
    }

    const base = 0.92 + (grain - 0.5) * 0.2 - scratch * 0.26;
    out[0] = 186 * base + grit * 14;
    out[1] = 160 * base + grit * 12;
    out[2] = 122 * base + grit * 8;
    return {
      roughness: 0.82 + grit * 0.14 + scratch * 0.08,
      height: 0.64 + grain * 0.22 - scratch * 0.38,
    };
  });

  // 3. Hammered rich yellow gold with micro-scratches & upward-face dust
  const hammeredGold = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const dimple = fbmTiled(seed, hGold, u, v, 10);
    const fine = tiledNoise2D(seed, hGold ^ 0x71c3, u, v, 32);
    const scratch = Math.abs(((u * 7 + v * 3) % 1) - 0.5) < 0.015 ? 0.12 : 0;
    const dust = dimple < 0.25 ? (0.25 - dimple) * 1.1 : 0;

    out[0] = 242 - dust * 55 + (dimple - 0.5) * 20;
    out[1] = 193 - dust * 48 + (dimple - 0.5) * 16;
    out[2] = 78 + dust * 22 + (fine - 0.5) * 14;
    return {
      roughness: 0.18 + dimple * 0.12 + scratch + dust * 0.45,
      height: 0.52 + dimple * 0.26 - scratch * 0.3,
    };
  });

  // 4. Painted gilded pillar collars: deep indigo star bands, red/green/gold chevrons & flaking pigment
  const paintedPillar = buildPbrSet(size, size, 2, 1, (u, v, out) => {
    const flake = fbmTiled(seed, hPillar, u, v, 12);
    const micro = tiledNoise2D(seed, hPillar ^ 0x5529, u, v, 32);

    // Horizontal decorative bands matching S06 pillars
    let r = 19;
    let g = 41;
    let b = 75;
    let rough = 0.76;
    let height = 0.55;

    if (v < 0.14 || v > 0.86) {
      // Gold trim fillets
      r = 232;
      g = 184;
      b = 72;
      rough = 0.28;
      height = 0.74;
    } else if ((v >= 0.14 && v < 0.3) || (v > 0.7 && v <= 0.86)) {
      // Deep indigo band with glinting gold stars
      const su = (u * 8) % 1;
      const sv = ((v < 0.5 ? v - 0.14 : v - 0.7) / 0.16) % 1;
      const dist = Math.hypot(su - 0.5, sv - 0.5);
      if (dist < 0.16) {
        r = 238;
        g = 192;
        b = 80;
        rough = 0.3;
        height = 0.72;
      } else {
        r = 19;
        g = 41;
        b = 75;
        rough = 0.78;
        height = 0.5;
      }
    } else {
      // Central chevron / diamond band in carnelian red, malachite green, deep blue, and gold ribs
      const cu = (u * 12) % 1;
      const cv = (v - 0.3) / 0.4;
      const diamond = Math.abs(cu - 0.5) + Math.abs(cv - 0.5);
      if (Math.abs(diamond - 0.48) < 0.05 || Math.abs(cu - 0.5) < 0.04) {
        r = 228;
        g = 180;
        b = 70;
        rough = 0.32;
        height = 0.7;
      } else if (diamond < 0.32) {
        r = 125;
        g = 36;
        b = 27;
        rough = 0.8;
        height = 0.56;
      } else if (cu < 0.5) {
        r = 30;
        g = 77;
        b = 59;
        rough = 0.8;
        height = 0.54;
      } else {
        r = 22;
        g = 48;
        b = 86;
        rough = 0.8;
        height = 0.54;
      }
    }

    // Aged pigment flaking revealing buff stone underneath
    if (flake < 0.18) {
      r = 136 + micro * 20;
      g = 114 + micro * 16;
      b = 86 + micro * 12;
      rough = 0.92;
      height = 0.34;
    }

    out[0] = r + (micro - 0.5) * 12;
    out[1] = g + (micro - 0.5) * 10;
    out[2] = b + (micro - 0.5) * 10;
    return { roughness: rough, height };
  });

  // 5. Forged aged bronze with radial hammered sunburst grain for pendulum blades
  const bladeBronze = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hBronze, u, v, 8);
    const micro = tiledNoise2D(seed, hBronze ^ 0x8a41, u, v, 32);

    // Radial sunburst rays emanating from top-centre (u = 0.5, v = 0.05)
    const dx = u - 0.5;
    const dy = v - 0.05;
    const rad = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const rayWave = 0.5 + 0.5 * Math.cos(ang * 24);
    const isSunHub = rad < 0.18;
    const isCuttingEdge = rad > 0.74;

    if (isSunHub) {
      out[0] = 224 + (grain - 0.5) * 20;
      out[1] = 172 + (grain - 0.5) * 16;
      out[2] = 68 + (micro - 0.5) * 12;
      return { roughness: 0.22 + grain * 0.08, height: 0.82 };
    }

    if (isCuttingEdge) {
      out[0] = 166 + (micro - 0.5) * 18;
      out[1] = 148 + (micro - 0.5) * 16;
      out[2] = 116 + (micro - 0.5) * 14;
      return { roughness: 0.24 + micro * 0.1, height: 0.45 };
    }

    const rib = rayWave > 0.68 ? 1.0 : 0.0;
    const shade = 0.85 + grain * 0.28 + rib * 0.38;
    out[0] = 128 * shade;
    out[1] = 94 * shade;
    out[2] = 48 * shade;
    return {
      roughness: 0.36 - rib * 0.12 + micro * 0.1,
      height: 0.48 + rib * 0.32 + grain * 0.1,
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
    hammeredGold,
    paintedPillar,
    bladeBronze,
    forgedIron,
  ];
  const totalBytes = allSets.reduce((sum, s) => sum + s.byteSize, 0);

  return {
    chasmWall,
    bridgeDeck,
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
