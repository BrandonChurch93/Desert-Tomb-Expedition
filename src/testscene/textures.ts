// The test textures of the heavy test scene: made by seeded code, never from picture files.
// Their sizes come from the hall's size (world/layout.json) and from quality.measures.texelsPerPixelMin at the
// judged still size (formats.sceneStill). The arithmetic is written down in texturePlan().
import * as THREE from 'three';
import { hashInts, hashString, mix32 } from '../core/random';
import type { Hall } from './hall';

export interface TexturePlan {
  arithmetic: string[];
  focalPx: number;
  wall: { panelsPerSide: number; panelLengthM: number; panelHeightM: number; nearestDepthM: number; pixelsPerMetre: number; texelsPerMetreNeeded: number; neededPx: [number, number]; sizePx: [number, number] };
  floor: { tileM: number; nearestDepthM: number; pixelsPerMetre: number; neededPx: number; sizePx: number };
  pillar: { neededPx: [number, number]; sizePx: [number, number] };
  maxTextureSize: number;
  textureMbFilm: number;
  textureMbRough: number;
}

const pow2 = (n: number) => 2 ** Math.ceil(Math.log2(n));
const r1 = (n: number) => Math.round(n * 10) / 10;

export function texturePlan(config: any, hall: Hall, maxTextureSize: number): TexturePlan {
  const W = config.formats.sceneStill.width, H = config.formats.sceneStill.height;
  const fov = config.formats.captureFovDegrees;
  const tpp = config.quality.measures.texelsPerPixelMin;
  const eye = config.walk.eyeHeightM;
  const tanV = Math.tan((fov * Math.PI) / 360);
  const tanH = tanV * (W / H);
  const focalPx = H / 2 / tanV;
  const a: string[] = [];
  a.push(`Judged still: ${W}x${H} (formats.sceneStill), field of view ${fov} degrees (formats.captureFovDegrees, read as the vertical angle), texelsPerPixelMin ${tpp}.`);
  a.push(`A surface that faces the view at depth d metres covers focal/d pixels a metre, focal = (${H}/2)/tan(${fov}/2) = ${r1(focalPx)} px.`);
  // Side walls, seen by a walker on the aisle's centre line.
  const half = hall.width / 2;
  const dWall = half / tanH;
  const ppmWall = focalPx / dWall;
  const tpmWall = ppmWall * tpp;
  const panels = Math.ceil(hall.length / hall.height);
  const panelLen = hall.length / panels;
  const needWall: [number, number] = [Math.ceil(panelLen * tpmWall), Math.ceil(hall.height * tpmWall)];
  const sizeWall: [number, number] = [Math.min(pow2(needWall[0]), maxTextureSize), Math.min(pow2(needWall[1]), maxTextureSize)];
  a.push(`Hall (world/layout.json, gallery of kings): ${r1(hall.width)} m wide, ${r1(hall.height)} m high, ${r1(hall.length)} m long.`);
  a.push(`Side wall: from the aisle's centre line a wall point enters the frame at its side edge, at depth (${r1(hall.width)}/2)/tan(hfov/2) = ${half}/${tanH.toFixed(4)} = ${dWall.toFixed(2)} m. There the wall's height covers ${r1(focalPx)}/${dWall.toFixed(2)} = ${r1(ppmWall)} px a metre, so it needs ${r1(tpmWall)} texels a metre.`);
  a.push(`The wall is cut into ${panels} panels a side, each ${panelLen.toFixed(2)} m x ${r1(hall.height)} m: ${needWall[0]} x ${needWall[1]} texels needed, held as ${sizeWall[0]} x ${sizeWall[1]} (next power of two, at most MAX_TEXTURE_SIZE ${maxTextureSize}).`);
  // Floor, seen at the bottom edge of the frame from eye height.
  const dFloor = eye / tanV;
  const ppmFloor = focalPx / dFloor;
  const tile = hall.width / 2;
  const needFloor = Math.ceil(tile * ppmFloor * tpp);
  const sizeFloor = Math.min(pow2(needFloor), maxTextureSize);
  a.push(`Floor: with a level view from walk.eyeHeightM (${eye} m) the floor enters the frame at depth ${eye}/tan(${fov}/2) = ${dFloor.toFixed(2)} m, ${r1(ppmFloor)} px a metre across. A tile of ${r1(tile)} m (half the hall's width), repeated, needs ${needFloor} texels: held as ${sizeFloor} x ${sizeFloor}.`);
  // Pillars: one shared map; the pillar's round and its height at the wall's nearest depth.
  const pil = hall.pillars[0];
  const round = pil ? Math.PI * pil.size[0] : 3;
  const tall = pil ? pil.size[1] : hall.height;
  const needPil: [number, number] = [Math.ceil(round * tpmWall), Math.ceil(tall * tpmWall)];
  const sizePil: [number, number] = [Math.min(pow2(needPil[0]), maxTextureSize), Math.min(pow2(needPil[1]), maxTextureSize)];
  a.push(`Pillar: ${round.toFixed(2)} m round and ${r1(tall)} m tall at the same ${r1(tpmWall)} texels a metre: ${needPil[0]} x ${needPil[1]} needed, held as ${sizePil[0]} x ${sizePil[1]} (one map shared by all pillars in the test).`);
  const mb = (w: number, h: number) => (w * h * 4 * 4) / 3 / 2 ** 20; // RGBA8 with its mip chain
  const film = panels * 2 * mb(sizeWall[0], sizeWall[1]) + mb(sizeFloor, sizeFloor) + mb(sizePil[0], sizePil[1]) + 2 * mb(1024, 1024);
  const rough = panels * 2 * mb(sizeWall[0] / 2, sizeWall[1] / 2) + mb(sizeFloor / 2, sizeFloor / 2) + mb(sizePil[0] / 2, sizePil[1] / 2) + 2 * mb(512, 512);
  a.push(`Texture memory, RGBA8 with mips: film and preview tiers ${r1(film)} MB; rough tier (half size on each side, "the smaller set of assets") ${r1(rough)} MB.`);
  a.push(`Limit of the rule: it is worked out for a walker on the aisle's centre line. A walker ${r1(1)} m from a wall would need ${r1(focalPx * tpp)} texels a metre (${Math.ceil(hall.height * focalPx * tpp)} texels over the wall's height), which no single map of ${maxTextureSize} holds: close views need a repeating detail layer.`);
  return {
    arithmetic: a, focalPx,
    wall: { panelsPerSide: panels, panelLengthM: panelLen, panelHeightM: hall.height, nearestDepthM: dWall, pixelsPerMetre: ppmWall, texelsPerMetreNeeded: tpmWall, neededPx: needWall, sizePx: sizeWall },
    floor: { tileM: tile, nearestDepthM: dFloor, pixelsPerMetre: ppmFloor, neededPx: needFloor, sizePx: sizeFloor },
    pillar: { neededPx: needPil, sizePx: sizePil },
    maxTextureSize, textureMbFilm: film, textureMbRough: rough,
  };
}

