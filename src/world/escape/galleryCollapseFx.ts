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

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds a single lightweight merged mesh of the 5 weathered sandstone foreground
 * ceiling slabs, 5 limestone pebbles, and 38 fine angular rubble grit chips
 * embedded in the Area 7 foreground sand strip (z = -103.5..-100.3) in ONE draw call.
 */
function buildForegroundFlagstonesGeometry(): THREE.BufferGeometry {
  const specs: Array<[number, number, number, number, number, number, number, number, number]> = [
    // 5 foreground cracked ceiling slabs half-buried in the sand strip
    [-1.42, -2.742, -102.6, 1.16, 0.085, 0.88, 0.06, 0.24, -0.05],
    [-0.08, -2.746, -102.5, 1.24, 0.080, 0.84, -0.05, -0.14, 0.04],
    [1.48, -2.740, -102.5, 1.12, 0.085, 0.86, 0.05, 0.31, -0.06],
    [-0.78, -2.744, -101.5, 1.06, 0.080, 0.80, -0.04, -0.26, 0.05],
    [0.86, -2.743, -101.4, 1.02, 0.080, 0.82, 0.05, 0.18, -0.05],
    // 5 small angular limestone rubble pebbles tucked into the foreground sand
    [-2.05, -2.705, -102.2, 0.24, 0.18, 0.20, 0.42, 0.85, -0.36],
    [-0.74, -2.710, -102.9, 0.20, 0.15, 0.18, -0.38, 1.25, 0.32],
    [0.68, -2.708, -102.8, 0.22, 0.16, 0.19, 0.35, -0.90, 0.28],
    [2.08, -2.700, -101.9, 0.26, 0.18, 0.22, -0.44, 0.55, -0.34],
    [0.22, -2.712, -101.8, 0.18, 0.14, 0.17, 0.30, -1.35, -0.28],
  ];

  // Deterministic fine rubble grit & fractured limestone splinters scattered
  // around the slab perimeters and across the foreground sand floor
  let s = 0x51a7c3d9;
  const rand = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let g = 0; g < 64; g++) {
    // Cluster 40 chips tightly near the 5 slab edges, 24 across the surrounding sand floor
    let gx: number;
    let gz: number;
    if (g < 40) {
      const parent = specs[g % 5];
      const ang = rand() * Math.PI * 2;
      const rad = 0.50 + rand() * 0.46;
      gx = parent[0] + Math.cos(ang) * rad * (parent[3] * 0.64);
      gz = parent[2] + Math.sin(ang) * rad * (parent[5] * 0.66);
    } else {
      gx = -2.95 + rand() * 5.90;
      gz = -103.50 + rand() * 3.25;
    }
    const sx = 0.040 + rand() * 0.115;
    const sy = 0.025 + rand() * 0.058;
    const sz = 0.036 + rand() * 0.105;
    const gy = -2.742 + sy * 0.32;
    specs.push([
      gx,
      gy,
      gz,
      sx,
      sy,
      sz,
      (rand() - 0.5) * 1.2,
      rand() * Math.PI * 2,
      (rand() - 0.5) * 1.2,
    ]);
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let i = 0; i < specs.length; i++) {
    const [x, y, z, sx, sy, sz, rx, ry, rz] = specs[i];
    const baseGeo =
      i < 5
        ? new THREE.BoxGeometry(1, 1, 1)
        : i < 10
          ? new THREE.DodecahedronGeometry(0.55, 0)
          : new THREE.TetrahedronGeometry(0.65, 0);
    const nonIdx = baseGeo.index ? baseGeo.toNonIndexed() : baseGeo;
    const pAttr = nonIdx.getAttribute('position');
    const nAttr = nonIdx.getAttribute('normal');
    const uvAttr = nonIdx.getAttribute('uv');
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(x, y, z);
    scl.set(sx, sy, sz);
    mat.compose(pos, quat, scl);
    nMat.getNormalMatrix(mat);
    const baseIdx = positions.length / 3;
    for (let k = 0; k < pAttr.count; k++) {
      v.fromBufferAttribute(pAttr, k).applyMatrix4(mat);
      positions.push(v.x, v.y, v.z);
      n.fromBufferAttribute(nAttr, k).applyMatrix3(nMat).normalize();
      normals.push(n.x, n.y, n.z);
      uvs.push(uvAttr ? uvAttr.getX(k) : 0.5, uvAttr ? uvAttr.getY(k) : 0.5);
      indices.push(baseIdx + k);
    }
    if (nonIdx !== baseGeo) nonIdx.dispose();
    baseGeo.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createFlagstoneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base dusty weathered sandstone with heavier limestone grain, pitting, and sand-veiled edges
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const ny = y / size;
      const wave =
        Math.sin(x * 0.045 + y * 0.025) * 9.0 +
        Math.cos(x * 0.02 - y * 0.055) * 7.5 +
        Math.sin((x + y) * 0.095) * 5.0;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const noise = (hash - Math.floor(hash)) - 0.5;
      const fine = noise * 22;
      // Limestone pitting & fine dark mineral grit speckles
      const pit = noise < -0.42 ? -28 : noise > 0.46 ? 14 : 0;
      // Subtle darkening inside the carved inner recess bed (inset 15% from outer slab rim)
      const inRecess = nx > 0.15 && nx < 0.85 && ny > 0.15 && ny < 0.85;
      const recessShade = inRecess ? -11 : 2;
      // Dusty sand-drift accumulation near outer slab rims
      const edgeDist = Math.min(nx, 1 - nx, ny, 1 - ny);
      const rimDust = Math.max(0, 1 - edgeDist / 0.16);
      const grad = (0.5 - nx) * 6 + (0.5 - ny) * 6;
      const idx = (y * size + x) * 4;
      const delta = wave + fine + pit + recessShade + grad;
      const r = 186 + delta - rimDust * 14;
      const g = 158 + delta * 0.86 - rimDust * 18;
      const b = 120 + delta * 0.72 - rimDust * 22;
      data[idx] = Math.min(255, Math.max(0, Math.round(r)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Soft weathered slab perimeter occlusion (broken/dusty instead of crisp frame)
  ctx.strokeStyle = 'rgba(58, 40, 22, 0.58)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, size - 6, size - 6);

  // Inner carved rectangular recess with softened, dust-choked bevel relief
  const inset = Math.round(size * 0.15);
  const inner = size - inset * 2;

  const topShadow = ctx.createLinearGradient(0, inset, 0, inset + 20);
  topShadow.addColorStop(0, 'rgba(54, 38, 22, 0.48)');
  topShadow.addColorStop(0.5, 'rgba(72, 52, 32, 0.22)');
  topShadow.addColorStop(1, 'rgba(72, 52, 32, 0.0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(inset, inset, inner, 20);

  const leftShadow = ctx.createLinearGradient(inset, 0, inset + 18, 0);
  leftShadow.addColorStop(0, 'rgba(54, 38, 22, 0.44)');
  leftShadow.addColorStop(0.5, 'rgba(72, 52, 32, 0.18)');
  leftShadow.addColorStop(1, 'rgba(72, 52, 32, 0.0)');
  ctx.fillStyle = leftShadow;
  ctx.fillRect(inset, inset, 18, inner);

  // Weathered inner step line (muted so tiles no longer look crisp/clean)
  ctx.strokeStyle = 'rgba(52, 36, 20, 0.52)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(inset, inset + inner);
  ctx.lineTo(inset, inset);
  ctx.lineTo(inset + inner, inset);
  ctx.stroke();

  // Muted dusty bevel lip along bottom & right of carved recess
  ctx.strokeStyle = 'rgba(226, 198, 156, 0.34)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(inset + 2, inset + inner);
  ctx.lineTo(inset + inner, inset + inner);
  ctx.lineTo(inset + inner, inset + 2);
  ctx.stroke();

  // Weathered fracture seams
  const drawChiseledSeam = (pts: ReadonlyArray<readonly [number, number]>, width: number, alpha: number): void => {
    ctx.strokeStyle = `rgba(224, 196, 152, ${(alpha * 0.36).toFixed(2)})`;
    ctx.lineWidth = width * 0.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + 2, py + 2) : ctx.lineTo(px + 2, py + 2)));
    ctx.stroke();

    ctx.strokeStyle = `rgba(48, 34, 18, ${alpha.toFixed(2)})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  };

  drawChiseledSeam([[28, 22], [86, 78], [134, 122], [186, 174], [228, 214]], 2.6, 0.62);
  drawChiseledSeam([[134, 122], [118, 166], [96, 208]], 1.7, 0.48);
  drawChiseledSeam([[182, 38], [164, 72], [148, 94]], 1.5, 0.40);

  // Drifted warm sand-dust patches & fine rubble grit speckles over slab face and rims
  let s = 0x9b3e1741;
  const rand = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 14; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 18 + rand() * 36;
    const dg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    dg.addColorStop(0, `rgba(164, 124, 76, ${(0.24 + rand() * 0.22).toFixed(3)})`);
    dg.addColorStop(0.6, `rgba(148, 110, 66, ${(0.10 + rand() * 0.10).toFixed(3)})`);
    dg.addColorStop(1, 'rgba(138, 102, 60, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 160; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const gr = 0.8 + rand() * 2.2;
    const dark = rand() < 0.58;
    ctx.fillStyle = dark
      ? `rgba(68, 48, 28, ${(0.28 + rand() * 0.32).toFixed(2)})`
      : `rgba(218, 186, 138, ${(0.24 + rand() * 0.28).toFixed(2)})`;
    ctx.fillRect(gx, gy, gr, gr);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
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
  const uvs: number[] = [];
  const indices: number[] = [];
  let vo = 0;

  const pushQuad = (
    cx: number, cy: number, cz: number,
    ux: number, uy: number, uz: number,
    vx: number, vy: number, vz: number,
  ): void => {
    positions.push(
      cx - ux - vx, cy - uy - vy, cz - uz - vz,
      cx + ux - vx, cy + uy - vy, cz + uz - vz,
      cx + ux + vx, cy + uy + vy, cz + uz + vz,
      cx - ux + vx, cy - uy + vy, cz - uz + vz,
    );
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(vo, vo + 1, vo + 2, vo, vo + 2, vo + 3);
    vo += 4;
  };

  // Two low-lying warm torchlit dust-haze falloff veils bridging the foreground
  // slabs smoothly into the mid-gallery collapse plume (no horizontal slab-slicing plane)
  pushQuad(-0.30, -2.42, -101.65, 3.25, 0, 0.22, 0, 0.46, 0);
  pushQuad(0.35, -2.30, -100.35, 3.35, 0, -0.18, 0, 0.62, 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/** Target object name for the defeated gallery scorpion carcass (looked up at runtime). */
export const ESCAPE_SCORPION_ROOT_NAME = 'scorpion_root';

interface SavedCollapseState {
  scene: THREE.Scene;
  scorpion: THREE.Object3D | null;
  scorpionY: number;
  scorpionVisible: boolean;
}

/**
 * Stateful controller for rear gallery wall torches, firelight glow, and
 * rising-sand burial of the defeated scorpion carcass during active interior
 * escape collapse (`0.05 < progress < 0.85`).
 */
export class EscapeGalleryCollapseController {
  private fxGroup: THREE.Group | null = null;
  private disposables: Array<{ dispose: () => void }> = [];
  private collapseFxApplied = false;
  private warnedMissingScorpion = false;
  private saved: SavedCollapseState | null = null;

  constructor(_seed = 1) {}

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
    group.add(glowMesh);

    const flagTex = createFlagstoneTexture();
    if (flagTex) this.disposables.push(flagTex);
    const flagMat = new THREE.MeshLambertMaterial({
      color: 0xd8c29e,
      emissive: new THREE.Color(0x3a2c1c),
      emissiveIntensity: 0.22,
      ...(flagTex ? { map: flagTex } : {}),
    });
    this.disposables.push(flagMat);
    const flagGeo = buildForegroundFlagstonesGeometry();
    this.disposables.push(flagGeo);
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.name = 'escape_foreground_flagstones';
    flagMesh.renderOrder = -2;
    flagMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.falling-ceiling-pieces',
      isStandIn: false,
      standin: false,
    };
    group.add(flagMesh);

    const dustFalloffTex = createForegroundDustFalloffTexture();
    if (dustFalloffTex) this.disposables.push(dustFalloffTex);
    const dustFalloffMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      ...(dustFalloffTex ? { map: dustFalloffTex } : { color: 0xc8a06a }),
      transparent: true,
      opacity: 0.46,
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
      partId: 'escape.dust-haze',
      isStandIn: false,
      standin: false,
    };
    group.add(dustFalloffMesh);

    this.fxGroup = group;
    return group;
  }

  public apply(anchor: THREE.Object3D, active: boolean, progress: number): void {
    const wantCollapseFx = active && progress > 0.05 && progress < 0.85;
    if (!wantCollapseFx) {
      if (this.collapseFxApplied || this.saved) {
        this.restore();
      }
      return;
    }

    const scene = findAncestorScene(anchor);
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

  public restore(): void {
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

  public dispose(): void {
    this.restore();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    this.fxGroup = null;
  }
}
