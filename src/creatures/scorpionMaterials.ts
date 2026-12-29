// Deterministic procedural PBR chitin textures & materials for the Phase 3 giant scorpion.
// Pure seeded integer noise (no Math.random, no wall clock) — produces identical RGBA pixel
// buffers in headless Node (DataTexture) and browser (CanvasTexture).
//
// Look targets: S09, T-G, T-H (kit/02-SUBJECT.md, kit/04-LOOK.md):
// - Glossy obsidian-brown/charcoal segmented armored carapace that catches torchlight as orange streaks
// - Pitted chitin micro-relief with subtle warm amber-ochre desert dust settled in crevices/recesses
// - Dark red-brown/mahogany glossy venomous telson & stinger barb
// - Pale dusty tan-grey flexible intersegmental joint membranes
// - Jet-black glossy ocelli eyes
// - Strictly ZERO emissive / glow anywhere on the scorpion.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../core/random';
import { commitRgbaToTexture, fillRowsBudgeted } from '../core/deferUpload';

export const SCORPION_TEX_SIZE = 256;

export interface ScorpionMaterialSet {
  carapace: THREE.MeshPhysicalMaterial;
  dorsal: THREE.MeshPhysicalMaterial;
  telson: THREE.MeshPhysicalMaterial;
  joint: THREE.MeshStandardMaterial;
  eye: THREE.MeshPhysicalMaterial;
  albedoMap: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  textureMemoryBytes: number;
  dispose(): void;
}

/** Deterministic tileable 2D value noise in [0, 1] at integer period `period`. */
function tileValueNoise(seed: number, stream: number, u: number, v: number, period: number): number {
  const x = u * period;
  const y = v * period;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const n00 = toUnit(hashInts(seed, stream, x0, y0));
  const n10 = toUnit(hashInts(seed, stream, x1, y0));
  const n01 = toUnit(hashInts(seed, stream, x0, y1));
  const n11 = toUnit(hashInts(seed, stream, x1, y1));

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

/** Tileable multi-octave fBm in [0, 1]. */
function tileFbm(seed: number, stream: number, u: number, v: number, basePeriod: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += amp * tileValueNoise(seed, stream + o * 31, u, v, p);
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

/** Tileable Worley cellular distance in [0, 1] for chitin armor pitting & granulation. */
function tileCellDist(seed: number, stream: number, u: number, v: number, cells: number): number {
  const x = u * cells;
  const y = v * cells;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let minD2 = 10;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = (((ix + dx) % cells) + cells) % cells;
      const cy = (((iy + dy) % cells) + cells) % cells;
      const jx = toUnit(hashInts(seed, stream, cx, cy, 1));
      const jy = toUnit(hashInts(seed, stream, cx, cy, 2));
      const px = ix + dx + jx;
      const py = iy + dy + jy;
      const ddx = px - x;
      const ddy = py - y;
      const d2 = ddx * ddx + ddy * ddy;
      if (d2 < minD2) minD2 = d2;
    }
  }
  return Math.min(1, Math.sqrt(minD2));
}

function clampByte(v: number): number {
  const n = Math.round(v);
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

/** Wrap a deterministic RGBA pixel buffer in CanvasTexture (browser) or DataTexture (Node headless). */
function createBakedTexture(
  rgba: Uint8Array,
  size: number,
  colorSpace: THREE.ColorSpace,
  name: string,
): THREE.Texture {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(size, size);
      img.data.set(rgba);
      ctx.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = colorSpace;
      tex.name = name;
      tex.needsUpdate = true;
      return tex;
    }
  }

  const tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = colorSpace;
  tex.name = name;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates deterministic 512x512 albedo, normal, and roughness maps for the scorpion's
 * pitted obsidian-brown chitin carapace with amber-ochre desert dust in recesses.
 * Total texture memory: 3 * 512 * 512 * 4 = 3,145,728 bytes (3.0 MB <= 4 MB budget).
 */