// ---- seeded painting -------------------------------------------------------------------------------------------

const PALETTE: [number, number, number][] = [
  [156, 58, 34], [38, 84, 140], [58, 120, 96], [214, 160, 56], [30, 26, 24], [226, 208, 172], [120, 36, 30], [70, 110, 150],
];

/** Coarse smooth noise on a grid, sampled bilinearly: values 0..255. */
function coarseGrid(seed: number, salt: number, cells: number): Uint8Array {
  const g = new Uint8Array((cells + 1) * (cells + 1));
  for (let i = 0; i < g.length; i++) g[i] = mix32(seed ^ Math.imul(i + 1, 0x9e3779b1) ^ salt) & 255;
  // wrap the edges so a repeating tile has no seam
  for (let y = 0; y <= cells; y++) g[y * (cells + 1) + cells] = g[y * (cells + 1)];
  for (let x = 0; x <= cells; x++) g[cells * (cells + 1) + x] = g[x];
  return g;
}

function makeTexture(data: Uint8Array, w: number, h: number, srgb: boolean, repeat: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/** A painted wall panel: registers of figures and signs on plaster, worn. */
export function paintedPanel(seed: number, panel: number, w: number, h: number): THREE.DataTexture {
  const data = new Uint8Array(w * h * 4);
  const salt = hashInts(seed, hashString('testscene.wall'), panel);
  const cells = 32;
  const grid = coarseGrid(seed, salt, cells);
  const bands = 6;
  const bandH = h / bands;
  // per band: how many cells, and each cell's shape and colour
  const perBand: { n: number; shape: Uint8Array; colour: Uint8Array; colour2: Uint8Array }[] = [];
  for (let b = 0; b < bands; b++) {
    const n = 5 + (hashInts(salt, b) % 6);
    const shape = new Uint8Array(n), colour = new Uint8Array(n), colour2 = new Uint8Array(n);
    for (let c = 0; c < n; c++) { const hh = hashInts(salt, b, c); shape[c] = hh & 7; colour[c] = (hh >>> 3) % PALETTE.length; colour2[c] = (hh >>> 9) % PALETTE.length; }
    perBand.push({ n, shape, colour, colour2 });
  }
  const gx = cells / w, gy = cells / h;
  for (let y = 0; y < h; y++) {
    const b = Math.min(bands - 1, Math.floor(y / bandH));
    const v = y / bandH - b; // 0..1 inside the band
    const band = perBand[b];
    const fy = y * gy; const iy = Math.floor(fy); const ty = fy - iy;
    const row0 = iy * (cells + 1), row1 = (iy + 1) * (cells + 1);
    const edge = v < 0.035 || v > 0.965;
    let o = y * w * 4;
    for (let x = 0; x < w; x++, o += 4) {
      const fx = x * gx; const ix = Math.floor(fx); const tx = fx - ix;
      const top = grid[row0 + ix] + (grid[row0 + ix + 1] - grid[row0 + ix]) * tx;
      const bot = grid[row1 + ix] + (grid[row1 + ix + 1] - grid[row1 + ix]) * tx;
      const coarse = (top + (bot - top) * ty) / 255; // 0..1
      let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + salt;
      n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
      const fine = (n & 255) / 255;
      let r = 196, g = 164, bl = 116; // plaster
      if (edge) { r = 110; g = 34; bl = 28; }
      else {
        const cu = (x / w) * band.n; const c = Math.min(band.n - 1, Math.floor(cu)); const u = cu - c;
        const s = band.shape[c];
        let inside = false, second = false;
        const du = u - 0.5, dv = v - 0.5;
        if (s === 0) inside = Math.abs(du) < 0.16 && Math.abs(dv) < 0.36; // a standing figure
        else if (s === 1) inside = du * du * 6 + dv * dv * 5 < 0.6; // a disc
        else if (s === 2) { inside = Math.abs(du) < 0.38 && Math.abs(dv) < 0.34; second = Math.floor(v * 9) % 2 === 0; } // bars
        else if (s === 3) inside = Math.abs(du) < (0.42 - Math.abs(dv)) * 0.8 && Math.abs(dv) < 0.4; // a diamond
        else if (s === 4) { inside = Math.abs(du) < 0.3 && Math.abs(dv) < 0.4 && (Math.floor(u * 8) + Math.floor(v * 10)) % 2 === 0; } // signs in rows
        else if (s === 5) { inside = Math.abs(du) < 0.22 && dv > -0.38 && dv < 0.1; second = dv < -0.2; if (!inside) inside = du * du + (dv - 0.24) * (dv - 0.24) < 0.016; } // a crowned head
        if (inside) { const p = PALETTE[second ? band.colour2[c] : band.colour[c]]; r = p[0]; g = p[1]; bl = p[2]; }
      }
      // wear: the paint thins where the coarse noise is low, and chips to plaster
      const chip = coarse < 0.24 && fine > 0.35;
      if (chip) { r = 188; g = 160; bl = 118; }
      const k = 0.72 + 0.28 * coarse + (fine - 0.5) * 0.07;
      data[o] = Math.max(0, Math.min(255, r * k)); data[o + 1] = Math.max(0, Math.min(255, g * k)); data[o + 2] = Math.max(0, Math.min(255, bl * k)); data[o + 3] = 255;
    }
  }
  return makeTexture(data, w, h, true, false);
}

/** A repeating floor of worn flagstones. */
export function flagstoneTile(seed: number, size: number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const salt = hashInts(seed, hashString('testscene.floor'));
  const cells = 32; const grid = coarseGrid(seed, salt, cells);
  const rows = 8; const rowH = size / rows; const g = cells / size;
  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / rowH); const v = y / rowH - row;
    const shift = (row & 1) * 0.5;
    const fy = y * g; const iy = Math.floor(fy); const ty = fy - iy; const r0 = iy * (cells + 1), r1 = (iy + 1) * (cells + 1);
    let o = y * size * 4;
    for (let x = 0; x < size; x++, o += 4) {
      const cu = (x / size) * rows + shift; const col = Math.floor(cu) % rows; const u = cu - Math.floor(cu);
      const fx = x * g; const ix = Math.floor(fx); const tx = fx - ix;
      const top = grid[r0 + ix] + (grid[r0 + ix + 1] - grid[r0 + ix]) * tx; const bot = grid[r1 + ix] + (grid[r1 + ix + 1] - grid[r1 + ix]) * tx;
      const coarse = (top + (bot - top) * ty) / 255;
      let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + salt; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
      const fine = (n & 255) / 255;
      const gap = u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98;
      const tint = 0.8 + 0.2 * ((hashInts(salt, row, col) & 255) / 255);
      const k = gap ? 0.35 : tint * (0.75 + 0.25 * coarse) + (fine - 0.5) * 0.08;
      data[o] = Math.min(255, 150 * k); data[o + 1] = Math.min(255, 128 * k); data[o + 2] = Math.min(255, 98 * k); data[o + 3] = 255;
    }
  }
  return makeTexture(data, size, size, true, true);
}

