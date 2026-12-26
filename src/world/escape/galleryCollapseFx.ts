/**
 * Gallery collapse rear wall torches & warm firelight glow for Escape (SR3 12).
 *
 * Mounted directly on the ancestor `THREE.Scene` ONLY during active interior
 * gallery collapse (`active && 0.05 < progress < 0.85`), and restored cleanly
 * whenever inactive or outside that range so all pre-escape gallery, scorpion,
 * and exterior views stay byte-identical:
 * - Places warm additive flame sprites at each rear bronze sconce bowl
 *   (pillars 5..9, left & right).
 * - Projects warm firelight wall-wash & sconce-halo pools via a single merged
 *   additive mesh (zero extra dynamic PointLights, avoiding PBR fragment cost).
 */

import * as THREE from 'three';
import { ESCAPE_FLAGSTONE_COLOR_SCALE, type OwnedEscapeCollapseAssets } from './collapseAssets';

const GALLERY_REAR_TORCH_Z: ReadonlyArray<{ pillar: number; z: number }> = [
  { pillar: 5, z: -87.85 },
  { pillar: 6, z: -91.35 },
  { pillar: 7, z: -94.85 },
  { pillar: 8, z: -98.35 },
  { pillar: 9, z: -101.85 },
];

function findAncestorScene(obj: THREE.Object3D): THREE.Scene | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if ((cur as THREE.Scene).isScene) return cur as THREE.Scene;
    cur = cur.parent;
  }
  return null;
}

