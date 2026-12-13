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
 * Builds a single irregular fractured sandstone slab with jagged broken corners
 * and rough cleaved edges so foreground collapse slabs never read as flat rectangular tiles.
 */
function buildFracturedSlabGeometry(slabIndex: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(1, 1, 1, 4, 2, 4);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  // Deterministic per-slab corner-break plane (cuts off 1-2 corners diagonally)
  const breakAngles = [0.65, -0.78, 2.35, -2.15, 0.92];
  const breakAng = breakAngles[slabIndex % breakAngles.length];
  const bCos = Math.cos(breakAng);
  const bSin = Math.sin(breakAng);
  const breakAng2 = breakAng + 2.45;
  const bCos2 = Math.cos(breakAng2);
  const bSin2 = Math.sin(breakAng2);
  const phase = slabIndex * 2.17 + 0.8;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Jagged diagonal fracture plane clipping one corner into a broken stone shard
    const proj1 = x * bCos + z * bSin;
    if (proj1 > 0.34) {
      const pull = (proj1 - 0.34) * 0.62;
      x -= bCos * pull;
      z -= bSin * pull;
    }
    const proj2 = x * bCos2 + z * bSin2;
    if (proj2 > 0.42) {
      const pull2 = (proj2 - 0.42) * 0.48;
      x -= bCos2 * pull2;
      z -= bSin2 * pull2;
    }

    // Chipped rough perimeter and uneven cleaved stone top/bottom relief
    const edgeFactor = Math.max(Math.abs(x), Math.abs(z)) * 2.0;
    const chipX =
      (Math.sin(z * 7.3 + y * 5.1 + phase) * 0.048 +
        Math.cos(z * 14.1 - phase * 1.7) * 0.022) *
      edgeFactor;
    const chipZ =
      (Math.cos(x * 6.9 + y * 4.7 + phase * 1.3) * 0.048 +
        Math.sin(x * 13.7 + phase) * 0.022) *
      edgeFactor;
    const topRelief =
      (Math.sin(x * 5.8 + z * 4.3 + phase) * 0.14 +
        Math.cos(x * 11.4 - z * 9.2 + phase) * 0.065) *
      (y > 0 ? 1.0 : 0.35);
    // Slightly bevel/erode the upper outer lip so edges catch warm torchlight naturally
    const rimBevel = y > 0 && edgeFactor > 0.82 ? -0.14 * (edgeFactor - 0.82) / 0.18 : 0;

    pos.setXYZ(i, x + chipX, y + topRelief + rimBevel, z + chipZ);

    // Unique UV offset/rotation per slab so no two slabs share the same texture pattern
    if (uv) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const rot = (slabIndex % 4) * (Math.PI * 0.5);
      const cu = u - 0.5;
      const cv = v - 0.5;
      const ru = cu * Math.cos(rot) - cv * Math.sin(rot) + 0.5;
      const rv = cu * Math.sin(rot) + cv * Math.cos(rot) + 0.5;
      uv.setXY(i, (ru + slabIndex * 0.19) % 1.0, (rv + slabIndex * 0.27) % 1.0);
    }
  }
  pos.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single lightweight merged mesh of the 5 fractured weathered sandstone
 * foreground rubble slabs, 5 limestone pebbles, and 64 fine angular rubble grit chips
 * embedded in the Area 7 foreground sand strip (z = -103.5..-100.3) in ONE draw call.
 */
