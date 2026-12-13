// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 1 (The dig camp).
// Uses hashInts/hashString/toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Produces THREE.CanvasTexture in browser environments and THREE.DataTexture with identical RGBA bytes
// in headless Node/Vitest so visual output and tests are 100% deterministic.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import {
  CAMP_CLOSED_CRATES,
  CAMP_MAP_TABLE,
  CAMP_METAL_CANS,
  CAMP_OPEN_CRATE,
  CAMP_TENT,
  CAMP_TIER_CONFIG,
  type CampTier,
} from './spec';

export interface CampPbrTextureSet {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly bumpMap: THREE.Texture;
  readonly normalMap?: THREE.Texture;
  readonly byteSize: number;
}

export interface CampTextureAtlas {
  readonly sandGround: CampPbrTextureSet;
  readonly groundShadowMap: THREE.Texture;
  readonly cliffSandstone: CampPbrTextureSet;
  readonly tentCanvas: CampPbrTextureSet;
  readonly weatheredWood: CampPbrTextureSet;
  readonly strawBed: CampPbrTextureSet;
  readonly parchmentMap: CampPbrTextureSet;
  readonly totalBytes: number;
  readonly dispose: () => void;
}

export const CAMP_SHADOW_BOUNDS = {
  minX: 11.0,
  maxX: 29.0,
  minZ: 45.0,
  maxZ: 61.0,
} as const;

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

/** Smooth 2D tiled value noise on [0, period) using stateless integer hashing. */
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

/** Anisotropic 2D tiled value noise with independent integer U/V periods (100% seamless on [0,1]^2). */
function tiledNoiseAniso(
  seed: number,
  streamHash: number,
  u: number,
  v: number,
  periodU: number,
  periodV: number,
): number {
  const x = u * periodU;
  const y = v * periodV;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const ix0 = ((x0 % periodU) + periodU) % periodU;
  const iy0 = ((y0 % periodV) + periodV) % periodV;
  const ix1 = (ix0 + 1) % periodU;
  const iy1 = (iy0 + 1) % periodV;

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

/** Wraps an RGBA pixel buffer in CanvasTexture (browser) or DataTexture (headless Node). */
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
  normalStrength = 0,
): CampPbrTextureSet {
  const count = width * height;
  const albedoData = new Uint8Array(count * 4);
  const roughData = new Uint8Array(count * 4);
  const bumpData = new Uint8Array(count * 4);
  const heightBuf = normalStrength > 0 ? new Float32Array(count) : null;
  const rgb: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const { roughness, height: h } = pixelFn(u, v, rgb);
      const pIdx = y * width + x;
      const idx = pIdx * 4;

      albedoData[idx] = clampByte(rgb[0]);
      albedoData[idx + 1] = clampByte(rgb[1]);
      albedoData[idx + 2] = clampByte(rgb[2]);
      albedoData[idx + 3] = 255;

      const rByte = clampByte(roughness * 255);
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;

      const hByte = clampByte(h * 255);
      bumpData[idx] = hByte;
      bumpData[idx + 1] = hByte;
      bumpData[idx + 2] = hByte;
      bumpData[idx + 3] = 255;

      if (heightBuf) heightBuf[pIdx] = h;
    }
  }

  const map = createTextureFromRgba(albedoData, width, height, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = createTextureFromRgba(roughData, width, height, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = createTextureFromRgba(bumpData, width, height, THREE.NoColorSpace, repeatX, repeatY);

  let normalMap: THREE.Texture | undefined;
  let extraBytes = 0;
  if (heightBuf && normalStrength > 0) {
    const normalData = new Uint8Array(count * 4);
    for (let y = 0; y < height; y++) {
      const ym = (y - 1 + height) % height;
      const yp = (y + 1) % height;
      for (let x = 0; x < width; x++) {
        const xm = (x - 1 + width) % width;
        const xp = (x + 1) % width;
        const dx = (heightBuf[y * width + xp] - heightBuf[y * width + xm]) * normalStrength;
        const dy = (heightBuf[yp * width + x] - heightBuf[ym * width + x]) * normalStrength;
        const nx = -dx;
        const ny = -dy;
        const nz = 1.0;
        const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        const idx = (y * width + x) * 4;
        normalData[idx] = clampByte((nx * inv * 0.5 + 0.5) * 255);
        normalData[idx + 1] = clampByte((ny * inv * 0.5 + 0.5) * 255);
        normalData[idx + 2] = clampByte((nz * inv * 0.5 + 0.5) * 255);
        normalData[idx + 3] = 255;
      }
    }
    normalMap = createTextureFromRgba(normalData, width, height, THREE.NoColorSpace, repeatX, repeatY);
    extraBytes = normalData.byteLength;
  }

  return {
    map,
    roughnessMap,
    bumpMap,
    normalMap,
    byteSize: albedoData.byteLength + roughData.byteLength + bumpData.byteLength + extraBytes,
  };
}

/** Signed distance to a 2D oriented box centred at (cx, cz) with half-extents (hx, hz) rotated by turnYDeg. */
function sdOrientedBox2D(
  px: number,
  pz: number,
  cx: number,
  cz: number,
  hx: number,
  hz: number,
  turnYDeg: number,
): number {
  const rad = (turnYDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const dx = px - cx;
  const dz = pz - cz;
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  const qx = Math.abs(lx) - hx;
  const qz = Math.abs(lz) - hz;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
}

/** Distance from 2D point (px, pz) to segment (ax, az)-(bx, bz). */
function sdSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const lenSq = abx * abx + abz * abz;
  const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / lenSq)) : 0;
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function softShadowFactor(sdf: number, softness: number): number {
  if (sdf <= -softness) return 1;
  if (sdf >= softness) return 0;
  const t = (sdf + softness) / (2 * softness);
  return 1 - t * t * (3 - 2 * t);
}

/**
 * Generates a deterministic projected sunset cast-shadow + contact-AO texture for the camp apron.
 * Projects along S01's low upper-right sunset direction (shadow stretches toward -X, +Z).
 * Works cleanly even when WebGL real-time shadow maps are disabled in blockout mode.
 */