function createTorchFlameTexture(): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const g1 = ctx.createRadialGradient(w * 0.5, h * 0.62, 2, w * 0.5, h * 0.54, w * 0.48);
  g1.addColorStop(0.0, 'rgba(255, 252, 220, 1.0)');
  g1.addColorStop(0.28, 'rgba(255, 195, 78, 0.92)');
  g1.addColorStop(0.62, 'rgba(245, 108, 22, 0.48)');
  g1.addColorStop(1.0, 'rgba(180, 40, 0, 0.0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.5, h * 0.36, 1, w * 0.5, h * 0.36, w * 0.28);
  g2.addColorStop(0.0, 'rgba(255, 238, 160, 0.95)');
  g2.addColorStop(0.55, 'rgba(255, 130, 30, 0.45)');
  g2.addColorStop(1.0, 'rgba(255, 80, 0, 0.0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWallGlowTexture(): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const cx = size * 0.5;
  const cy = size * 0.52;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.48);
  g.addColorStop(0.0, 'rgba(255, 220, 135, 0.72)');
  g.addColorStop(0.28, 'rgba(255, 172, 76, 0.42)');
  g.addColorStop(0.60, 'rgba(225, 118, 36, 0.16)');
  g.addColorStop(1.0, 'rgba(150, 58, 8, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a single merged BufferGeometry containing all 20 crossed rear-gallery
 * torch flame quads (5 pillars x 2 sides x 2 orthogonal quads) in 1 draw call.
 */
function buildMergedFlameGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  const halfW = 0.21;
  const halfH = 0.36;

  const pushQuad = (
    cx: number,
    cy: number,
    cz: number,
    ux: number,
    uz: number,
  ) => {
    positions.push(
      cx - ux, cy - halfH, cz - uz,
      cx + ux, cy - halfH, cz + uz,
      cx + ux, cy + halfH, cz + uz,
      cx - ux, cy + halfH, cz - uz,
    );
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(
      vertOffset, vertOffset + 1, vertOffset + 2,
      vertOffset, vertOffset + 2, vertOffset + 3,
    );
    vertOffset += 4;
  };

  for (const entry of GALLERY_REAR_TORCH_Z) {
    for (const side of [-1, 1] as const) {
      const x = side * 3.4;
      pushQuad(x, -0.92, entry.z, halfW, 0);
      pushQuad(x, -0.92, entry.z, 0, halfW);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds a single merged BufferGeometry containing:
 * - 10 warm wall-wash quads hugging the left/right gallery walls behind each rear sconce
 * - 10 corridor-facing sconce bloom halos
 * All rendered in 1 draw call with 0 dynamic PointLights.
 */
function buildMergedWallGlowGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;

  const pushQuad = (
    cx: number,
    cy: number,
    cz: number,
    ux: number,
    uy: number,
    uz: number,
    vx: number,
    vy: number,
    vz: number,
  ) => {
    positions.push(
      cx - ux - vx, cy - uy - vy, cz - uz - vz,
      cx + ux - vx, cy + uy - vy, cz + uz - vz,
      cx + ux + vx, cy + uy + vy, cz + uz + vz,
      cx - ux + vx, cy - uy + vy, cz - uz + vz,
    );
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(
      vertOffset, vertOffset + 1, vertOffset + 2,
      vertOffset, vertOffset + 2, vertOffset + 3,
    );
    vertOffset += 4;
  };

  for (const entry of GALLERY_REAR_TORCH_Z) {
    for (const side of [-1, 1] as const) {
      // Wall-wash pool parallel to side wall (X = +/- 3.50, 3.0m wide in Z, 2.8m tall in Y)
      pushQuad(
        side * 3.50, -0.78, entry.z,
        0, 0, 1.50,
        0, 1.40, 0,
      );
      // Corridor-facing soft sconce halo (facing Z) around the flame bowl
      pushQuad(
        side * 3.34, -0.88, entry.z,
        0.85, 0, 0,
        0, 0.90, 0,
      );
    }
  }

  // Warm firelight falloff washes on the 4 far gallery column pairs (pillars 1..4:
  // z = -84.35, -80.85, -77.35, -73.85) + soft amber firelight depth glow at the
  // far gallery doorway (z = -71.5), merged into the same 1 draw call (SR3 12).
  const farColumnFalloffZ: ReadonlyArray<{ z: number; rx: number; ry: number }> = [
    { z: -84.35, rx: 0.92, ry: 1.85 },
    { z: -80.85, rx: 0.88, ry: 1.75 },
    { z: -77.35, rx: 0.84, ry: 1.65 },
    { z: -73.85, rx: 0.80, ry: 1.55 },
  ];
  for (const col of farColumnFalloffZ) {
    for (const side of [-1, 1] as const) {
      // Soft firelight wrap along the inward/corridor-facing shaft of each far column
      pushQuad(
        side * 2.52, -0.72, col.z - 0.18,
        col.rx, 0, 0,
        0, col.ry, 0,
      );
    }
  }
  // Broad warm firelight atmospheric falloff framing the far gallery doorway recess
  pushQuad(
    0.0, -0.88, -71.8,
    3.1, 0, 0,
    0, 2.35, 0,
  );

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Generates a soft warm collapse dust-haze & fine floor-grit texture that
 * blends the foreground ceiling slabs into the Area 7 sand floor with a
 * continuous dust-haze falloff toward the mid-gallery plume.
 */
function createForegroundDustFalloffTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  let s = 0x2f7d41c3;
  const rand = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Overlapping soft golden-ochre dust puffs (zero hard edges)
  for (let i = 0; i < 22; i++) {
    const cx = size * (0.16 + rand() * 0.68);
    const cy = size * (0.20 + rand() * 0.62);
    const rad = size * (0.16 + rand() * 0.22);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, `rgba(214, 174, 114, ${(0.16 + rand() * 0.14).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(186, 146, 92, ${(0.08 + rand() * 0.07).toFixed(3)})`);
    g.addColorStop(1, 'rgba(164, 126, 78, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine scattered grit flecks suspended in the floor dust
  for (let i = 0; i < 220; i++) {
    const u = rand();
    const v = rand();
    const edge = Math.min(u, 1 - u, v, 1 - v);
    if (edge < 0.08) continue;
    const gx = u * size;
    const gy = v * size;
    const gr = 1.0 + rand() * 2.2;
    const dark = rand() < 0.65;
    ctx.fillStyle = dark
      ? `rgba(74, 52, 30, ${(0.22 + rand() * 0.26).toFixed(2)})`
      : `rgba(222, 186, 132, ${(0.18 + rand() * 0.20).toFixed(2)})`;
    ctx.fillRect(gx, gy, gr, gr);
  }

  // Soft perimeter fade to zero alpha so no quad edge is ever visible
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.18,
    size * 0.5,
    size * 0.5,
    size * 0.5,
  );
  mask.addColorStop(0, 'rgba(255, 255, 255, 1)');
  mask.addColorStop(0.68, 'rgba(255, 255, 255, 0.72)');
  mask.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds one merged geometry for the s12 foreground sand-grit blending apron
 * and two low-lying warm dust-haze falloff veils bridging the foreground slabs
 * into the mid-gallery collapse plume.
 */
function buildForegroundDustFalloffGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vo = 0;

  const pushQuad = (
    cx: number, cy: number, cz: number,
    ux: number, uy: number, uz: number,
    vx: number, vy: number, vz: number,
    botRgb: [number, number, number] = [1, 1, 1],
    topRgb: [number, number, number] = [1, 1, 1],
  ): void => {
    positions.push(
      cx - ux - vx, cy - uy - vy, cz - uz - vz,
      cx + ux - vx, cy + uy - vy, cz + uz - vz,
      cx + ux + vx, cy + uy + vy, cz + uz + vz,
      cx - ux + vx, cy - uy + vy, cz - uz + vz,
    );
    colors.push(
      botRgb[0], botRgb[1], botRgb[2],
      botRgb[0], botRgb[1], botRgb[2],
      topRgb[0], topRgb[1], topRgb[2],
      topRgb[0], topRgb[1], topRgb[2],
    );
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(vo, vo + 1, vo + 2, vo, vo + 2, vo + 3);
    vo += 4;
  };

  // Fine sand-drift banking aprons & crisp contact-shadow collars hugging the 5
  // fractured foreground slabs (merged into the same draw call; 0 added dc/tex)
  const slabBankSpecs: Array<[number, number, number, number, number, number]> = [
    [-1.44, -2.752, -102.62, 0.92, 0.72, 0.34],
    [-0.06, -2.754, -102.48, 1.00, 0.68, -0.22],
    [1.46, -2.750, -102.52, 0.90, 0.70, 0.42],
    [-0.78, -2.754, -101.48, 0.84, 0.66, -0.35],
    [0.86, -2.752, -101.38, 0.84, 0.68, 0.28],
  ];
  for (let si = 0; si < slabBankSpecs.length; si++) {
    const [sx, sy, sz, rx, rz, yaw] = slabBankSpecs[si];
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    // Subtle settled sand-grit banking around slab bases (trimmed so foreground slabs stay crisp)
    pushQuad(
      sx + 0.06 * c, sy + 0.012, sz + 0.06 * s,
      rx * 1.06 * c, 0.018, rx * 1.06 * s,
      -rz * 1.06 * s, 0.014, rz * 1.06 * c,
      [0.86, 0.68, 0.44],
      [0.74, 0.56, 0.34],
    );
    // Crisp dark crevice contact-shadow collar tucked directly under every foreground slab rim
    // so broken sandstone edges snap cleanly off the floor (Order 495fp / Ruling 81)
    const rimShadow: [number, number, number] = [0.09, 0.06, 0.03];
    pushQuad(
      sx - 0.03 * c, sy + 0.004, sz - 0.03 * s,
      rx * 0.84 * c, 0, rx * 0.84 * s,
      -rz * 0.84 * s, 0, rz * 0.84 * c,
      rimShadow,
      rimShadow,
    );
  }

  // Low-lying warm torchlit dust-haze falloff veils pulled behind the foreground rubble
  // & fallen king (z <= -99.8) so the nearest broken slabs and statue shards read razor-sharp
  pushQuad(-0.25, -2.38, -99.85, 3.15, 0, 0.18, 0, 0.42, 0);
  pushQuad(0.30, -2.26, -98.20, 3.25, 0, -0.16, 0, 0.56, 0);

  // Subtle golden dust-haze rim veil grazing only the mid-left slab (z ≈ -100.8)
  pushQuad(
    1.80, -2.36, -100.65,
    1.30, 0, 0.14,
    0, 0.32, 0,
    [0.94, 0.76, 0.48],
    [0.84, 0.66, 0.40],
  );
  // Warm golden sand-impact dust plume hugging the right mid-foreground impact cone
  // (x ≈ -1.92 z ≈ -100.35) where the right sand cascade splashes down
  pushQuad(
    -1.92, -2.02, -100.35,
    1.65, 0, -0.16,
    0, 0.84, 0,
    [1.02, 0.82, 0.52],
    [0.88, 0.68, 0.40],
  );
  // Warm amber-gold backlit dust billow around the crash base of the toppling mid-gallery column
  // (x ≈ -0.55, z ≈ -94.2) so the leaning column anchors into a dramatic torchlit collapse plume (SR3 12 B)
  pushQuad(
    -0.55, -1.76, -94.2,
    2.45, 0, -0.18,
    0, 1.05, 0,
    [1.12, 0.88, 0.52],
    [0.98, 0.74, 0.42],
  );
  // Warm amber-gold backlit collapse-dust veil framing the far gallery doorway aperture
  // (z ≈ -74.5) so the corridor vanishing point glows with backlit golden dust (SR3 12 B)
  pushQuad(
    0.0, -0.85, -74.5,
    2.65, 0, 0,
    0, 1.95, 0,
    [1.14, 0.88, 0.50],
    [1.00, 0.72, 0.38],
  );

  // Subtle trailing dust streaks rising behind the mid-air falling stone chunks
  // against the dark ceiling void (merged into the same draw call; 0 added dc/tex)
  const streakSpecs: Array<[number, number, number, number, number, number]> = [
    [-0.45, 2.55, -96.4, 0.34, 1.45, 0.07],
    [0.58, 2.35, -95.8, 0.38, 1.50, -0.05],
    [-1.25, 1.85, -98.0, 0.32, 1.35, 0.08],
    [1.15, 2.40, -96.5, 0.36, 1.40, -0.07],
    [-1.85, 2.10, -98.8, 0.30, 1.25, 0.05],
    [0.08, 1.75, -91.5, 0.40, 1.45, 0.04],
  ];
  for (const [cx, cy, cz, hw, hh, skewX] of streakSpecs) {
    pushQuad(
      cx, cy, cz,
      hw, 0, 0.06,
      skewX, hh, 0,
      [0.88, 0.68, 0.38],
      [0.36, 0.26, 0.14],
    );
  }

  // Five warm dust-lit ceiling breach voids right where the Area 7 sand curtains
  // tear through the starry vault (coords from ESCAPE_SAND_CURTAINS; 0 added dc/tex)
  const breachGlowSpecs: Array<[number, number, number, number, number]> = [
    [-2.35, 2.58, -99.2, 0.95, 0.72],
    [-1.55, 2.74, -95.0, 1.05, 0.78],
    [0.20, 2.76, -90.0, 1.12, 0.82],
    [1.18, 2.74, -86.0, 1.00, 0.74],
    [2.25, 2.58, -80.4, 0.92, 0.70],
  ];
  for (const [bx, by, bz, bw, bh] of breachGlowSpecs) {
    // Soft horizontal sunlit breach-mouth halo just beneath the broken ceiling rim
    pushQuad(
      bx, by, bz,
      bw * 1.08, 0, 0,
      0, 0, bw * 1.02,
      [1.0, 0.93, 0.72],
      [1.0, 0.90, 0.66],
    );
    // Vertical sunlit ivory-gold shaft bloom pouring straight down from the breach
    pushQuad(
      bx, by - bh * 0.48, bz,
      bw * 0.88, 0, 0.08,
      0, bh * 1.15, 0,
      [0.82, 0.62, 0.34],
      [1.0, 0.95, 0.76],
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Target object name for the defeated gallery scorpion carcass (looked up at runtime). */
export const ESCAPE_SCORPION_ROOT_NAME = 'scorpion_root';

/** Target object name for Gallery's ceiling-crack sand heap (looked up at runtime). */
export const ESCAPE_GALLERY_SAND_MOUND_NAME = 'gallery_sand_mound';

/** Linear albedo & warm dim firelight emissive applied to `gallery_sand_mound` while escape is
 *  active so the cone stays in line with the surrounding night sand instead of reading as a
 *  stark bright-white triangle through the Key Room south doorway (Ruling 538ja E2). */
export const ESCAPE_GALLERY_SAND_MOUND_NIGHT_COLOR = [0.20, 0.082, 0.022] as const;
export const ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE = [0.048, 0.017, 0.003] as const;

/** Ruling 538iv Item 3c fire-triangle ceiling for Escape's gallery collapse fire meshes. */
export const ESCAPE_COLLAPSE_FIRE_TRIANGLE_CAP = 640;

interface SavedCollapseState {
  scene: THREE.Scene;
  scorpion: THREE.Object3D | null;
  scorpionY: number;
  scorpionVisible: boolean;
}

interface SavedGallerySandMound {
  mat: THREE.MeshStandardMaterial;
  color: THREE.Color;
  emissive: THREE.Color;
}

/**
 * Stateful controller for rear gallery wall torches, firelight glow, and
 * rising-sand burial of the defeated scorpion carcass during active interior
 * escape collapse (`0.05 < progress < 0.85`), plus reversible night-escape
 * brightness matching on `gallery_sand_mound` while `active` is true.
 */
/**
 * Builds one merged low-poly geometry (~252 tris, 1 draw call) of crisp, angular
 * gilded-bronze, enamel scale (lapis/turquoise/crimson), and fractured sandstone
 * shards scattered around the fallen king and foreground broken flagstones (SR3 12 B).
 */
function buildFallenStatueShardsGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  // Deterministic LCG for repeatable shard scatter across every run
  let seed = 0x51a2d9f3;
  const rnd = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  // Palette: gilded bronze, lapis enamel, turquoise enamel, crimson enamel, dark-edged sandstone
  const palette: ReadonlyArray<[number, number, number]> = [
    [0.92, 0.72, 0.26], // gilded gold chip
    [0.84, 0.62, 0.20], // burnished bronze shard
    [0.14, 0.28, 0.56], // lapis enamel scale
    [0.12, 0.48, 0.48], // turquoise enamel scale
    [0.58, 0.14, 0.12], // crimson enamel scale
    [0.44, 0.35, 0.25], // dark fractured sandstone splinter
    [0.62, 0.51, 0.38], // chiseled limestone chip
  ];

  // Anchor clusters around the fallen king's waist break, outstretched hand, and foreground slabs
  const anchors: ReadonlyArray<[number, number, number, number]> = [
    // [cx, cz, spreadX, spreadZ]
    [0.35, -102.95, 0.95, 0.48], // right beside fallen king waist & hand
    [-0.45, -102.65, 0.85, 0.45], // center aisle foreground flagstones
    [1.15, -102.85, 0.65, 0.42], // camera-left near fallen king head & slab
    [-1.15, -102.75, 0.68, 0.44], // camera-right near foreground slab
    [0.10, -101.85, 1.35, 0.52], // mid-foreground between slabs & feet
  ];

  const floorY = -2.748;
  const shardCount = 42;
  for (let i = 0; i < shardCount; i++) {
    const [ax, az, sx, sz] = anchors[i % anchors.length];
    const cx = ax + (rnd() - 0.5) * 2 * sx;
    const cz = az + (rnd() - 0.5) * 2 * sz;
    const yaw = rnd() * Math.PI * 2;
    const isStone = i % 2 === 0;
    const rx = isStone ? 0.050 + rnd() * 0.075 : 0.018 + rnd() * 0.032;
    const rz = isStone ? 0.036 + rnd() * 0.060 : 0.014 + rnd() * 0.024;
    const h = isStone ? 0.028 + rnd() * 0.044 : 0.014 + rnd() * 0.022;
    const col = isStone
      ? palette[5 + (i % 2)]
      : palette[i % 5];

    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const baseIdx = positions.length / 3;

    // 4-corner irregular base + sharp off-center ridge apex (6 tris per shard)
    const pts: Array<[number, number, number]> = [
      [-rx * (0.7 + rnd() * 0.4), 0, -rz * (0.6 + rnd() * 0.4)],
      [rx * (0.7 + rnd() * 0.4), 0, -rz * (0.5 + rnd() * 0.5)],
      [rx * (0.6 + rnd() * 0.5), 0, rz * (0.7 + rnd() * 0.4)],
      [-rx * (0.6 + rnd() * 0.4), 0, rz * (0.6 + rnd() * 0.5)],
      [(rnd() - 0.5) * rx * 0.6, h, (rnd() - 0.5) * rz * 0.6],
    ];
    for (let k = 0; k < pts.length; k++) {
      const [lx, ly, lz] = pts[k];
      positions.push(cx + lx * c - lz * s, floorY + ly, cz + lx * s + lz * c);
      const shade = k === 4 ? 1.16 : 0.72 + rnd() * 0.16;
      colors.push(
        Math.min(1, col[0] * shade),
        Math.min(1, col[1] * shade),
        Math.min(1, col[2] * shade),
      );
    }
    // Side facets + bottom cap
    indices.push(
      baseIdx + 0, baseIdx + 1, baseIdx + 4,
      baseIdx + 1, baseIdx + 2, baseIdx + 4,
      baseIdx + 2, baseIdx + 3, baseIdx + 4,
      baseIdx + 3, baseIdx + 0, baseIdx + 4,
      baseIdx + 0, baseIdx + 3, baseIdx + 2,
      baseIdx + 0, baseIdx + 2, baseIdx + 1,
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export class EscapeGalleryCollapseController {
  private fxGroup: THREE.Group | null = null;
  private flagMesh: THREE.Mesh | null = null;
  private ceilingVaultMesh: THREE.Mesh | null = null;
  private loadedAssets: OwnedEscapeCollapseAssets | null = null;
  private disposables: Array<{ dispose: () => void }> = [];
  private collapseFxApplied = false;
  private warnedMissingScorpion = false;
  private saved: SavedCollapseState | null = null;
  private savedSandMound: SavedGallerySandMound | null = null;

  constructor(_seed = 1) {}

  public setCollapseAssets(assets: OwnedEscapeCollapseAssets | null): void {
    this.loadedAssets = assets;
    if (!assets) return;
    if (this.flagMesh) {
      this.flagMesh.geometry = assets.flagstonesGeo;
      const mat = this.flagMesh.material as THREE.MeshLambertMaterial;
      mat.map = assets.flagstonesMap;
      mat.needsUpdate = true;
    }
    if (this.ceilingVaultMesh) {
      this.ceilingVaultMesh.geometry = assets.ceilingDepthGeo;
      const mat = this.ceilingVaultMesh.material as THREE.MeshBasicMaterial;
      mat.map = assets.ceilingDepthMap;
      mat.color.setHex(0xffffff);
      mat.needsUpdate = true;
    }
  }

  private ensureFxGroup(): THREE.Group {
    if (this.fxGroup) return this.fxGroup;
    const group = new THREE.Group();
    group.name = 'escape_gallery_collapse_fx';

    const flameTex = createTorchFlameTexture();
    if (flameTex) this.disposables.push(flameTex);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xffd280,
      ...(flameTex ? { map: flameTex } : {}),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.disposables.push(flameMat);

    const flameGeo = buildMergedFlameGeometry();
    this.disposables.push(flameGeo);
    const flameMesh = new THREE.Mesh(flameGeo, flameMat);
    flameMesh.name = 'escape_torch_flames';
    flameMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.debris-sparks',
      isStandIn: false,
      standin: false,
    };
    group.add(flameMesh);

    const glowTex = createWallGlowTexture();
    if (glowTex) this.disposables.push(glowTex);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffbc68,
      ...(glowTex ? { map: glowTex } : {}),
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.disposables.push(glowMat);

    const glowGeo = buildMergedWallGlowGeometry();
    this.disposables.push(glowGeo);
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.name = 'escape_torch_wall_glow';
    glowMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.debris-sparks',
      isStandIn: false,
      standin: false,
    };
    group.add(glowMesh);

    const flagColor = new THREE.Color(0xdccbb2).multiplyScalar(ESCAPE_FLAGSTONE_COLOR_SCALE);
    const flagMat = new THREE.MeshLambertMaterial({
      color: flagColor,
      vertexColors: true,
      emissive: new THREE.Color(0x181410),
      emissiveIntensity: 0.02,
      ...(this.loadedAssets ? { map: this.loadedAssets.flagstonesMap } : {}),
    });
    // Upgrade foreground rubble slabs from flat matte brown into weathered pale Egyptian limestone
    // matching the Gallery paving, with fine mineral grain, sheared-edge strata, and torch rim catches (SR3 12).
    flagMat.customProgramCacheKey = () => 'escape-foreground-flagstones-stone-v2';
    flagMat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vFgWorldPos;
varying vec3 vFgWorldNormal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vFgWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vFgWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vFgWorldPos;
varying vec3 vFgWorldNormal;`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
vec3 fgP = vFgWorldPos;
vec3 fgN = normalize(vFgWorldNormal);
// Shift muddy peanut-brown base toward weathered pale Egyptian travertine matching the Gallery paving
vec3 fgBase = diffuseColor.rgb * vec3(1.10, 1.09, 1.13) + vec3(0.032, 0.029, 0.024);
// Fine multi-scale limestone mineral grain & natural sedimentary bedding (no periodic crack loops)
float fgGrainA = 0.5 + 0.5 * sin(fgP.x * 23.0 + fgP.z * 19.0 + sin(fgP.z * 9.5 - fgP.x * 8.2) * 1.3);
float fgGrainB = 0.5 + 0.5 * sin(fgP.x * 61.0 - fgP.z * 53.0 + fgP.y * 47.0);
float fgPit = smoothstep(0.74, 0.96, fgGrainA * fgGrainB);
float fgBedding = 0.5 + 0.5 * sin(fgP.y * 42.0 + fgGrainA * 2.2);
// Freshly-sheared pale broken side faces vs dusty weathered upper slab faces
float fgBrokenSide = 1.0 - smoothstep(0.32, 0.80, fgN.y);
float fgUpDust = smoothstep(0.58, 0.95, fgN.y) * (0.40 + 0.60 * fgGrainA);
vec3 fgStone = fgBase * (0.90 + 0.14 * fgGrainA + 0.08 * fgGrainB);
fgStone = mix(fgStone, vec3(0.74, 0.64, 0.49) * (0.90 + 0.18 * fgBedding), fgBrokenSide * 0.44);
fgStone = mix(fgStone, vec3(0.70, 0.60, 0.45), fgUpDust * 0.18);
fgStone = mix(fgStone, fgStone * 0.72, fgPit * 0.55);
diffuseColor.rgb = fgStone;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
// Subtle warm foreground sconce rim catch along fractured upper slab bevels
float fgRim = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0);
float fgEdgeMask = clamp((1.0 - smoothstep(0.38, 0.88, normalize(vFgWorldNormal).y)) * 0.75 + 0.25, 0.0, 1.0);
totalEmissiveRadiance += vec3(0.115, 0.072, 0.026) * fgRim * fgEdgeMask;`,
        );
    };
    this.disposables.push(flagMat);
    const flagPlaceholder = new THREE.BufferGeometry();
    this.disposables.push(flagPlaceholder);
    const flagMesh = new THREE.Mesh(
      this.loadedAssets ? this.loadedAssets.flagstonesGeo : flagPlaceholder,
      flagMat,
    );
    flagMesh.name = 'escape_foreground_flagstones';
    flagMesh.renderOrder = -2;
    flagMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.falling-ceiling-pieces',
      isStandIn: false,
      standin: false,
    };
    this.flagMesh = flagMesh;
    group.add(flagMesh);

    // Crisp angular gilded-bronze, lapis/turquoise/crimson enamel, and fractured sandstone
    // shards scattered around the fallen king and foreground rubble slabs (Order 495fp / Ruling 81).
    const shardGeo = buildFallenStatueShardsGeometry();
    this.disposables.push(shardGeo);
    const shardMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.52,
      flatShading: true,
    });
    this.disposables.push(shardMat);
    const shardMesh = new THREE.Mesh(shardGeo, shardMat);
    shardMesh.name = 'escape_fallen_statue_shards';
    shardMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.falling-ceiling-pieces',
      isStandIn: false,
      standin: false,
    };
    group.add(shardMesh);

    const dustFalloffTex = createForegroundDustFalloffTexture();
    if (dustFalloffTex) this.disposables.push(dustFalloffTex);
    const dustFalloffMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      ...(dustFalloffTex ? { map: dustFalloffTex } : { color: 0xc8a06a }),
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.disposables.push(dustFalloffMat);
    const dustFalloffGeo = buildForegroundDustFalloffGeometry();
    this.disposables.push(dustFalloffGeo);
    const dustFalloffMesh = new THREE.Mesh(dustFalloffGeo, dustFalloffMat);
    dustFalloffMesh.name = 'escape_foreground_dust_falloff';
    dustFalloffMesh.renderOrder = 3;
    dustFalloffMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.sand-streams',
      isStandIn: false,
      standin: false,
    };
    group.add(dustFalloffMesh);

    const ceilingVaultMat = new THREE.MeshBasicMaterial({
      color: this.loadedAssets ? 0xffffff : 0x3b4d78,
      vertexColors: true,
      ...(this.loadedAssets ? { map: this.loadedAssets.ceilingDepthMap } : {}),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.disposables.push(ceilingVaultMat);
    const ceilingPlaceholder = new THREE.BufferGeometry();
    this.disposables.push(ceilingPlaceholder);
    const ceilingVaultMesh = new THREE.Mesh(
      this.loadedAssets ? this.loadedAssets.ceilingDepthGeo : ceilingPlaceholder,
      ceilingVaultMat,
    );
    ceilingVaultMesh.name = 'escape_ceiling_collapse_depth';
    ceilingVaultMesh.renderOrder = 1;
    ceilingVaultMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.falling-ceiling-pieces',
      isStandIn: false,
      standin: false,
    };
    this.ceilingVaultMesh = ceilingVaultMesh;
    group.add(ceilingVaultMesh);

    this.fxGroup = group;
    return group;
  }

  /**
   * Ensures the collapse FX group exists in `scene` while hidden (`visible = false`)
   * so its escape-only shader programs can be pre-warmed 1-per-frame during standing
   * `burial_lid_open` frames (`f0460..f0466`) without changing any rendered pixel
   * prior to `escape_burial_start` (Ruling 538eg).
   */
  public ensureHiddenWarmupMeshes(scene: THREE.Scene): THREE.Object3D[] {
    const fx = this.ensureFxGroup();
    if (!fx.parent) {
      fx.visible = false;
      scene.add(fx);
    }
    const order = [
      'escape_torch_flames',
      'escape_foreground_dust_falloff',
      'escape_foreground_flagstones',
      'escape_fallen_statue_shards',
      'escape_ceiling_collapse_depth',
    ];
    const out: THREE.Object3D[] = [];
    for (const name of order) {
      const m = fx.getObjectByName(name);
      if (m) out.push(m);
    }
    return out;
  }

  private syncGallerySandMound(scene: THREE.Scene, active: boolean): void {
    if (!active) {
      this.restoreGallerySandMound();
      return;
    }
    if (!this.savedSandMound) {
      const mound = scene.getObjectByName(ESCAPE_GALLERY_SAND_MOUND_NAME);
      if (mound instanceof THREE.Mesh && mound.material instanceof THREE.MeshStandardMaterial) {
        this.savedSandMound = {
          mat: mound.material,
          color: mound.material.color.clone(),
          emissive: mound.material.emissive.clone(),
        };
      }
    }
    if (this.savedSandMound) {
      this.savedSandMound.mat.color.setRGB(
        ESCAPE_GALLERY_SAND_MOUND_NIGHT_COLOR[0],
        ESCAPE_GALLERY_SAND_MOUND_NIGHT_COLOR[1],
        ESCAPE_GALLERY_SAND_MOUND_NIGHT_COLOR[2],
      );
      this.savedSandMound.mat.emissive.setRGB(
        ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE[0],
        ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE[1],
        ESCAPE_GALLERY_SAND_MOUND_NIGHT_EMISSIVE[2],
      );
    }
  }

  private restoreGallerySandMound(): void {
    if (!this.savedSandMound) return;
    this.savedSandMound.mat.color.copy(this.savedSandMound.color);
    this.savedSandMound.mat.emissive.copy(this.savedSandMound.emissive);
    this.savedSandMound = null;
  }

  public apply(anchor: THREE.Object3D, active: boolean, progress: number): void {
    const scene = findAncestorScene(anchor);
    if (scene) {
      this.syncGallerySandMound(scene, active);
    } else if (!active) {
      this.restoreGallerySandMound();
    }

    const wantCollapseFx = active && progress > 0.05 && progress < 0.85;
    if (!wantCollapseFx) {
      if (this.collapseFxApplied || this.saved) {
        this.restoreCollapseFx();
      }
      return;
    }

    if (!scene) return;

    if (!this.saved) {
      const scorpion = scene.getObjectByName(ESCAPE_SCORPION_ROOT_NAME) ?? null;
      if (!scorpion && !this.warnedMissingScorpion) {
        this.warnedMissingScorpion = true;
        console.warn(`[escape] "${ESCAPE_SCORPION_ROOT_NAME}" not found in scene during gallery collapse.`);
      }
      this.saved = {
        scene,
        scorpion,
        scorpionY: scorpion ? scorpion.position.y : 0,
        scorpionVisible: scorpion ? scorpion.visible : true,
      };
    }

    const fx = this.ensureFxGroup();
    if (fx.parent !== scene) {
      scene.add(fx);
    }
    fx.visible = true;

    // Smoothly submerge the defeated scorpion carcass beneath the rising sand flood
    // so its black legs and pincers no longer block the escape.s12 foreground.
    // Once fully buried beneath the opaque sand floor (buryT >= 0.99), skip its 20
    // submerged PBR meshes (10,830 tris) with zero visible change.
    const u = Math.max(0, Math.min(1, (progress - 0.12) / (0.55 - 0.12)));
    const buryT = u * u * (3 - 2 * u);
    if (this.saved.scorpion) {
      this.saved.scorpion.position.y = this.saved.scorpionY - 0.88 * buryT;
      this.saved.scorpion.visible = buryT >= 0.99 ? false : this.saved.scorpionVisible;
    }

    this.collapseFxApplied = true;
  }

  private restoreCollapseFx(): void {
    if (!this.saved) {
      this.collapseFxApplied = false;
      return;
    }
    const s = this.saved;
    if (s.scorpion) {
      s.scorpion.position.y = s.scorpionY;
      s.scorpion.visible = s.scorpionVisible;
    }
    if (this.fxGroup && this.fxGroup.parent === s.scene) {
      s.scene.remove(this.fxGroup);
    }
    this.saved = null;
    this.collapseFxApplied = false;
  }

  public restore(): void {
    this.restoreCollapseFx();
    this.restoreGallerySandMound();
  }

  public dispose(): void {
    this.restore();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    this.fxGroup = null;
    this.flagMesh = null;
    this.ceilingVaultMesh = null;
    this.loadedAssets = null;
  }
}