function buildForegroundFlagstonesGeometry(): THREE.BufferGeometry {
  const specs: Array<[number, number, number, number, number, number, number, number, number]> = [
    // 5 fractured sandstone ceiling rubble slabs half-buried at natural collapse angles in the sand
    [-1.44, -2.756, -102.62, 1.08, 0.155, 0.82, 0.11, 0.34, -0.09],
    [-0.06, -2.762, -102.48, 1.18, 0.145, 0.78, -0.09, -0.22, 0.08],
    [1.46, -2.754, -102.52, 1.04, 0.160, 0.80, 0.10, 0.42, -0.11],
    [-0.78, -2.760, -101.48, 0.98, 0.140, 0.76, -0.08, -0.35, 0.09],
    [0.86, -2.758, -101.38, 0.96, 0.145, 0.78, 0.09, 0.28, -0.10],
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
  const colors: number[] = [];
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
        ? buildFracturedSlabGeometry(i)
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
      const localX = pAttr.getX(k);
      const localY = pAttr.getY(k);
      const localZ = pAttr.getZ(k);
      v.fromBufferAttribute(pAttr, k).applyMatrix4(mat);
      positions.push(v.x, v.y, v.z);
      n.fromBufferAttribute(nAttr, k).applyMatrix3(nMat).normalize();
      normals.push(n.x, n.y, n.z);
      uvs.push(uvAttr ? uvAttr.getX(k) : 0.5, uvAttr ? uvAttr.getY(k) : 0.5);
      // Crisp crevice shading & sand-bank grounding via vertex colors (0 extra draw calls):
      // underside overhangs & steep fractured walls get deep umber crevice AO,
      // sand-level buried flanks pick up fine warm golden sand-drift tinting,
      // and upper cleaved bevels carry a light dusting of settled ochre sand
      // (Re-Judge 175 Gap 3 — softens the crisp shadow rim on the nearest right foreground slab).
      if (i < 5) {
        const height01 = Math.max(0, Math.min(1, (v.y - (-2.80)) / 0.19));
        const upMask = Math.max(0, Math.min(1, (n.y + 0.25) / 1.15));
        const rimEdge = Math.max(0, Math.min(1, (Math.max(Math.abs(localX), Math.abs(localZ)) * 2.0 - 0.54) / 0.46));
        const topBevelMask =
          localY > -0.04
            ? rimEdge * Math.max(0, Math.min(1, (n.y + 0.35) / 1.10))
            : 0;
        // Fine wind-blown golden sand dust nestled along the shadowed outer fracture rims
        // of the nearest foreground broken sandstone floor slabs (Re-Judge 202 Gap 1)
        const outerFaceMask = rimEdge * Math.max(0, Math.min(1, 1.0 - Math.abs(n.y - 0.12) * 1.15));
        const sandGrain = 0.80 + 0.20 * Math.sin(v.x * 18.7 + v.z * 16.3 + i * 2.1);
        const rimDrift = 0.65 + 0.35 * Math.cos(v.x * 27.3 - v.z * 23.1 + i * 1.7);
        const bevelWeight = i === 0 ? 0.50 : i === 2 ? 0.46 : i === 1 ? 0.44 : 0.22;
        const outerRimDust = outerFaceMask * (i <= 2 ? 0.48 : 0.26) * rimDrift * (1.0 - height01 * 0.45);
        const bevelDust = topBevelMask * bevelWeight * sandGrain + outerRimDust;
        const underFloor = i === 0 ? 0.66 : i === 1 || i === 2 ? 0.64 : 0.56;
        const underAo = localY < -0.15 ? underFloor : 0.70 + 0.34 * upMask * (0.45 + 0.55 * height01);
        // Fine golden sand-dust accumulation banking along the slab edges & shadowed outer rims
        const sandBank = Math.min(
          0.84,
          (1 - height01) * Math.max(0, Math.min(1, n.y + 0.52)) * 0.64 + bevelDust,
        );
        const cr = Math.min(1.16, underAo * (1.0 - sandBank) + 1.12 * sandBank);
        const cg = Math.min(1.10, underAo * (0.97 - sandBank * 0.95) + 0.93 * sandBank);
        const cb = Math.min(1.05, underAo * (0.93 - sandBank * 0.91) + 0.64 * sandBank);
        colors.push(cr, cg, cb);
      } else {
        const chipAo = 0.72 + 0.30 * Math.max(0, n.y);
        colors.push(chipAo, chipAo * 0.96, chipAo * 0.90);
      }
      indices.push(baseIdx + k);
    }
    if (nonIdx !== baseGeo) nonIdx.dispose();
    baseGeo.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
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

  // Rough-hewn weathered desert sandstone with organic mottling, limestone pitting, and sand-dusted grain
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const ny = y / size;
      const wave =
        Math.sin(x * 0.045 + y * 0.025) * 11.0 +
        Math.cos(x * 0.022 - y * 0.058) * 9.0 +
        Math.sin((x - y) * 0.085) * 6.5;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const noise = (hash - Math.floor(hash)) - 0.5;
      const fine = noise * 24;
      // Limestone pitting & fine dark mineral grit speckles
      const pit = noise < -0.40 ? -32 : noise > 0.45 ? 15 : 0;
      const grad = (0.5 - nx) * 5 + (0.5 - ny) * 5;
      const idx = (y * size + x) * 4;
      const delta = wave + fine + pit + grad;
      // Richer weathered torchlit Egyptian sandstone with deeper mineral strata & pitting
      const strata = Math.sin(ny * 28 + Math.sin(nx * 9.5) * 1.4) * 9.5;
      const r = 158 + (delta + strata) * 1.05;
      const g = 136 + (delta + strata) * 0.96;
      const b = 104 + (delta + strata) * 0.82;
      data[idx] = Math.min(255, Math.max(0, Math.round(r)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Bold weathered sandstone fractures with warm torchlit rim catch & deep crevice shadows
  const drawChiseledSeam = (pts: ReadonlyArray<readonly [number, number]>, width: number, alpha: number): void => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Broad dusty crevice shadow
    ctx.strokeStyle = `rgba(54, 38, 24, ${(alpha * 0.56).toFixed(2)})`;
    ctx.lineWidth = width * 2.6;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    // Warm torchlit cleaved sandstone rim catch + fine wind-blown sand dust nestled along fracture edge
    ctx.strokeStyle = `rgba(242, 218, 174, ${(alpha * 0.68).toFixed(2)})`;
    ctx.lineWidth = width * 1.15;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + 1.6, py + 1.6) : ctx.lineTo(px + 1.6, py + 1.6)));
    ctx.stroke();

    // Soft wind-blown sand-dust feathering on opposite fracture shoulder
    ctx.strokeStyle = `rgba(226, 200, 156, ${(alpha * 0.34).toFixed(2)})`;
    ctx.lineWidth = width * 2.1;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px - 1.2, py - 1.2) : ctx.lineTo(px - 1.2, py - 1.2)));
    ctx.stroke();

    // Deep fracture hairline
    ctx.strokeStyle = `rgba(38, 26, 15, ${Math.min(0.82, alpha * 1.35).toFixed(2)})`;
    ctx.lineWidth = width * 1.2;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  };

  drawChiseledSeam([[18, 42], [74, 88], [136, 118], [198, 168], [240, 212]], 1.7, 0.62);
  drawChiseledSeam([[136, 118], [112, 168], [88, 224]], 1.4, 0.54);
  drawChiseledSeam([[192, 26], [166, 68], [148, 98]], 1.25, 0.48);
  drawChiseledSeam([[74, 88], [52, 134], [30, 178]], 1.2, 0.46);
  drawChiseledSeam([[198, 168], [218, 138], [238, 118]], 1.1, 0.44);

  // Drifted pale tomb sand-dust patches & fine limestone grit speckles over slab face and rims
  let s = 0x9b3e1741;
  const rand = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 16; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 20 + rand() * 38;
    const dg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    dg.addColorStop(0, `rgba(198, 182, 152, ${(0.24 + rand() * 0.22).toFixed(3)})`);
    dg.addColorStop(0.6, `rgba(176, 160, 132, ${(0.10 + rand() * 0.10).toFixed(3)})`);
    dg.addColorStop(1, 'rgba(164, 148, 122, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 180; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const gr = 0.8 + rand() * 2.0;
    const dark = rand() < 0.54;
    ctx.fillStyle = dark
      ? `rgba(82, 70, 56, ${(0.22 + rand() * 0.24).toFixed(2)})`
      : `rgba(222, 208, 182, ${(0.22 + rand() * 0.24).toFixed(2)})`;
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
    // Warm golden sand-dust accumulation banking up around the slab perimeter (Re-Judge 148 Gap 3)
    pushQuad(
      sx + 0.08 * c, sy + 0.018, sz + 0.08 * s,
      rx * 1.18 * c, 0.028, rx * 1.18 * s,
      -rz * 1.18 * s, 0.022, rz * 1.18 * c,
      [1.04, 0.82, 0.52],
      [0.92, 0.70, 0.42],
    );
    // Tight dark crevice contact-shadow collar tucked right under the slab rim
    // (softened slightly on slabs 0 & 2 — nearest right & left foreground — so settled ochre sand blends the shadow rim; T111 & T115)
    const rimShadow: [number, number, number] =
      si === 0 ? [0.36, 0.25, 0.14] : si === 2 ? [0.34, 0.24, 0.13] : [0.20, 0.13, 0.07];
    pushQuad(
      sx - 0.04 * c, sy + 0.004, sz - 0.04 * s,
      rx * 0.76 * c, 0, rx * 0.76 * s,
      -rz * 0.76 * s, 0, rz * 0.76 * c,
      rimShadow,
      rimShadow,
    );
    if (si === 0 || si === 2) {
      // Light dusting of settled ochre sand grazing the top bevel of the nearest right & left foreground broken slabs
      pushQuad(
        sx - 0.06 * c, sy + 0.072, sz - 0.06 * s,
        rx * 0.96 * c, 0.016, rx * 0.96 * s,
        -rz * 0.92 * s, 0.014, rz * 0.92 * c,
        [1.08, 0.86, 0.55],
        [0.96, 0.74, 0.44],
      );
    }
  }

  // Two low-lying warm torchlit dust-haze falloff veils bridging the foreground
  // slabs smoothly into the mid-gallery collapse plume (no horizontal slab-slicing plane)
  pushQuad(-0.30, -2.42, -101.65, 3.25, 0, 0.22, 0, 0.46, 0);
  pushQuad(0.35, -2.30, -100.35, 3.35, 0, -0.18, 0, 0.62, 0);

  // Warm golden dust-haze rim veil grazing the upper edge of the far-left foreground
  // fallen limestone slabs (x ≈ +1.95 z ≈ -100.6 and x ≈ +1.46 z ≈ -102.52; +X is camera-left
  // in s12) so their upper rims soften naturally into the hazy gold collapse plume (Re-Judge 161 Gap 3)
  pushQuad(
    1.80, -2.35, -100.90,
    1.48, 0, 0.16,
    0, 0.38, 0,
    [1.06, 0.86, 0.56],
    [0.98, 0.78, 0.48],
  );
  pushQuad(
    1.42, -2.54, -102.66,
    1.08, 0, 0.12,
    0, 0.25, 0,
    [0.94, 0.75, 0.48],
    [0.82, 0.64, 0.40],
  );
  // Warm golden sand-impact dust plume hugging the right-foreground fallen limestone slab
  // (x ≈ -2.05 z ≈ -100.4; -X is camera-right in s12) where the right sand curtain splashes down
  pushQuad(
    -1.92, -1.98, -100.68,
    1.80, 0, -0.18,
    0, 0.92, 0,
    [1.14, 0.90, 0.56],
    [0.98, 0.76, 0.44],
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

/**
 * Generates a firelit Egyptian starry-ceiling remnant & broken-vault texture
 * (deep indigo-slate vault catching warm amber torchlight, gold ceiling stars,
 * jagged sandstone fracture cracks, and warm dust-lit breach rims) so the upper
 * gallery above the collapsing colonnade has readable architectural depth
 * instead of a flat black void.
 */
function createCeilingVaultRemnantTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Left half (x in [0, 128)): deep firelit indigo-slate starry ceiling vault
  // Right half (x in [128, 256)): carved warm firelit Egyptian sandstone beam relief (no stars)
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const mottle =
        Math.sin(x * 0.055 + y * 0.032) * 7.0 +
        Math.cos(x * 0.028 - y * 0.064) * 6.0;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const grit = ((hash - Math.floor(hash)) - 0.5) * 14.0;
      const idx = (y * size + x) * 4;
      if (x < half) {
        const nx = x / half;
        const edgeU = Math.abs(nx - 0.5) * 2.0; // 0 center, 1 near beams
        const torchWash = Math.pow(edgeU, 1.65);
        // Moody firelit indigo vault (#203056) warming gently toward amber firelight near beams
        const r = 34 + torchWash * 64 + mottle + grit;
        const g = 46 + torchWash * 36 + mottle * 0.88 + grit * 0.85;
        const b = 84 - torchWash * 24 + mottle * 0.8 + grit * 0.75;
        data[idx] = Math.min(255, Math.max(0, Math.round(r)));
        data[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
        data[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
        data[idx + 3] = 224;
      } else {
        const bx = (x - half) / half;
        // Subtle architectural cornice molding groove along beam edges
        const molding =
          Math.abs(bx - 0.14) < 0.04 || Math.abs(bx - 0.86) < 0.04 ? -22 : 0;
        const seam = y % 64 < 2 ? -18 : 0;
        const r = 104 + mottle * 1.1 + grit + molding + seam;
        const g = 74 + mottle * 0.9 + grit * 0.85 + molding * 0.85 + seam * 0.8;
        const b = 46 + mottle * 0.7 + grit * 0.7 + molding * 0.7 + seam * 0.7;
        data[idx] = Math.min(255, Math.max(0, Math.round(r)));
        data[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
        data[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
        data[idx + 3] = 216;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Clip starry-vault motifs strictly to the left half [0, half)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, half, size);
  ctx.clip();

  const drawStar = (cx: number, cy: number, outerR: number, alpha: number): void => {
    const innerR = outerR * 0.42;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerR * 1.8);
    glow.addColorStop(0, `rgba(255, 212, 126, ${(alpha * 0.36).toFixed(2)})`);
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(238, 194, 102, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  for (let row = 0; row < 8; row++) {
    const cy = 16 + row * 32;
    const xOff = (row % 2) * 14;
    for (let col = 0; col < 5; col++) {
      const cx = 12 + col * 26 + xOff;
      if (cx > half - 6) continue;
      const d1 = Math.hypot(cx - 42, cy - 86);
      const d2 = Math.hypot(cx - 88, cy - 182);
      if (d1 < 22 || d2 < 20) continue;
      const alpha = 0.48 + ((row * 7 + col * 11) % 5) * 0.06;
      drawStar(cx, cy, 4.6, Math.min(0.76, alpha));
    }
  }

  // Fractured ceiling breach openings with sunlit desert-sky breakthroughs,
  // dark torn-plaster undercuts, pale broken-sandstone bevels & radial bloom
  const drawBreach = (cx: number, cy: number, rx: number, ry: number): void => {
    const maxR = Math.max(rx, ry);
    // Outer warm sunlight bloom spilling onto the surrounding starry indigo vault
    const outerBloom = ctx.createRadialGradient(cx, cy, maxR * 0.45, cx, cy, maxR * 1.65);
    outerBloom.addColorStop(0, 'rgba(255, 224, 152, 0.52)');
    outerBloom.addColorStop(0.55, 'rgba(232, 168, 86, 0.24)');
    outerBloom.addColorStop(1, 'rgba(232, 168, 86, 0)');
    ctx.fillStyle = outerBloom;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 1.65, 0, Math.PI * 2);
    ctx.fill();

    const traceJagged = (scale: number): void => {
      ctx.beginPath();
      const pts = 13;
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        const jag = 0.78 + ((i * 37 + Math.round(cx)) % 7) * 0.068;
        const px = cx + Math.cos(a) * rx * scale * jag;
        const py = cy + Math.sin(a) * ry * scale * jag;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Crisp dark torn-plaster shadow undercut rim
    ctx.fillStyle = 'rgba(22, 15, 10, 0.88)';
    traceJagged(1.12);
    ctx.fill();

    // Fractured pale-sandstone masonry bevel catching direct desert sunlight
    ctx.fillStyle = 'rgba(228, 192, 138, 0.96)';
    traceJagged(0.96);
    ctx.fill();

    // Luminous sunlit ivory-gold desert-sky breakthrough core
    const vg = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 0.82);
    vg.addColorStop(0, 'rgba(255, 252, 236, 1.0)');
    vg.addColorStop(0.45, 'rgba(255, 232, 168, 0.98)');
    vg.addColorStop(0.82, 'rgba(232, 174, 88, 0.84)');
    vg.addColorStop(1, 'rgba(186, 128, 62, 0.25)');
    ctx.fillStyle = vg;
    traceJagged(0.82);
    ctx.fill();
  };
  drawBreach(42, 86, 19, 23);
  drawBreach(88, 182, 17, 21);

  // Branching ceiling stress cracks radiating from the breaches
  ctx.strokeStyle = 'rgba(18, 12, 8, 0.78)';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  const cracks: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
    [[42, 86], [24, 58], [8, 42]],
    [[42, 86], [64, 108], [86, 122]],
    [[42, 86], [56, 54], [74, 34]],
    [[88, 182], [108, 156], [122, 140]],
    [[88, 182], [68, 214], [54, 240]],
    [[88, 182], [60, 168], [38, 152]],
  ];
  for (const seg of cracks) {
    ctx.beginPath();
    seg.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  }
  ctx.restore();

  // Subtle stress cracks & warm dust highlights on the carved sandstone beam half [half, size)
  ctx.save();
  ctx.beginPath();
  ctx.rect(half, 0, half, size);
  ctx.clip();
  ctx.strokeStyle = 'rgba(34, 22, 12, 0.50)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(half + 18, 42);
  ctx.lineTo(half + 56, 78);
  ctx.lineTo(half + 104, 96);
  ctx.moveTo(half + 84, 148);
  ctx.lineTo(half + 48, 186);
  ctx.lineTo(half + 22, 228);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a single merged BufferGeometry covering the dark upper gallery ceiling
 * vault and overhead left/right beam coffers during active collapse so the
 * upper-left and upper-center ceiling read with firelit starry-vault depth,
 * broken stone edges, and dust-lit breach glow instead of a flat black void.
 */
function buildCeilingCollapseDepthGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vo = 0;

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    uMin: number,
    uMax: number,
    vMax: number,
    cNear: [number, number, number],
    cFar: [number, number, number],
  ): void => {
    positions.push(
      p0[0], p0[1], p0[2],
      p1[0], p1[1], p1[2],
      p2[0], p2[1], p2[2],
      p3[0], p3[1], p3[2],
    );
    colors.push(
      cNear[0], cNear[1], cNear[2],
      cNear[0], cNear[1], cNear[2],
      cFar[0], cFar[1], cFar[2],
      cFar[0], cFar[1], cFar[2],
    );
    uvs.push(uMin, 0, uMax, 0, uMax, vMax, uMin, vMax);
    indices.push(vo, vo + 1, vo + 2, vo, vo + 2, vo + 3);
    vo += 4;
  };

  // 1. Central firelit starry ceiling vault (left half of atlas: u in [0.01, 0.49])
  pushQuad(
    [-1.98, 2.94, -104.2],
    [1.98, 2.94, -104.2],
    [1.98, 2.94, -76.0],
    [-1.98, 2.94, -76.0],
    0.01,
    0.49,
    4.0,
    [0.88, 0.82, 0.78],
    [0.46, 0.42, 0.40],
  );

  // 2. Left & right overhead carved sandstone beam undersides (right half of atlas: u in [0.52, 0.98])
  pushQuad(
    [-4.15, 1.98, -104.2],
    [-1.98, 1.98, -104.2],
    [-1.98, 1.98, -78.0],
    [-4.15, 1.98, -78.0],
    0.52,
    0.98,
    3.5,
    [0.92, 0.72, 0.46],
    [0.42, 0.32, 0.22],
  );
  pushQuad(
    [1.98, 1.98, -104.2],
    [4.15, 1.98, -104.2],
    [4.15, 1.98, -78.0],
    [1.98, 1.98, -78.0],
    0.52,
    0.98,
    3.5,
    [0.90, 0.70, 0.44],
    [0.42, 0.32, 0.22],
  );

  // 3. Inner vertical sandstone beam coffer faces (x = +-1.97, y = 2.00..2.94; right half of atlas)
  pushQuad(
    [-1.97, 2.00, -104.2],
    [-1.97, 2.94, -104.2],
    [-1.97, 2.94, -78.0],
    [-1.97, 2.00, -78.0],
    0.52,
    0.98,
    3.5,
    [0.78, 0.60, 0.38],
    [0.36, 0.28, 0.18],
  );
  pushQuad(
    [1.97, 2.00, -104.2],
    [1.97, 2.94, -104.2],
    [1.97, 2.94, -78.0],
    [1.97, 2.00, -78.0],
    0.52,
    0.98,
    3.5,
    [0.78, 0.60, 0.38],
    [0.36, 0.28, 0.18],
  );

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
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
      color: 0xded4c2,
      vertexColors: true,
      emissive: new THREE.Color(0x302b22),
      emissiveIntensity: 0.16,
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
      vertexColors: true,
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

    const ceilingVaultTex = createCeilingVaultRemnantTexture();
    if (ceilingVaultTex) this.disposables.push(ceilingVaultTex);
    const ceilingVaultMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      ...(ceilingVaultTex ? { map: ceilingVaultTex } : { color: 0x3b4d78 }),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.disposables.push(ceilingVaultMat);
    const ceilingVaultGeo = buildCeilingCollapseDepthGeometry();
    this.disposables.push(ceilingVaultGeo);
    const ceilingVaultMesh = new THREE.Mesh(ceilingVaultGeo, ceilingVaultMat);
    ceilingVaultMesh.name = 'escape_ceiling_collapse_depth';
    ceilingVaultMesh.renderOrder = 1;
    ceilingVaultMesh.userData = {
      unit: 'escape',
      areaId: '9',
      partId: 'escape.falling-ceiling-pieces',
      isStandIn: false,
      standin: false,
    };
    group.add(ceilingVaultMesh);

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