function buildCampGroundShadowMap(size: number): { tex: THREE.Texture; byteSize: number } {
  const rgba = new Uint8Array(size * size * 4);
  const { minX, maxX, minZ, maxZ } = CAMP_SHADOW_BOUNDS;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;

  // Low sunset sun from upper-right (+X, -Z) casts shadows toward lower-left (-X, +Z)
  // tan(16.5 deg) ≈ 0.296 -> shadow length ≈ 2.2 * height (capped for readable S01 silhouettes)
  const shDirX = -0.82;
  const shDirZ = 0.57;

  // Precompute table shadow geometry (top slab + 4 leg contact points)
  const tblRad = (CAMP_MAP_TABLE.turnYDeg * Math.PI) / 180;
  const tblCos = Math.cos(tblRad);
  const tblSin = Math.sin(tblRad);
  const tblCx = CAMP_MAP_TABLE.centre[0];
  const tblCz = CAMP_MAP_TABLE.centre[2];
  const tblTopLen = 2.05; // cast offset for tabletop at h = 0.75m
  const tblTopShCx = tblCx + shDirX * tblTopLen;
  const tblTopShCz = tblCz + shDirZ * tblTopLen;
  const legLocal: Array<[number, number]> = [
    [-0.605, -0.21],
    [-0.605, 0.21],
    [0.605, -0.21],
    [0.605, 0.21],
  ];
  const innerLegLocal: Array<[number, number]> = [
    [-0.265, -0.21],
    [-0.265, 0.21],
    [0.265, -0.21],
    [0.265, 0.21],
  ];
  const legFeet = legLocal.map(([lx, lz]) => [
    tblCx + lx * tblCos + lz * tblSin,
    tblCz - lx * tblSin + lz * tblCos,
  ]);
  const innerLegFeet = innerLegLocal.map(([lx, lz]) => [
    tblCx + lx * tblCos + lz * tblSin,
    tblCz - lx * tblSin + lz * tblCos,
  ]);
  const legTops = legFeet.map(([fx, fz]) => [fx + shDirX * tblTopLen, fz + shDirZ * tblTopLen]);

  // Precompute tent guy-line shadow segments (from ground stake to sun-projected eave grommet)
  const tentRad = (CAMP_TENT.turnYDeg * Math.PI) / 180;
  const tentCos = Math.cos(tentRad);
  const tentSin = Math.sin(tentRad);
  const tentCx = CAMP_TENT.centre[0];
  const tentCz = CAMP_TENT.centre[2];
  const tentHalfW = CAMP_TENT.size[0] * 0.5;
  const tentHalfD = CAMP_TENT.size[2] * 0.5;
  const guyShadowSegs: Array<[number, number, number, number]> = [];
  const guyEaveProj = 0.92 * 2.15; // eave height 0.92m projected along low sunset sun
  for (const xSign of [-1, 1]) {
    for (const gz of [-tentHalfD + 0.12, 0, tentHalfD - 0.12]) {
      const eaveLx = xSign * tentHalfW;
      const stakeLx = xSign * (tentHalfW + 0.88);
      const eaveWx = tentCx + eaveLx * tentCos + gz * tentSin;
      const eaveWz = tentCz - eaveLx * tentSin + gz * tentCos;
      const stakeWx = tentCx + stakeLx * tentCos + gz * tentSin;
      const stakeWz = tentCz - stakeLx * tentSin + gz * tentCos;
      guyShadowSegs.push([
        stakeWx,
        stakeWz,
        eaveWx + shDirX * guyEaveProj,
        eaveWz + shDirZ * guyEaveProj,
      ]);
    }
  }

  for (let py = 0; py < size; py++) {
    // PlaneGeometry rotated -PI/2 around X maps v=1 to minZ (north) and v=0 to maxZ (south)
    const v = py / (size - 1);
    const wz = minZ + v * spanZ;
    for (let px = 0; px < size; px++) {
      const u = px / (size - 1);
      const wx = minX + u * spanX;

      let shadow = 0;

      // 1. Canvas ridge tent: dark interior floor AO + long cast shadow down-left
      const tentD0 = sdOrientedBox2D(
        wx,
        wz,
        CAMP_TENT.centre[0],
        CAMP_TENT.centre[2],
        CAMP_TENT.size[0] * 0.52,
        CAMP_TENT.size[2] * 0.52,
        CAMP_TENT.turnYDeg,
      );
      shadow = Math.max(shadow, softShadowFactor(tentD0, 0.24) * 0.82);
      // Directional tent body cast shadow (4 stepped slices for clean tapered gable shadow)
      for (let s = 1; s <= 4; s++) {
        const dist = s * 0.85;
        const shrink = 1 - s * 0.08;
        const td = sdOrientedBox2D(
          wx,
          wz,
          CAMP_TENT.centre[0] + shDirX * dist,
          CAMP_TENT.centre[2] + shDirZ * dist,
          CAMP_TENT.size[0] * 0.48 * shrink,
          CAMP_TENT.size[2] * 0.46 * shrink,
          CAMP_TENT.turnYDeg,
        );
        shadow = Math.max(shadow, softShadowFactor(td, 0.26 + s * 0.07) * (0.76 - s * 0.06));
      }
      // 1b. Taut tent guy-line cast shadow streaks across the sand + grounded peg contact AO
      for (const [sx, sz, ex, ez] of guyShadowSegs) {
        const ropeShD = sdSegment2D(wx, wz, sx, sz, ex, ez) - 0.014;
        shadow = Math.max(shadow, softShadowFactor(ropeShD, 0.044) * 0.44);
        const pegD = Math.hypot(wx - sx, wz - sz) - 0.048;
        shadow = Math.max(shadow, softShadowFactor(pegD, 0.058) * 0.62);
      }

      // 2. Folding trestle map table: feathered tabletop shadow + soft X-leg shadow lines + grounded foot contact AO
      const tblTopD = sdOrientedBox2D(
        wx,
        wz,
        tblTopShCx,
        tblTopShCz,
        CAMP_MAP_TABLE.size[0] * 0.5,
        CAMP_MAP_TABLE.size[2] * 0.48,
        CAMP_MAP_TABLE.turnYDeg,
      );
      shadow = Math.max(shadow, softShadowFactor(tblTopD, 0.24) * 0.56);
      // Soft under-table ambient grounding pool beneath the frame
      const tblUnderD = sdOrientedBox2D(
        wx,
        wz,
        CAMP_MAP_TABLE.centre[0],
        CAMP_MAP_TABLE.centre[2],
        CAMP_MAP_TABLE.size[0] * 0.48,
        CAMP_MAP_TABLE.size[2] * 0.44,
        CAMP_MAP_TABLE.turnYDeg,
      );
      shadow = Math.max(shadow, softShadowFactor(tblUnderD, 0.28) * 0.24);
      for (let l = 0; l < 4; l++) {
        const [fx, fz] = legFeet[l];
        const [tx, tz] = legTops[l];
        // Grounded foot-to-sand contact pocket + softly feathered surrounding AO
        const footTight = Math.hypot(wx - fx, wz - fz) - 0.055;
        shadow = Math.max(shadow, softShadowFactor(footTight, 0.055) * 0.82);
        const footD = Math.hypot(wx - fx, wz - fz) - 0.115;
        shadow = Math.max(shadow, softShadowFactor(footD, 0.11) * 0.56);
        // Leg cast shadow bar (softened penumbra)
        const legD = sdSegment2D(wx, wz, fx, fz, tx, tz) - 0.04;
        shadow = Math.max(shadow, softShadowFactor(legD, 0.085) * 0.54);
      }
      // Inner X-trestle scissor feet contact AO pockets + soft penumbra around banked sand collars
      for (let l = 0; l < 4; l++) {
        const [fx, fz] = innerLegFeet[l];
        const innerTight = Math.hypot(wx - fx, wz - fz) - 0.058;
        shadow = Math.max(shadow, softShadowFactor(innerTight, 0.058) * 0.78);
        const innerSoft = Math.hypot(wx - fx, wz - fz) - 0.13;
        shadow = Math.max(shadow, softShadowFactor(innerSoft, 0.13) * 0.44);
      }
      // Crossed trestle stretcher bar shadow
      const barD =
        sdSegment2D(
          wx,
          wz,
          (legFeet[0][0] + legFeet[1][0]) * 0.5 + shDirX * 0.7,
          (legFeet[0][1] + legFeet[1][1]) * 0.5 + shDirZ * 0.7,
          (legFeet[2][0] + legFeet[3][0]) * 0.5 + shDirX * 0.7,
          (legFeet[2][1] + legFeet[3][1]) * 0.5 + shDirZ * 0.7,
        ) - 0.04;
      shadow = Math.max(shadow, softShadowFactor(barD, 0.09) * 0.48);

      // 3. Foreground open crate: grounded perimeter contact crease + feathered directional shadow to lower-left
      const openD0 = sdOrientedBox2D(
        wx,
        wz,
        CAMP_OPEN_CRATE.centre[0],
        CAMP_OPEN_CRATE.centre[2],
        CAMP_OPEN_CRATE.size[0] * 0.51,
        CAMP_OPEN_CRATE.size[2] * 0.51,
        CAMP_OPEN_CRATE.turnYDeg,
      );
      shadow = Math.max(shadow, softShadowFactor(openD0, 0.055) * 0.78);
      shadow = Math.max(shadow, softShadowFactor(openD0 - 0.01, 0.14) * 0.54);
      shadow = Math.max(shadow, softShadowFactor(openD0 - 0.05, 0.24) * 0.30);
      for (let s = 1; s <= 2; s++) {
        const dist = s * 0.44;
        const od = sdOrientedBox2D(
          wx,
          wz,
          CAMP_OPEN_CRATE.centre[0] + shDirX * dist,
          CAMP_OPEN_CRATE.centre[2] + shDirZ * dist,
          CAMP_OPEN_CRATE.size[0] * 0.49,
          CAMP_OPEN_CRATE.size[2] * 0.49,
          CAMP_OPEN_CRATE.turnYDeg,
        );
        shadow = Math.max(shadow, softShadowFactor(od, 0.16 + s * 0.07) * (0.56 - s * 0.10));
      }

      // 4. All 3 closed crate placements: grounded base edge + feathered directional cast shadow
      for (const crate of CAMP_CLOSED_CRATES) {
        const cd0 = sdOrientedBox2D(
          wx,
          wz,
          crate.centre[0],
          crate.centre[2],
          crate.size[0] * 0.51,
          crate.size[2] * 0.51,
          crate.turnYDeg,
        );
        shadow = Math.max(shadow, softShadowFactor(cd0, 0.06) * 0.76);
        shadow = Math.max(shadow, softShadowFactor(cd0 - 0.01, 0.16) * 0.52);
        shadow = Math.max(shadow, softShadowFactor(cd0 - 0.05, 0.26) * 0.28);
        const castLen = crate.size[1] * 1.5;
        for (let s = 1; s <= 2; s++) {
          const dist = (s / 2) * castLen;
          const cds = sdOrientedBox2D(
            wx,
            wz,
            crate.centre[0] + shDirX * dist,
            crate.centre[2] + shDirZ * dist,
            crate.size[0] * 0.47,
            crate.size[2] * 0.47,
            crate.turnYDeg,
          );
          shadow = Math.max(shadow, softShadowFactor(cds, 0.18 + s * 0.07) * (0.52 - s * 0.09));
        }
      }

      // 5. Two metal cans next to the stacked crates
      for (const offset of [-0.16, 0.16]) {
        const cx = CAMP_METAL_CANS.centre[0] + offset * Math.cos((35 * Math.PI) / 180);
        const cz = CAMP_METAL_CANS.centre[2] - offset * Math.sin((35 * Math.PI) / 180);
        const canContact = Math.hypot(wx - cx, wz - cz) - 0.13;
        shadow = Math.max(shadow, softShadowFactor(canContact, 0.07) * 0.84);
        const canCast = sdSegment2D(wx, wz, cx, cz, cx + shDirX * 0.78, cz + shDirZ * 0.78) - 0.1;
        shadow = Math.max(shadow, softShadowFactor(canCast, 0.075) * 0.72);
      }

      // 6. Tent guy-rope stakes: crisp contact shadow pool at each peg base + narrow angled cast shadow
      {
        const [tx, , tz] = CAMP_TENT.centre;
        const [tw, , td] = CAMP_TENT.size;
        const tYaw = (CAMP_TENT.turnYDeg * Math.PI) / 180;
        const cosY = Math.cos(tYaw);
        const sinY = Math.sin(tYaw);
        for (const xSign of [-1, 1]) {
          for (const gz of [-td * 0.5 + 0.12, 0, td * 0.5 - 0.12]) {
            const lx = xSign * (tw * 0.5 + 0.88);
            const px = tx + lx * cosY + gz * sinY;
            const pz = tz - lx * sinY + gz * cosY;
            const pegContact = Math.hypot(wx - px, wz - pz) - 0.09;
            shadow = Math.max(shadow, softShadowFactor(pegContact, 0.065) * 0.78);
            const pegCast = sdSegment2D(wx, wz, px, pz, px + shDirX * 0.34, pz + shDirZ * 0.34) - 0.028;
            shadow = Math.max(shadow, softShadowFactor(pegCast, 0.045) * 0.64);
          }
        }
        // 6b. Tent ridge poles & corner eave poles: soft contact shadow pockets around banked sand collars
        const poleLocals: readonly (readonly [number, number])[] = [
          [0, -td * 0.5 + 0.02],
          [0, td * 0.5 - 0.02],
          [-tw * 0.5 + 0.02, -td * 0.5 + 0.02],
          [tw * 0.5 - 0.02, -td * 0.5 + 0.02],
          [-tw * 0.5 + 0.02, td * 0.5 - 0.02],
          [tw * 0.5 - 0.02, td * 0.5 - 0.02],
        ];
        for (const [lx, lz] of poleLocals) {
          const px = tx + lx * cosY + lz * sinY;
          const pz = tz - lx * sinY + lz * cosY;
          const poleTight = Math.hypot(wx - px, wz - pz) - 0.085;
          shadow = Math.max(shadow, softShadowFactor(poleTight, 0.05) * 0.90);
          const poleSoft = Math.hypot(wx - px, wz - pz) - 0.19;
          shadow = Math.max(shadow, softShadowFactor(poleSoft, 0.11) * 0.54);
        }
        // 6c. Leaning expedition shovel blade contact shadow where spade meets the sand
        const shvLx = tw * 0.5 + 0.15;
        const shvLz = td * 0.5 - 0.82;
        const shvX = tx + shvLx * cosY + shvLz * sinY;
        const shvZ = tz - shvLx * sinY + shvLz * cosY;
        const shvContact = Math.hypot(wx - shvX, wz - shvZ) - 0.10;
        shadow = Math.max(shadow, softShadowFactor(shvContact, 0.065) * 0.86);
        const shvCast = sdSegment2D(wx, wz, shvX, shvZ, shvX + shDirX * 0.42, shvZ + shDirZ * 0.42) - 0.045;
        shadow = Math.max(shadow, softShadowFactor(shvCast, 0.055) * 0.62);
      }

      // 7. Worked camp sand: continuous trampled footpath corridors, boot prints, and work scuffs between tent, crates, and map table
      if (wx > 17.8 && wx < 25.4 && wz > 48.6 && wz < 56.2) {
        const grain =
          0.74 +
          0.26 *
            (0.6 * Math.sin(wx * 7.8 + wz * 5.6) * Math.cos(wx * 4.3 - wz * 7.1) +
              0.4 * Math.sin(wx * 14.2 - wz * 11.4));

        // Continuous, gently meandering trampled sand lanes connecting the main camp work stations
        const trampleLanes: readonly (readonly [number, number, number, number, number, number])[] = [
          // [ax, az, bx, bz, halfWidth, strength]
          // Tent doorway -> foreground open tool crate
          [19.35, 53.30, 22.10, 53.80, 0.45, 0.38],
          // Tent doorway -> stacked crates & water cans
          [19.60, 53.10, 20.85, 52.10, 0.42, 0.37],
          // Stacked crates / water cans -> map table (prominent mid-camp sunlit footpath)
          [20.85, 52.08, 23.55, 52.85, 0.48, 0.41],
          // Foreground open crate -> map table
          [22.15, 53.78, 23.65, 53.12, 0.44, 0.39],
          // Camp hub -> trailhead heading out toward the canyon mouth
          [21.45, 52.05, 19.35, 49.05, 0.50, 0.32],
        ];
        for (let l = 0; l < trampleLanes.length; l++) {
          const [ax, az, bx, bz, halfW, str] = trampleLanes[l];
          const meander = 0.12 * Math.sin((wx + wz) * 1.45 + l * 1.9);
          const dLane = sdSegment2D(wx, wz, ax, az, bx, bz) - (halfW + meander);
          if (dLane < 0.38) {
            // Taper the canyon trailhead softly toward wz = 48.8
            const trailFade = l === 4 ? Math.max(0, Math.min(1, (wz - 48.7) / 2.7)) : 1.0;
            // Deeper compacted core down the middle of the footpath, feathered at the edges (subtle sandy tone, never dark stains)
            const core = softShadowFactor(dLane + halfW * 0.42, 0.24) * 0.35 + 0.65;
            const laneVal = softShadowFactor(dLane, 0.26) * (str * 0.34) * core * grain * trailFade;
            shadow = Math.max(shadow, laneVal);
          }
        }

        // Natural alternating-stride explorer boot-print trails (x, z, headingRad, strength) along the trampled lanes
        const footprints: readonly (readonly [number, number, number, number])[] = [
          // Tent doorway -> open crate
          [19.45, 53.38, 0.16, 0.66],
          [19.95, 53.26, 0.18, 0.64],
          [20.46, 53.54, 0.15, 0.68],
          [20.98, 53.44, 0.18, 0.66],
          [21.48, 53.76, 0.20, 0.68],
          // Tent doorway -> stacked crates & water cans
          [19.86, 52.96, -0.68, 0.64],
          [20.22, 52.58, -0.62, 0.66],
          [20.64, 52.38, -0.55, 0.66],
          // Around foreground open crate (kneeling/packing side & front)
          [21.95, 53.52, 0.42, 0.66],
          [22.46, 53.74, 0.18, 0.66],
          [22.92, 53.92, -0.35, 0.68],
          [22.72, 54.96, 0.95, 0.60],
          [22.15, 55.12, 0.72, 0.58],
          // Between open crate & map table
          [23.02, 53.52, -0.48, 0.68],
          [23.42, 53.22, -0.45, 0.70],
          [23.76, 53.36, -0.82, 0.68],
          [24.16, 53.10, -1.15, 0.64],
          // Between map table & stacked crates / metal cans (clearly visible sunlit mid-camp lane)
          [23.38, 52.78, 2.86, 0.68],
          [22.94, 52.54, 2.88, 0.70],
          [22.52, 52.66, 2.82, 0.68],
          [22.08, 52.32, 2.84, 0.72],
          [21.66, 52.42, 2.78, 0.70],
          [21.22, 52.10, 2.86, 0.68],
          [20.86, 52.24, 2.95, 0.64],
          // Trail heading out toward the canyon gap (alternating stride)
          [21.48, 51.56, -2.08, 0.60],
          [21.14, 51.14, -2.14, 0.58],
          [20.92, 50.66, -2.10, 0.54],
          [20.54, 50.26, -2.16, 0.50],
          [20.30, 49.76, -2.12, 0.44],
          [19.92, 49.36, -2.15, 0.38],
        ];
        for (let f = 0; f < footprints.length; f++) {
          const [fx, fz, ang, str] = footprints[f];
          const dx = wx - fx;
          const dz = wz - fz;
          if (dx * dx + dz * dz > 0.26) continue;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          // Local boot axes: lx along foot length, lz across width
          const lx = dx * ca + dz * sa;
          const lz = -dx * sa + dz * ca;
          // Forefoot pad + slightly narrower heel cup (clear explorer boot silhouette)
          const foreD = Math.hypot((lx - 0.072) / 0.165, lz / 0.102) - 1.0;
          const heelD = Math.hypot((lx + 0.105) / 0.108, lz / 0.082) - 1.0;
          const bootD = Math.min(foreD, heelD);
          if (bootD < 0.65) {
            // Directional raking-light depression: subtle warm sandy recess rather than dark blotches
            const sunBias = 0.78 + 0.42 * Math.max(-0.55, Math.min(0.85, (dx * -shDirX + dz * -shDirZ) * 4.8));
            const pit = softShadowFactor(bootD * 0.105, 0.062) * (str * 0.30) * sunBias;
            shadow = Math.max(shadow, pit);
          }
        }

        // Soft trampled/scuffed work patches where gear was set down, crates shifted, and people pivoted
        const scuffs: readonly (readonly [number, number, number, number, number, number])[] = [
          // Standing scuff arc in front of the map table
          [23.72, 53.26, 0.80, 0.38, -0.18, 0.42],
          // Working scuff beside the open crate & tool pickup zone
          [21.85, 53.76, 0.76, 0.38, 0.42, 0.40],
          // Scuffed sand beside tent flap & shovel
          [20.15, 53.24, 0.84, 0.42, 0.25, 0.40],
          // Scuffed ground in front of stacked crates & water cans
          [21.05, 52.18, 0.82, 0.34, -0.30, 0.40],
          // Crate-edge drag scuff beside the open crate
          [22.58, 54.02, 0.60, 0.22, 1.08, 0.36],
        ];
        for (let k = 0; k < scuffs.length; k++) {
          const [sx0, sz0, rx, rz, ang, str] = scuffs[k];
          const dx = wx - sx0;
          const dz = wz - sz0;
          if (dx * dx + dz * dz > (rx + 0.3) * (rx + 0.3)) continue;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const lx = (dx * ca + dz * sa) / rx;
          const lz = (-dx * sa + dz * ca) / rz;
          const d = Math.hypot(lx, lz) - 1.0;
          if (d < 0.55) {
            shadow = Math.max(shadow, softShadowFactor(d * 0.22, 0.16) * (str * 0.34) * grain);
          }
        }
      }

      // Feather gently to zero near outer edges of the shadow plane
      const edgeU = Math.min(u, 1 - u);
      const edgeV = Math.min(v, 1 - v);
      const edgeFade = Math.min(1, Math.min(edgeU, edgeV) / 0.08);
      const s = Math.max(0, Math.min(0.82, shadow * edgeFade));

      const idx = (py * size + px) * 4;
      // MultiplyBlending target: white (255,255,255) outside shadow -> warm sunset-sienna desert shadow with bounced apricot light
      rgba[idx] = clampByte(255 * (1 - s * 0.54));
      rgba[idx + 1] = clampByte(255 * (1 - s * 0.69));
      rgba[idx + 2] = clampByte(255 * (1 - s * 0.84));
      rgba[idx + 3] = 255;
    }
  }

  const tex = createTextureFromRgba(rgba, size, size, THREE.SRGBColorSpace, 1, 1);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.needsUpdate = true;
  return { tex, byteSize: rgba.byteLength };
}