export function createScorpionMaterials(seed: number): ScorpionMaterialSet {
  const s = seed >>> 0;
  const size = SCORPION_TEX_SIZE;
  const pixelCount = size * size;
  const byteLen = pixelCount * 4;

  const heightBuf = new Float32Array(pixelCount);
  const albedoBuf = new Uint8Array(byteLen);
  const normalBuf = new Uint8Array(byteLen);
  const roughBuf = new Uint8Array(byteLen);

  const stMacro = hashString('scorpion_chitin_macro');
  const stPits = hashString('scorpion_chitin_pits');
  const stFine = hashString('scorpion_chitin_fine');
  const stDust = hashString('scorpion_chitin_dust');
  const stScratch = hashString('scorpion_chitin_scratch');

  const albedoMap = createBakedTexture(albedoBuf, size, THREE.SRGBColorSpace, 'scorpion_chitin_albedo');
  const normalMap = createBakedTexture(normalBuf, size, THREE.NoColorSpace, 'scorpion_chitin_normal');
  const roughnessMap = createBakedTexture(roughBuf, size, THREE.NoColorSpace, 'scorpion_chitin_roughness');

  // 1. Evaluate heightfield, albedo, and roughness per texel
  const strength = 3.2;
  fillRowsBudgeted(
    size,
    (y) => {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const idx = y * size + x;
        const p4 = idx * 4;

        // Broad chitin plates & subtle longitudinal ridges
        const macro = tileFbm(s, stMacro, u, v, 6, 3);
        // Granular chitin dimples / pitting visible in T-G & T-H closeups
        const cell = tileCellDist(s, stPits, u, v, 28);
        const pit = cell < 0.34 ? (0.34 - cell) / 0.34 : 0; // indented pits
        // Fine micro-grain & subtle directional scratches
        const fine = tileFbm(s, stFine, u, v, 32, 2);
        const scratchRaw = tileValueNoise(s, stScratch, u * 0.5 + v * 0.12, v * 4.0, 24);
        const scratch = scratchRaw > 0.88 ? (scratchRaw - 0.88) / 0.12 : 0;

        // Combined surface height in [0, 1]
        const h = Math.max(0, Math.min(1, 0.52 + (macro - 0.5) * 0.36 - pit * 0.34 + (fine - 0.5) * 0.12 - scratch * 0.16));
        heightBuf[idx] = h;

        // Desert dust accumulates in recessed pits & macro valleys
        const dustNoise = tileFbm(s, stDust, u, v, 8, 3);
        const crevice = Math.max(0, Math.min(1, (0.56 - h) * 2.2 + pit * 0.65));
        const dustMask = Math.max(0, Math.min(1, crevice * (0.45 + 0.75 * dustNoise)));

        // Base obsidian-brown / charcoal chitin: RGB around (26, 22, 20) with warm brown variation
        const baseR = 22 + macro * 14 + fine * 6;
        const baseG = 19 + macro * 11 + fine * 5;
        const baseB = 18 + macro * 9 + fine * 4;

        // Warm amber-ochre desert dust: RGB around (158, 124, 82)
        const dustR = 158;
        const dustG = 124;
        const dustB = 82;

        const mix = dustMask * 0.58;
        // Scratches expose slightly warmer dark chitin edge
        const scratchLift = scratch * 18;

        albedoBuf[p4] = clampByte(baseR * (1 - mix) + dustR * mix + scratchLift);
        albedoBuf[p4 + 1] = clampByte(baseG * (1 - mix) + dustG * mix + scratchLift * 0.85);
        albedoBuf[p4 + 2] = clampByte(baseB * (1 - mix) + dustB * mix + scratchLift * 0.65);
        albedoBuf[p4 + 3] = 255;

        // Roughness: convex chitin ridges are glossy (~0.24-0.36) to catch orange torch streaks;
        // pitted crevices and dusty pockets are rougher (~0.68-0.90).
        const rough = Math.max(0.18, Math.min(0.95, 0.28 + (1 - h) * 0.25 + dustMask * 0.48 + scratch * 0.18));
        const rByte = clampByte(rough * 255);
        roughBuf[p4] = rByte;
        roughBuf[p4 + 1] = rByte;
        roughBuf[p4 + 2] = rByte;
        roughBuf[p4 + 3] = 255;
      }
    },
    () => {
      commitRgbaToTexture(albedoMap, albedoBuf, size, size);
      commitRgbaToTexture(roughnessMap, roughBuf, size, size);
      // 2. Sobel normal map from heightfield (starts once heightBuf is complete)
      fillRowsBudgeted(
        size,
        (y) => {
          const ym = (y - 1 + size) % size;
          const yp = (y + 1) % size;
          for (let x = 0; x < size; x++) {
            const xm = (x - 1 + size) % size;
            const xp = (x + 1) % size;

            const hL = heightBuf[y * size + xm];
            const hR = heightBuf[y * size + xp];
            const hD = heightBuf[ym * size + x];
            const hU = heightBuf[yp * size + x];

            const dx = (hL - hR) * strength;
            const dy = (hD - hU) * strength;
            const dz = 1.0;
            const invLen = 1 / Math.hypot(dx, dy, dz);

            const p4 = (y * size + x) * 4;
            normalBuf[p4] = clampByte((dx * invLen * 0.5 + 0.5) * 255);
            normalBuf[p4 + 1] = clampByte((dy * invLen * 0.5 + 0.5) * 255);
            normalBuf[p4 + 2] = clampByte((dz * invLen * 0.5 + 0.5) * 255);
            normalBuf[p4 + 3] = 255;
          }
        },
        () => {
          commitRgbaToTexture(normalMap, normalBuf, size, size);
        },
        16,
      );
    },
    4,
  );

  // Shared PBR material definitions (strictly emissive = 0x000000: nothing on the scorpion glows)
  const carapace = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_carapace_mat',
    color: new THREE.Color(0xc8bfb6), // neutral slight warm tint multiplying albedoMap
    map: albedoMap,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap,
    roughness: 0.78, // modulated by roughnessMap (~0.22 on ridges, ~0.72 in dusty pits)
    metalness: 0.14,
    clearcoat: 0.62,
    clearcoatRoughness: 0.24,
    vertexColors: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const dorsal = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_dorsal_mat',
    color: new THREE.Color(0xd8c8b4), // slightly warmer dusty dorsal tone matching S09/T-G/T-H
    map: albedoMap,
    normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap,
    roughness: 0.88,
    metalness: 0.10,
    clearcoat: 0.48,
    clearcoatRoughness: 0.30,
    vertexColors: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const telson = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_telson_mat',
    color: new THREE.Color(0x6b281e), // dark red-brown venomous vesicle & stinger
    map: albedoMap,
    normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap,
    roughness: 0.58,
    metalness: 0.12,
    clearcoat: 0.80,
    clearcoatRoughness: 0.16,
    vertexColors: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const joint = new THREE.MeshStandardMaterial({
    name: 'scorpion_joint_mat',
    color: new THREE.Color(0x5e5347), // pale dusty intersegmental membrane
    roughness: 0.86,
    metalness: 0.02,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const eye = new THREE.MeshPhysicalMaterial({
    name: 'scorpion_eye_mat',
    color: new THREE.Color(0x080707),
    roughness: 0.05,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  const textureMemoryBytes = byteLen * 3; // 3 RGBA 512x512 maps = 3,145,728 bytes (3.0 MB)

  return {
    carapace,
    dorsal,
    telson,
    joint,
    eye,
    albedoMap,
    normalMap,
    roughnessMap,
    textureMemoryBytes,
    dispose() {
      carapace.dispose();
      dorsal.dispose();
      telson.dispose();
      joint.dispose();
      eye.dispose();
      albedoMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}