/** A pillar's painted and gilded bands. */
export function pillarBands(seed: number, w: number, h: number): THREE.DataTexture {
  const data = new Uint8Array(w * h * 4);
  const salt = hashInts(seed, hashString('testscene.pillar'));
  const bands = 14;
  for (let y = 0; y < h; y++) {
    const b = Math.floor((y / h) * bands); const v = (y / h) * bands - b;
    const hh = hashInts(salt, b); const p = PALETTE[hh % PALETTE.length]; const q = PALETTE[(hh >>> 5) % PALETTE.length];
    const n = 6 + ((hh >>> 9) % 10);
    let o = y * w * 4;
    for (let x = 0; x < w; x++, o += 4) {
      const u = ((x / w) * n) % 1;
      let m = Math.imul(x, 374761393) + Math.imul(y, 668265263) + salt; m = Math.imul(m ^ (m >>> 13), 1274126177); m ^= m >>> 16;
      const fine = 0.9 + ((m & 255) / 255) * 0.1;
      const c = v < 0.08 || v > 0.92 ? PALETTE[3] : (Math.abs(u - 0.5) < 0.25 && Math.abs(v - 0.5) < 0.3 ? q : p);
      data[o] = c[0] * fine; data[o + 1] = c[1] * fine; data[o + 2] = c[2] * fine; data[o + 3] = 255;
    }
  }
  return makeTexture(data, w, h, true, true);
}

