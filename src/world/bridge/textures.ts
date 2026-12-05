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

  // 1. Natural weathered desert sandstone (layered sedimentary grain, broad mottling, subtle pitting & dust streaks — ZERO fake brick grid!)
  // The large uneven stone courses & dry-laid joints come purely from 3D block geometry (matching S06).
  const chasmWall = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const strata = fbmTiled(seed, hWall ^ 0x4121, u * 0.5, v * 2.5, 4);
    const grain = fbmTiled(seed, hWall, u, v, 8);
    const macro = fbmTiled(seed, hWall ^ 0x1b37, u, v, 3);
    const micro = tiledNoise2D(seed, hWall ^ 0x3a19, u, v, 32);

    // Natural sandstone pitting, fine quartz grit & subtle vertical weathering dust streaks
    const pit = micro < 0.16 && grain < 0.46 ? (0.16 - micro) * 2.2 : 0.0;
    const streak = tiledNoise2D(seed, hWall ^ 0x991b, u * 2.2, v * 0.45, 5);
    const grime = streak > 0.56 ? (streak - 0.56) * 0.36 : 0;

    // Warm dusty sandy-buff desert sandstone (neutral enough so firelight warms it to S06 gold without oversaturating orange)
    const shade =
      0.96 +
      (macro - 0.5) * 0.24 +
      (strata - 0.5) * 0.16 +
      (grain - 0.5) * 0.14 -
      grime -
      pit * 0.26;
    out[0] = 172 * shade + (micro - 0.5) * 10;
    out[1] = 158 * shade + (micro - 0.5) * 9;
    out[2] = 138 * shade + (micro - 0.5) * 8;
    return {
      roughness: 0.88 + (1 - grain) * 0.09 + pit * 0.06,
      height: Math.max(0.10, 0.56 + (strata - 0.5) * 0.24 + (grain - 0.5) * 0.20 + (micro - 0.5) * 0.10 - pit * 0.32),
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

    // Worn diagonal pendulum-blade gouge scratches + clustered sand pits & spalls (matching S06 worn scratched slabs)
    const spallField = fbmTiled(seed, hDeck ^ 0x3b71, u * 1.4, v * 1.1, 6);
    const gouge = spallField < 0.27 && grain < 0.46 ? (0.27 - spallField) * 2.8 : 0.0;
    const pit = grit < 0.18 && mottling < 0.58 ? (0.18 - grit) * 3.4 : 0.0;
    const finePit = micro < 0.14 ? (0.14 - micro) * 2.5 : 0.0;
    // Irregular dusty mineral/soot stains across the worn sandstone
    const stain = stainNoise > 0.60 ? (stainNoise - 0.60) * 0.68 : 0.0;
    // Asymmetric transverse/curved pendulum blade-scrape arcs across the slab (NO symmetric X!)
    let scratch = 0.0;
    const wShift = (grain - 0.5) * 0.032;
    const arc1 = Math.abs((v - 0.30) + Math.pow(u - 0.48, 2) * 0.38 + wShift);
    if (arc1 < 0.010 && u > 0.18 && u < 0.74) scratch = Math.max(scratch, (1 - arc1 / 0.010) * 0.82);
    const arc2 = Math.abs((v - 0.66) + Math.pow(u - 0.56, 2) * 0.32 - wShift);
    if (arc2 < 0.008 && u > 0.28 && u < 0.82) scratch = Math.max(scratch, (1 - arc2 / 0.008) * 0.68);
    const arc3 = Math.abs((v - 0.46) - (u - 0.40) * 0.14 + wShift * 0.7);
    if (arc3 < 0.007 && u > 0.14 && u < 0.58) scratch = Math.max(scratch, (1 - arc3 / 0.007) * 0.58);

    if (isEdge) {
      out[0] = 86 + grain * 18;
      out[1] = 74 + grain * 16;
      out[2] = 60 + grain * 14;
      return { roughness: 0.97, height: 0.10 + grit * 0.08 };
    }

    const base =
      0.92 +
      (mottling - 0.5) * 0.24 +
      (grain - 0.5) * 0.18 -
      gouge * 0.40 -
      pit * 0.42 -
      finePit * 0.24 -
      stain * 0.32 -
      scratch * 0.46;
    // Warm dusty weathered desert sandstone slabs with dark worn gouges & blade scratches
    out[0] = 178 * base + grit * 8;
    out[1] = 158 * base + grit * 7;
    out[2] = 132 * base + grit * 6;
    return {
      roughness: 0.86 + grit * 0.09 + gouge * 0.08 + stain * 0.06 + scratch * 0.08,
      height: 0.72 + grain * 0.16 - gouge * 0.46 - pit * 0.38 - finePit * 0.18 - scratch * 0.48,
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

    // True hammered gold leaf: rich luminous beaten gold facets, dark bronze-tarnish dimples & leaf-square seams (NOT flat orange wood)
    out[0] = 216 - hollow * 68 - tarnish * 48 - seam * 38 + glint * 34 + (beat - 0.5) * 26;
    out[1] = 178 - hollow * 60 - tarnish * 42 - seam * 32 + glint * 28 + (beat - 0.5) * 22;
    out[2] = 92 - hollow * 34 - tarnish * 24 - seam * 20 + glint * 22 + (fine - 0.5) * 14;
    return {
      roughness: 0.24 + hollow * 0.30 + tarnish * 0.20 + seam * 0.18 + (1 - glint) * 0.08,
      height: 0.44 + dimple * 0.42 + (beat - 0.5) * 0.30 - hollow * 0.26 - seam * 0.20,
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
        r = 76;
        g = 94;
        b = 118;
        rough = 0.86;
        height = 0.52;
      }
    } else if ((v >= 0.28 && v < 0.36) || (v > 0.64 && v <= 0.72)) {
      // Weathered muted terracotta-ochre red border (desaturated & aged, S06)
      r = 132;
      g = 80;
      b = 64;
      rough = 0.86;
      height = 0.58;
    } else {
      // Worn Egyptian lotus-petal register in muted terracotta, aged sage-verdigris, and dusty slate-blue
      const cu = (u * 12) % 1;
      const cv = (v - 0.36) / 0.28;
      const arch = Math.abs(cu - 0.5) * 1.10 + Math.abs(cv - 0.5) * 0.80;
      if (Math.abs(arch - 0.44) < 0.048 || Math.abs(cu - 0.5) < 0.036) {
        r = 166;
        g = 142;
        b = 92;
        rough = 0.48;
        height = 0.70;
      } else if (arch < 0.28) {
        r = 132;
        g = 78;
        b = 64;
        rough = 0.86;
        height = 0.58;
      } else if (cu < 0.5) {
        r = 78;
        g = 110;
        b = 98;
        rough = 0.86;
        height = 0.54;
      } else {
        r = 76;
        g = 94;
        b = 118;
        rough = 0.86;
        height = 0.54;
      }
    }

    // Heavy 3000-year paint flaking exposing worn gold/sandstone underneath + soot streaks (S06 aged worn bands)
    if (flake < 0.48) {
      const wearBlend = Math.min(1, (0.48 - flake) / 0.30);
      r = r * (1 - wearBlend) + (152 + micro * 22) * wearBlend;
      g = g * (1 - wearBlend) + (130 + micro * 18) * wearBlend;
      b = b * (1 - wearBlend) + (98 + micro * 14) * wearBlend;
      rough = 0.90;
      height = 0.34;
    }
    const sootStreak = tiledNoise2D(seed, hPillar ^ 0x89f3, u * 3.0, v * 0.6, 5);
    const grimeMul = sootStreak > 0.50 ? 1.0 - (sootStreak - 0.50) * 0.45 : 1.0;
    const dustWash = dust > 0.38 ? (dust - 0.38) * 0.58 : 0;
    out[0] = (r * (1 - dustWash) + 148 * dustWash + (micro - 0.5) * 18) * grimeMul;
    out[1] = (g * (1 - dustWash) + 128 * dustWash + (micro - 0.5) * 16) * grimeMul;
    out[2] = (b * (1 - dustWash) + 102 * dustWash + (micro - 0.5) * 14) * grimeMul;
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

    // Heavy round bar / collars / shackle rings UV region (u < 0.14 && v < 0.12, or pinned at 0.30, 0.36): dull aged hammered bronze (NOT black!)
    if ((u < 0.14 && v < 0.12) || Math.hypot(u - 0.30, v - 0.36) < 0.04) {
      const wear = 0.84 + grain * 0.24;
      out[0] = 144 * wear;
      out[1] = 112 * wear;
      out[2] = 68 * wear;
      return { roughness: 0.58 + micro * 0.10, height: 0.52 + grain * 0.10 };
    }

    // Burnished antique-gold half-disc hub at top centre (rad < 0.23, dy >= 0)
    const isSunHub = rad < 0.23 && dy >= 0;
    if (isSunHub) {
      const bevel = Math.min(1, rad / 0.23);
      const collarRing = rad > 0.208 ? 1.0 : 0.0;
      const dome = 1.0 - bevel * 0.18 - collarRing * 0.32;
      out[0] = (198 + (grain - 0.5) * 18) * dome;
      out[1] = (154 + (grain - 0.5) * 14) * dome;
      out[2] = (64 + (micro - 0.5) * 10) * dome;
      return { roughness: 0.32 + grain * 0.10 + collarRing * 0.14, height: collarRing > 0 ? 0.32 : 0.78 - bevel * 0.12 };
    }

    // Narrow bright ground steel-bronze cutting edge ONLY along the very outer rim (rad > 0.972, NOT thick cream!)
    const isCuttingEdge = rad > 0.972 && dy > 0.04;
    if (isCuttingEdge) {
      const edgeT = Math.min(1, (rad - 0.972) / 0.028);
      const bevelLine = rad < 0.979 ? 0.62 : 1.0;
      const polish = (0.90 + edgeT * 0.16 + (micro - 0.5) * 0.06) * bevelLine;
      out[0] = 186 * polish;
      out[1] = 174 * polish;
      out[2] = 152 * polish;
      return { roughness: 0.14 - edgeT * 0.04 + micro * 0.04, height: 0.66 - edgeT * 0.14 };
    }

    // Heavy aged hammered bronze body with dark patina in the hollows & burnished bronze highlights along the 3D relief rays (S06)
    const rayCount = 15;
    const rayPhase = ((ang / Math.PI) * rayCount) % 1.0;
    const distToRay = Math.min(rayPhase, 1.0 - rayPhase);
    const inRayBand = rad >= 0.22 && rad <= 0.945 && dy > 0.03;
    const rayHalfW = Math.max(0.030, 0.064 * (1.0 - (rad - 0.22) * 0.45));
    const grooveW = rayHalfW * 2.35;
    const rayMask = inRayBand && distToRay < rayHalfW ? 1.0 - distToRay / rayHalfW : 0.0;
    const grooveMask = inRayBand && distToRay >= rayHalfW && distToRay < grooveW ? 1.0 - (distToRay - rayHalfW) / (grooveW - rayHalfW) : 0.0;

    // Hammer dents & ancient wear scuffs on the bronze face
    const dent = micro < 0.18 && grain < 0.48 ? (0.18 - micro) * 2.2 : 0.0;
    const patinaVar = 0.78 + grain * 0.30 - dent * 0.26;
    const verdigris = grain < 0.30 ? (0.30 - grain) * 0.35 : 0.0;
    const edgeDark = 1.0 - Math.max(0, rad - 0.38) * 0.30;
    const k = patinaVar * edgeDark * (1.0 - grooveMask * 0.56);

    // Aged dark patinated bronze with dark hollows + warm burnished bronze along relief rays (NOT flat drawn yellow lines!)
    const baseR = (88 - verdigris * 14) * k;
    const baseG = (68 + verdigris * 7) * k;
    const baseB = (42 + verdigris * 5) * k;
    const goldR = 196 * (0.88 + grain * 0.14);
    const goldG = 152 * (0.88 + grain * 0.14);
    const goldB = 72 * (0.88 + micro * 0.12);
    const rayMix = Math.pow(rayMask, 0.85) * 0.68;
    out[0] = baseR * (1 - rayMix) + goldR * rayMix;
    out[1] = baseG * (1 - rayMix) + goldG * rayMix;
    out[2] = baseB * (1 - rayMix) + goldB * rayMix;
    return {
      roughness: (0.36 + micro * 0.14 + verdigris * 0.14 + dent * 0.16) * (1 - rayMix) + 0.18 * rayMix,
      height: 0.52 + grain * 0.14 + rayMix * 0.28 - grooveMask * 0.24 - dent * 0.24,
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

      // Ultra-fine gossamer catenary silk strands (hairline gossamer, zero thick white strokes)
      let strands = 0;
      for (let sIdx = 0; sIdx < 6; sIdx++) {
        const y0 = 0.10 + sIdx * 0.13;
        const sag = 0.06 + (sIdx % 3) * 0.04;
        const warp = (fbmTiled(seed, hWeb ^ (sIdx * 0x1937 + 17), u * 1.1, v * 1.1, 3) - 0.5) * 0.018;
        const curveV = y0 + sag * Math.sin(u * Math.PI) + u * (0.22 - sIdx * 0.03) + warp;
        const dist = Math.abs(v - curveV);
        const broken = fbmTiled(seed, hWeb ^ (sIdx * 0x2b11 + 5), u * 2.2, 0.3, 5);
        if (broken > 0.42) {
          strands = Math.max(strands, Math.exp(-(dist * dist) / 0.000009) * 0.48);
        }
      }
      // Ultra-fine diagonal frayed hanging filaments
      for (let fIdx = 0; fIdx < 4; fIdx++) {
        const diag = Math.abs((u - 0.10 - fIdx * 0.12) * 0.72 - (v - 0.10) * 0.68 + (tear - 0.5) * 0.03);
        strands = Math.max(strands, Math.exp(-(diag * diag) / 0.000008) * 0.36);
      }

      const alpha = clamp01((veil * 0.24 + strands * 0.36) * edgeFade);
      const idx = (y * webSize + x) * 4;
      webRgba[idx] = 204;
      webRgba[idx + 1] = 194;
      webRgba[idx + 2] = 178;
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
