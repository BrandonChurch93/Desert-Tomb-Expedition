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

    // Fine subtle mortar joints with natural sandstone grain (NO thick dark drawn lines! Matching S06 tan-grey sandstone)
    const jointW = 0.010 + (grain - 0.5) * 0.004;
    const bevelW = 0.026 + (grain - 0.5) * 0.008;
    const distH = Math.min(fy, 1 - fy) * (rowH * 5.0);
    const distV = (Math.min(fx, 1 - fx) / cols) * 2.3;
    const edgeDist = Math.min(distH, distV);
    const jointMask = edgeDist < jointW ? 1.0 - edgeDist / jointW : 0.0;
    const bevelRamp = edgeDist < jointW ? 0.0 : edgeDist < bevelW ? (edgeDist - jointW) / (bevelW - jointW) : 1.0;

    // Subtle per-block face relief so adjacent blocks sit gently proud/recessed relative to each other
    const blockRelief = 0.78 + toUnit(hashInts(seed, hWall ^ 0x71e3, col, row)) * 0.16;

    // Soft natural sandstone pitting & dusty weathering
    const pit = micro < 0.18 && grain < 0.48 ? (0.18 - micro) * 1.8 : 0.0;
    const streak = tiledNoise2D(seed, hWall ^ 0x991b, u * 2, v * 0.5, 6);
    const grime = streak > 0.58 ? (streak - 0.58) * 0.34 : 0;

    // Tan-grey sandstone blocks with fine soft mortar seams (desaturated from orange toward S06's C ~ 20)
    const shade =
      (0.95 + blockTint * 0.65 + (macro - 0.5) * 0.18 + (grain - 0.5) * 0.14 - grime - pit * 0.22) *
      (0.76 + 0.24 * Math.pow(bevelRamp, 0.70)) *
      (1.0 - jointMask * 0.30);
    out[0] = (146 + warmShift * 12) * shade;
    out[1] = (140 + warmShift * 8) * shade;
    out[2] = (130 - warmShift * 6) * shade;
    return {
      roughness: 0.88 + (1 - grain) * 0.08 + jointMask * 0.06,
      height: Math.max(0.12, (blockRelief * (0.55 + 0.45 * bevelRamp) + (grain - 0.5) * 0.14 + (micro - 0.5) * 0.07 - pit * 0.22) * (1.0 - jointMask * 0.52)),
    };
  });

  // 2. Worn sandstone bridge slabs with chipped edges, clustered pits, mineral stains, and broad organic gouges (NO drawn X-scratches!)
  const bridgeDeck = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hDeck, u, v, 8);
    const mottling = fbmTiled(seed, hDeck ^ 0x2c91, u, v, 3);
    const stainNoise = fbmTiled(seed, hDeck ^ 0x6f19, u, v, 4);
    const grit = tiledNoise2D(seed, hDeck ^ 0x4b21, u, v, 36);
    const micro = tiledNoise2D(seed, hDeck ^ 0x91e7, u, v, 48);

    // Chipped worn outer slab edges (matching S06 worn stone joints)
    const chipNoise = (grain - 0.5) * 0.028 + (mottling - 0.5) * 0.018;
    const edgeDist = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v)) + chipNoise;
    const isEdge = edgeDist < 0.024;

    // Broad organic stone gouges/spalls & clustered sand pits (NO straight geometric X-lines!)
    const spallField = fbmTiled(seed, hDeck ^ 0x3b71, u * 1.4, v * 1.1, 6);
    const gouge = spallField < 0.27 && grain < 0.46 ? (0.27 - spallField) * 2.8 : 0.0;
    const pit = grit < 0.16 && mottling < 0.56 ? (0.16 - grit) * 3.4 : 0.0;
    const finePit = micro < 0.12 ? (0.12 - micro) * 2.5 : 0.0;
    // Irregular dusty mineral/soot stains across the worn sandstone
    const stain = stainNoise > 0.62 ? (stainNoise - 0.62) * 0.65 : 0.0;

    if (isEdge) {
      out[0] = 98 + grain * 20;
      out[1] = 92 + grain * 18;
      out[2] = 84 + grain * 16;
      return { roughness: 0.96, height: 0.14 + grit * 0.08 };
    }

    const base =
      0.92 +
      (mottling - 0.5) * 0.20 +
      (grain - 0.5) * 0.16 -
      gouge * 0.34 -
      pit * 0.36 -
      finePit * 0.20 -
      stain * 0.26;
    // Cooler tan-grey dusty sandstone so deck chroma sits near S06 (C ~ 16, not orange!)
    out[0] = 178 * base + grit * 8;
    out[1] = 170 * base + grit * 8;
    out[2] = 158 * base + grit * 7;
    return {
      roughness: 0.87 + grit * 0.09 + gouge * 0.08 + stain * 0.06,
      height: 0.72 + grain * 0.16 - gouge * 0.42 - pit * 0.36 - finePit * 0.18,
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

    // Aged antique gold leaf (muted warm ochre-gold with dark bronze patina in dimples & tarnish patches)
    out[0] = 186 - hollow * 58 - tarnish * 42 - seam * 30 + glint * 24 + (beat - 0.5) * 18;
    out[1] = 156 - hollow * 52 - tarnish * 38 - seam * 26 + glint * 20 + (beat - 0.5) * 16;
    out[2] = 94 - hollow * 32 - tarnish * 22 - seam * 18 + glint * 16 + (fine - 0.5) * 12;
    return {
      roughness: 0.36 + hollow * 0.26 + tarnish * 0.18 + seam * 0.14 + (1 - glint) * 0.08,
      height: 0.46 + dimple * 0.36 + (beat - 0.5) * 0.24 - hollow * 0.22 - seam * 0.16,
    };
  });

  // 4. Worn faded Egyptian painted pillar collars: muted ochre-red, dusty lapis blue, aged verdigris green with flaky wear (S06)
  const paintedPillar = buildPbrSet(size, size, 3, 1, (u, v, out) => {
    const flake = fbmTiled(seed, hPillar, u, v, 10);
    const dust = fbmTiled(seed, hPillar ^ 0x31ab, u, v, 4);
    const micro = tiledNoise2D(seed, hPillar ^ 0x5529, u, v, 36);

    let r = 64;
    let g = 92;
    let b = 138;
    let rough = 0.84;
    let height = 0.55;

    if (v < 0.08 || v > 0.92 || (v > 0.24 && v < 0.28) || (v > 0.72 && v < 0.76)) {
      // Aged dull gold beading fillets
      const bead = 0.5 + 0.5 * Math.cos(u * Math.PI * 28);
      r = 176 + bead * 18;
      g = 148 + bead * 14;
      b = 88 + bead * 10;
      rough = 0.44;
      height = 0.74 + bead * 0.08;
    } else if ((v >= 0.08 && v <= 0.24) || (v >= 0.76 && v <= 0.92)) {
      // Dusty muted lapis-slate blue band with faded antique gold stars
      const su = (u * 10) % 1;
      const sv = ((v < 0.5 ? v - 0.08 : v - 0.76) / 0.16) % 1;
      const dx = Math.abs(su - 0.5);
      const dy = Math.abs(sv - 0.5);
      const star = Math.min(dx + dy * 1.7, dy + dx * 1.7);
      if (star < 0.17) {
        r = 188;
        g = 158;
        b = 92;
        rough = 0.44;
        height = 0.72;
      } else {
        r = 66;
        g = 94;
        b = 142;
        rough = 0.84;
        height = 0.52;
      }
    } else if ((v >= 0.28 && v < 0.36) || (v > 0.64 && v <= 0.72)) {
      // Weathered muted terracotta-ochre red border
      r = 158;
      g = 72;
      b = 56;
      rough = 0.84;
      height = 0.58;
    } else {
      // Worn Egyptian lotus-petal register in muted terracotta, aged verdigris, and dusty slate-blue
      const cu = (u * 12) % 1;
      const cv = (v - 0.36) / 0.28;
      const arch = Math.abs(cu - 0.5) * 1.10 + Math.abs(cv - 0.5) * 0.80;
      if (Math.abs(arch - 0.44) < 0.048 || Math.abs(cu - 0.5) < 0.036) {
        r = 176;
        g = 150;
        b = 92;
        rough = 0.46;
        height = 0.70;
      } else if (arch < 0.28) {
        r = 156;
        g = 72;
        b = 54;
        rough = 0.84;
        height = 0.58;
      } else if (cu < 0.5) {
        r = 68;
        g = 126;
        b = 108;
        rough = 0.84;
        height = 0.54;
      } else {
        r = 64;
        g = 96;
        b = 144;
        rough = 0.84;
        height = 0.54;
      }
    }

    // Generous 3000-year paint flaking & sandstone dust wash (matches S06's worn matte pillars)
    if (flake < 0.26) {
      const wearBlend = (0.26 - flake) / 0.26;
      r = r * (1 - wearBlend) + (152 + micro * 16) * wearBlend;
      g = g * (1 - wearBlend) + (142 + micro * 14) * wearBlend;
      b = b * (1 - wearBlend) + (122 + micro * 12) * wearBlend;
      rough = 0.90;
      height = 0.38;
    }
    const dustWash = dust > 0.54 ? (dust - 0.54) * 0.38 : 0;
    out[0] = r * (1 - dustWash) + 146 * dustWash + (micro - 0.5) * 14;
    out[1] = g * (1 - dustWash) + 138 * dustWash + (micro - 0.5) * 12;
    out[2] = b * (1 - dustWash) + 124 * dustWash + (micro - 0.5) * 12;
    return { roughness: rough, height };
  });

  // 5. Dark worn bronze pendulum blades: dark patinated bronze body, gleaming bevelled cutting edge, burnished gold half-disc & fine gold rays (S06)
  const bladeBronze = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const grain = fbmTiled(seed, hBronze, u, v, 8);
    const micro = tiledNoise2D(seed, hBronze ^ 0x8a41, u, v, 32);

    const dx = (u - 0.5) * 2.0;
    const dy = v;
    const rad = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);

    // Heavy round bar / collars / shackle rings UV region (u < 0.14, v < 0.12): dark oiled forged bronze-iron
    if (u < 0.14 && v < 0.12) {
      const wear = 0.80 + grain * 0.24;
      out[0] = 64 * wear;
      out[1] = 52 * wear;
      out[2] = 36 * wear;
      return { roughness: 0.44 + micro * 0.12, height: 0.50 + grain * 0.10 };
    }

    // Burnished antique-gold half-disc hub at top centre (rad < 0.23, dy >= 0)
    const isSunHub = rad < 0.23 && dy >= 0;
    if (isSunHub) {
      const bevel = Math.min(1, rad / 0.23);
      const collarRing = rad > 0.208 ? 1.0 : 0.0;
      const dome = 1.0 - bevel * 0.18 - collarRing * 0.28;
      out[0] = (212 + (grain - 0.5) * 20) * dome;
      out[1] = (170 + (grain - 0.5) * 16) * dome;
      out[2] = (74 + (micro - 0.5) * 10) * dome;
      return { roughness: 0.30 + grain * 0.10 + collarRing * 0.14, height: collarRing > 0 ? 0.35 : 0.78 - bevel * 0.12 };
    }

    // Broad gleaming honed bevelled cutting edge along the outer curved arc (rad > 0.79)
    const isCuttingEdge = rad > 0.79 && dy > 0.04;
    if (isCuttingEdge) {
      const edgeT = Math.min(1, (rad - 0.79) / 0.21);
      const nickNoise = tiledNoise2D(seed, hBronze ^ 0x5c37, ang / Math.PI, 0.5, 64);
      const isNick = rad > 0.965 && nickNoise > 0.85;
      if (isNick) {
        out[0] = 44;
        out[1] = 36;
        out[2] = 26;
        return { roughness: 0.68, height: 0.18 };
      }
      // Crisp bevel shoulder crease right at rad ~ 0.79..0.815
      const bevelLine = rad < 0.815 ? 0.68 : 1.0;
      const polish = (0.86 + edgeT * 0.24 + (micro - 0.5) * 0.08) * bevelLine;
      out[0] = 178 * polish;
      out[1] = 160 * polish;
      out[2] = 122 * polish;
      return { roughness: 0.24 - edgeT * 0.06 + micro * 0.06, height: 0.58 - edgeT * 0.12 };
    }

    // Dark worn patinated bronze body with 15 fine gleaming gold inlaid rays radiating from the half-disc (matching S06)
    const rayCount = 15;
    const rayPhase = ((ang / Math.PI) * rayCount) % 1.0;
    const distToRay = Math.min(rayPhase, 1.0 - rayPhase);
    const inRayBand = rad >= 0.23 && rad <= 0.77 && dy > 0.04;
    // Fine tapered golden ray inlaid into dark bronze
    const rayHalfW = Math.max(0.025, 0.075 * (1.0 - (rad - 0.23) * 0.65));
    const rayMask = inRayBand && distToRay < rayHalfW ? 1.0 - distToRay / rayHalfW : 0.0;

    const patinaVar = 0.80 + grain * 0.26;
    const edgeDark = 1.0 - Math.max(0, rad - 0.45) * 0.28;
    const k = patinaVar * edgeDark;

    // Dark weathered bronze base blended cleanly with fine antique gold rays
    const baseR = 76 * k;
    const baseG = 62 * k;
    const baseB = 42 * k;
    const goldR = 198 * (0.88 + grain * 0.18);
    const goldG = 160 * (0.88 + grain * 0.16);
    const goldB = 76 * (0.88 + grain * 0.12);

    out[0] = baseR * (1 - rayMask) + goldR * rayMask;
    out[1] = baseG * (1 - rayMask) + goldG * rayMask;
    out[2] = baseB * (1 - rayMask) + goldB * rayMask;
    return {
      roughness: (0.48 + micro * 0.10) * (1 - rayMask) + 0.28 * rayMask,
      height: 0.52 + grain * 0.08 + rayMask * 0.22,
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

      // 5 asymmetric sagging catenary silk strands draped across the corner (irregularly broken by noise)
      let strands = 0;
      for (let sIdx = 0; sIdx < 5; sIdx++) {
        const y0 = 0.12 + sIdx * 0.15;
        const sag = 0.08 + (sIdx % 3) * 0.05;
        const warp = (fbmTiled(seed, hWeb ^ (sIdx * 0x1937 + 17), u * 1.4, v * 1.4, 4) - 0.5) * 0.06;
        const curveV = y0 + sag * Math.sin(u * Math.PI) + u * (0.28 - sIdx * 0.04) + warp;
        const dist = Math.abs(v - curveV);
        const broken = fbmTiled(seed, hWeb ^ (sIdx * 0x2b11 + 5), u * 2.5, 0.3, 6);
        if (broken > 0.34) {
          strands = Math.max(strands, Math.exp(-(dist * dist) / (0.00018 + sIdx * 0.00004)) * 0.85);
        }
      }
      // 3 fine diagonal frayed hanging filaments
      for (let fIdx = 0; fIdx < 3; fIdx++) {
        const diag = Math.abs((u - 0.12 - fIdx * 0.14) * 0.72 - (v - 0.10) * 0.68 + (tear - 0.5) * 0.09);
        strands = Math.max(strands, Math.exp(-(diag * diag) / 0.00014) * 0.65);
      }

      const alpha = clamp01((veil * 0.55 + strands * 0.68) * edgeFade);
      const idx = (y * webSize + x) * 4;
      webRgba[idx] = 224;
      webRgba[idx + 1] = 216;
      webRgba[idx + 2] = 204;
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
        s.bumpMap.dispose();
      }
      cobwebWisp.dispose();
    },
  };
}
