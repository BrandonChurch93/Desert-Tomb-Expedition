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

  // 1. Large rough weathered sandstone chasm wall blocks with uneven noise-warped joints (no ruled grid, matching S06)
  const chasmWall = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const warpU = (fbmTiled(seed, hWall ^ 0x4121, u, v, 4) - 0.5) * 0.032;
    const warpV = (fbmTiled(seed, hWall ^ 0x7a13, u, v, 4) - 0.5) * 0.026;
    const wu = (u + warpU + 1) % 1;
    const wv = (v + warpV + 1) % 1;

    // 5 uneven-height horizontal courses per tile (blocks of unequal size & tone, matching S06)
    const courseStops = [0.0, 0.24, 0.43, 0.65, 0.82, 1.0];
    let row = 0;
    for (let r = 0; r < 5; r++) {
      if (wv >= courseStops[r] && wv < courseStops[r + 1]) {
        row = r;
        break;
      }
    }
    const rowH = courseStops[row + 1] - courseStops[row];
    const fy = (wv - courseStops[row]) / rowH;
    // Varying block widths per row (2, 3, or 4 blocks across) with irregular stagger
    const cols = row === 1 || row === 3 ? 2 : row === 2 ? 4 : 3;
    const stagger = toUnit(hashInts(seed, hWall ^ 0x55a1, row, 17)) * 0.72;
    const fx = (wu * cols + stagger) % 1;
    const col = Math.floor(wu * cols + stagger) % cols;

    const blockTint = toUnit(hashInts(seed, hWall, col, row)) * 0.56 - 0.28;
    const warmShift = toUnit(hashInts(seed, hWall ^ 0x22d1, col, row)) * 0.34 - 0.17;
    const grain = fbmTiled(seed, hWall, u, v, 8);
    const macro = fbmTiled(seed, hWall ^ 0x1b37, u, v, 3);
    const micro = tiledNoise2D(seed, hWall ^ 0x3a19, u, v, 32);

    // Deep bevelled mortar joints with chipped stone shoulders (real 3D bump depth, not flat drawn lines)
    const jointW = 0.032 + (grain - 0.5) * 0.016;
    const bevelW = 0.095 + (grain - 0.5) * 0.020;
    const distH = Math.min(fy, 1 - fy) * (rowH * 5.0);
    const distV = (Math.min(fx, 1 - fx) / cols) * 2.3;
    const edgeDist = Math.min(distH, distV);
    const jointMask = edgeDist < jointW ? 1.0 - edgeDist / jointW : 0.0;
    const bevelRamp = edgeDist < jointW ? 0.0 : edgeDist < bevelW ? (edgeDist - jointW) / (bevelW - jointW) : 1.0;

    // Subtle per-block face relief so adjacent blocks sit slightly proud/recessed relative to each other
    const blockRelief = 0.72 + toUnit(hashInts(seed, hWall ^ 0x71e3, col, row)) * 0.22;

    // Natural stone pitting & vertical soot weathering streaks
    const pit = micro < 0.20 && grain < 0.50 ? (0.20 - micro) * 2.4 : 0.0;
    const streak = tiledNoise2D(seed, hWall ^ 0x991b, u * 2, v * 0.5, 6);
    const grime = streak > 0.56 ? (streak - 0.56) * 0.50 : 0;

    // Rich individual sandstone block tones (ochre, warm buff, dusty umber, pale limestone) with deep dark recessed joints
    const shade =
      (0.96 + blockTint + (macro - 0.5) * 0.24 + (grain - 0.5) * 0.20 - grime - pit * 0.28) *
      (0.32 + 0.68 * Math.pow(bevelRamp, 0.55)) *
      (1.0 - jointMask * 0.62);
    out[0] = (164 + warmShift * 28) * shade;
    out[1] = (146 + warmShift * 14) * shade;
    out[2] = (122 - warmShift * 14) * shade;
    return {
      roughness: 0.86 + (1 - grain) * 0.10 + jointMask * 0.10,
      height: Math.max(0.04, (blockRelief * (0.22 + 0.78 * bevelRamp) + (grain - 0.5) * 0.16 + (micro - 0.5) * 0.08 - pit * 0.26) * (1.0 - jointMask * 0.88)),
    };
  });

  // 2. Flat worn sandstone bridge slabs & flagstones with crisp chipped edges and diagonal blade scratch marks (S06)
  const bridgeDeck = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hDeck, u, v, 8);
    const mottling = fbmTiled(seed, hDeck ^ 0x2c91, u, v, 3);
    const grit = tiledNoise2D(seed, hDeck ^ 0x4b21, u, v, 36);

    // Crisp worn outer edge border with small stone chips (matching S06 slab joints)
    const chipNoise = (grain - 0.5) * 0.022 + (mottling - 0.5) * 0.014;
    const edgeDist = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v)) + chipNoise;
    const isEdge = edgeDist < 0.020;

    // Fine straight-ish blade scratch marks & chisel scuffs across the flat sandstone surface (no loopy contour rings!)
    const s1 = Math.abs((u - 0.52) * 0.82 - (v - 0.45) * 0.57 + (grain - 0.5) * 0.022);
    const s2 = Math.abs((u - 0.42) * 0.65 + (v - 0.58) * 0.76 + (grain - 0.5) * 0.018);
    const s3 = Math.abs((u - 0.62) * 0.90 - (v - 0.32) * 0.44 + (grain - 0.5) * 0.015);
    const inMid1 = u > 0.16 && u < 0.84 && v > 0.18 && v < 0.82;
    const inMid2 = u > 0.22 && u < 0.78 && v > 0.24 && v < 0.86;
    const scratch1 = inMid1 && s1 < 0.008 ? (1.0 - s1 / 0.008) * 0.72 : 0.0;
    const scratch2 = inMid2 && s2 < 0.006 ? (1.0 - s2 / 0.006) * 0.58 : 0.0;
    const scratch3 = inMid1 && s3 < 0.005 ? (1.0 - s3 / 0.005) * 0.48 : 0.0;
    const scratch = Math.max(scratch1, scratch2, scratch3);

    // Small scattered sand pits & dark mineral flecks (matching S06's dusty pitted slabs)
    const pit = grit < 0.14 && mottling < 0.52 ? (0.14 - grit) * 3.2 : 0.0;

    if (isEdge) {
      out[0] = 104 + grain * 24;
      out[1] = 92 + grain * 20;
      out[2] = 76 + grain * 16;
      return { roughness: 0.95, height: 0.16 + grit * 0.08 };
    }

    const base = 0.92 + (mottling - 0.5) * 0.22 + (grain - 0.5) * 0.16 - scratch * 0.44 - pit * 0.32;
    out[0] = 206 * base + grit * 10;
    out[1] = 192 * base + grit * 9;
    out[2] = 172 * base + grit * 8;
    return {
      roughness: 0.86 + grit * 0.10 + scratch * 0.10,
      height: 0.72 + grain * 0.16 - scratch * 0.52 - pit * 0.34,
    };
  });

  // 3. Aged beaten gold leaf: hand-hammered dimples, leaf-square seams, soft antique champagne-gold sheen (NO saturated yellow gloss)
  const hammeredGold = buildPbrSet(size, size, 2, 2, (u, v, out) => {
    const dimple = fbmTiled(seed, hGold, u, v, 10);
    const beat = tiledNoise2D(seed, hGold ^ 0x4e21, u, v, 18);
    const macro = fbmTiled(seed, hGold ^ 0x3b15, u, v, 3);
    const fine = tiledNoise2D(seed, hGold ^ 0x71c3, u, v, 36);
    const hollow = dimple < 0.40 ? (0.40 - dimple) / 0.40 : 0;
    const tarnish = macro < 0.44 ? (0.44 - macro) / 0.44 : 0;
    const glint = dimple > 0.64 ? (dimple - 0.64) / 0.36 : 0;
    // Subtle beaten gold-leaf square overlap seams (authentic hammered sheet metal)
    const leafU = (u * 4) % 1;
    const leafV = (v * 4) % 1;
    const seam = Math.min(Math.min(leafU, 1 - leafU), Math.min(leafV, 1 - leafV)) < 0.024 ? 1.0 : 0.0;

    // Aged antique gold leaf (warm pale gold, desaturated from neon yellow, oxidized bronze patina in hollows)
    out[0] = 204 - hollow * 56 - tarnish * 34 - seam * 28 + glint * 24 + (beat - 0.5) * 18;
    out[1] = 176 - hollow * 52 - tarnish * 34 - seam * 26 + glint * 22 + (beat - 0.5) * 16;
    out[2] = 104 - hollow * 32 - tarnish * 20 - seam * 18 + glint * 18 + (fine - 0.5) * 12;
    return {
      roughness: 0.34 + hollow * 0.24 + tarnish * 0.16 + seam * 0.14 + (1 - glint) * 0.08,
      height: 0.46 + dimple * 0.36 + (beat - 0.5) * 0.24 - hollow * 0.22 - seam * 0.16,
    };
  });

  // 4. Worn painted Egyptian pillar collars: clear carnelian red, lapis blue, and turquoise-malachite green bands with antique gold fillets (S06)
  const paintedPillar = buildPbrSet(size, size, 3, 1, (u, v, out) => {
    const flake = fbmTiled(seed, hPillar, u, v, 12);
    const micro = tiledNoise2D(seed, hPillar ^ 0x5529, u, v, 36);

    let r = 52;
    let g = 112;
    let b = 196;
    let rough = 0.78;
    let height = 0.55;

    if (v < 0.08 || v > 0.92 || (v > 0.24 && v < 0.28) || (v > 0.72 && v < 0.76)) {
      // Aged gold beading fillets separating the painted registers
      const bead = 0.5 + 0.5 * Math.cos(u * Math.PI * 28);
      r = 204 + bead * 22;
      g = 174 + bead * 18;
      b = 94 + bead * 14;
      rough = 0.38;
      height = 0.76 + bead * 0.08;
    } else if ((v >= 0.08 && v <= 0.24) || (v >= 0.76 && v <= 0.92)) {
      // Luminous lapis-cobalt blue band with antique gold stars (reads clearly blue under firelight, NOT black)
      const su = (u * 10) % 1;
      const sv = ((v < 0.5 ? v - 0.08 : v - 0.76) / 0.16) % 1;
      const dx = Math.abs(su - 0.5);
      const dy = Math.abs(sv - 0.5);
      const star = Math.min(dx + dy * 1.7, dy + dx * 1.7);
      if (star < 0.17) {
        r = 224;
        g = 190;
        b = 102;
        rough = 0.38;
        height = 0.74;
      } else {
        r = 54;
        g = 114;
        b = 204;
        rough = 0.76;
        height = 0.52;
      }
    } else if ((v >= 0.28 && v < 0.36) || (v > 0.64 && v <= 0.72)) {
      // Distinct worn carnelian-red horizontal border register (matching S06's clear red bands)
      r = 206;
      g = 72;
      b = 48;
      rough = 0.78;
      height = 0.58;
    } else {
      // Bold central Egyptian lotus-petal register in alternating carnelian red, turquoise-green, and lapis blue
      const cu = (u * 12) % 1;
      const cv = (v - 0.36) / 0.28;
      const arch = Math.abs(cu - 0.5) * 1.10 + Math.abs(cv - 0.5) * 0.80;
      if (Math.abs(arch - 0.44) < 0.048 || Math.abs(cu - 0.5) < 0.036) {
        // Aged gold dividing rib
        r = 208;
        g = 178;
        b = 98;
        rough = 0.40;
        height = 0.72;
      } else if (arch < 0.28) {
        // Worn carnelian red petal core
        r = 204;
        g = 70;
        b = 46;
        rough = 0.78;
        height = 0.58;
      } else if (cu < 0.5) {
        // Worn turquoise-malachite green field
        r = 56;
        g = 162;
        b = 136;
        rough = 0.78;
        height = 0.54;
      } else {
        // Worn lapis blue field
        r = 52;
        g = 116;
        b = 202;
        rough = 0.78;
        height = 0.54;
      }
    }

    // Subtle aged pigment wear/dust revealing warm buff limestone underneath
    if (flake < 0.16) {
      r = 168 + micro * 18;
      g = 148 + micro * 16;
      b = 116 + micro * 12;
      rough = 0.90;
      height = 0.36;
    }

    out[0] = r + (micro - 0.5) * 14;
    out[1] = g + (micro - 0.5) * 12;
    out[2] = b + (micro - 0.5) * 12;
    return { roughness: rough, height };
  });

  // 5. Aged bronze-gold crescent blades with gold half-sun boss, engraved rays with dark patina in hollows, broad bevel & nicks (S06)
  const bladeBronze = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hBronze, u, v, 8);
    const micro = tiledNoise2D(seed, hBronze ^ 0x8a41, u, v, 32);

    // Flip-disabled (flipY=false below) so top spine is v=0, bottom curved cutting arc is v=1 in both browser & Node
    const dx = (u - 0.5) * 2.0;
    const dy = v;
    const rad = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx); // 0 (right) .. PI (left)

    // Spine bar / collar / lug UV region (mapped to top-left corner u < 0.14, v < 0.12)
    if (u < 0.14 && v < 0.12) {
      const wear = 0.82 + grain * 0.24;
      out[0] = 92 * wear;
      out[1] = 74 * wear;
      out[2] = 44 * wear;
      return { roughness: 0.48 + micro * 0.12, height: 0.50 + grain * 0.10 };
    }

    // Half-sun gold boss at top centre (rad < 0.24, dy >= 0) — warm antique hammered gold dome, NO white, NO black
    const isSunHub = rad < 0.24 && dy >= 0;
    if (isSunHub) {
      const bevel = Math.min(1, rad / 0.24);
      const collarRing = rad > 0.215 ? 1.0 : 0.0;
      const dome = 1.0 - bevel * 0.20 - collarRing * 0.24;
      out[0] = (212 + (grain - 0.5) * 20) * dome;
      out[1] = (168 + (grain - 0.5) * 16) * dome;
      out[2] = (72 + (micro - 0.5) * 10) * dome;
      return { roughness: 0.36 + grain * 0.10 + collarRing * 0.12, height: collarRing > 0 ? 0.35 : 0.78 - bevel * 0.12 };
    }

    // Broad bevelled cutting edge along the outer curved arc (rad > 0.83) with dark battle nicks on the edge
    const isCuttingEdge = rad > 0.83 && dy > 0.06;
    if (isCuttingEdge) {
      const edgeT = Math.min(1, (rad - 0.83) / 0.17);
      // Fine battle nicks along the very outer cutting rim (sharp small chips, not wide black squares)
      const nickNoise = tiledNoise2D(seed, hBronze ^ 0x5c37, ang / Math.PI, 0.5, 64);
      const isNick = rad > 0.965 && nickNoise > 0.84;
      if (isNick) {
        out[0] = 68;
        out[1] = 56;
        out[2] = 38;
        return { roughness: 0.68, height: 0.18 };
      }
      // Subtle bevel transition groove right at rad ~ 0.83..0.85
      const bevelLine = rad < 0.852 ? 0.78 : 1.0;
      const polish = (0.88 + edgeT * 0.16 + (micro - 0.5) * 0.08) * bevelLine;
      out[0] = 172 * polish;
      out[1] = 148 * polish;
      out[2] = 104 * polish;
      return { roughness: 0.34 - edgeT * 0.06 + micro * 0.08, height: 0.56 - edgeT * 0.10 };
    }

    // Aged bronze-gold body with 15 engraved rays cut INTO the bronze (dark patina in the recessed V-grooves, warm aged bronze-gold on the ribs)
    const rayCount = 15;
    const rayPhase = ((ang / Math.PI) * rayCount) % 1.0;
    const distToGroove = Math.min(rayPhase, 1.0 - rayPhase); // 0 at groove center, 0.5 at mid-rib
    // Rays taper cleanly toward the bevel and end before the cutting edge
    const inRayBand = rad >= 0.24 && rad <= 0.81 && dy > 0.05;
    const grooveHalfW = 0.11 + (rad - 0.24) * 0.04;
    const grooveDepth = inRayBand && distToGroove < grooveHalfW ? 1.0 - distToGroove / grooveHalfW : 0.0;
    // Slight warm highlight right beside each cut groove (hand-chased bronze bevel)
    const grooveRim = inRayBand && distToGroove >= grooveHalfW && distToGroove < grooveHalfW + 0.07 ? 1.0 : 0.0;

    // Dark patina gathers in the recessed grooves and near the outer hollow
    const patinaVar = 0.86 + grain * 0.22;
    const hollowDark = 1.0 - grooveDepth * 0.56 - Math.max(0, rad - 0.58) * 0.18;
    const rimBoost = 1.0 + grooveRim * 0.14;
    const k = patinaVar * hollowDark * rimBoost;

    out[0] = 158 * k;
    out[1] = 124 * k;
    out[2] = 66 * k;
    return {
      roughness: 0.42 + grooveDepth * 0.30 - grooveRim * 0.06 + micro * 0.08,
      height: 0.58 - grooveDepth * 0.44 + grooveRim * 0.08 + grain * 0.06,
    };
  });
  bladeBronze.map.flipY = false;
  bladeBronze.roughnessMap.flipY = false;
  bladeBronze.bumpMap.flipY = false;
  bladeBronze.map.needsUpdate = true;
  bladeBronze.roughnessMap.needsUpdate = true;
  bladeBronze.bumpMap.needsUpdate = true;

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