/**
 * Generates all deterministic procedural PBR textures for Area 1 (The dig camp).
 * Texture size scales cleanly by tier while preserving identical pattern frequency and palette.
 */
export function createCampTextureAtlas(seed: number, tier: CampTier = 'rough'): CampTextureAtlas {
  const size = CAMP_TIER_CONFIG[tier].textureSize;

  const hSand = hashString('camp-sand-ground');
  const hCliff = hashString('camp-cliff-sandstone');
  const hCanvas = hashString('camp-tent-canvas');
  const hWood = hashString('camp-weathered-wood');
  const hStraw = hashString('camp-straw-bed');
  const hMap = hashString('camp-parchment-map');

  // 1. Fine wind-rippled golden desert sand with asymmetric ridge/trough shading, soft sunlit crest highlights, and normal/roughness maps
  const sandGround = buildPbrSet(
    size,
    size,
    22,
    20,
    (u, v, out) => {
      const warp = fbmTiled(seed, hSand, u, v, 4) * 0.26;
      const crossWarp = fbmTiled(seed, hSand ^ 0x18e3, u, v, 6) * 0.14;
      const microWarp = tiledNoise2D(seed, hSand ^ 0x5c29, u, v, 12) * 0.06;

      // Primary fine wind-carved sand ripples (~18 cm wavelength): gentle windward climb, crisp leeward slip-face
      const finePhase = ((v * 17 + u * 4 + warp * 5.8 + crossWarp * 2.6 + microWarp * 2.0) % 1 + 1) % 1;
      const fineAsym = finePhase < 0.74 ? finePhase / 0.74 : (1 - finePhase) / 0.26;
      const fineRidge = Math.pow(fineAsym, 1.25);

      // Soft sunlit crest highlight hugging the upper windward lip of each fine ripple
      const crestLipDist = Math.abs(finePhase - 0.71) / 0.17;
      const crestHighlight = crestLipDist < 1 ? Math.pow(1 - crestLipDist, 2.1) : 0;

      // Leeward trough micro-shadow just past the slip-face
      const troughDist = Math.abs(finePhase - 0.88) / 0.14;
      const leeShadow = troughDist < 1 ? Math.pow(1 - troughDist, 1.8) : 0;

      // Broader underlying dune-flat undulation so ripples read as natural wind-swept sheets
      const broadPhase = ((v * 7 + u * 2 + warp * 3.8 + crossWarp * 1.8) % 1 + 1) % 1;
      const broadAsym = broadPhase < 0.70 ? broadPhase / 0.70 : (1 - broadPhase) / 0.30;
      const broadRidge = Math.pow(broadAsym, 1.1);

      const grain = tiledNoise2D(seed, hSand ^ 0x913a, u, v, 48);
      const gritSpot = tiledNoise2D(seed, hSand ^ 0x4b77, u, v, 24);
      const pebbleFleck = gritSpot > 0.87 ? (gritSpot - 0.87) / 0.13 : 0;

      // S01 palette: dusty warm apricot-beige sand trough -> sun-baked desert tan -> crisp sunlit wind-ripple crest
      const crest = fineRidge * 0.58 + broadRidge * 0.42;
      const r = 211 + crest * 20 + crestHighlight * 19 - leeShadow * 15 + (grain - 0.5) * 16 - pebbleFleck * 52;
      const g = 177 + crest * 18 + crestHighlight * 16 - leeShadow * 16 + (grain - 0.5) * 14 - pebbleFleck * 44;
      const b = 150 + crest * 16 + crestHighlight * 13 - leeShadow * 15 + (grain - 0.5) * 12 - pebbleFleck * 34;
      out[0] = r;
      out[1] = g;
      out[2] = b;
      return {
        // Matte troughs (~0.96) with softly grazing sheen on fine wind-ripple crests (~0.76)
        roughness: Math.max(0.72, Math.min(0.98, 0.95 - crestHighlight * 0.18 - fineRidge * 0.04 + pebbleFleck * 0.04)),
        height: Math.max(
          0.02,
          Math.min(0.98, 0.22 + fineRidge * 0.38 + broadRidge * 0.22 + crestHighlight * 0.05 + (grain - 0.5) * 0.08),
        ),
      };
    },
    3.1,
  );

  // 1b. Projected sunset cast-shadow + contact AO map for camp apron
  const groundShadow = buildCampGroundShadowMap(Math.max(size, 512));

  // 2. Monumental sunlit terracotta/ochre Petra/Wadi Rum fractured sandstone cliffs — 100% seamless domain-warped organic strata & soft fissures
  const cliffSandstone = buildPbrSet(
    size,
    size,
    2,
    2,
    (u, v, out) => {
      // Strictly seamless multi-scale sandstone rock body
      const macroRock = fbmTiled(seed, hCliff, u, v, 4);
      const fineTooth = fbmTiled(seed, hCliff ^ 0x772c, u, v, 12);
      const microGrit = tiledNoise2D(seed, hCliff ^ 0x51a7, u, v, 32);

      // Continuous organic domain warp so strata and vertical weathering never form a 90-degree square grid
      const warpU = (fbmTiled(seed, hCliff ^ 0x319a, u, v, 3) - 0.5) * 0.14;
      const warpV =
        (fbmTiled(seed, hCliff ^ 0x628b, u, v, 3) - 0.5) * 0.08 +
        (fbmTiled(seed, hCliff ^ 0x841c, u, v, 6) - 0.5) * 0.03;
      const wu = u + warpU;
      const wv = v + warpV;

      // Soft, organic vertical sandstone erosion channels (no hard orthogonal brick-grid lines)
      const vRibA = tiledNoiseAniso(seed, hCliff ^ 0x441b, wu, v + warpV * 0.4, 5, 1);
      const vRibB = tiledNoiseAniso(seed, hCliff ^ 0x62d4, wu, v + warpV * 0.6, 11, 2);
      const vCrack =
        Math.pow(Math.max(0, 1 - vRibA * 1.65), 1.8) * 0.24 +
        Math.pow(Math.max(0, 1 - vRibB * 1.85), 2.0) * 0.14;

      // Smooth undulating horizontal sedimentary sandstone beds (natural thickness, continuous transitions)
      const bedBroad = tiledNoiseAniso(seed, hCliff ^ 0x91c3, wu, wv, 2, 7);
      const bedFine = tiledNoiseAniso(seed, hCliff ^ 0xa41d, wu, wv, 3, 16);
      const bedFace = bedBroad * 0.64 + bedFine * 0.36;
      // Softly shaded bedding-plane undercuts without sharp stair-stepped black seams
      const ledgeShadow =
        Math.pow(Math.max(0, 1 - bedFine * 2.10), 2.0) * (0.36 + vRibA * 0.40) * 0.52 +
        Math.pow(Math.max(0, 1 - bedBroad * 1.95), 2.0) * 0.28;

      // Broad weathered red-brown / dusty sandstone mineral variation
      const warmOchre = macroRock * 0.46 + bedBroad * 0.36 + vRibA * 0.18;
      const rockRelief =
        bedFace * 0.42 +
        macroRock * 0.26 +
        vRibA * 0.12 +
        fineTooth * 0.14 +
        microGrit * 0.06;
      const crevice = Math.min(0.85, vCrack * 0.52 + ledgeShadow * 0.66);

      // S01 palette: deeper weathered red-brown / dusty terracotta-umber sandstone (less orange saturation so golden sunbeams & haze pop)
      const shade = (0.64 + rockRelief * 0.40 + (microGrit - 0.5) * 0.09) * (1 - crevice * 0.54);
      out[0] = (172 + warmOchre * 36) * shade;
      out[1] = (122 + warmOchre * 30) * shade;
      out[2] = (94 + warmOchre * 24) * shade;

      return {
        roughness: 0.90 + crevice * 0.08 + (1 - fineTooth) * 0.04,
        height: Math.max(
          0.04,
          Math.min(0.96, 0.36 + rockRelief * 0.44 + (microGrit - 0.5) * 0.07 - crevice * 0.42),
        ),
      };
    },
    2.6,
  );

  // 3. Taut sun-bleached woven expedition tent canvas with stitched panel seams, crisp taut drape folds, and weathered desert grime (S01)
  const tentCanvas = buildPbrSet(
    size,
    size,
    1,
    1,
    (u, v, out) => {
      // Crisp heavy duck-linen cross-weave
      const weaveU = Math.sin(u * 140 * Math.PI * 2) * 0.5 + 0.5;
      const weaveV = Math.sin(v * 140 * Math.PI * 2) * 0.5 + 0.5;
      const weave = (weaveU + weaveV) * 0.5;
      const dirt = fbmTiled(seed, hCanvas, u, v, 5);
      const patch = fbmTiled(seed, hCanvas ^ 0x31a9, u, v, 3);
      const streak = fbmTiled(seed, hCanvas ^ 0x74c3, u * 1.4, v * 3.2, 5);

      // Soft organic taut tension folds plus subtle wind-crease micro-relief across the sunlit flank
      const drapeA = Math.sin((v * 3.0 + (patch - 0.5) * 0.65) * Math.PI * 2);
      const drapeB = Math.sin((v * 6.0 + u * 0.75 + (dirt - 0.5) * 0.55) * Math.PI * 2);
      const wrinkle = Math.sin((v * 11.0 - u * 1.35 + (streak - 0.5) * 0.65) * Math.PI * 2);
      // Faint diagonal wind-tension creases fanning gently across each canvas panel
      const windCrease = Math.sin((u * 4.5 + v * 7.5 + (patch - 0.5) * 0.85) * Math.PI * 2);
      const microRipple = Math.sin((u * 13.0 - v * 5.0 + (dirt - 0.5) * 0.7) * Math.PI * 2);
      const foldCrease =
        Math.pow(Math.max(0, -drapeA), 2.1) * 0.22 +
        Math.pow(Math.max(0, -drapeB), 2.2) * 0.13 +
        Math.pow(Math.max(0, -wrinkle), 2.4) * 0.09 +
        Math.pow(Math.max(0, -windCrease), 2.3) * 0.10 +
        Math.pow(Math.max(0, -microRipple), 2.6) * 0.05;
      const foldRidge =
        Math.max(0, drapeA) * 0.19 +
        Math.max(0, drapeB) * 0.11 +
        Math.max(0, wrinkle) * 0.07 +
        Math.max(0, windCrease) * 0.09 +
        Math.max(0, microRipple) * 0.04;

      // Crisp felled stitched canvas panel seams (4 panels across tent length) resolved cleanly at 256 & 512
      const panelPos = (v * 4) % 1;
      const seamOffset = panelPos - 0.5;
      // Subtle lapped felled seam band: natural stitched canvas join without harsh corrugated striping
      const seamLapShadow = Math.exp(-Math.pow((seamOffset + 0.018) / 0.016, 2)) * 0.34;
      const seamLapHighlight = Math.exp(-Math.pow((seamOffset - 0.014) / 0.017, 2)) * 0.18;
      // Twin-needle stitched seam tracks running down each panel join
      const stitchDash = 0.5 + 0.5 * Math.sin(u * 96 * Math.PI * 2);
      const stitchTrackA = Math.exp(-Math.pow((seamOffset - 0.024) / 0.007, 2)) * 0.28 * stitchDash;
      const stitchTrackB = Math.exp(-Math.pow((seamOffset + 0.004) / 0.007, 2)) * 0.22 * stitchDash;
      const seamLap = seamLapShadow;
      const stitchLine = stitchTrackA + stitchTrackB;
      // Subtle tone variation between adjacent stitched canvas panels (sun-aged expedition duck panels)
      const panelIdx = Math.floor(v * 4) % 4;
      const panelTint = (panelIdx % 2 === 0 ? 1 : -1) * 4.5 + (panelIdx === 1 ? -2.5 : panelIdx === 2 ? 2.0 : 0);

      // Sun-bleached weave slub & mottled desert-sun fading across upper & mid canvas slopes
      const slubWarp = Math.sin(u * 48 * Math.PI * 2 + (dirt - 0.5) * 4.5) * 0.5 + 0.5;
      const slubWeft = Math.sin(v * 64 * Math.PI * 2 + (patch - 0.5) * 3.8) * 0.5 + 0.5;
      const weaveVar = (weave - 0.5) * 14 + (slubWarp * 0.55 + slubWeft * 0.45 - 0.5) * 13;
      const sunFade = (patch - 0.5) * 23 + (streak - 0.5) * 14;

      // Light windblown dust & weathered grommet tie-point patina at the 3 guy-rope grommets (v = 0.05, 0.50, 0.95)
      const edgeU = Math.min(u, 1 - u);
      let grommetPatina = 0;
      for (const gv of [0.05, 0.50, 0.95]) {
        const dv = Math.min(Math.abs(v - gv), 1 - Math.abs(v - gv));
        const du = Math.max(0, edgeU - 0.015);
        const dGrom = Math.hypot(du * 1.45, dv * 1.35);
        grommetPatina += Math.exp(-Math.pow(dGrom / 0.072, 2)) * 0.52;
      }
      grommetPatina = Math.min(0.76, grommetPatina);

      // Rich weathered desert dust, sweat/water marks, and earthy darkening along lower eaves & hem
      const hemDust = Math.pow(Math.max(0, (0.42 - edgeU) / 0.42), 1.35) * 0.56 + grommetPatina * 0.40;
      const grimePatch = Math.pow(Math.max(0, patch - 0.38) * 1.92, 1.40) * 0.68;
      const stain =
        (dirt - 0.45) * 0.54 +
        grimePatch +
        (streak - 0.47) * 0.32 +
        hemDust * 0.95 +
        grommetPatina * 0.64 +
        seamLap +
        stitchLine * 0.78 +
        foldCrease * 0.64;

      // S01 sun-bleached natural cream-linen expedition duck canvas with organic weave variation & warm dusty hem patina
      const bleach = foldRidge * 18 - foldCrease * 19 + seamLapHighlight * 14 + panelTint + weaveVar + sunFade * 0.68;
      out[0] = Math.min(238, Math.max(64, 208 * (1 - stain * 0.42) + bleach + hemDust * 24));
      out[1] = Math.min(224, Math.max(58, 192 * (1 - stain * 0.46) + bleach * 0.96 + hemDust * 10));
      out[2] = Math.min(202, Math.max(48, 166 * (1 - stain * 0.52) + bleach * 0.90 - hemDust * 14));

      return {
        roughness: Math.min(0.99, 0.89 + hemDust * 0.08 + weave * 0.05 + seamLap * 0.04),
        height: Math.max(
          0.04,
          Math.min(
            0.96,
            0.50 +
              foldRidge * 0.24 -
              foldCrease * 0.28 +
              weave * 0.20 +
              seamLapHighlight * 0.18 -
              seamLap * 0.16 -
              stitchLine * 0.14 +
              (dirt - 0.5) * 0.14,
          ),
        ),
      };
    },
    4.2,
  );

  // 4. Rustic weathered drift-brown expedition crate & trestle wood planks with deep grain, knots, splits, iron nail dots, desert dust, and crisp normal map (S01)
  const weatheredWood = buildPbrSet(
    size,
    size,
    2,
    2,
    (u, v, out) => {
      const plankCount = 5;
      const plankPos = (v * plankCount) % 1;
      const plankId = Math.floor(v * plankCount);
      const seam = plankPos < 0.068 || plankPos > 0.932 ? 1 : 0;
      const bevel = Math.min(plankPos, 1 - plankPos) < 0.14 ? 0.24 : 0;
      const plankShift = toUnit(hashInts(seed, hWood, plankId, 7)) * 0.34 - 0.17;
      const plankWarm = toUnit(hashInts(seed, hWood, plankId, 19)) * 0.18 - 0.09;

      const grain = fbmTiled(seed, hWood ^ (plankId * 31), u * 0.65, v * 5.8, 8);
      const fineFiber = tiledNoise2D(seed, hWood ^ (plankId * 53 + 11), u * 1.6, v * 15, 16);
      const streak = Math.sin((v * 58 + grain * 6.0) * Math.PI * 2) * 0.5 + 0.5;
      // Occasional dark wood knot, weathered dry hairline split, and rusted nail head near plank ends
      const knotField = tiledNoise2D(seed, hWood ^ (plankId * 97), u * 3.0, v * 2.0, 6);
      const knot = knotField > 0.84 ? (knotField - 0.84) / 0.16 : 0;
      const splitField = tiledNoise2D(seed, hWood ^ 0x62a1, u * 0.85, v * 11, 12);
      const split = splitField > 0.89 ? (splitField - 0.89) / 0.11 : 0;
      const nearEnd = Math.min(Math.abs(u - 0.06), Math.abs(u - 0.94));
      const nailDist = Math.hypot(nearEnd, (plankPos - 0.5) * 0.2);
      const nail = nailDist < 0.018 ? 1 - nailDist / 0.018 : 0;
      // Dusty sun-bleached desert patina settling in grain crevices & weathered plank edges (S01 expedition pine)
      const dustPatch = fbmTiled(seed, hWood ^ 0x41d5, u, v, 5);
      const dust = Math.max(0, dustPatch - 0.36) * 0.88 + (bevel > 0 ? 0.28 : 0);

      const shade =
        (0.86 + plankShift * 0.52 + streak * 0.16 + (grain - 0.5) * 0.18 + (fineFiber - 0.5) * 0.08) *
        (1 - seam * 0.54 - bevel * 0.20 - knot * 0.24 - split * 0.26 - nail * 0.52);
      const rBase = 176 + plankWarm * 24;
      const gBase = 159 + plankWarm * 20;
      const bBase = 139 + plankWarm * 15;
      out[0] = Math.min(255, rBase * shade + dust * 54);
      out[1] = Math.min(255, gBase * shade + dust * 51);
      out[2] = Math.min(255, bBase * shade + dust * 46);

      return {
        roughness: 0.88 + (1 - streak) * 0.07 + dust * 0.04,
        height: seam
          ? 0.08
          : Math.max(
              0.12,
              Math.min(
                0.95,
                0.50 +
                  streak * 0.14 +
                  (grain - 0.5) * 0.16 +
                  (fineFiber - 0.5) * 0.08 -
                  bevel * 0.22 -
                  knot * 0.18 -
                  split * 0.20 -
                  nail * 0.24,
              ),
            ),
      };
    },
    2.4,
  );

  // 5. Crisp high-contrast golden-ochre fibrous straw bedding with deep dark shadow crevices (S01)
  const strawBed = buildPbrSet(
    size,
    size,
    3,
    3,
    (u, v, out) => {
      const s1 = tiledNoise2D(seed, hStraw, u * 7, v * 0.95, 16);
      const s2 = tiledNoise2D(seed, hStraw ^ 0x3b1d, (u + v) * 4.2, (u - v) * 0.95, 16);
      const s3 = tiledNoise2D(seed, hStraw ^ 0x6f29, u * 0.95, v * 7, 16);
      const s4 = tiledNoise2D(seed, hStraw ^ 0x9c41, (u - v) * 3.8, (u + v) * 0.9, 16);
      const blade = Math.max(Math.max(s1, s2), Math.max(s3, s4));
      const shadowGap = Math.pow(blade, 2.45);
      const shade = 0.10 + shadowGap * 1.12;

      out[0] = Math.min(255, 250 * shade);
      out[1] = Math.min(242, 210 * shade);
      out[2] = Math.min(168, 114 * shade);

      return {
        roughness: 0.84 + (1 - blade) * 0.13,
        height: Math.max(0.03, Math.min(0.98, 0.05 + shadowGap * 0.93)),
      };
    },
    4.2,
  );

  // 6. Aged parchment survey map with tattered edge wear, fold creases, foxing, sepia contours, and warm patina
  const parchmentMap = buildPbrSet(size, size, 1, 1, (u, v, out) => {
    const paper = fbmTiled(seed, hMap, u, v, 6);
    const fineGrain = tiledNoise2D(seed, hMap ^ 0x19d3, u * 4, v * 4, 16);
    const edgeNoise = fbmTiled(seed, hMap ^ 0x71c5, u * 2.5, v * 2.5, 8);
    const edgeDist = Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v));
    // Uneven sun-darkened & thumbed paper edge wear (broader at corners and ragged along outer margin)
    const cornerDist = Math.min(
      Math.hypot(u, v),
      Math.min(Math.hypot(1 - u, v), Math.min(Math.hypot(u, 1 - v), Math.hypot(1 - u, 1 - v))),
    );
    const wornMargin = 0.095 + edgeNoise * 0.065;
    const edgeAge = edgeDist < wornMargin ? Math.pow((wornMargin - edgeDist) / wornMargin, 1.35) : 0;
    const cornerWear = cornerDist < 0.22 ? Math.pow((0.22 - cornerDist) / 0.22, 1.6) * 0.45 : 0;
    const rimBurn = edgeDist < 0.022 ? (0.022 - edgeDist) / 0.022 : 0;

    // Field-satchel fold creases (vertical & horizontal crease lines with subtle highlight/shadow lip)
    const foldV1 = Math.exp(-Math.pow((u - 0.34) / 0.015, 2));
    const foldV2 = Math.exp(-Math.pow((u - 0.67) / 0.015, 2));
    const foldH1 = Math.exp(-Math.pow((v - 0.50) / 0.017, 2));
    const foldCrease = Math.max(Math.max(foldV1, foldV2), foldH1) * 0.42;

    // Aged foxing, water-ring stains, and desert dust speckles
    const foxField = fbmTiled(seed, hMap ^ 0x3a9f, u * 3.2, v * 3.2, 10);
    const foxing = foxField > 0.60 ? ((foxField - 0.60) / 0.40) * 0.38 : 0;
    const stainField = fbmTiled(seed, hMap ^ 0x82b4, u * 1.8, v * 1.8, 5);
    const waterStain = Math.max(0, stainField - 0.56) * 0.42;

    // Topographic contour rings (crisp primary index contours + finer secondary elevation lines)
    const contourField = fbmTiled(seed, hMap ^ 0x55a1, u * 1.4, v * 1.4, 4);
    const contourMajor = (contourField * 7.5) % 1;
    const contourMinor = (contourField * 15.0) % 1;
    const contourLine =
      contourMajor < 0.088 ? 0.94 : contourMinor < 0.056 ? 0.54 : 0;

    // Fine inked expedition survey grid & intersection crosshair ticks inside the map border
    const inMapFrame = u > 0.065 && u < 0.935 && v > 0.065 && v < 0.935;
    let surveyGrid = 0;
    if (inMapFrame) {
      const gx = ((u - 0.065) / 0.87) * 6;
      const gy = ((v - 0.065) / 0.87) * 4;
      const dxGrid = Math.abs(gx - Math.round(gx));
      const dyGrid = Math.abs(gy - Math.round(gy));
      const gridLine = dxGrid < 0.026 || dyGrid < 0.024 ? 0.42 : 0;
      const gridCross =
        (dxGrid < 0.034 && dyGrid < 0.16) || (dyGrid < 0.032 && dxGrid < 0.16) ? 0.68 : 0;
      surveyGrid = Math.max(gridLine, gridCross);
    }

    // Inked tomb-chamber floorplan schematic & canyon passage near center-left (0.44, 0.46)
    const tx = Math.abs(u - 0.44);
    const ty = Math.abs(v - 0.46);
    const tombOutline =
      (Math.abs(tx - 0.095) < 0.010 && ty < 0.068) ||
      (Math.abs(ty - 0.068) < 0.010 && tx < 0.095) ||
      (tx < 0.095 && Math.abs(ty) < 0.009)
        ? 0.92
        : 0;

    // Dashed expedition route winding across the survey map
    const routeY = 0.52 + Math.sin(u * Math.PI * 2.2) * 0.16;
    const routeDash = Math.sin(u * 68) > 0.05 ? 1 : 0;
    const routeLine = u > 0.12 && u < 0.88 && Math.abs(v - routeY) < 0.015 && routeDash ? 0.98 : 0;

    // Compass rose crosshairs near corner (0.8, 0.24)
    const dx = u - 0.8;
    const dy = v - 0.24;
    const distCompass = Math.sqrt(dx * dx + dy * dy);
    const compassRing = Math.abs(distCompass - 0.088) < 0.015 ? 1 : 0;
    const compassAxis =
      distCompass < 0.104 && (Math.abs(dx) < 0.013 || Math.abs(dy) < 0.013) ? 1 : 0;

    // Double-ruled border frame with subtle survey scale ticks
    const outerBorder = edgeDist > 0.038 && edgeDist < 0.056 ? 0.94 : 0;
    const innerBorder = edgeDist > 0.062 && edgeDist < 0.070 ? 0.62 : 0;
    const border = Math.max(outerBorder, innerBorder);

    const ink = Math.max(
      contourLine,
      Math.max(
        surveyGrid,
        Math.max(
          tombOutline,
          Math.max(routeLine, Math.max(compassRing, Math.max(compassAxis, border))),
        ),
      ),
    );
    const wearDim =
      edgeAge * 0.22 +
      cornerWear * 0.18 +
      rimBurn * 0.24 +
      foldCrease * 0.30 +
      foxing * 0.20 +
      waterStain * 0.18;
    const paperShade =
      (0.96 + (paper - 0.5) * 0.14 + (fineGrain - 0.5) * 0.08) * (1 - Math.min(0.34, wearDim));

    // Sun-bleached cream-ivory linen parchment contrasting cleanly against the weathered oak desk, with crisp dark-sepia expedition ink
    out[0] = Math.min(252, 248 * paperShade * (1 - ink * 0.86) + edgeAge * 2);
    out[1] = Math.min(244, 239 * paperShade * (1 - ink * 0.91));
    out[2] = Math.min(226, 219 * paperShade * (1 - ink * 0.95) - edgeAge * 5);

    return {
      roughness: Math.min(0.99, 0.90 + edgeAge * 0.08 + foldCrease * 0.06 + (1 - fineGrain) * 0.05),
      height: Math.max(
        0.04,
        Math.min(
          0.96,
          0.52 + (paper - 0.5) * 0.30 + (fineGrain - 0.5) * 0.16 - foldCrease * 0.58 - rimBurn * 0.32 - ink * 0.08,
        ),
      ),
    };
  });

  const sets = [
    sandGround,
    cliffSandstone,
    tentCanvas,
    weatheredWood,
    strawBed,
    parchmentMap,
  ];
  const totalBytes = sets.reduce((sum, s) => sum + s.byteSize, 0) + groundShadow.byteSize;

  return {
    sandGround,
    groundShadowMap: groundShadow.tex,
    cliffSandstone,
    tentCanvas,
    weatheredWood,
    strawBed,
    parchmentMap,
    totalBytes,
    dispose: () => {
      for (const s of sets) {
        s.map.dispose();
        s.roughnessMap.dispose();
        s.bumpMap.dispose();
        s.normalMap?.dispose();
      }
      groundShadow.tex.dispose();
    },
  };
}