/** A repeating relief of worn stone and hammered metal, as a tangent-space normal map. */
export function reliefNormalTile(seed: number, size: number, strength: number): THREE.DataTexture {
  const salt = hashInts(seed, hashString('testscene.relief'));
  const height = new Float32Array(size * size);
  const cellsA = 16, cellsB = 64;
  const ga = coarseGrid(seed, salt, cellsA), gb = coarseGrid(seed, salt ^ 0x5bd1e995, cellsB);
  const sample = (grid: Uint8Array, cells: number, x: number, y: number) => {
    const fx = (x * cells) / size, fy = (y * cells) / size; const ix = Math.floor(fx), iy = Math.floor(fy); const tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const r0 = iy * (cells + 1), r1 = (iy + 1) * (cells + 1);
    const top = grid[r0 + ix] + (grid[r0 + ix + 1] - grid[r0 + ix]) * sx; const bot = grid[r1 + ix] + (grid[r1 + ix + 1] - grid[r1 + ix]) * sx;
    return (top + (bot - top) * sy) / 255;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) height[y * size + x] = sample(ga, cellsA, x, y) * 0.65 + sample(gb, cellsB, x, y) * 0.35;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const yu = ((y + size - 1) % size) * size, yd = ((y + 1) % size) * size;
    for (let x = 0; x < size; x++) {
      const dx = (height[y * size + ((x + 1) % size)] - height[y * size + ((x + size - 1) % size)]) * strength;
      const dy = (height[yd + x] - height[yu + x]) * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const o = (y * size + x) * 4;
      data[o] = (-dx * inv * 0.5 + 0.5) * 255; data[o + 1] = (-dy * inv * 0.5 + 0.5) * 255; data[o + 2] = (inv * 0.5 + 0.5) * 255; data[o + 3] = 255;
    }
  }
  return makeTexture(data, size, size, false, true);
}

/** A soft round spot (for lit air) or a flame's teardrop, as premultiplied light on black. */
export function softSpot(size: number, flame: boolean): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size * 2 - 1; let v = (y + 0.5) / size * 2 - 1;
    let d: number;
    if (flame) { const wide = 0.55 * (1 - Math.max(0, v) * 0.75) * (v < -0.6 ? Math.max(0, (v + 1) / 0.4) : 1); d = Math.sqrt((u / Math.max(wide, 1e-3)) ** 2 + (v * 0.95) ** 2); }
    else d = Math.sqrt(u * u + v * v);
    const a = Math.max(0, 1 - d); const k = a * a * (3 - 2 * a);
    const o = (y * size + x) * 4; const b = Math.round(k * 255);
    data[o] = b; data[o + 1] = b; data[o + 2] = b; data[o + 3] = 255;
  }
  const t = makeTexture(data, size, size, false, false);
  return t;
}
