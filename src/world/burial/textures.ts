// Deterministic procedural PBR textures (albedo, roughness, bump) for Area 8 (The burial chamber).
// Uses hashInts / hashString / toUnit from src/core/random.ts only (zero Math.random, zero external URLs).
// Creates THREE.DataTexture directly from RGBA Uint8Arrays for 100% identical headless & browser output.

import * as THREE from 'three';
import { hashInts, hashString, toUnit } from '../../core/random';
import { fillRowsBudgeted } from '../../core/deferUpload';
import { BURIAL_TIER_CONFIG, type BurialTier } from './spec';

export interface PbrTextureSet {
  readonly map: THREE.DataTexture;
  readonly roughnessMap: THREE.DataTexture;
  readonly bumpMap: THREE.DataTexture;
  readonly byteSize: number;
}

export interface BurialTextureAtlas {
  readonly goldWall: PbrTextureSet;
  readonly graniteSarcophagus: PbrTextureSet;
  readonly graniteLid: PbrTextureSet;
  readonly starCeiling: PbrTextureSet;
  readonly sandstoneFloor: PbrTextureSet;
  readonly hieroglyphStone: PbrTextureSet;
  readonly maskGold: PbrTextureSet;
  readonly agedWood: PbrTextureSet;
  readonly totalBytes: number;
  readonly dispose: () => void;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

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

function fbmTiled(seed: number, streamHash: number, u: number, v: number, basePeriod: number): number {
  const n1 = tiledNoise2D(seed, streamHash, u, v, basePeriod);
  const n2 = tiledNoise2D(seed, streamHash ^ 0x2f6e2b1, u, v, basePeriod * 2);
  const n3 = tiledNoise2D(seed, streamHash ^ 0x517cc1b, u, v, basePeriod * 4);
  return n1 * 0.56 + n2 * 0.3 + n3 * 0.14;
}

function makeDataTexture(
  rgba: Uint8Array,
  size: number,
  colorSpace: THREE.ColorSpace,
  repeatX = 1,
  repeatY = 1,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function buildPbrSet(
  size: number,
  repeatX: number,
  repeatY: number,
  generator: (u: number, v: number, px: number, py: number) => {
    r: number;
    g: number;
    b: number;
    rough: number;
    bump: number;
  },
): PbrTextureSet {
  const byteLen = size * size * 4;
  const albedo = new Uint8Array(byteLen);
  const rough = new Uint8Array(byteLen);
  const bump = new Uint8Array(byteLen);

  const map = makeDataTexture(albedo, size, THREE.SRGBColorSpace, repeatX, repeatY);
  const roughnessMap = makeDataTexture(rough, size, THREE.NoColorSpace, repeatX, repeatY);
  const bumpMap = makeDataTexture(bump, size, THREE.NoColorSpace, repeatX, repeatY);

  fillRowsBudgeted(
    size,
    (py) => {
      const v = (py + 0.5) / size;
      for (let px = 0; px < size; px++) {
        const u = (px + 0.5) / size;
        const idx = (py * size + px) * 4;
        const sample = generator(u, v, px, py);

        albedo[idx] = clampByte(sample.r);
        albedo[idx + 1] = clampByte(sample.g);
        albedo[idx + 2] = clampByte(sample.b);
        albedo[idx + 3] = 255;

        const rv = clampByte(sample.rough * 255);
        rough[idx] = rv;
        rough[idx + 1] = rv;
        rough[idx + 2] = rv;
        rough[idx + 3] = 255;

        const bv = clampByte(sample.bump * 255);
        bump[idx] = bv;
        bump[idx + 1] = bv;
        bump[idx + 2] = bv;
        bump[idx + 3] = 255;
      }
    },
    () => {
      map.needsUpdate = true;
      roughnessMap.needsUpdate = true;
      bumpMap.needsUpdate = true;
    },
  );

  return {
    map,
    roughnessMap,
    bumpMap,
    byteSize: byteLen * 3,
  };
}

/** Evaluates a crisp 5-point star mask centered at (cx, cy) with outer radius R. */
function starMask5(dx: number, dy: number, outerR: number): number {
  const r = Math.hypot(dx, dy);
  if (r > outerR) return 0;
  const angle = Math.atan2(dy, dx) + Math.PI / 2;
  const sector = ((((angle % ((2 * Math.PI) / 5)) + (2 * Math.PI) / 5) % ((2 * Math.PI) / 5)));
  const halfSector = Math.PI / 5;
  const distFromTip = Math.abs(sector - halfSector) / halfSector; // 0 at valley, 1 at tip
  const starEdge = outerR * (0.42 + 0.58 * Math.pow(distFromTip, 1.35));
  if (r <= starEdge) return 1.0;
  return Math.max(0, 1 - (r - starEdge) / (outerR * 0.12));
}

export function createBurialTextureAtlas(seed: number, tier: BurialTier): BurialTextureAtlas {
  const size = BURIAL_TIER_CONFIG[tier].textureSize;

  const hGoldWall = hashString('burial.tex.goldWall');
  const hGranite = hashString('burial.tex.granite');
  const hGraniteLid = hashString('burial.tex.graniteLid');
  const hStar = hashString('burial.tex.starCeiling');
  const hFloor = hashString('burial.tex.sandstoneFloor');
  const hHiero = hashString('burial.tex.hieroglyphStone');
  const hMaskGold = hashString('burial.tex.maskGold');
  const hWood = hashString('burial.tex.agedWood');

  // 1. Hammered gold sheet wall panels with seams, dents, and lower fire soot
  const goldWall = buildPbrSet(size, 1, 1, (u, v) => {
    const dimple = fbmTiled(seed, hGoldWall, u, v, 10);
    const fineHammer = tiledNoise2D(seed, hGoldWall ^ 0x91a, u, v, 32);
    const scratch = tiledNoise2D(seed, hGoldWall ^ 0x44b, u * 4, v * 0.5, 16);

    // Panel grid: 4 columns x 2 rows of hammered gold sheets
    const colFrac = (u * 4) % 1;
    const rowFrac = (v * 2) % 1;
    const seam =
      colFrac < 0.018 || colFrac > 0.982 || rowFrac < 0.022 || rowFrac > 0.978 ? 1.0 : 0.0;

    // Soot plumes rising from lower fire channel (v near 0)
    const sootNoise = fbmTiled(seed, hGoldWall ^ 0x771, u, v * 0.8, 6);
    const sootHeight = Math.max(0, 1 - v * 2.15);
    const soot = Math.min(0.72, sootHeight * sootHeight * (0.55 + sootNoise * 0.75));

    const goldShade = 0.84 + dimple * 0.24 + (fineHammer - 0.5) * 0.1;
    const seamDark = 1 - seam * 0.58;
    const sootMul = 1 - soot;

    const r = 242 * goldShade * seamDark * sootMul + 28 * soot;
    const g = 192 * goldShade * seamDark * sootMul + 22 * soot;
    const b = 76 * goldShade * seamDark * sootMul + 18 * soot;

    const rough = Math.min(
      0.92,
      Math.max(0.16, 0.24 + (1 - dimple) * 0.12 + scratch * 0.06 + seam * 0.35 + soot * 0.55),
    );
    const bump = Math.max(0, Math.min(1, 0.52 + (dimple - 0.5) * 0.38 - seam * 0.42 + (fineHammer - 0.5) * 0.14));

    return { r, g, b, rough, bump };
  });

  // 2. Black speckled granite sarcophagus with red-and-gold zigzag frieze near upper rim
  const graniteSarcophagus = buildPbrSet(size, 2, 1, (u, v) => {
    const base = fbmTiled(seed, hGranite, u, v, 8);
    const speck1 = tiledNoise2D(seed, hGranite ^ 0x123, u, v, 48);
    const speck2 = tiledNoise2D(seed, hGranite ^ 0x456, u, v, 96);
    const isSpeck = speck1 > 0.82 || speck2 > 0.88 ? 1 : 0;

    let r = 24 + base * 16 + isSpeck * 98;
    let g = 25 + base * 16 + isSpeck * 92;
    let b = 29 + base * 18 + isSpeck * 82;
    let rough = 0.36 + (1 - base) * 0.18 + isSpeck * 0.12;
    let bump = 0.5 + (base - 0.5) * 0.22 + isSpeck * 0.14;

    // Zigzag frieze band along upper 74%..88% of wall height
    if (v >= 0.74 && v <= 0.88) {
      const border = v < 0.76 || v > 0.86;
      const zt = ((u * 12) % 1);
      const tri = zt < 0.5 ? zt * 2 : (1 - zt) * 2;
      const bandV = (v - 0.76) / 0.1;
      const onZig = Math.abs(bandV - tri) < 0.14;
      if (border) {
        r = 198;
        g = 152;
        b = 64;
        rough = 0.34;
        bump = 0.72;
      } else if (onZig) {
        r = 224;
        g = 198;
        b = 148;
        rough = 0.48;
        bump = 0.78;
      } else if (bandV > tri) {
        r = 132;
        g = 38;
        b = 26;
        rough = 0.58;
        bump = 0.38;
      }
    }

    return { r, g, b, rough, bump };
  });

  // 3. Sliding granite lid with pale chalky scrape marks along +x slide direction
  const graniteLid = buildPbrSet(size, 1, 1, (u, v) => {
    const base = fbmTiled(seed, hGraniteLid, u, v, 8);
    const speck = tiledNoise2D(seed, hGraniteLid ^ 0x789, u, v, 56) > 0.83 ? 1 : 0;
    const scrapeBand = fbmTiled(seed, hGraniteLid ^ 0xabc, u * 0.6, v * 5.0, 6);
    const edgeFocus = Math.max(0, 1 - Math.abs(u - 0.22) * 3.2);
    const scrape = Math.max(0, (scrapeBand - 0.54) * 2.2) * (0.35 + edgeFocus * 0.65);

    const r = 24 + base * 16 + speck * 96 + scrape * 168;
    const g = 25 + base * 16 + speck * 90 + scrape * 160;
    const b = 29 + base * 18 + speck * 82 + scrape * 145;
    const rough = Math.min(0.92, 0.36 + (1 - base) * 0.16 + scrape * 0.52);
    const bump = Math.max(0, Math.min(1, 0.5 + (base - 0.5) * 0.2 - scrape * 0.26));

    return { r, g, b, rough, bump };
  });

  // 4. Deep midnight-blue star ceiling & star frieze band with gold 5-point stars
  const starCeiling = buildPbrSet(size, 2, 2, (u, v) => {
    const paint = fbmTiled(seed, hStar, u, v, 8);
    const crack = tiledNoise2D(seed, hStar ^ 0x331, u, v, 20) > 0.94 ? 0.35 : 0;

    // 6x6 staggered grid of gold stars
    const gx = u * 6;
    const gy = v * 6;
    const row = Math.floor(gy);
    const shiftedX = gx + (row % 2 === 0 ? 0 : 0.5);
    const cx = (shiftedX % 1) - 0.5;
    const cy = (gy % 1) - 0.5;
    const star = starMask5(cx, cy, 0.22);

    const blueR = 14 + paint * 14;
    const blueG = 28 + paint * 22;
    const blueB = 60 + paint * 34;

    const r = blueR * (1 - star) + 236 * star - crack * 12;
    const g = blueG * (1 - star) + 190 * star - crack * 14;
    const b = blueB * (1 - star) + 78 * star - crack * 16;
    const rough = 0.74 * (1 - star) + 0.26 * star + crack * 0.2;
    const bump = 0.48 + star * 0.28 - crack * 0.35;

    return { r, g, b, rough, bump };
  });

  // 5. Buff sandstone flagstones with mortar joints & drifted pale sand
  const sandstoneFloor = buildPbrSet(size, 3, 3, (u, v) => {
    const grain = fbmTiled(seed, hFloor, u, v, 10);
    const grit = tiledNoise2D(seed, hFloor ^ 0x55a, u, v, 40);

    const row = Math.floor(v * 4);
    const colU = (u * 3 + (row % 2 === 0 ? 0 : 0.5)) % 1;
    const rowV = (v * 4) % 1;
    const joint = colU < 0.032 || colU > 0.968 || rowV < 0.038 || rowV > 0.962 ? 1.0 : 0.0;

    const sandDust = Math.max(0, (grain - 0.58) * 1.4);
    const shade = 0.8 + grain * 0.28 + (grit - 0.5) * 0.1;

    const r = (132 * shade * (1 - joint * 0.42)) * (1 - sandDust * 0.45) + 198 * sandDust * 0.45;
    const g = (112 * shade * (1 - joint * 0.44)) * (1 - sandDust * 0.45) + 166 * sandDust * 0.45;
    const b = (86 * shade * (1 - joint * 0.45)) * (1 - sandDust * 0.45) + 118 * sandDust * 0.45;
    const rough = Math.min(0.96, 0.84 + joint * 0.1 + sandDust * 0.08);
    const bump = Math.max(0, Math.min(1, 0.55 + (grain - 0.5) * 0.28 - joint * 0.45));

    return { r, g, b, rough, bump };
  });

  // 6. Carved hieroglyph sandstone (invented geometric glyph registers, never readable text)
  const hieroglyphStone = buildPbrSet(size, 2, 1, (u, v) => {
    const stone = fbmTiled(seed, hHiero, u, v, 8);
    const regRow = Math.floor(v * 4);
    const regCol = Math.floor(u * 8);
    const cu = (u * 8) % 1;
    const cv = (v * 4) % 1;

    // Horizontal register divider lines
    const divider = cv < 0.08 || cv > 0.92;
    const glyphKind = hashInts(seed, hHiero, regCol, regRow) % 4;
    let carved = 0;

    if (!divider) {
      const dx = cu - 0.5;
      const dy = cv - 0.5;
      const d = Math.hypot(dx, dy);
      if (glyphKind === 0) {
        // Sun-ring glyph
        carved = (d > 0.18 && d < 0.3) || d < 0.09 ? 1 : 0;
      } else if (glyphKind === 1) {
        // Chevron + vertical staff
        carved = Math.abs(dx) < 0.07 || Math.abs(dy + Math.abs(dx) * 0.8 - 0.15) < 0.08 ? 1 : 0;
      } else if (glyphKind === 2) {
        // Twin vertical reeds + crescent
        carved =
          (Math.abs(Math.abs(dx) - 0.16) < 0.05 && Math.abs(dy) < 0.32) ||
          (dy < -0.15 && d < 0.28 && d > 0.16)
            ? 1
            : 0;
      } else {
        // Stepped altar / lozenge
        carved = Math.abs(dx) + Math.abs(dy) < 0.32 && Math.abs(dx) + Math.abs(dy) > 0.17 ? 1 : 0;
      }
    }

    const groove = divider ? 0.8 : carved * 0.72;
    const r = (128 + stone * 32) * (1 - groove * 0.36);
    const g = (108 + stone * 26) * (1 - groove * 0.38);
    const b = (82 + stone * 20) * (1 - groove * 0.4);
    const rough = 0.82 + groove * 0.12;
    const bump = 0.58 + (stone - 0.5) * 0.22 - groove * 0.42;

    return { r, g, b, rough, bump };
  });

  // 7. Hero royal hammered gold for the burial mask
  const maskGold = buildPbrSet(size, 1, 1, (u, v) => {
    const sheen = fbmTiled(seed, hMaskGold, u, v, 8);
    const micro = tiledNoise2D(seed, hMaskGold ^ 0x621, u, v, 36);
    const scratch = tiledNoise2D(seed, hMaskGold ^ 0x842, u * 6, v, 18);

    const shade = 0.9 + sheen * 0.16 + (micro - 0.5) * 0.06;
    const r = 248 * shade;
    const g = 202 * shade;
    const b = 82 * shade;
    const rough = Math.max(0.14, Math.min(0.32, 0.17 + (1 - sheen) * 0.08 + scratch * 0.05));
    const bump = 0.52 + (sheen - 0.5) * 0.18 + (micro - 0.5) * 0.1;

    return { r, g, b, rough, bump };
  });

  // 8. Aged dark chest wood with horizontal grain & dust
  const agedWood = buildPbrSet(size, 1, 1, (u, v) => {
    const grain = fbmTiled(seed, hWood, u * 0.5, v * 4.5, 8);
    const plank = ((v * 5) % 1) < 0.04 ? 1 : 0;
    const shade = 0.75 + grain * 0.4;

    const r = 74 * shade * (1 - plank * 0.45);
    const g = 56 * shade * (1 - plank * 0.45);
    const b = 40 * shade * (1 - plank * 0.45);
    const rough = 0.86 + plank * 0.08;
    const bump = 0.52 + (grain - 0.5) * 0.28 - plank * 0.35;

    return { r, g, b, rough, bump };
  });

  const allSets = [
    goldWall,
    graniteSarcophagus,
    graniteLid,
    starCeiling,
    sandstoneFloor,
    hieroglyphStone,
    maskGold,
    agedWood,
  ];
  const totalBytes = allSets.reduce((sum, s) => sum + s.byteSize, 0);

  return {
    goldWall,
    graniteSarcophagus,
    graniteLid,
    starCeiling,
    sandstoneFloor,
    hieroglyphStone,
    maskGold,
    agedWood,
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
