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
  readonly groundShadowMap: THREE.Texture;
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
export function createCampTextureAtlas(_seed: number, tier: CampTier = 'rough'): CampTextureAtlas {
  const size = CAMP_TIER_CONFIG[tier].textureSize;
  const groundShadow = buildCampGroundShadowMap(Math.max(size, 512));
  return {
    groundShadowMap: groundShadow.tex,
    totalBytes: groundShadow.byteSize,
    dispose: () => {
      groundShadow.tex.dispose();
    },
  };
}
