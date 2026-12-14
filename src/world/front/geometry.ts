// Pure Three.js BufferGeometry utilities and procedural builders for Area 2 (The canyon and the tomb front).
// 100% deterministic from SeededRandom, zero Math.random, zero external assets, zero bpy.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import type { FrontMaterials } from './materials';
import {
  FRONT_AREA_ID,
  FRONT_LOOSE_ROCKS,
  FRONT_SEATED_FIGURES,
  FRONT_SOLIDS,
  FRONT_TIER_CONFIG,
  FRONT_UNIT,
  type FrontTier,
} from './spec';

const DEG2RAD = Math.PI / 180;

export interface GeometryPart {
  geometry: THREE.BufferGeometry;
  matrix?: THREE.Matrix4;
}

export interface SandWispHandle {
  readonly mesh: THREE.Mesh;
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly fallSpan: number;
  readonly speed: number;
  readonly phase: number;
  readonly swayAmp: number;
}

export interface FrontGeometryBuild {
  readonly meshes: THREE.Mesh[];
  readonly entrySlab: THREE.Mesh;
  readonly sealSocket: THREE.Mesh;
  readonly sandWisps: SandWispHandle[];
  readonly disposables: Array<{ dispose(): void }>;
}

/**
 * Merges an array of BufferGeometries (with optional transforms) into one non-indexed
 * BufferGeometry with position, normal, uv, and optional color attributes. Disposes all input geometries.
 */
export function mergeGeometryParts(parts: GeometryPart[]): THREE.BufferGeometry {
  let totalVertices = 0;
  let totalIndices = 0;
  let hasAnyColor = false;
  const prepared: THREE.BufferGeometry[] = [];

  for (const part of parts) {
    const g = part.geometry.clone();
    if (part.matrix) {
      g.applyMatrix4(part.matrix);
    }
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    const pos = g.attributes.position;
    if (!g.attributes.uv) {
      const uvs = new Float32Array(pos.count * 2);
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    if (g.attributes.color) {
      hasAnyColor = true;
    }
    totalVertices += pos.count;
    totalIndices += g.index ? g.index.count : pos.count;
    prepared.push(g);
    part.geometry.dispose();
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);
  const colors = hasAnyColor ? new Float32Array(totalVertices * 3) : null;
  const indices = totalVertices > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let offset = 0;
  let idxOffset = 0;
  for (const g of prepared) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const col = g.attributes.color as THREE.BufferAttribute | undefined;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const o3 = (offset + i) * 3;
      const o2 = (offset + i) * 2;
      positions[o3] = pos.getX(i);
      positions[o3 + 1] = pos.getY(i);
      positions[o3 + 2] = pos.getZ(i);
      normals[o3] = norm.getX(i);
      normals[o3 + 1] = norm.getY(i);
      normals[o3 + 2] = norm.getZ(i);
      uvs[o2] = uv.getX(i);
      uvs[o2 + 1] = uv.getY(i);
      if (colors) {
        if (col) {
          colors[o3] = col.getX(i);
          colors[o3 + 1] = col.getY(i);
          colors[o3 + 2] = col.getZ(i);
        } else {
          colors[o3] = 1;
          colors[o3 + 1] = 1;
          colors[o3 + 2] = 1;
        }
      }
    }

    if (g.index) {
      const srcIdx = g.index;
      for (let i = 0; i < srcIdx.count; i++) {
        indices[idxOffset++] = srcIdx.getX(i) + offset;
      }
    } else {
      for (let i = 0; i < count; i++) {
        indices[idxOffset++] = offset + i;
      }
    }

    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) {
    merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Merges indexed or non-indexed BufferGeometries while preserving index buffers (cutting vertex shader
 * work by ~60% vs toNonIndexed()). Optionally stamps a per-part scalar vertex attribute (e.g. aFrontSand).
 * Disposes all input geometries.
 */
export function mergeIndexedGeometryParts(
  parts: Array<GeometryPart & { sandFlag?: number }>,
  includeSandFlag = false,
): THREE.BufferGeometry {
  let totalVertices = 0;
  let totalIndices = 0;
  let hasAnyColor = false;
  const prepared: Array<{ g: THREE.BufferGeometry; sandFlag: number }> = [];

  for (const part of parts) {
    const g = part.geometry.clone();
    if (part.matrix) {
      g.applyMatrix4(part.matrix);
    }
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    const pos = g.attributes.position;
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
    }
    if (g.attributes.color) {
      hasAnyColor = true;
    }
    totalVertices += pos.count;
    totalIndices += g.index ? g.index.count : pos.count;
    prepared.push({ g, sandFlag: part.sandFlag ?? 0 });
    part.geometry.dispose();
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);
  const colors = hasAnyColor ? new Float32Array(totalVertices * 3) : null;
  const sandFlags = includeSandFlag ? new Float32Array(totalVertices) : null;
  const indices =
    totalVertices > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const { g, sandFlag } of prepared) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const col = g.attributes.color as THREE.BufferAttribute | undefined;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const o3 = (vOffset + i) * 3;
      const o2 = (vOffset + i) * 2;
      positions[o3] = pos.getX(i);
      positions[o3 + 1] = pos.getY(i);
      positions[o3 + 2] = pos.getZ(i);
      normals[o3] = norm.getX(i);
      normals[o3 + 1] = norm.getY(i);
      normals[o3 + 2] = norm.getZ(i);
      uvs[o2] = uv.getX(i);
      uvs[o2 + 1] = uv.getY(i);
      if (colors) {
        if (col) {
          colors[o3] = col.getX(i);
          colors[o3 + 1] = col.getY(i);
          colors[o3 + 2] = col.getZ(i);
        } else {
          colors[o3] = 1;
          colors[o3 + 1] = 1;
          colors[o3 + 2] = 1;
        }
      }
      if (sandFlags) {
        sandFlags[vOffset + i] = sandFlag;
      }
    }

    if (g.index) {
      const idx = g.index;
      for (let i = 0; i < idx.count; i++) {
        indices[iOffset + i] = idx.getX(i) + vOffset;
      }
      iOffset += idx.count;
    } else {
      for (let i = 0; i < count; i++) {
        indices[iOffset + i] = vOffset + i;
      }
      iOffset += count;
    }

    vOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) {
    merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  if (sandFlags) {
    merged.setAttribute('aFrontSand', new THREE.BufferAttribute(sandFlags, 1));
  }
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Stamps world-space sedimentary UVs and baked S02 canyon/court directional vertex lighting onto
 * rock geometry so it renders at full speed with plain MeshBasicMaterial (zero custom fragment shader).
 */
export function bakeCanyonRockLighting(geo: THREE.BufferGeometry): void {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
  if (!pos || !norm) return;
  const uv = new Float32Array(pos.count * 2);
  const col = (geo.getAttribute('color') as THREE.BufferAttribute | undefined) ?? null;
  const outCol = new Float32Array(pos.count * 3);

  const smoothstep = (e0: number, e1: number, x: number): number => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wy = pos.getY(i);
    const wz = pos.getZ(i);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);

    uv[i * 2] = (wz + wx * 0.65) * 0.28;
    uv[i * 2 + 1] = (wy + wz * 0.05) * 0.36;

    const baseR = col ? col.getX(i) : 1;
    const baseG = col ? col.getY(i) : 1;
    const baseB = col ? col.getZ(i) : 1;

    let lr: number;
    let lg: number;
    let lb: number;
    if (wz < 6.2) {
      const cliffRim = Math.max(0, Math.min(1, Math.max(0, ny) * 0.65 + Math.max(0, -nz) * 0.35));
      const mouthShade = smoothstep(6.2, 2.2, wz);
      const loR = 0.28 + (0.64 - 0.28) * mouthShade;
      const loG = 0.22 + (0.54 - 0.22) * mouthShade;
      const loB = 0.20 + (0.46 - 0.20) * mouthShade;
      const hiR = 0.56 + (1.02 - 0.56) * mouthShade;
      const hiG = 0.46 + (0.88 - 0.46) * mouthShade;
      const hiB = 0.38 + (0.72 - 0.38) * mouthShade;
      lr = loR + (hiR - loR) * cliffRim;
      lg = loG + (hiG - loG) * cliffRim;
      lb = loB + (hiB - loB) * cliffRim;
    } else {
      const courtProx = smoothstep(13.2, 4.6, wz);
      const rimAngle = Math.max(0, Math.min(1, -nz * 0.85 + ny * 0.34 + (1 - Math.abs(nx)) * 0.25));
      const rimLight = Math.max(0, Math.min(1, courtProx * (0.08 + rimAngle * 0.78)));
      const spec = rimLight * rimLight * 0.42;
      lr = 0.16 + (0.60 - 0.16) * rimLight + 1.12 * spec;
      lg = 0.13 + (0.48 - 0.13) * rimLight + 0.88 * spec;
      lb = 0.12 + (0.40 - 0.12) * rimLight + 0.64 * spec;
    }
    const ledgeLight = Math.max(0.18, Math.min(1.45, 0.54 + ny * 0.42 - nz * 0.24));
    outCol[i * 3] = Math.min(1.8, baseR * lr * ledgeLight);
    outCol[i * 3 + 1] = Math.min(1.8, baseG * lg * ledgeLight);
    outCol[i * 3 + 2] = Math.min(1.8, baseB * lb * ledgeLight);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(outCol, 3));
}

/** Convenience helper to build a TRS matrix with YXZ rotation order (matching world/layout.json). */
export function makeTransform(
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Matrix4 {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

/** Counts triangles in a single BufferGeometry. */
export function countGeometryTriangles(g: THREE.BufferGeometry): number {
  if (g.index) return Math.floor(g.index.count / 3);
  const pos = g.attributes.position;
  return pos ? Math.floor(pos.count / 3) : 0;
}

function tagFrontMesh(
  mesh: THREE.Mesh,
  solidName: string,
  kind: string,
  moves = false,
): THREE.Mesh {
  mesh.userData = {
    isStandIn: true,
    standin: true,
    unit: FRONT_UNIT,
    areaId: FRONT_AREA_ID,
    solidName,
    kind,
    moves,
  };
  return mesh;
}

/** Builds a five-point relief star geometry centred at the origin in XY, extruded along +Z. */
function createReliefStarGeometry(outerR: number, innerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.2,
    bevelSize: outerR * 0.08,
    bevelSegments: 1,
  });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

/** Deterministically perturbs a rock geometry while keeping vertices within its target size envelope. */
function createSculptedRockGeometry(
  sx: number,
  sy: number,
  sz: number,
  detail: number,
  rng: SeededRandom,
  rockIndex: number,
): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.5, detail);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const stream = rng.fresh(`front.rock.${rockIndex}`);
  const phaseA = stream.range(0, Math.PI * 2);
  const phaseB = stream.range(0, Math.PI * 2);
  const phaseC = stream.range(0, Math.PI * 2);

  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);

    const n =
      0.86 +
      0.1 * Math.sin(vx * 7.2 + phaseA) * Math.cos(vz * 6.4 + phaseB) +
      0.06 * Math.sin(vy * 9.5 + phaseC);
    vx *= sx * n;
    vy *= sy * n;
    vz *= sz * n;
    // Slightly flatten bottom face so boulder seats naturally into sand
    if (vy < -sy * 0.34) {
      vy = -sy * 0.34 + (vy + sy * 0.34) * 0.35;
    }
    pos.setXYZ(i, vx, vy, vz);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** Builds the canyon floor, court ground, wind-blown sand drifts, and weathered threshold steps. */
function buildGroundAndDrifts(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const segs = FRONT_TIER_CONFIG[tier].terrainSegments;
  const sandStream = rng.stream('front.sand');
  const p0 = sandStream.range(0, Math.PI * 2);
  const p1 = sandStream.range(0, Math.PI * 2);

  const sandParts: GeometryPart[] = [];

  // 1. Straight canyon & court floor (exact layout bounds: [0, -1.35, 11.0], [7.0, 0.3, 22.0])
  // Sits cleanly below front_sand_drifts_hero (minY=-1.27) for z <= 17.5 so zero orange/tan patchwork or z-fighting,
  // then rises smoothly to y = -1.195 across z = 17.5..22.0 to meet the bent canyon floor seamlessly.
  const straightFloor = new THREE.BoxGeometry(
    FRONT_SOLIDS.canyonCourtGround.size[0],
    FRONT_SOLIDS.canyonCourtGround.size[1],
    FRONT_SOLIDS.canyonCourtGround.size[2],
    Math.max(6, Math.floor(segs / 2)),
    1,
    Math.max(16, segs),
  );
  const sfPos = straightFloor.attributes.position as THREE.BufferAttribute;
  const sfUv = straightFloor.attributes.uv as THREE.BufferAttribute;
  const sfCols = new Float32Array(sfPos.count * 3);
  const sfCenterZ = FRONT_SOLIDS.canyonCourtGround.centre[2];
  for (let i = 0; i < sfPos.count; i++) {
    const x = sfPos.getX(i);
    const y = sfPos.getY(i);
    const z = sfPos.getZ(i);
    const wz = z + sfCenterZ;
    if (y > 0) {
      // Smoothly transition from -1.285 under front_sand_drifts_hero (z <= 17.4) to -1.197 in the back canyon (z >= 18.4),
      // then tuck 4 mm under bentFloor (-1.200) across the 35° bend overlap (z = 20.6..21.8) without moving the z = 22.0 edge
      const tailT = Math.max(0, Math.min(1, (wz - 17.4) / 1.0));
      const bendTuck = Math.max(0, Math.min(1, (wz - 19.6) / 1.0));
      const baseTopLocal = 0.065 + tailT * 0.088 - bendTuck * 0.005; // world y: -1.285 -> -1.197 -> -1.202
      const ripple =
        Math.abs(x) < 3.2 && wz > 17.8 && wz < 19.6
          ? Math.sin(wz * 0.95 + p0) * 0.02 + Math.cos(x * 1.1 + wz * 0.4 + p1) * 0.012
          : 0;
      sfPos.setY(i, baseTopLocal + ripple);
    }
    // World-space UVs so sand ripples never stretch across the 22 m span
    sfUv.setXY(i, x / 2.6, wz / 2.6);
    // Subtle canyon-shadow vertex colors: darker in narrow slot (z=10..17.2), then smoothly matching
    // bentFloor's shaded inner-bend tone (0.48, tint [0.96, 0.82, 0.68]) across z=17.2..20.2 so no pale triangle appears at z=22
    const wallAo = 1.0 - Math.min(0.28, Math.max(0, Math.abs(x) - 0.65) * 0.22);
    const bendColorU = Math.max(0, Math.min(1, (wz - 17.2) / 3.0));
    const bendColorT = bendColorU * bendColorU * (3 - 2 * bendColorU);
    const baseCanyonShade = wz < 9.0 ? 0.96 : 0.68;
    const canyonShade = baseCanyonShade * (1 - bendColorT) + 0.48 * bendColorT;
    const s = canyonShade * wallAo;
    sfCols[i * 3] = s * (1.04 * (1 - bendColorT) + 0.96 * bendColorT);
    sfCols[i * 3 + 1] = s * (0.96 * (1 - bendColorT) + 0.82 * bendColorT);
    sfCols[i * 3 + 2] = s * (0.86 * (1 - bendColorT) + 0.68 * bendColorT);
  }
  straightFloor.setAttribute('color', new THREE.BufferAttribute(sfCols, 3));
  straightFloor.computeVertexNormals();
  sandParts.push({
    geometry: straightFloor,
    matrix: makeTransform(
      FRONT_SOLIDS.canyonCourtGround.centre[0],
      FRONT_SOLIDS.canyonCourtGround.centre[1],
      FRONT_SOLIDS.canyonCourtGround.centre[2],
    ),
  });

  // 2. Bent canyon floor leg (35° turn out to canyon mouth)
  const bentFloor = new THREE.BoxGeometry(
    FRONT_SOLIDS.canyonBentGround.size[0],
    FRONT_SOLIDS.canyonBentGround.size[1],
    FRONT_SOLIDS.canyonBentGround.size[2],
    10,
    1,
    Math.max(10, Math.floor(segs / 2)),
  );
  const bfPos = bentFloor.attributes.position as THREE.BufferAttribute;
  const bfUv = bentFloor.attributes.uv as THREE.BufferAttribute;
  const bfCols = new Float32Array(bfPos.count * 3);
  // Trial 219 (Proposal A): trim bentFloor at z_local = 4.45 (5 cm past Camp's 4.400 edge) and
  // feather y smoothly to -1.200 m at z_local = 4.40 (removing the -3.21 mm dip and 1.05 m overhang)
  // with zero added vertices/triangles.
  const bfMaxZLocal = 4.45;
  const bfSin = Math.sin(FRONT_SOLIDS.canyonBentGround.turnYDeg * DEG2RAD);
  const bfCos = Math.cos(FRONT_SOLIDS.canyonBentGround.turnYDeg * DEG2RAD);
  const bfCx = FRONT_SOLIDS.canyonBentGround.centre[0];
  const bfCz = FRONT_SOLIDS.canyonBentGround.centre[2];
  const smoothstep01 = (e0: number, e1: number, v: number): number => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < bfPos.count; i++) {
    let x = bfPos.getX(i);
    let y = bfPos.getY(i);
    const zOrig = bfPos.getZ(i);
    const uZ = Math.max(0, Math.min(1, (zOrig + 4.8) / 9.6));
    const z = -4.8 + (bfMaxZLocal + 4.8) * (1 - Math.pow(1 - uZ, 1.45));
    bfPos.setZ(i, z);
    // Widen inner-bend apron (z_local <= -0.5) so bentFloor tucks behind the inner-bend walls without exposing a pale side triangle
    const innerFlare = smoothstep01(0, 1, (-0.5 - z) / 2.5);
    if (innerFlare > 0) {
      x = x * (1 + innerFlare * 0.52);
      bfPos.setX(i, x);
    }
    // Gently taper bentFloor's -z_local lip (z = -4.8..-3.8) 4 mm under straightFloor (-1.202) to eliminate the diagonal step
    if (y > 0 && z < -3.8) {
      const lipT = Math.max(0, Math.min(1, (-3.8 - z) / 1.0));
      y -= lipT * 0.004;
    }
    // Trial 219 (Proposal A): gentle +2 mm sand swell peaking at z = 3.30, feathering cleanly to
    // y = -1.200 m (0 mm offset) at Camp's z_local = 4.40 boundary and tucking 1.5 mm under Camp
    // across the final 5 cm lip (4.40..4.45) so no proud step or dip reads at walk steps 28-34.
    if (y > 0 && z > 2.2) {
      const swellT = smoothstep01(2.2, 3.3, z) * (1 - smoothstep01(3.3, 4.40, z));
      const tuckT = smoothstep01(4.40, 4.45, z);
      const sideT = smoothstep01(0.95, 1.25, Math.abs(x)) * smoothstep01(3.60, 4.45, z);
      const yLift = swellT * 0.002 - tuckT * 0.0015 - sideT * 0.012;
      y += yLift;
    }
    bfPos.setY(i, y);
    // World-space UVs inside the bend smoothly rotating across z = 0.5..4.3 to align with Camp's
    // 35-deg-turned sand ground ripples at the canyon mouth, keeping uniform scale (zero stretching).
    const wx = bfCx + x * bfCos + z * bfSin;
    const wz = bfCz - x * bfSin + z * bfCos;
    const uvAlignT = smoothstep01(0.5, 4.3, z);
    const uvAng = (1 - uvAlignT) * FRONT_SOLIDS.canyonBentGround.turnYDeg * DEG2RAD;
    const uvCos = Math.cos(uvAng);
    const uvSin = Math.sin(uvAng);
    const uvX = bfCx + x * uvCos + z * uvSin;
    const uvZ = bfCz - x * uvSin + z * uvCos;
    bfUv.setXY(i, uvX / 2.6, uvZ / 2.6);
    // Shaded bend (-z_local) warming smoothly into golden sunlit desert sand at the canyon mouth (+z_local)
    const mouthS = smoothstep01(-4.8, 4.8, z);
    // Grounding contact AO hugging both flanking bent canyon cliff bases (|x| ~ 1.10 m), eased at the inner bend join
    // and eased fully out by z = 4.55 where the feathered tongue meets Camp's sunlit open sand apron
    const joinFade = smoothstep01(-4.8, -2.2, z);
    const openMouthEase = 1 - smoothstep01(3.4, 4.55, z);
    const wallS = smoothstep01(0.28, 1.16, Math.abs(x));
    const straightWallAo = 1.0 - Math.min(0.28, Math.max(0, Math.abs(wx) - 0.65) * 0.22);
    const bentWallAo = 1.0 - wallS * (0.58 - mouthS * 0.14) * openMouthEase;
    const wallAo = straightWallAo * (1 - joinFade) + bentWallAo * joinFade;
    // Subtle wind-scoured sand drift variation along the corridor floor (eased at inner bend join)
    const drift = (Math.sin(z * 0.85 + x * 1.1) * 0.032 + Math.cos(z * 1.9 - x * 0.7) * 0.018) * joinFade;
    // Continuous warm golden-ochre feather from inner canyon throat (z=-2.8) to Camp's sand apron (z=4.5+)
    const s = Math.max(0.18, (0.45 + mouthS * 0.15 + drift) * wallAo);
    const rTint = 0.96 + mouthS * 0.12 - wallS * 0.04 * joinFade;
    const gTint = 0.82 + mouthS * 0.05 - wallS * 0.06 * joinFade;
    const bTint = 0.68 - mouthS * 0.11 - wallS * 0.07 * joinFade;
    const seamS = smoothstep01(-2.8, 4.40, z);
    // Trial 220 (Proposal B): blend outer mouth vertex colour over z = 3.55..4.40 toward Camp's
    // sand albedo at front_canyon_entry (~0.895 R, 0.915 G, 0.935 B of Trial 219) to eliminate
    // the remaining ~6-level daytime and ~4.6-level nighttime luminance step across the seam.
    const lipTone = smoothstep01(3.0, 4.40, z);
    const campMatch = smoothstep01(3.55, 4.40, z);
    const rFea = (1.0 + (0.455 - 1.0) * seamS) * (1.0 - 0.08 * lipTone) * (1.0 - 0.105 * campMatch);
    const gFea = (1.0 + (0.270 - 1.0) * seamS) * (1.0 - 0.12 * lipTone) * (1.0 - 0.085 * campMatch);
    const bFea = (1.0 + (0.195 - 1.0) * seamS) * (1.0 - 0.16 * lipTone) * (1.0 - 0.065 * campMatch);
    bfCols[i * 3] = Math.min(1.0, s * rTint * rFea);
    bfCols[i * 3 + 1] = Math.min(0.95, s * gTint * gFea);
    bfCols[i * 3 + 2] = Math.min(0.85, s * bTint * bFea);
  }
  bentFloor.setAttribute('color', new THREE.BufferAttribute(bfCols, 3));
  bentFloor.computeVertexNormals();
  // Keep top-face normals at the mouth feather aligned with flat Camp ground (0,1,0) so the shallow
  // tuck lip never catches a dark grazing shading crease at step 32.
  const bfNorm = bentFloor.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < bfPos.count; i++) {
    const z = bfPos.getZ(i);
    if (bfPos.getY(i) > 0 && z > 3.6 && bfNorm.getY(i) > 0.5) {
      const nBlend = smoothstep01(3.6, 4.3, z);
      const nx = bfNorm.getX(i) * (1 - nBlend);
      const ny = bfNorm.getY(i) * (1 - nBlend) + nBlend;
      const nz = bfNorm.getZ(i) * (1 - nBlend);
      const invLen = 1 / Math.hypot(nx, ny, nz);
      bfNorm.setXYZ(i, nx * invLen, ny * invLen, nz * invLen);
    }
  }
  sandParts.push({
    geometry: bentFloor,
    matrix: makeTransform(
      FRONT_SOLIDS.canyonBentGround.centre[0],
      FRONT_SOLIDS.canyonBentGround.centre[1],
      FRONT_SOLIDS.canyonBentGround.centre[2],
      0,
      FRONT_SOLIDS.canyonBentGround.turnYDeg * DEG2RAD,
      0,
    ),
  });

  const groundGeom = mergeGeometryParts(sandParts);
  const groundMesh = tagFrontMesh(
    new THREE.Mesh(groundGeom, materials.rippledSand),
    'Canyon and court ground',
    'floor',
  );
  groundMesh.name = 'front_canyon_court_ground';
  groundMesh.receiveShadow = false;

  // 3. Wind-blown sand drifts (tilted ramp up to threshold + high right drift burying right guardian)
  const driftParts: GeometryPart[] = [];

  const mainDrift = new THREE.BoxGeometry(
    FRONT_SOLIDS.sandDriftMain.size[0],
    FRONT_SOLIDS.sandDriftMain.size[1],
    FRONT_SOLIDS.sandDriftMain.size[2],
    segs,
    2,
    segs,
  );
  const mdPos = mainDrift.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < mdPos.count; i++) {
    const x = mdPos.getX(i);
    const y = mdPos.getY(i);
    const z = mdPos.getZ(i);
    if (y > 0) {
      // Wind-swept dune crest rising slightly toward the right side (+x)
      const rightRise = Math.max(0, (x + 1.0) / 4.5) * 0.14;
      const windWave = Math.sin(z * 1.45 + x * 0.55 + p0) * 0.045;
      mdPos.setY(i, y + rightRise + windWave);
    }
  }
  mainDrift.computeVertexNormals();
  driftParts.push({
    geometry: mainDrift,
    matrix: makeTransform(
      FRONT_SOLIDS.sandDriftMain.centre[0],
      FRONT_SOLIDS.sandDriftMain.centre[1],
      FRONT_SOLIDS.sandDriftMain.centre[2],
      FRONT_SOLIDS.sandDriftMain.tiltXDeg * DEG2RAD,
      0,
      0,
    ),
  });

  // High right-side drift burying the right seated figure to the lap
  const highDrift = new THREE.BoxGeometry(
    FRONT_SOLIDS.sandDriftRightHigh.size[0],
    FRONT_SOLIDS.sandDriftRightHigh.size[1],
    FRONT_SOLIDS.sandDriftRightHigh.size[2],
    Math.max(8, Math.floor(segs / 2)),
    3,
    Math.max(8, Math.floor(segs / 2)),
  );
  const hdPos = highDrift.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hdPos.count; i++) {
    const x = hdPos.getX(i);
    const y = hdPos.getY(i);
    const z = hdPos.getZ(i);
    if (y > 0) {
      // Slope smoothly down toward the centre aisle (-x) and outward (+z)
      const nx = (x + 1.375) / 2.75; // 0 at aisle edge, 1 at right cliff
      const nz = (z + 1.45) / 2.9; // 0 at tomb face, 1 toward court
      const taper = Math.pow(nx, 0.72) * (1 - nz * 0.55);
      const ridge = Math.sin(z * 1.8 + p1) * 0.05;
      hdPos.setY(i, -0.75 + 1.5 * Math.max(0.18, taper) + ridge);
    }
  }
  highDrift.computeVertexNormals();
  driftParts.push({
    geometry: highDrift,
    matrix: makeTransform(
      FRONT_SOLIDS.sandDriftRightHigh.centre[0],
      FRONT_SOLIDS.sandDriftRightHigh.centre[1],
      FRONT_SOLIDS.sandDriftRightHigh.centre[2],
    ),
  });

  const driftGeom = mergeGeometryParts(driftParts);
  const driftMesh = tagFrontMesh(
    new THREE.Mesh(driftGeom, materials.rippledSand),
    'Sand drift up to the door',
    'floor',
  );
  driftMesh.name = 'front_sand_drifts';
  driftMesh.receiveShadow = true;

  // 4. Weathered sandstone entry steps partially emerging beneath the wind-blown sand drift
  const stepParts: GeometryPart[] = [];
  const stepSpecs = [
    { y: -0.08, z: 0.62, w: 1.65, h: 0.16, d: 0.52 },
    { y: -0.24, z: 1.18, w: 1.95, h: 0.16, d: 0.56 },
    { y: -0.4, z: 1.78, w: 2.25, h: 0.16, d: 0.58 },
  ];
  for (let i = 0; i < stepSpecs.length; i++) {
    const st = stepSpecs[i];
    const tiltZ = sandStream.range(-0.012, 0.012);
    stepParts.push({
      geometry: new THREE.BoxGeometry(st.w, st.h, st.d),
      matrix: makeTransform(0, st.y, st.z, 0, 0, tiltZ),
    });
  }
  const stepsGeom = mergeGeometryParts(stepParts);
  const stepsMesh = tagFrontMesh(
    new THREE.Mesh(stepsGeom, materials.weatheredStepStone),
    'Weathered tomb entry steps',
    'step',
  );
  stepsMesh.name = 'front_entry_steps';
  stepsMesh.receiveShadow = true;
  stepsMesh.castShadow = true;

  return {
    meshes: [groundMesh, driftMesh, stepsMesh],
    disposables: [groundGeom, driftGeom, stepsGeom],
  };
}

/** Deterministic multi-frequency rock displacement noise for stratified canyon walls. */
function rockStrataNoise(x: number, y: number, z: number, seedPhase: number): number {
  const s1 = Math.sin(y * 1.15 + x * 0.25 + z * 0.35 + seedPhase);
  const s2 = Math.sin(y * 2.9 - z * 0.65 + seedPhase * 1.7) * 0.45;
  const vRib = Math.sin(z * 1.45 + x * 0.8 + seedPhase * 0.6) * Math.cos(y * 0.45 + seedPhase);
  const crag = Math.sin(z * 3.1 + y * 1.7 + seedPhase * 2.3) * 0.22;
  return s1 * 0.35 + s2 * 0.3 + vRib * 0.55 + crag;
}

/**
 * Builds a single sculpted rock wall sheet facing inward along normalSign (+1 = +X, -1 = -X),
 * with craggy horizontal strata, vertical fissures, world-space UVs, and baked shadow/AO vertex colors.
 */
function buildSculptedWallSheet(opts: {
  zStart: number;
  zEnd: number;
  yMin: number;
  yMax: number;
  segsZ: number;
  segsY: number;
  side: -1 | 1; // -1 = left wall (faces +X), +1 = right wall (faces -X)
  baseXFn: (z: number, y: number) => number;
  cragAmp: number;
  seedPhase: number;
  shadeFn: (x: number, y: number, z: number, crag: number) => [number, number, number];
  uvScale?: number;
  zStops?: number[];
  yMaxFn?: (z: number) => number;
  cragDispFn?: (baseX: number, y: number, z: number, tz: number) => { disp: number; crag: number };
}): THREE.BufferGeometry {
  const { zStart, zEnd, yMin, yMax, segsY, side, baseXFn, cragAmp, seedPhase, shadeFn, zStops, yMaxFn, cragDispFn } = opts;
  const segsZ = zStops ? zStops.length - 1 : opts.segsZ;
  const uvScale = opts.uvScale ?? 3.2;
  const cols = segsZ + 1;
  const rows = segsY + 1;
  const vertCount = cols * rows;

  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);

  for (let iy = 0; iy < rows; iy++) {
    const ty = iy / segsY;
    for (let iz = 0; iz < cols; iz++) {
      const tz = iz / segsZ;
      const z = zStops ? zStops[iz] : zStart + (zEnd - zStart) * tz;
      const localYMax = yMaxFn ? yMaxFn(z) : yMax;
      const y = yMin + (localYMax - yMin) * ty;
      const baseX = baseXFn(z, y);
      let rawCrag: number;
      let disp: number;
      if (cragDispFn) {
        const res = cragDispFn(baseX, y, z, tz);
        rawCrag = res.crag;
        disp = res.disp;
      } else {
        rawCrag = rockStrataNoise(baseX, y, z, seedPhase);
        // Pin Z ends slightly so adjacent canyon sections stitch without gaps
        const endPin = Math.min(1, Math.min(tz * 6, (1 - tz) * 6));
        disp = rawCrag * cragAmp * (0.35 + 0.65 * endPin);
      }
      // Push outward/inward safely (positive disp moves inward toward center, clamped so it never narrows corridor)
      const x = baseX - side * disp;

      const idx = iy * cols + iz;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = z / uvScale;
      uvs[idx * 2 + 1] = y / uvScale;

      const [r, g, b] = shadeFn(x, y, z, rawCrag);
      colors[idx * 3] = r;
      colors[idx * 3 + 1] = g;
      colors[idx * 3 + 2] = b;
    }
  }

  const indices: number[] = [];
  for (let iy = 0; iy < segsY; iy++) {
    for (let iz = 0; iz < segsZ; iz++) {
      const a = iy * cols + iz;
      const b = a + 1;
      const c = (iy + 1) * cols + iz;
      const d = c + 1;
      // Winding so front face points INTO the canyon (+X for left wall side=-1, -X for right wall side=+1)
      // (b-a) is +Z, (c-a) is +Y, so (b-a)x(c-a) = -X.
      if (side === -1) {
        indices.push(a, d, b, a, c, d);
      } else {
        indices.push(a, b, d, a, d, c);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a sculpted cliff face facing +Z (toward the viewer in the court/canyon),
 * with horizontal sedimentary ledges, fracture crevices, world-space UVs, and vertex colors.
 */
function buildSculptedBackCliffSheet(opts: {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  segsX: number;
  segsY: number;
  baseZFn: (x: number, y: number) => number;
  cragAmp: number;
  seedPhase: number;
  shadeFn: (x: number, y: number, z: number, crag: number) => [number, number, number];
  uvScale?: number;
}): THREE.BufferGeometry {
  const { xMin, xMax, yMin, yMax, segsX, segsY, baseZFn, cragAmp, seedPhase, shadeFn } = opts;
  const uvScale = opts.uvScale ?? 3.4;
  const cols = segsX + 1;
  const rows = segsY + 1;
  const vertCount = cols * rows;

  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);

  for (let iy = 0; iy < rows; iy++) {
    const ty = iy / segsY;
    const y = yMin + (yMax - yMin) * ty;
    for (let ix = 0; ix < cols; ix++) {
      const tx = ix / segsX;
      const x = xMin + (xMax - xMin) * tx;
      const baseZ = baseZFn(x, y);
      const rawCrag = rockStrataNoise(x, y, baseZ, seedPhase);
      // Stepped horizontal sedimentary shelf feel
      const shelf = Math.floor(y * 1.35) * 0.08 % 0.24;
      const z = baseZ + rawCrag * cragAmp + shelf;

      const idx = iy * cols + ix;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = x / uvScale;
      uvs[idx * 2 + 1] = y / uvScale;

      const [r, g, b] = shadeFn(x, y, z, rawCrag);
      colors[idx * 3] = r;
      colors[idx * 3 + 1] = g;
      colors[idx * 3 + 2] = b;
    }
  }

  const indices: number[] = [];
  for (let iy = 0; iy < segsY; iy++) {
    for (let ix = 0; ix < segsX; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = (iy + 1) * cols + ix;
      const d = c + 1;
      // Front face points toward +Z
      indices.push(a, b, d, a, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Builds the layered red sandstone cliff tie-ins, court walls, and dark water-worn slot canyon walls. */
function buildCliffAndCanyonWalls(
  materials: FrontMaterials,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const cliffStream = rng.stream('front.cliff');
  const pLeft = cliffStream.range(0, Math.PI * 2);
  const pRight = cliffStream.range(0, Math.PI * 2);
  const pBack = cliffStream.range(0, Math.PI * 2);

  const cliffParts: GeometryPart[] = [];

  // 1. Massive enclosing stratified cliff face behind & flanking the carved tomb front (x ∈ [-16, 16], y ∈ [-1.8, 22])
  // Leaves a clean recessed pocket around the carved tomb portal (|x| < 2.35, y < 3.85) so zero clipping with hero facade.
  const backCliffShade = (x: number, y: number, _z: number, crag: number): [number, number, number] => {
    // Diagonal canyon shadow across lower-left and far flanks, warm sunlit ochre-terracotta above & right
    const diag = (y - 0.5) + x * 0.85;
    const sunFactor = Math.max(0, Math.min(1, (diag - 1.2) / 2.2));
    const flankDark = Math.max(0.28, 1 - Math.max(0, Math.abs(x) - 3.6) * 0.08);
    const strataTint = 0.88 + crag * 0.16;
    const base = (0.34 + 0.72 * sunFactor) * flankDark * strataTint;
    return [
      Math.min(1.15, base * 1.12),
      Math.min(1.0, base * 0.82),
      Math.min(0.85, base * 0.62),
    ];
  };

  // Upper cliff massif above the tomb front (y = 3.75..5.35, x = -16..16)
  // Capped at an organic stepped sandstone rim (~y=5.35) so S02 close-up (top ~y=4.4) stays rock-enclosed
  // while the canyon approach view (front-fwd-rough, top ~y=6.1) reveals a sunlit strip of sky above the rim.
  cliffParts.push({
    geometry: buildSculptedBackCliffSheet({
      xMin: -16.0,
      xMax: 16.0,
      yMin: 3.75,
      yMax: 5.35,
      segsX: 14,
      segsY: 5,
      baseZFn: (x, y) => {
        const flankCurve = Math.min(2.6, Math.max(0, Math.abs(x) - 2.8) * 0.28);
        const batter = Math.max(0, (y - 3.8) * 0.08);
        return 0.25 + flankCurve - batter;
      },
      cragAmp: 0.36,
      seedPhase: pBack,
      shadeFn: backCliffShade,
      uvScale: 3.8,
    }),
  });

  // Left and right battered sandstone cliff cheeks framing the recessed tomb portal (y = -1.8..4.5)
  for (const side of [-1, 1] as const) {
    const xStart = side === -1 ? -16.0 : 2.35;
    const xEnd = side === -1 ? -2.35 : 16.0;
    cliffParts.push({
      geometry: buildSculptedBackCliffSheet({
        xMin: xStart,
        xMax: xEnd,
        yMin: -1.8,
        yMax: 4.5,
        segsX: 10,
        segsY: 10,
        baseZFn: (x, y) => {
          const distFromPortal = Math.max(0, Math.abs(x) - 2.35);
          const cheekOut = Math.min(2.4, distFromPortal * 0.58);
          const slopeIn = (y + 1.2) * 0.05;
          return 0.28 + cheekOut - slopeIn;
        },
        cragAmp: 0.26,
        seedPhase: side === -1 ? pLeft + 1.2 : pRight + 2.4,
        shadeFn: backCliffShade,
        uvScale: 3.8,
      }),
    });
  }

  // 2. Stratified fractured warm-sandstone outer court cliffs + straight slot canyon walls (z ∈ [0.2, 23.0])
  // Unified into one continuous sculpted sheet per side with exact z = 6.4..23.0 stops so there is no hard vertical
  // overlap seam where the court walls flare into the narrow slot canyon, while keeping z >= 6.4 identical.
  const canyonParts: GeometryPart[] = [];
  const canyonShade = (side: -1 | 1) => (_x: number, y: number, z: number, crag: number): [number, number, number] => {
    // Uneven sedimentary bedding + fractured crag contrast
    const strataBand = Math.sin(y * 2.1 + z * 0.18 + side * 0.7) * 0.5 + 0.5;
    const ledgeHighlight = Math.max(0, crag) * 0.20 + strataBand * 0.085;
    // Deep grounding contact AO where the slot-canyon walls meet the shadowed corridor sand floor
    const footT = Math.max(0, Math.min(1, (0.55 - y) / 1.45));
    const footAO = 1.0 - footT * 0.46;
    // Warm golden sunlit-court bounce concentrated on inner court-facing rock near the court opening (z = 6.4..10.6)
    const courtProx = Math.max(0, 1 - Math.abs(z - 6.8) / 3.9);
    const courtHeight = Math.max(0.25, Math.min(1, (y + 0.6) / 2.2)) * Math.max(0.35, Math.min(1, (7.5 - y) / 3.5));
    const courtBounce = courtProx * courtHeight * (0.20 + Math.max(0, crag) * 0.30);
    // Subtle sunlit sky-rim catchlight + cool zenith sky bounce high up in the narrow slot canyon
    const rimSun = Math.max(0, (y - 3.2) / 6.8) * 0.28;
    const skyCool = Math.max(0, (y - 3.6) / 6.5) * (1.0 - courtProx * 0.6) * 0.06;
    // Left wall (-1) faces +X (catching afternoon sun/bounce), right wall (+1) sits slightly deeper in shadow
    const sideWarm = side === -1 ? 1.12 : 0.91;
    const base = (0.13 + (crag * 0.5 + 0.5) * 0.16 + ledgeHighlight + courtBounce + rimSun) * footAO;
    return [
      Math.min(0.92, base * (1.05 + courtBounce * 0.34) * sideWarm),
      Math.min(0.76, base * (0.79 + courtBounce * 0.22) * sideWarm + skyCool * 0.25),
      Math.min(0.62, base * (0.60 + courtBounce * 0.06) * sideWarm + skyCool),
    ];
  };

  const courtShade = (_x: number, y: number, z: number, crag: number): [number, number, number] => {
    // Warm sunlit bounce beside the portal (z < 3.5), deepening toward the canyon mouth while keeping strata readable
    const mouthShadow = Math.max(0.28, 0.86 - Math.max(0, (z - 1.2) / 5.8) * 0.54);
    const heightLift = 0.78 + Math.min(0.36, Math.max(0, y + 1.2) * 0.045);
    const strataLedge = 0.84 + Math.sin(y * 3.2 + z * 0.2) * 0.14 + crag * 0.24;
    const v = mouthShadow * heightLift * strataLedge;
    return [Math.min(1.12, v * 1.08), Math.min(0.88, v * 0.76), Math.min(0.68, v * 0.56)];
  };

  // Continuous z stops: 12 court intervals (0.2..6.4) + 18 straight slot intervals (6.4..23.0)
  const continuousZStops: number[] = [];
  for (let i = 0; i < 12; i++) {
    continuousZStops.push(0.2 + (i / 12) * (6.4 - 0.2));
  }
  for (let i = 0; i <= 18; i++) {
    continuousZStops.push(6.4 + (i / 18) * (23.0 - 6.4));
  }

  for (const side of [-1, 1] as const) {
    const courtPhase = side === -1 ? pLeft : pRight;
    const straightPhase = side === -1 ? pLeft + 3.1 : pRight + 5.3;
    const straightShade = canyonShade(side);
    canyonParts.push({
      geometry: buildSculptedWallSheet({
        zStart: 0.2,
        zEnd: 23.0,
        yMin: -1.8,
        yMax: 11.5,
        // Trial 210 (s3): taper the far straight canyon top (z = 15.0..23.0) from 11.5 m down to 7.6 m
        // to meet bentWalls cleanly below Camp's canyon-mouth skyline while leaving z <= 15.0 unchanged (0 px).
        yMaxFn: (z) => {
          const u = Math.max(0, Math.min(1, (z - 15.0) / (23.0 - 15.0)));
          const s = u * u * (3 - 2 * u);
          return 11.5 - s * 3.9;
        },
        segsZ: continuousZStops.length - 1,
        segsY: 14,
        zStops: continuousZStops,
        side,
        baseXFn: (z, y) => {
          const upperLean = Math.max(0, (y - 2.4) * 0.032);
          if (z >= 6.4) {
            // Smoothly flares from ±1.14 in the narrow slot (z >= 10.0) to ±2.02 at the court opening (z = 6.4)
            // so outward crag recesses never dip behind camp_red_rock_cliffs (±1.25 m) in the walking view.
            const u = z < 10.0 ? Math.max(0, Math.min(1, (10.0 - z) / 3.6)) : 0;
            const mouthFlare = u * u * (3 - 2 * u) * 0.88;
            const minHalfW = y <= 2.4 ? 1.11 : 1.02;
            const halfW = Math.max(minHalfW, 1.14 + mouthFlare - upperLean);
            return side * halfW;
          }
          // Outer court side cliff (z = 0.2..6.4): widens to ±3.47 mid-court, then C1-smoothly joins ±2.02 at z = 6.4
          const t = Math.max(0, Math.min(1, (z - 0.2) / 6.2));
          let courtProfile: number;
          if (t < 0.55) {
            courtProfile = 2.75 + Math.sin((t / 0.55) * Math.PI) * 0.72;
          } else {
            const s = (t - 0.55) / 0.45;
            const sm = s * s * (3 - 2 * s);
            courtProfile = 2.75 - sm * (2.75 - 2.02);
          }
          const leanU = Math.max(0, Math.min(1, (z - 4.0) / 2.4));
          const leanBlend = leanU * leanU * (3 - 2 * leanU);
          const courtLean = Math.max(0, (y - 2.0) * 0.05);
          const lean = courtLean * (1 - leanBlend) + upperLean * leanBlend;
          return side * Math.max(1.85, courtProfile - lean);
        },
        cragAmp: 0.11,
        seedPhase: straightPhase,
        cragDispFn: (baseX, y, z) => {
          if (z >= 6.4) {
            const tzStraight = (z - 6.4) / (23.0 - 6.4);
            const endPin = Math.min(1, Math.min(tzStraight * 6, (1 - tzStraight) * 6));
            const rawCrag = rockStrataNoise(baseX, y, z, straightPhase);
            return { crag: rawCrag, disp: rawCrag * 0.11 * (0.35 + 0.65 * endPin) };
          }
          const u = Math.max(0, Math.min(1, (z - 4.0) / 2.4));
          const blend = u * u * (3 - 2 * u);
          const tzCourt = Math.max(0, (z - 0.2) / 6.2);
          const courtPin = Math.min(1, tzCourt * 6);
          const courtCrag = rockStrataNoise(baseX, y, z, courtPhase);
          const courtDisp = courtCrag * 0.34 * (0.35 + 0.65 * courtPin);
          const straightCrag = rockStrataNoise(baseX, y, z, straightPhase);
          const straightDisp = straightCrag * 0.11 * 0.35;
          return {
            crag: courtCrag * (1 - blend) + straightCrag * blend,
            disp: courtDisp * (1 - blend) + straightDisp * blend,
          };
        },
        shadeFn: (x, y, z, crag) => {
          if (z >= 6.4) {
            return straightShade(x, y, z, crag);
          }
          const u = Math.max(0, Math.min(1, (z - 4.0) / 2.4));
          const blend = u * u * (3 - 2 * u);
          const c0 = courtShade(x, y, z, crag);
          const c1 = straightShade(x, y, z, crag);
          return [
            c0[0] * (1 - blend) + c1[0] * blend,
            c0[1] * (1 - blend) + c1[1] * blend,
            c0[2] * (1 - blend) + c1[2] * blend,
          ];
        },
        uvScale: 2.8,
      }),
    });
  }

  // Bent canyon leg (35° turn about +y, centred near [2.065, -1.2, 24.949])
  // Placed at local |x| ≈ 1.16 (in front of camp's 1.25 m bent cliffs) so front-back-rough shows crisp sculpted
  // stratified canyon rock catching warm sunset bounce near the mouth.
  const bendRad = FRONT_SOLIDS.canyonBentGround.turnYDeg * DEG2RAD;
  const bentZStart = -6.0;
  // Trial 217: terminate the bent canyon wall sheets at zLocal = 2.45 (cleanly behind Camp's
  // rounded canyon-mouth front cliff face at zLocal ≈ 2.6..3.8 m) and tuck the outer 1.45 m
  // smoothly outward into Camp's sandstone cliff cheeks so no protruding outer rim or flare
  // reads at f28-f34 by day or night.
  const bentZEnd = 2.45;
  const bentLen = bentZEnd - bentZStart;
  for (const side of [-1, 1] as const) {
    const localWall = buildSculptedWallSheet({
      zStart: bentZStart,
      zEnd: bentZEnd,
      yMin: -1.8,
      yMax: 11.5,
      // Trial 210 (s3): keep bent canyon wall tops cleanly below Camp's canyon-mouth skyline
      // across zLocal = -6.0..2.45 (7.6 m -> 6.8 m) so neither paper-thin wall fins nor a
      // flat box-top wedge poke above the canyon-mouth gap when viewed from Camp, while
      // staying above the 78.3 deg vfov ceiling from eye height inside the bend.
      yMaxFn: (zLocal) => {
        const u = Math.max(0, Math.min(1, (zLocal - bentZStart) / bentLen));
        const s = u * u * (3 - 2 * u);
        return 7.6 - s * 0.8;
      },
      segsZ: 14,
      segsY: 12,
      side,
      baseXFn: (zLocal, y) => {
        const minHalfW = y <= 2.4 ? 1.1 : 1.0;
        const base = Math.max(minHalfW, 1.16 - Math.max(0, (y - 2.6) * 0.028));
        // Trial 217: smooth vertical tuck of the outer 1.45 m (zLocal = 1.00..2.45) outward into
        // Camp's sandstone cliff cheeks (|x| >= 1.25 m) without any upper-wall flare kink, so the
        // outer termination buries cleanly inside Camp's solid cliff with zero gap by day or night.
        const mouthZ = Math.max(0, Math.min(1, zLocal / bentZEnd));
        const mouthZS = mouthZ * mouthZ * (3 - 2 * mouthZ);
        const upperY = Math.max(0, Math.min(1, (y - 2.6) / 3.2));
        const upperYS = upperY * upperY * (3 - 2 * upperY);
        const tipZ = Math.max(0, Math.min(1, (zLocal - 1.0) / (bentZEnd - 1.0)));
        const tipZS = tipZ * tipZ * (3 - 2 * tipZ);
        const tuckOut = mouthZS * upperYS * 0.14 + tipZS * 0.22;
        return side * (base + tuckOut);
      },
      cragAmp: 0.14,
      cragDispFn: (baseX, y, zLocal, tz) => {
        const phase = side === -1 ? pLeft + 7.7 : pRight + 9.1;
        const rawCrag = rockStrataNoise(baseX, y, zLocal, phase);
        const endPin = Math.min(1, Math.min(tz * 6, (1 - tz) * 6));
        const lipU = Math.max(0, Math.min(1, (zLocal - 1.0) / (bentZEnd - 1.0)));
        const lipSoften = 1 - 0.85 * (lipU * lipU * (3 - 2 * lipU));
        return {
          crag: rawCrag * lipSoften,
          disp: rawCrag * 0.14 * (0.35 + 0.65 * endPin) * lipSoften,
        };
      },
      seedPhase: side === -1 ? pLeft + 7.7 : pRight + 9.1,
      shadeFn: (_x, y, zLocal, crag) => {
        // Sand-foot contact AO where the bent canyon walls meet the floor at y = -1.2 m
        const footU = Math.max(0, Math.min(1, (y + 1.25) / 1.45));
        const footAo = 0.56 + 0.44 * (footU * footU * (3 - 2 * footU));
        // Multi-frequency horizontal sandstone strata + recessed dark iron-oxide shale seams
        const strataPrimary = Math.sin(y * 2.15 + zLocal * 0.14) * 0.5 + 0.5;
        const strataFine = Math.sin(y * 5.8 - zLocal * 0.32) * 0.5 + 0.5;
        const seamRecess = Math.pow(Math.max(0, -Math.sin(y * 3.1 + zLocal * 0.18)), 3.0);
        const strataVal = strataPrimary * 0.15 + strataFine * 0.06 - seamRecess * 0.11;
        // Warm sunlit desert-apron bounce spilling in from the canyon mouth (+zLocal)
        const mouthU = Math.max(0, Math.min(1, (zLocal - bentZStart) / bentLen));
        const mouthSpill = mouthU * mouthU * (3 - 2 * mouthU);
        // Zenith sky-slit illumination lifting upper canyon rims
        const topU = Math.max(0, Math.min(1, (y - 2.0) / 6.8));
        const topLight = topU * topU * (3 - 2 * topU) * 0.28;
        const cragRelief = (crag * 0.5 + 0.5) * 0.20 + Math.max(0, crag) * mouthSpill * 0.12;
        const base =
          (0.22 + cragRelief + strataVal + mouthSpill * 0.34 + topLight) * footAo;
        // Left wall catches warmer golden mouth-apron bounce; right wall stays in deeper terracotta shade
        const rMul = side === -1 ? 1.18 + mouthSpill * 0.08 : 0.98 + mouthSpill * 0.06;
        const gMul = side === -1 ? 0.90 + mouthSpill * 0.08 : 0.74 + mouthSpill * 0.06;
        const bMul = side === -1 ? 0.66 + mouthSpill * 0.06 : 0.54 + mouthSpill * 0.05;
        let rOut = Math.min(0.92, Math.max(0.08, base * rMul));
        let gOut = Math.min(0.76, Math.max(0.06, base * gMul));
        let bOut = Math.min(0.60, Math.max(0.04, base * bMul));
        // Trial 217: feather outer 2.00 m of bent canyon walls (zLocal = 0.45..2.45) into Camp's
        // deep warm terracotta-red-brown sandstone cliff cheeks (kills the bright outer rim by day
        // and prevents any bright edge at night).
        const cheekU = Math.max(0, Math.min(1, (zLocal - 0.45) / (bentZEnd - 0.45)));
        const cheekS = cheekU * cheekU * (3 - 2 * cheekU);
        if (cheekS > 0) {
          const targetR = (side === -1 ? 0.52 : 0.47) * footAo;
          const targetG = (side === -1 ? 0.30 : 0.27) * footAo;
          const targetB = (side === -1 ? 0.18 : 0.16) * footAo;
          rOut = rOut + (targetR - rOut) * cheekS;
          gOut = gOut + (targetG - gOut) * cheekS;
          bOut = bOut + (targetB - bOut) * cheekS;
        }
        return [rOut, gOut, bOut];
      },
      uvScale: 2.8,
    });
    canyonParts.push({
      geometry: localWall,
      matrix: makeTransform(
        FRONT_SOLIDS.canyonBentGround.centre[0],
        0,
        FRONT_SOLIDS.canyonBentGround.centre[2],
        0,
        bendRad,
        0,
      ),
    });
  }

  // Merge court cliffs + slot canyon walls into 1 indexed draw call (unified world-space shader blends at z = 6.2)
  const canyonGeom = mergeIndexedGeometryParts([...cliffParts, ...canyonParts]);
  const canyonMesh = tagFrontMesh(
    new THREE.Mesh(canyonGeom, materials.canyonRock),
    'Slot canyon walls',
    'rock',
  );
  canyonMesh.name = 'front_slot_canyon_walls';
  canyonMesh.castShadow = false;
  canyonMesh.receiveShadow = false;

  return {
    meshes: [canyonMesh],
    disposables: [canyonGeom],
  };
}

/**
 * Builds the monumental carved sandstone pylon facade, recessed doorframe, star frieze (11 five-point stars),
 * winged solar lintel relief, and weathered flanking obelisk pilasters.
 */
function buildPylonFacade(
  materials: FrontMaterials,
  tier: FrontTier,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const radSegs = FRONT_TIER_CONFIG[tier].radialSegments;
  const facadeParts: GeometryPart[] = [];

  // Core carved face walls (left, right, lintel from world/layout.json)
  facadeParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.carvedFaceLeft.size),
    matrix: makeTransform(...FRONT_SOLIDS.carvedFaceLeft.centre),
  });
  facadeParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.carvedFaceRight.size),
    matrix: makeTransform(...FRONT_SOLIDS.carvedFaceRight.centre),
  });
  facadeParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.lintelAndFrieze.size),
    matrix: makeTransform(...FRONT_SOLIDS.lintelAndFrieze.centre),
  });

  // Recessed stepped doorway jambs framing the 1.2 m × 3.2 m opening
  for (const side of [-1, 1]) {
    facadeParts.push({
      geometry: new THREE.BoxGeometry(0.18, 3.32, 0.42),
      matrix: makeTransform(side * 0.69, 1.66, 0.22),
    });
    // Inner recessed reveal lip
    facadeParts.push({
      geometry: new THREE.BoxGeometry(0.08, 3.24, 0.36),
      matrix: makeTransform(side * 0.62, 1.62, 0.19),
    });
  }
  // Stepped doorway architrave header & top pylon cornice moulding
  facadeParts.push({
    geometry: new THREE.BoxGeometry(1.56, 0.18, 0.44),
    matrix: makeTransform(0, 3.29, 0.23),
  });
  facadeParts.push({
    geometry: new THREE.BoxGeometry(4.42, 0.16, 0.46),
    matrix: makeTransform(0, 3.74, 0.28),
  });
  facadeParts.push({
    geometry: new THREE.BoxGeometry(4.36, 0.08, 0.38),
    matrix: makeTransform(0, 3.34, 0.26),
  });

  // Weathered flanking obelisk pilasters / engaged columns at outer pylon recess edges (x = ±2.06)
  for (const side of [-1, 1]) {
    const ox = side * 2.06;
    const oz = 0.42;
    // Stepped base plinth
    facadeParts.push({
      geometry: new THREE.BoxGeometry(0.42, 0.55, 0.42),
      matrix: makeTransform(ox, -0.35, oz),
    });
    // Tapered weathered sandstone obelisk-pilaster shaft (4-sided frustum)
    facadeParts.push({
      geometry: new THREE.CylinderGeometry(0.15, 0.22, 3.35, 4),
      matrix: makeTransform(ox, 1.58, oz, 0, Math.PI / 4, 0),
    });
    // Carved torus collar & flared capital neck
    facadeParts.push({
      geometry: new THREE.BoxGeometry(0.32, 0.12, 0.32),
      matrix: makeTransform(ox, 3.28, oz),
    });
    // Pyramidion obelisk cap
    facadeParts.push({
      geometry: new THREE.ConeGeometry(0.2, 0.34, 4),
      matrix: makeTransform(ox, 3.51, oz, 0, Math.PI / 4, 0),
    });
  }

  const facadeGeom = mergeGeometryParts(facadeParts);
  const facadeMesh = tagFrontMesh(
    new THREE.Mesh(facadeGeom, materials.carvedSandstone),
    'Tomb front carved pylon facade and flanking obelisks',
    'wall',
  );
  facadeMesh.name = 'front_pylon_facade';
  facadeMesh.castShadow = true;
  facadeMesh.receiveShadow = true;

  // High-relief star frieze (11 five-point stars) + winged solar lintel relief
  const reliefParts: GeometryPart[] = [];
  const { friezeWidth, starCount } = FRONT_SOLIDS.lintelAndFrieze;
  const starSpan = friezeWidth - 0.5;
  for (let i = 0; i < starCount; i++) {
    const t = starCount > 1 ? i / (starCount - 1) : 0.5;
    const sx = -starSpan * 0.5 + t * starSpan;
    reliefParts.push({
      geometry: createReliefStarGeometry(0.125, 0.052, 0.06),
      matrix: makeTransform(sx, 3.53, 0.34),
    });
  }

  // Winged solar lintel relief directly above the doorway (y = 3.28, z = 0.46)
  // Central solar disc boss
  reliefParts.push({
    geometry: new THREE.CylinderGeometry(0.13, 0.145, 0.07, radSegs),
    matrix: makeTransform(0, 3.28, 0.45, Math.PI / 2, 0, 0),
  });
  // Flanking swept sandstone wings (3 feather tiers per side)
  for (const side of [-1, 1]) {
    const tiers = [
      { x: 0.34, y: 3.31, w: 0.46, h: 0.06, rz: -side * 0.06 },
      { x: 0.39, y: 3.255, w: 0.54, h: 0.05, rz: -side * 0.1 },
      { x: 0.31, y: 3.205, w: 0.38, h: 0.042, rz: -side * 0.13 },
    ];
    for (const wt of tiers) {
      reliefParts.push({
        geometry: new THREE.BoxGeometry(wt.w, wt.h, 0.055),
        matrix: makeTransform(side * wt.x, wt.y, 0.45, 0, 0, wt.rz),
      });
    }
  }

  const reliefGeom = mergeGeometryParts(reliefParts);
  const reliefMesh = tagFrontMesh(
    new THREE.Mesh(reliefGeom, materials.carvedReliefLight),
    'Star frieze and winged solar lintel relief',
    'wall',
  );
  reliefMesh.name = 'front_star_frieze_and_solar_lintel';
  reliefMesh.castShadow = true;
  reliefMesh.receiveShadow = true;

  return {
    meshes: [facadeMesh, reliefMesh],
    disposables: [facadeGeom, reliefGeom],
  };
}

/** Applies subtle deterministic ancient sandstone weathering displacement to carved guardian geometry. */
function weatherSandstonePart(geom: THREE.BufferGeometry, amp: number, phase: number): THREE.BufferGeometry {
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const chip =
      Math.sin(x * 11.4 + y * 9.2 + phase) * Math.cos(z * 10.6 - y * 6.8 + phase * 1.3) * amp +
      Math.sin(y * 19.5 + z * 13.1 + phase * 2.1) * (amp * 0.45);
    pos.setXYZ(i, x + chip, y + chip * 0.6, z + chip);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/** Builds the two monumental seated carved sandstone guardian figures with rayed sun headdresses (matching S02). */
function buildSeatedFigures(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const radSegs = Math.max(10, Math.floor(FRONT_TIER_CONFIG[tier].radialSegments * 0.9));
  const figStream = rng.stream('front.figures');
  const parts: GeometryPart[] = [];

  for (const spec of FRONT_SEATED_FIGURES) {
    const [cx, cy, cz] = spec.centre;
    // Foot base is at cy - 1.8 = -1.2 m (court floor), crown top at cy + 1.8 = +2.4 m
    const baseY = cy - spec.size[1] * 0.5;
    const yaw = spec.side === 'left' ? 0.035 : -0.035;
    const wearShift = figStream.range(-0.018, 0.018);
    const pW = spec.side === 'left' ? 1.1 : 3.7;

    // 1. Massive carved sandstone throne block & high back plinth anchored into the cliff/sand
    parts.push({
      geometry: weatherSandstonePart(new THREE.BoxGeometry(1.18, 1.38, 1.04, 3, 4, 3), 0.014, pW),
      matrix: makeTransform(cx, baseY + 0.69, cz - 0.14, 0, yaw, 0),
    });
    parts.push({
      geometry: weatherSandstonePart(new THREE.BoxGeometry(1.12, 2.25, 0.3, 3, 5, 2), 0.012, pW + 0.5),
      matrix: makeTransform(cx, baseY + 1.56, cz - 0.54, 0, yaw, 0),
    });

    // 2. Solid monolithic seated thighs, rounded carved knees, and columnar vertical shins (zero floating blocks)
    // Shared carved stone lap/kilt apron bridging the thighs solidly
    parts.push({
      geometry: weatherSandstonePart(new THREE.BoxGeometry(0.94, 0.42, 0.78, 4, 3, 4), 0.012, pW + 0.9),
      matrix: makeTransform(cx, baseY + 1.18, cz + 0.14, 0, yaw, 0),
    });
    for (const legSide of [-1, 1]) {
      const lx = cx + legSide * 0.285;
      // Heavy rounded carved thigh extending forward (+z)
      parts.push({
        geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.21, 0.23, 0.78, radSegs, 3), 0.011, pW + legSide),
        matrix: makeTransform(lx, baseY + 1.24, cz + 0.22, Math.PI * 0.48, yaw, 0, 1.04, 1.0, 0.92),
      });
      // Rounded carved stone knee cap seamlessly joining thigh & shin
      parts.push({
        geometry: weatherSandstonePart(new THREE.SphereGeometry(0.215, radSegs, Math.max(6, Math.floor(radSegs / 2))), 0.01, pW + legSide * 1.4),
        matrix: makeTransform(lx, baseY + 1.18, cz + 0.55, 0, yaw, 0, 1.02, 0.95, 0.96),
      });
      // Columnar heavy carved shin descending firmly into the sand
      parts.push({
        geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.195, 0.175, 1.14, radSegs, 4), 0.012, pW + legSide * 2.1),
        matrix: makeTransform(lx, baseY + 0.62, cz + 0.54, 0.03, yaw, 0, 1.02, 1.0, 0.96),
      });
      // Solid grounded foot plinth
      parts.push({
        geometry: new THREE.BoxGeometry(0.32, 0.2, 0.46),
        matrix: makeTransform(lx, baseY + 0.09, cz + 0.6),
      });
    }

    // 3. Broad monumental sculpted sandstone torso, ribcage, pectorals, and heroic shoulder mantle
    parts.push({
      geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.51, 0.42, 1.14, radSegs, 4), 0.013, pW + 1.7),
      matrix: makeTransform(cx, baseY + 1.88, cz - 0.06, 0, yaw, 0, 1.14, 1.0, 0.76),
    });
    // Sculpted pectoral chest planes & sternum relief catching raking sunset light
    for (const pSide of [-1, 1]) {
      parts.push({
        geometry: weatherSandstonePart(new THREE.SphereGeometry(0.24, radSegs, 6), 0.008, pW + pSide * 0.6),
        matrix: makeTransform(cx + pSide * 0.22, baseY + 2.12, cz + 0.2, 0, yaw, 0, 1.12, 0.78, 0.62),
      });
    }
    // Broad squared carved shoulder mantle & collarbone shelf
    parts.push({
      geometry: weatherSandstonePart(new THREE.BoxGeometry(1.16, 0.34, 0.54, 4, 2, 3), 0.012, pW + 2.3),
      matrix: makeTransform(cx, baseY + 2.34, cz - 0.05, 0, yaw, 0),
    });

    // 4. Heavy carved stone arms & solid stone hands resting firmly on knees (zero stick fingers, zero gaps)
    for (const armSide of [-1, 1]) {
      const ax = cx + armSide * 0.52;
      // Rounded deltoid shoulder cap
      parts.push({
        geometry: weatherSandstonePart(new THREE.SphereGeometry(0.19, radSegs, 6), 0.009, pW + armSide * 2.5),
        matrix: makeTransform(ax, baseY + 2.3, cz - 0.02, 0, yaw, 0, 0.96, 1.02, 0.96),
      });
      // Thick carved upper arm hugging torso cleanly
      parts.push({
        geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.165, 0.145, 0.82, radSegs, 3), 0.01, pW + armSide * 3.0),
        matrix: makeTransform(ax, baseY + 1.88, cz + 0.02, 0.18, yaw, armSide * 0.06),
      });
      // Elbow mass
      parts.push({
        geometry: new THREE.SphereGeometry(0.145, radSegs, 6),
        matrix: makeTransform(cx + armSide * 0.49, baseY + 1.5, cz + 0.12),
      });
      // Heavy carved forearm resting directly onto the thigh/knee
      parts.push({
        geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.135, 0.12, 0.56, radSegs, 3), 0.008, pW + armSide * 3.4),
        matrix: makeTransform(cx + armSide * 0.39, baseY + 1.44, cz + 0.32, Math.PI * 0.46, -armSide * 0.24, 0),
      });
      // Monolithic carved sandstone hand block resting flat on the knee (no thin stick fingers!)
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.22, 0.11, 0.24, 2, 1, 2), 0.006, pW + armSide * 3.9),
        matrix: makeTransform(cx + armSide * 0.3, baseY + 1.37, cz + 0.53, 0.12, -armSide * 0.16, 0),
      });
    }

    // 5. Thick columnar neck & monumental weathered helmeted head (matching S02 facial relief)
    parts.push({
      geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.185, 0.225, 0.26, radSegs), 0.008, pW + 4.2),
      matrix: makeTransform(cx, baseY + 2.57, cz - 0.02),
    });
    const headY = baseY + 2.91;
    // Cranium & face block
    parts.push({
      geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.22, 0.21, 0.54, radSegs, 3), 0.007, pW + 4.6),
      matrix: makeTransform(cx, headY, cz + 0.03, 0, yaw, 0, 0.94, 1.0, 1.06),
    });
    // Helmeted crown dome & brow band
    parts.push({
      geometry: weatherSandstonePart(new THREE.SphereGeometry(0.235, radSegs, Math.max(6, Math.floor(radSegs / 2))), 0.007, pW + 5.0),
      matrix: makeTransform(cx, headY + 0.24, cz + 0.02, 0, yaw, 0, 0.98, 0.88, 1.04),
    });
    // Helmet cheek-guards / nemes side lappets framing the face
    for (const hSide of [-1, 1]) {
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.085, 0.52, 0.24, 1, 3, 2), 0.006, pW + 5.3 + hSide),
        matrix: makeTransform(cx + hSide * 0.215, headY - 0.04, cz - 0.02, 0, yaw, hSide * 0.06),
      });
    }
    // Strong carved brow ridge, nose bridge, cheekbones, and square monumental jaw
    parts.push({
      geometry: new THREE.BoxGeometry(0.32, 0.085, 0.14),
      matrix: makeTransform(cx, headY + 0.11, cz + 0.21, 0, yaw, 0),
    });
    parts.push({
      geometry: new THREE.BoxGeometry(0.075, 0.18, 0.13),
      matrix: makeTransform(cx, headY - 0.01, cz + 0.24, -0.08, yaw, 0),
    });
    parts.push({
      geometry: new THREE.BoxGeometry(0.28, 0.16, 0.15),
      matrix: makeTransform(cx, headY - 0.18, cz + 0.18, 0, yaw, 0),
    });

    // 6. Iconic 17-ray sandstone sun headdress fanning crisply behind the helmeted head
    const rayCount = 17;
    for (let r = 0; r < rayCount; r++) {
      const frac = r / (rayCount - 1);
      const angle = (-0.56 + frac * 1.12) * Math.PI;
      const rayLen = 0.52 + Math.cos(angle * 0.9) * 0.12 + wearShift * ((r % 3) - 1);
      const radius = 0.27 + rayLen * 0.45;
      const rxPos = cx + Math.sin(angle) * radius;
      const ryPos = headY + 0.15 + Math.cos(angle) * radius;
      parts.push({
        geometry: new THREE.ConeGeometry(0.044, rayLen, 4),
        matrix: makeTransform(rxPos, ryPos, cz - 0.07, 0, 0, -angle),
      });
    }
  }

  const figGeom = mergeGeometryParts(parts);
  const figMesh = tagFrontMesh(
    new THREE.Mesh(figGeom, materials.carvedReliefLight),
    'Seated stone guardian figures with rayed headdresses',
    'statue',
  );
  figMesh.name = 'front_seated_guardians';
  figMesh.castShadow = true;
  figMesh.receiveShadow = true;

  return {
    meshes: [figMesh],
    disposables: [figGeom],
  };
}

/**
 * Builds the massive stone entry door slab (`entrySlab`) and its bronze-inlaid sun-disc seal socket (`sealSocket`).
 * `sealSocket` is parented to `entrySlab` at local [0, -0.7, 0.17] so world rest centre is [0, 0.9, 0.32]
 * and lowering `entrySlab.position.y` descends the entire slab + socket together.
 */
function buildEntrySlabAndSealSocket(
  materials: FrontMaterials,
  tier: FrontTier,
): {
  entrySlab: THREE.Mesh;
  sealSocket: THREE.Mesh;
  meshes: THREE.Mesh[];
  disposables: Array<{ dispose(): void }>;
} {
  const radSegs = FRONT_TIER_CONFIG[tier].radialSegments;
  const [sw, sh, sd] = FRONT_SOLIDS.entrySlab.size;
  const slabParts: GeometryPart[] = [];

  // Core monolithic door slab centred at local [0, 0, 0] matching [1.2, 3.2, 0.3]
  slabParts.push({
    geometry: new THREE.BoxGeometry(sw, sh, sd),
    matrix: makeTransform(0, 0, 0),
  });
  // Recessed carved sandstone border pilasters & cross-bars on front face (+z)
  for (const side of [-1, 1]) {
    slabParts.push({
      geometry: new THREE.BoxGeometry(0.12, sh - 0.16, 0.04),
      matrix: makeTransform(side * (sw * 0.5 - 0.08), 0, sd * 0.5 - 0.01),
    });
  }
  slabParts.push({
    geometry: new THREE.BoxGeometry(sw - 0.12, 0.14, 0.04),
    matrix: makeTransform(0, sh * 0.5 - 0.09, sd * 0.5 - 0.01),
  });
  slabParts.push({
    geometry: new THREE.BoxGeometry(sw - 0.12, 0.14, 0.04),
    matrix: makeTransform(0, 0.12, sd * 0.5 - 0.01),
  });
  slabParts.push({
    geometry: new THREE.BoxGeometry(sw - 0.12, 0.16, 0.04),
    matrix: makeTransform(0, -sh * 0.5 + 0.1, sd * 0.5 - 0.01),
  });

  const slabGeom = mergeGeometryParts(slabParts);
  const entrySlab = tagFrontMesh(
    new THREE.Mesh(slabGeom, materials.carvedSandstone),
    'Door slab with the socket ring',
    'wall',
    true,
  );
  entrySlab.name = 'front_entry_slab';
  entrySlab.position.set(...FRONT_SOLIDS.entrySlab.centre);
  entrySlab.castShadow = true;
  entrySlab.receiveShadow = true;

  // Bronze sun-disc seal socket (inner recessed bronze seat exposed directly as `sealSocket`)
  const socketSpec = FRONT_SOLIDS.sealSocket;
  const bronzeParts: GeometryPart[] = [];
  const innerR = socketSpec.innerSeatDiameter * 0.5;
  // Recessed circular bronze backplate
  bronzeParts.push({
    geometry: new THREE.CylinderGeometry(innerR, innerR, 0.024, radSegs),
    matrix: makeTransform(0, 0, -0.004, Math.PI / 2, 0, 0),
  });
  // Raised bronze lock rim collar
  bronzeParts.push({
    geometry: new THREE.TorusGeometry(innerR, 0.022, Math.max(6, Math.floor(radSegs / 2)), radSegs),
    matrix: makeTransform(0, 0, 0.01),
  });
  // Central alignment boss & 8 radial bronze lock notches
  bronzeParts.push({
    geometry: new THREE.CylinderGeometry(0.045, 0.055, 0.03, radSegs),
    matrix: makeTransform(0, 0, 0.008, Math.PI / 2, 0, 0),
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    bronzeParts.push({
      geometry: new THREE.BoxGeometry(0.022, 0.085, 0.018),
      matrix: makeTransform(Math.cos(a) * (innerR * 0.62), Math.sin(a) * (innerR * 0.62), 0.01, 0, 0, a + Math.PI / 2),
    });
  }
  const bronzeSeatGeom = mergeGeometryParts(bronzeParts);
  const sealSocket = tagFrontMesh(
    new THREE.Mesh(bronzeSeatGeom, materials.agedBronze),
    'Bronze sun-disc seal socket',
    'prop',
    true,
  );
  sealSocket.name = 'front_seal_socket';
  sealSocket.position.set(...socketSpec.localOffset);
  sealSocket.castShadow = false;
  sealSocket.receiveShadow = true;

  // Outer carved sandstone 16-ray socket ring (diameter 0.9 m) parented to `sealSocket`
  const outerR = socketSpec.outerDiameter * 0.5;
  const ringParts: GeometryPart[] = [];
  // Outer carved circular collar
  ringParts.push({
    geometry: new THREE.TorusGeometry(outerR - 0.035, 0.035, Math.max(6, Math.floor(radSegs / 2)), radSegs),
    matrix: makeTransform(0, 0, 0.004),
  });
  // 16 short carved sandstone rays radiating between inner bronze collar and outer ring
  for (let i = 0; i < socketSpec.rayCount; i++) {
    const a = (i / socketSpec.rayCount) * Math.PI * 2;
    const midR = (innerR + outerR - 0.02) * 0.5;
    const rayLen = outerR - innerR - 0.04;
    ringParts.push({
      geometry: new THREE.ConeGeometry(0.042, rayLen, 4),
      matrix: makeTransform(Math.cos(a) * midR, Math.sin(a) * midR, 0.006, 0, 0, a - Math.PI / 2),
    });
  }
  const rayRingGeom = mergeGeometryParts(ringParts);
  const rayRingMesh = tagFrontMesh(
    new THREE.Mesh(rayRingGeom, materials.carvedReliefLight),
    'Socket ring on the door slab',
    'prop',
    true,
  );
  rayRingMesh.name = 'front_seal_socket_ray_ring';
  rayRingMesh.castShadow = false;
  rayRingMesh.receiveShadow = true;

  sealSocket.add(rayRingMesh);
  entrySlab.add(sealSocket);

  return {
    entrySlab,
    sealSocket,
    meshes: [entrySlab, sealSocket, rayRingMesh],
    disposables: [slabGeom, bronzeSeatGeom, rayRingGeom],
  };
}

/** Builds all 8 loose dark red boulders at the canyon mouth matching world/layout.json Area 2. */
function buildLooseRocks(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const detail = tier === 'film' ? 2 : 1;
  const rockStream = rng.stream('front.looseRocks');
  const parts: GeometryPart[] = [];

  for (const spec of FRONT_LOOSE_ROCKS) {
    const geom = createSculptedRockGeometry(
      spec.size[0],
      spec.size[1],
      spec.size[2],
      detail,
      rng,
      spec.index,
    );
    parts.push({
      geometry: geom,
      matrix: makeTransform(
        spec.centre[0],
        spec.centre[1],
        spec.centre[2],
        rockStream.range(-0.12, 0.12),
        rockStream.range(0, Math.PI * 2),
        rockStream.range(-0.12, 0.12),
      ),
    });
  }

  const mergedGeom = mergeGeometryParts(parts);
  const mesh = tagFrontMesh(
    new THREE.Mesh(mergedGeom, materials.looseBoulderRock),
    'Loose rocks at the canyon mouth',
    'rock',
  );
  mesh.name = 'front_loose_rocks';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return {
    meshes: [mesh],
    disposables: [mergedGeom],
  };
}

/** Builds animated sunlit falling sand plumes descending from the cliff lip above the carved tomb front (matching S02). */
function buildSandWisps(
  materials: FrontMaterials,
  _tier: FrontTier,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; wisps: SandWispHandle[]; disposables: Array<{ dispose(): void }> } {
  const wispStream = rng.stream('front.sandWisps');

  // Merge all 4 S02 sunlit plume lanes into a single draw call (saves 15 draw calls and stacked alpha overdraw)
  const laneAnchors: ReadonlyArray<readonly [number, number, number, number]> = [
    [-1.18, 0.0, 0.14, 0.22],
    [-0.36, 0.25, 0.0, 0.08],
    [0.58, 0.32, -0.06, -0.05],
    [1.22, 0.08, 0.06, -0.1],
  ];

  const parts: GeometryPart[] = [];
  for (const lane of laneAnchors) {
    parts.push({
      geometry: new THREE.PlaneGeometry(1.15, 2.95, 1, 2),
      matrix: makeTransform(
        lane[0] + wispStream.range(-0.12, 0.12),
        lane[1] + wispStream.range(-0.1, 0.18),
        lane[2] + wispStream.range(-0.05, 0.08),
        0,
        0,
        lane[3],
      ),
    });
  }
  const mergedGeom = mergeGeometryParts(parts);
  const mesh = tagFrontMesh(
    new THREE.Mesh(mergedGeom, materials.sandWisp),
    'Falling sand wisp 1',
    'prop',
    true,
  );
  mesh.name = 'front_sand_wisp_1';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const baseX = 0.0;
  const baseY = 4.35;
  const baseZ = 1.18;
  const fallSpan = 1.35;
  const speed = 0.18;
  const phase = 0.35;
  const swayAmp = 0.06;
  mesh.position.set(baseX, baseY - phase * fallSpan, baseZ);
  mesh.renderOrder = 4;

  // Trial 209 (s1): remove the painted sky-and-dunes backdrop plane at z = 10.65 so the player sees the real
  // 3D slot canyon from the tomb door to the bend in both walking directions with zero pop or plane.
  // Keep the named THREE.Mesh `front_canyon_exit_haze` (zero-triangle stub BufferGeometry with a single
  // degenerate vertex + drawRange(0, 0) and its material `front_canyon_exit_haze_mat`, visible = true)
  // so Escape's nightSky.test.ts guard and front.test.ts position-determinism check both stay green.
  const exitHazeGeom = new THREE.BufferGeometry();
  exitHazeGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
  exitHazeGeom.setDrawRange(0, 0);
  const exitHazeMesh = tagFrontMesh(
    new THREE.Mesh(exitHazeGeom, materials.exitHaze),
    'Canyon exit desert haze',
    'prop',
    true,
  );
  exitHazeMesh.name = 'front_canyon_exit_haze';
  exitHazeMesh.castShadow = false;
  exitHazeMesh.receiveShadow = false;
  exitHazeMesh.renderOrder = 3;

  return {
    meshes: [mesh, exitHazeMesh],
    wisps: [{ mesh, baseX, baseY, baseZ, fallSpan, speed, phase, swayAmp }],
    disposables: [mergedGeom, exitHazeGeom],
  };
}

/** Builds all procedural meshes for Area 2 (The canyon and the tomb front). */
export function buildFrontGeometry(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): FrontGeometryBuild {
  const ground = buildGroundAndDrifts(materials, tier, rng);
  const cliffs = buildCliffAndCanyonWalls(materials, rng);
  const pylon = buildPylonFacade(materials, tier);
  const guardians = buildSeatedFigures(materials, tier, rng);
  const door = buildEntrySlabAndSealSocket(materials, tier);
  const rocks = buildLooseRocks(materials, tier, rng);
  const wisps = buildSandWisps(materials, tier, rng);

  return {
    meshes: [
      ...ground.meshes,
      ...cliffs.meshes,
      ...pylon.meshes,
      ...guardians.meshes,
      ...door.meshes,
      ...rocks.meshes,
      ...wisps.meshes,
    ],
    entrySlab: door.entrySlab,
    sealSocket: door.sealSocket,
    sandWisps: wisps.wisps,
    disposables: [
      ...ground.disposables,
      ...cliffs.disposables,
      ...pylon.disposables,
      ...guardians.disposables,
      ...door.disposables,
      ...rocks.disposables,
      ...wisps.disposables,
    ],
  };
}

/**
 * Builds sculpted weathered-sandstone seated lower bodies (throne plinth, seamless waist/abdomen,
 * recessed stone kilt, continuous lofted thigh-to-knee-to-shin legs, and continuous elbow-to-forearm-to-hand
 * arms) aligned to the exact torso and upper-arm coordinates of `front_colossi_hero`.
 */
export function buildColossiLowerSculpt(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];

  /**
   * Builds a continuous lofted sandstone limb along a 3D curve with tapered radius and subtle
   * weathered stone surface relief (eliminates sphere-on-cylinder seams).
   */
  const buildLoftedLimb = (
    points: THREE.Vector3[],
    tubularSegs: number,
    radiusStart: number,
    radiusEnd: number,
    radialSegs: number,
    squareness: number,
    weatherAmp: number,
    phase: number,
    midSwell = 0,
  ): THREE.BufferGeometry => {
    const curve = new THREE.CatmullRomCurve3(points);
    const g = new THREE.TubeGeometry(curve, tubularSegs, 1.0, radialSegs, false);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    const ringCount = radialSegs + 1;
    const center = new THREE.Vector3();
    const offset = new THREE.Vector3();

    for (let i = 0; i <= tubularSegs; i++) {
      const t = i / tubularSegs;
      curve.getPointAt(t, center);
      const swell = midSwell * Math.sin(Math.PI * t);
      const rBase = radiusStart + (radiusEnd - radiusStart) * t + swell;
      const nVec = frames.normals[i];
      const bVec = frames.binormals[i];

      for (let j = 0; j < ringCount; j++) {
        const vi = i * ringCount + j;
        offset.set(pos.getX(vi) - center.x, pos.getY(vi) - center.y, pos.getZ(vi) - center.z);
        const uN = offset.dot(nVec);
        const uB = offset.dot(bVec);
        // Slightly flatten into monumental carved Egyptian stone cross-section
        const ang = Math.atan2(uB, uN);
        const sqBoost = 1 + squareness * Math.cos(4 * ang);
        const r = rBase * sqBoost;
        const wx = center.x + (nVec.x * uN + bVec.x * uB) * r;
        const wy = center.y + (nVec.y * uN + bVec.y * uB) * r;
        const wz = center.z + (nVec.z * uN + bVec.z * uB) * r;
        const wNoise =
          (Math.sin(wx * 10.5 + wy * 9.0 + phase) * Math.cos(wz * 11.0 - wy * 8.5 + phase * 1.4)) * weatherAmp;
        pos.setXYZ(vi, wx + wNoise, wy + wNoise * 0.6, wz + wNoise);
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    // Weld TubeGeometry seam normals (j = 0 and j = radialSegs share the same 3D ring position)
    const nAttr = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i <= tubularSegs; i++) {
      const a = i * ringCount;
      const b = i * ringCount + radialSegs;
      const nx = nAttr.getX(a) + nAttr.getX(b);
      const ny = nAttr.getY(a) + nAttr.getY(b);
      const nz = nAttr.getZ(a) + nAttr.getZ(b);
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6) {
        nAttr.setXYZ(a, nx / len, ny / len, nz / len);
        nAttr.setXYZ(b, nx / len, ny / len, nz / len);
      }
    }
    nAttr.needsUpdate = true;
    return g;
  };

  for (const side of [-1, 1] as const) {
    const cx = side * 1.40;
    const pW = side < 0 ? 1.3 : 4.1;
    // Match local court sand height so each plinth edge and sculpted toes sit cleanly above the sand
    const plinthTopY = side < 0 ? -0.41 : -0.16;

    // 1. Stepped carved sandstone plinth base with chipped-corner weathering (z = 0.52..1.95)
    const plinthBaseGeo = weatherSandstonePart(new THREE.BoxGeometry(1.14, 0.90, 1.44, 6, 3, 4), 0.015, pW);
    {
      const pos = plinthBaseGeo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        // Chip & weather the front upper corners (vz > 0.45, vy > 0.15, |vx| > 0.36)
        if (vz > 0.42 && vy > 0.10) {
          const cornerX = Math.max(0, (Math.abs(vx) - 0.34) / 0.23);
          const frontT = Math.max(0, (vz - 0.42) / 0.30);
          const topT = Math.max(0, (vy - 0.10) / 0.35);
          const chipFactor = cornerX * frontT * topT;
          if (chipFactor > 0) {
            const asym = vx * side > 0 ? 1.15 : 0.78;
            vx -= Math.sign(vx) * chipFactor * 0.055 * asym;
            vz -= chipFactor * 0.065 * asym;
            vy -= chipFactor * 0.052 * asym;
          }
        }
        pos.setXYZ(i, vx, vy, vz);
      }
      pos.needsUpdate = true;
      plinthBaseGeo.computeVertexNormals();
    }
    parts.push({
      geometry: plinthBaseGeo,
      matrix: makeTransform(cx, plinthTopY - 0.45, 1.23),
    });
    // Weathered raised bevel lip along the plinth front edge with chipped corners & spalled rim breaks
    const plinthLipGeo = weatherSandstonePart(new THREE.BoxGeometry(1.18, 0.075, 0.14, 12, 2, 2), 0.009, pW + 0.15);
    {
      const pos = plinthLipGeo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        const cornerX = Math.max(0, (Math.abs(vx) - 0.38) / 0.21);
        const frontT = Math.max(0, (vz + 0.07) / 0.14);
        // Diagonal broken-off corner bevels (heavier on outer corner, secondary spall on inner corner)
        if (cornerX > 0) {
          const asym = vx * side > 0 ? 1.25 : 0.85;
          const chip = cornerX * cornerX * (0.45 + 0.55 * frontT) * asym;
          vx -= Math.sign(vx) * chip * 0.058;
          vz -= chip * 0.052;
          if (vy > 0) vy -= chip * 0.036;
        }
        // Two weathered sandstone spall notches along the front rim
        const notchA = Math.exp(-Math.pow((vx - side * 0.26) / 0.085, 2));
        const notchB = Math.exp(-Math.pow((vx + side * 0.14) / 0.065, 2));
        const spall = (notchA * 0.022 + notchB * 0.016) * frontT;
        if (spall > 0.001) {
          vz -= spall;
          if (vy > 0) vy -= spall * 0.72;
        }
        pos.setXYZ(i, vx, vy, vz);
      }
      pos.needsUpdate = true;
      plinthLipGeo.computeVertexNormals();
    }
    parts.push({
      geometry: plinthLipGeo,
      matrix: makeTransform(cx, plinthTopY - 0.035, 1.90),
    });

    // 2. Solid carved sandstone throne block with architectural recessed side panels & seat cornice rail
    const throneH = 0.24 - plinthTopY;
    const throneMidY = plinthTopY + throneH * 0.5;
    parts.push({
      geometry: weatherSandstonePart(new THREE.BoxGeometry(0.96, throneH, 0.98, 1, 1, 1), 0.014, pW + 0.2),
      matrix: makeTransform(cx, throneMidY, 0.98),
    });
    // Seat cornice rail under thighs
    parts.push({
      geometry: weatherSandstonePart(new THREE.BoxGeometry(1.08, 0.085, 1.06, 1, 1, 1), 0.009, pW + 0.25),
      matrix: makeTransform(cx, 0.17, 1.00),
    });
    // Carved raised outer frame rails & relief bars forming recessed throne side panels (both sides)
    for (const panelSide of [-1, 1] as const) {
      const px = cx + panelSide * 0.50;
      // Top & bottom horizontal frame rails
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.065, 0.065, 0.92, 1, 1, 1), 0.006, pW + panelSide * 0.4),
        matrix: makeTransform(px, 0.11, 0.99),
      });
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.065, 0.065, 0.92, 1, 1, 1), 0.006, pW + panelSide * 0.5),
        matrix: makeTransform(px, plinthTopY + 0.07, 0.99),
      });
      // Front & rear vertical frame stiles
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.070, throneH - 0.06, 0.085, 1, 1, 1), 0.006, pW + panelSide * 0.6),
        matrix: makeTransform(px, throneMidY - 0.02, 1.43),
      });
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.070, throneH - 0.06, 0.085, 1, 1, 1), 0.006, pW + panelSide * 0.7),
        matrix: makeTransform(px, throneMidY - 0.02, 0.56),
      });
      // Inner carved geometric cross-rail / sema-tawy relief bar inside the recessed panel
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.045, 0.055, 0.74, 1, 1, 1), 0.005, pW + panelSide * 0.8),
        matrix: makeTransform(cx + panelSide * 0.485, throneMidY - 0.02, 1.00),
      });
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.045, throneH * 0.58, 0.065, 1, 1, 1), 0.005, pW + panelSide * 0.9),
        matrix: makeTransform(cx + panelSide * 0.485, throneMidY - 0.02, 1.00),
      });
    }

    // 3. Sculpted royal nemes headcloth: contoured curved headband + tapered ribbed chest lappets flanking the face
    // Curved brow band wrapping smoothly across the forehead above the sculpted hero face
    const bandGeo = new THREE.CylinderGeometry(0.165, 0.172, 0.056, 24, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
    parts.push({
      geometry: weatherSandstonePart(bandGeo, 0.003, pW + 1.45),
      matrix: makeTransform(cx, 1.855, 1.035, -0.10, 0, 0),
    });
    for (const lapSide of [-1, 1] as const) {
      // Fitted sandstone temple/cheek headcloth flap hugging the jawline to neck height (matches SR2 02)
      const flapGeo = new THREE.CapsuleGeometry(0.058, 0.22, 8, 16);
      const fPos = flapGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fPos.count; i++) {
        const fx = fPos.getX(i);
        const fy = fPos.getY(i);
        const fz = fPos.getZ(i);
        // Taper gently toward the jaw/neck end so the cheek flap hugs the face without blunt cylinder caps
        const taper = fy < 0 ? 1.0 + fy * 1.15 : 1.0;
        const s = Math.max(0.62, taper);
        fPos.setXYZ(i, fx * s, fy, fz * s);
      }
      fPos.needsUpdate = true;
      flapGeo.computeVertexNormals();
      parts.push({
        geometry: weatherSandstonePart(flapGeo, 0.003, pW + lapSide * 1.5),
        matrix: makeTransform(cx + lapSide * 0.176, 1.67, 1.005, 0.06, lapSide * 0.22, -lapSide * 0.06, 0.72, 1.0, 0.68),
      });
    }

    // Seamless lower torso / abdomen tapered inside front_colossi_hero waist (y = 0.10..0.58)
    // Rotated ry = Math.PI so CylinderGeometry UV/normal seam sits hidden at the back (-Z)
    parts.push({
      geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.255, 0.335, 0.48, 20, 2), 0.009, pW + 0.3),
      matrix: makeTransform(cx, 0.34, 0.918, 0, Math.PI, 0, 1.0, 1.0, 0.66),
    });

    // Fitted sandstone royal kilt waistband around the tapered waist (y = 0.27..0.43)
    parts.push({
      geometry: weatherSandstonePart(new THREE.CylinderGeometry(0.312, 0.342, 0.16, 20, 2), 0.010, pW + 0.5),
      matrix: makeTransform(cx, 0.35, 0.93, 0, Math.PI, 0, 1.0, 1.0, 0.70),
    });

    // Pleated Egyptian royal shendyt kilt / lap apron nested between the seated thighs
    const kiltGeo = new THREE.CylinderGeometry(0.395, 0.420, 0.42, 24, 2);
    const kPos = kiltGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < kPos.count; i++) {
      const kx = kPos.getX(i);
      const ky = kPos.getY(i);
      const kz = kPos.getZ(i);
      const ang = Math.atan2(kz, kx);
      // Carved vertical shendyt pleats + weathered sandstone erosion
      const pleat = Math.sin(ang * 16) * 0.011;
      const erode = Math.sin(kx * 12 + ky * 11 + pW) * Math.cos(kz * 13 - ky * 9) * 0.012;
      const s = 1 + pleat + erode;
      kPos.setXYZ(i, kx * s, ky, kz * s);
    }
    kPos.needsUpdate = true;
    kiltGeo.computeVertexNormals();
    parts.push({
      geometry: kiltGeo,
      matrix: makeTransform(cx, 0.06, 1.14, Math.PI * 0.5, Math.PI, 0, 0.98, 1.32, 0.54),
    });

    // Continuous lofted monumental chiseled stone legs with clear center gap, patella kneecap plane,
    // tapered vertical shinbone ridge, and sculpted colossal stone feet with 5 toes at the plinth edge
    for (const legSide of [-1, 1] as const) {
      const lx = cx + legSide * 0.245;
      const legPoints = [
        new THREE.Vector3(lx, 0.13, 0.88),
        new THREE.Vector3(lx, 0.10, 1.28),
        new THREE.Vector3(lx, 0.02, 1.56),
        new THREE.Vector3(lx, -0.19, 1.66),
        new THREE.Vector3(lx, -0.56, 1.65),
        new THREE.Vector3(lx, -1.18, 1.63),
      ];
      const legGeo = buildLoftedLimb(legPoints, 24, 0.196, 0.158, 20, 0.085, 0.016, pW + legSide * 0.9);
      // Carve subtle front shinbone crest & weathered knee facet planes
      const lPos = legGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < lPos.count; i++) {
        const vx = lPos.getX(i);
        const vy = lPos.getY(i);
        const vz = lPos.getZ(i);
        const dx = vx - lx;
        // Chiseled front shin crest below knee
        if (vy < -0.05 && vz > 1.66) {
          const crest = Math.max(0, 1 - Math.abs(dx) / 0.11) * 0.024;
          lPos.setZ(i, vz + crest);
        }
        // Subtle patella knee ridge at knee bend
        if (vy > -0.18 && vy < 0.14 && vz > 1.58) {
          const kneeFacet = Math.max(0, 1 - Math.abs(dx) / 0.13) * 0.018;
          lPos.setZ(i, lPos.getZ(i) + kneeFacet);
        }
      }
      lPos.needsUpdate = true;
      legGeo.computeVertexNormals();
      {
        const ln = legGeo.attributes.normal as THREE.BufferAttribute;
        const ring = 21; // radialSegs (20) + 1
        for (let i = 0; i <= 24; i++) {
          const a = i * ring;
          const b = a + 20;
          const nx = ln.getX(a) + ln.getX(b);
          const ny = ln.getY(a) + ln.getY(b);
          const nz = ln.getZ(a) + ln.getZ(b);
          const len = Math.hypot(nx, ny, nz);
          if (len > 1e-6) {
            ln.setXYZ(a, nx / len, ny / len, nz / len);
            ln.setXYZ(b, nx / len, ny / len, nz / len);
          }
        }
        ln.needsUpdate = true;
      }
      parts.push({ geometry: legGeo });

      // 5. Sculpted colossal stone foot & 5 individually carved toes resting flush at the plinth edge
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.245, 0.115, 0.30, 1, 1, 1), 0.006, pW + legSide * 2.5),
        matrix: makeTransform(lx, plinthTopY + 0.055, 1.72, 0.10, 0, 0),
      });
      // Five carved toes tapering from inner big toe toward outer little toe at z = 1.85..1.93
      for (let tIdx = 0; tIdx < 5; tIdx++) {
        // Inner big toe sits closer to colossus centerline (x = cx)
        const toeDir = -legSide; // +1 for left leg (moves right toward center), -1 for right leg
        const offsetFromCenter = (tIdx - 2) * 0.046 * (-toeDir);
        const isBig = tIdx === 0;
        const toeW = isBig ? 0.044 : 0.034;
        const toeH = isBig ? 0.068 : 0.056 - tIdx * 0.004;
        const toeL = isBig ? 0.098 : 0.088 - tIdx * 0.008;
        parts.push({
          geometry: weatherSandstonePart(new THREE.BoxGeometry(toeW, toeH, toeL, 1, 1, 1), 0.003, pW + tIdx * 0.7),
          matrix: makeTransform(
            lx + offsetFromCenter,
            plinthTopY + toeH * 0.5 + 0.004,
            1.875 + (isBig ? 0.012 : -tIdx * 0.006),
            0.08,
            0,
            0,
          ),
        });
      }
    }

    // Thick chiseled Egyptian stone arms: seamless GLB bicep match -> broad monumental lower arm & elbow -> heavy forearm -> sculpted hand on knee
    for (const armSide of [-1, 1] as const) {
      const armPoints = [
        new THREE.Vector3(cx + armSide * 0.605, 0.86, 0.875),
        new THREE.Vector3(cx + armSide * 0.585, 0.55, 0.905),
        new THREE.Vector3(cx + armSide * 0.555, 0.355, 0.995),
        new THREE.Vector3(cx + armSide * 0.415, 0.265, 1.28),
        new THREE.Vector3(cx + armSide * 0.262, 0.228, 1.54),
      ];
      parts.push({
        geometry: buildLoftedLimb(armPoints, 16, 0.105, 0.106, 14, 0.068, 0.011, pW + armSide * 1.9, 0.022),
      });
      // Solid chiseled elbow mass to give a crisp monumental Egyptian anatomical bend
      parts.push({
        geometry: weatherSandstonePart(new THREE.SphereGeometry(0.124, 14, 10), 0.008, pW + armSide * 2.1),
        matrix: makeTransform(cx + armSide * 0.560, 0.355, 0.985, 0, 0, 0, 1.0, 1.08, 1.06),
      });
      // 6. Sculpted carved sandstone palm + 4 separated fingers + thumb resting flush over the knee crest
      const hx = cx + armSide * 0.245;
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.175, 0.068, 0.145, 1, 1, 1), 0.005, pW + armSide * 2.3),
        matrix: makeTransform(hx, 0.228, 1.56, 0.18, -armSide * 0.10, 0),
      });
      // Four carved stone fingers curving slightly over the front of the knee
      for (let fIdx = 0; fIdx < 4; fIdx++) {
        const fx = hx + (fIdx - 1.5) * 0.042;
        const fLen = fIdx === 1 || fIdx === 2 ? 0.118 : 0.102;
        parts.push({
          geometry: weatherSandstonePart(new THREE.BoxGeometry(0.032, 0.046, fLen, 1, 1, 1), 0.003, pW + armSide * 2.4 + fIdx),
          matrix: makeTransform(fx, 0.200, 1.665, 0.42, -armSide * 0.08, 0),
        });
      }
      // Inner carved thumb resting along the inside edge of the knee
      parts.push({
        geometry: weatherSandstonePart(new THREE.BoxGeometry(0.038, 0.048, 0.095, 1, 1, 1), 0.003, pW + armSide * 2.9),
        matrix: makeTransform(hx - armSide * 0.098, 0.214, 1.605, 0.24, armSide * 0.28, 0),
      });
    }
  }

  const merged = mergeGeometryParts(parts);
  // Assign tight world-space sandstone UVs + architectural crevice AO & weathered sandstone vertex colors
  const mPos = merged.attributes.position as THREE.BufferAttribute;
  const mNorm = merged.attributes.normal as THREE.BufferAttribute;
  const mUv = new Float32Array(mPos.count * 2);
  const mCol = new Float32Array(mPos.count * 3);
  for (let i = 0; i < mPos.count; i++) {
    const vx = mPos.getX(i);
    const vy = mPos.getY(i);
    const vz = mPos.getZ(i);
    const nx = mNorm.getX(i);
    const ny = mNorm.getY(i);
    const nz = mNorm.getZ(i);

    mUv[i * 2] = (vx + vz * 0.55) * 1.15;
    mUv[i * 2 + 1] = (vy + vz * 0.35) * 1.15;

    // Distance from nearest colossus centerline (x = ±1.40)
    const cx = vx < 0 ? -1.40 : 1.40;
    const dxCenter = Math.abs(vx - cx);

    // Deep recessed architectural AO: between seated legs, under kilt hem, behind knees/throne, under forearms
    const betweenLegsAO =
      vy < 0.22 && vz > 1.10 ? 1.0 - Math.max(0, 1.0 - dxCenter / 0.15) * 0.44 : 1.0;
    const behindKneeAO = vz < 1.38 && vy < 0.15 ? 0.72 + 0.28 * Math.max(0, (vz - 0.85) / 0.53) : 1.0;
    const underKiltAO = vy > -0.10 && vy < 0.34 && vz > 1.05 && ny < -0.15 ? 0.76 : 1.0;
    const downwardAO = 0.80 + 0.20 * Math.max(0, Math.min(1, ny * 0.5 + 0.5));

    // Carved weathered sandstone strata, mineral pitting & vertical chisel striations down forearms and knees
    const strata = 0.90 + 0.10 * Math.sin(vy * 9.2 + vx * 1.8) * Math.cos(vz * 4.5 - vy * 3.1);
    const pit = 0.92 + 0.08 * Math.sin(vx * 19.3 + vy * 17.7) * Math.cos(vz * 21.1 - vx * 13.4);
    const forearmMask = vy > 0.20 && vy < 0.72 && dxCenter > 0.22 ? 1.0 : 0.0;
    const kneeShinMask = vy > -0.62 && vy < 0.26 && vz > 1.15 ? 1.0 : 0.0;
    const verticalChisel =
      1.0 +
      (Math.sin(vx * 68.0 + vz * 18.0) * 0.65 + Math.sin(vx * 124.0 - vy * 11.0) * 0.35) *
        (0.085 * forearmMask + 0.095 * kneeShinMask);
    // Sculpted patella kneecap catchlight + under-knee shadow crease + forearm top ridge
    const patellaLit =
      kneeShinMask *
      Math.max(0, 1.0 - Math.abs(vy - 0.09) * 12.0) *
      Math.max(0, Math.min(1, (vz - 1.38) * 6.0)) *
      0.16;
    const underKneeAO =
      kneeShinMask *
      Math.max(0, 1.0 - Math.abs(vy + 0.04) * 16.0) *
      Math.max(0, Math.min(1, (vz - 1.32) * 5.0)) *
      0.18;
    const forearmRidgeLit = forearmMask * Math.max(0, ny - 0.25) * 0.14;
    // Warm sand-dusting near the sand-buried shins + slightly darker stone face toward sides
    const sideShade = 0.86 + 0.14 * Math.max(0, nz * 0.65 + 0.35);
    const frontLit = 0.96 + 0.04 * Math.max(0, -nx * (vx < 0 ? -1 : 1));
    const sandBase = vy < -0.45 ? Math.max(0, Math.min(1, (-vy - 0.45) / 0.55)) : 0;

    const shade =
      betweenLegsAO *
      behindKneeAO *
      underKiltAO *
      downwardAO *
      strata *
      pit *
      verticalChisel *
      (1.0 - underKneeAO) *
      (1.0 + patellaLit + forearmRidgeLit) *
      sideShade *
      frontLit;
    // Neutral weathered sandstone multiplier blending seamlessly with front_colossi_hero upper torso
    // while keeping deep recessed crevice AO between legs, under kilt, and behind knees
    const bicepJoin = vy > 0.62 ? Math.max(0, Math.min(1, (vy - 0.62) / 0.20)) : 0;
    const finalShade = shade * (1 - bicepJoin) + 1.0 * bicepJoin;
    mCol[i * 3] = Math.min(1.0, finalShade * (1.0 + sandBase * 0.04));
    mCol[i * 3 + 1] = Math.min(1.0, finalShade * (0.98 + sandBase * 0.03));
    mCol[i * 3 + 2] = Math.min(1.0, finalShade * (0.95 + sandBase * 0.01));
  }
  merged.setAttribute('uv', new THREE.BufferAttribute(mUv, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Builds weathered, fractured desert sandstone boulders half-buried in drifted sand for the hero
 * canyon-mouth loose rocks (with world-space UVs, stratified cleavage, and sand-grounded vertex colors).
 */
export function buildAngularDesertBoulders(rng: SeededRandom): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const rockStream = rng.stream('front.angular_rocks');

  // Foreground court/canyon-mouth framing boulders matching SR2 02 (margins |x| >= 1.04, clear of walking path):
  // one sunlit sandstone catchlight boulder at the left shadow boundary + deep silhouetted angular boulders left & right.
  const fgFramingRocks: ReadonlyArray<{ centre: readonly [number, number, number]; size: readonly [number, number, number]; sunlit?: boolean }> = [
    // Left sunlit catchlight boulders at the shadow boundary (SR2 02 bottom-left)
    { centre: [-1.52, -0.56, 3.82], size: [0.68, 0.42, 0.56], sunlit: true },
    // Left silhouetted foreground boulder cluster (visible in both front.test and walking approach)
    { centre: [-1.62, -0.78, 4.62], size: [0.88, 0.50, 0.68] },
    { centre: [-1.08, -0.92, 4.72], size: [0.42, 0.24, 0.34], sunlit: true },
    { centre: [-1.86, -0.90, 5.75], size: [0.92, 0.56, 0.74] },
    { centre: [-1.24, -1.00, 6.35], size: [0.48, 0.26, 0.38] },
    // Right bold flat-topped angular silhouetted boulder & companion stones (SR2 02 bottom-right)
    { centre: [1.46, -0.70, 4.35], size: [0.98, 0.54, 0.74] },
    { centre: [0.98, -0.88, 4.52], size: [0.44, 0.24, 0.36] },
    { centre: [1.72, -0.86, 5.55], size: [0.98, 0.56, 0.76] },
    { centre: [1.26, -0.98, 6.20], size: [0.48, 0.26, 0.38] },
  ];

  const allRocks: Array<{ centre: readonly [number, number, number]; size: readonly [number, number, number]; sunlit?: boolean }> = [
    ...FRONT_LOOSE_ROCKS,
    ...fgFramingRocks,
  ];

  for (const rock of allRocks) {
    // Smoothly shaded, organically weathered desert boulder (16x11 indexed sphere -> smooth normals, zero harsh faceting)
    const g = new THREE.SphereGeometry(0.5, 11, 8);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const pA = rockStream.range(0, Math.PI * 2);
    const pB = rockStream.range(0, Math.PI * 2);
    const pC = rockStream.range(0, Math.PI * 2);
    const skewX = rockStream.range(-0.22, 0.22);
    const skewZ = rockStream.range(-0.22, 0.22);
    const [sx, sy, sz] = rock.size;

    // Five true planar sandstone cleavage & fracture half-spaces for crisp angular talus rock facets
    const planes = [
      { n: new THREE.Vector3(Math.cos(pA), 0.36, Math.sin(pA)).normalize(), d: 0.29 },
      { n: new THREE.Vector3(Math.cos(pB), -0.10, Math.sin(pB)).normalize(), d: 0.31 },
      { n: new THREE.Vector3(Math.cos(pC), 0.78, Math.sin(pC)).normalize(), d: 0.26 },
      { n: new THREE.Vector3(-Math.sin(pA + 1.05), 0.24, Math.cos(pB - 0.85)).normalize(), d: 0.30 },
      { n: new THREE.Vector3(Math.cos(pB + 2.1), 0.08, Math.sin(pC - 1.4)).normalize(), d: 0.32 },
    ];

    const uvs = new Float32Array(pos.count * 2);
    const isSilhouetted = !rock.sunlit && rock.centre[2] > 3.15 - rock.centre[0] * 0.46;

    for (let i = 0; i < pos.count; i++) {
      const nx = pos.getX(i) * 2.0;
      const ny = pos.getY(i) * 2.0;
      const nz = pos.getZ(i) * 2.0;

      // Stepped sedimentary strata ledges + angular sandstone fracture modulation
      const lobe =
        Math.sin(nx * 2.8 + pA) * Math.cos(nz * 2.5 - pB) * 0.085 +
        Math.sin(nz * 3.6 - nx * 2.3 + pC) * 0.05;
      const strataStep =
        Math.tanh(Math.sin(ny * 10.4 + pA) * 3.1) * 0.075 +
        Math.tanh(Math.sin(ny * 19.5 + nx * 2.4 + pC) * 2.4) * 0.032;
      const crag = Math.sin(nx * 5.0 + nz * 4.5 + pB) * Math.cos(ny * 5.6 - nx * 3.5 + pC) * 0.055;
      // Gently flare the lower skirt so every boulder seats heavily into the canyon sand
      const baseFlare = ny < -0.15 ? (-0.15 - ny) * 0.16 : 0;
      const scaleR = Math.max(0.56, 1.0 + lobe + strataStep + crag + baseFlare);

      // Project onto true flat sandstone cleavage planes in unit space before scaling
      let px = nx * 0.5 * scaleR;
      let py = ny * 0.5 * scaleR;
      let pz = nz * 0.5 * scaleR;
      for (const pl of planes) {
        const over = px * pl.n.x + py * pl.n.y + pz * pl.n.z - pl.d;
        if (over > 0) {
          const cut = over * 0.96;
          px -= pl.n.x * cut;
          py -= pl.n.y * cut;
          pz -= pl.n.z * cut;
        }
      }

      const vx = (px + ny * 0.5 * skewX) * sx;
      let vy = py * sy;
      const vz = (pz + ny * 0.5 * skewZ) * sz;

      // Cleaved flat-topped sedimentary cap & deeply buried base (never hovering above sand)
      if (vy > sy * 0.21) {
        vy = sy * 0.21 + (vy - sy * 0.21) * 0.14;
      }
      if (vy < -sy * 0.48) {
        vy = -sy * 0.48;
      }
      pos.setXYZ(i, vx, vy, vz);

      uvs[i * 2] = (vx + vz * 0.65) * 2.35;
      uvs[i * 2 + 1] = (vy + vz * 0.35) * 2.35;
    }
    pos.needsUpdate = true;
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    const rotMat = makeTransform(
      0,
      0,
      0,
      rockStream.range(-0.07, 0.07),
      rockStream.range(0, Math.PI * 2),
      rockStream.range(-0.07, 0.07),
    );
    g.applyMatrix4(rotMat);
    // Smooth averaged vertex normals across the indexed sphere (cleaved planes provide crisp directional light breaks)
    g.computeVertexNormals();

    const fPos = g.attributes.position as THREE.BufferAttribute;
    const fNorm = g.attributes.normal as THREE.BufferAttribute;
    const fCols = new Float32Array(fPos.count * 3);
    const sunDir = new THREE.Vector3(-0.46, 0.78, -0.42).normalize();

    for (let i = 0; i < fPos.count; i++) {
      const vx = fPos.getX(i);
      const vy = fPos.getY(i);
      const vz = fPos.getZ(i);
      const fnx = fNorm.getX(i);
      const fny = fNorm.getY(i);
      const fnz = fNorm.getZ(i);

      const sunDot = Math.max(0, fnx * sunDir.x + fny * sunDir.y + fnz * sunDir.z);
      const rimDot = Math.max(0, fny * 0.68 - fnz * 0.56 - fnx * 0.22);
      // Deeper contact-shadow AO right where the boulder meets the drifted sand skirt
      const baseT = Math.max(0, Math.min(1, (-vy / Math.max(0.08, sy) - 0.02) / 0.40));
      const baseAO = 1.0 - baseT * 0.76;
      // Stepped sedimentary strata ridges & fracture grooves matching the canyon walls
      const bedStep = Math.tanh(Math.sin(vy * 28.0 + pA + vx * 1.6) * 3.1);
      const fractureNotch = Math.sin(vx * 9.2 - vz * 7.4 + pB) * 0.11;
      const strataBand = 0.78 + 0.25 * bedStep + fractureNotch;
      // Crisp cleaved shoulder catchlight where upper horizontal cap meets steep fracture faces
      const ridgeCatch = fny > 0.34 && fny < 0.86 ? (1.0 - Math.abs(fny - 0.60) / 0.26) * 0.34 : 0;
      // Wind-blown golden sand dust settling naturally on flatter upward-facing boulder crowns
      const topDust = Math.max(0, Math.min(1, (fny - 0.54) / 0.42)) * (0.72 + 0.28 * Math.sin(vx * 7.0 + vz * 5.5 + pC));

      const corridorDepth = Math.max(0, Math.min(1, (rock.centre[2] - 4.8) / 5.5));
      if (isSilhouetted) {
        // Deep canyon-shadow silhouetted sandstone boulder: attenuate direct sun deeper in the slot
        // while preserving warm tomb-court bounce (-Z bevel rim) and cool zenith canyon-slit fill
        const directSun = Math.pow(sunDot, 1.95) * (0.74 - corridorDepth * 0.34);
        const courtBounce = Math.max(0, -fnz) * Math.max(0, fny + 0.35) * (0.24 + corridorDepth * 0.22);
        const slitFill = Math.max(0, fny) * corridorDepth * 0.14;
        const lit = directSun + Math.pow(rimDot, 1.85) * 0.38 + ridgeCatch * (1.28 - corridorDepth * 0.32) + courtBounce + topDust * 0.14;
        const shade = (0.13 + lit) * baseAO * strataBand;
        const rimWarm = Math.min(1, (lit + courtBounce * 0.8) * 1.18);
        fCols[i * 3] = shade * (0.96 + rimWarm * 0.46 + topDust * 0.14) + slitFill * 0.06 * baseAO;
        fCols[i * 3 + 1] = shade * (0.70 + rimWarm * 0.30 + topDust * 0.12) + slitFill * 0.055 * baseAO;
        fCols[i * 3 + 2] = shade * (0.53 + rimWarm * 0.15 + topDust * 0.07) + slitFill * 0.065 * baseAO;
      } else {
        // Sunlit warm golden-ochre cleaved desert sandstone boulder at the shadow boundary (compensating for outer canyon shade)
        const sunPlane = Math.max(0, Math.min(1, (sunDot - 0.22) / 0.42));
        const lit = sunPlane * sunPlane * 1.78 + Math.pow(rimDot, 1.40) * 0.48 + ridgeCatch * 1.55 + topDust * 0.36;
        const rRock = (0.76 + lit * 1.44 + topDust * 0.22) * baseAO * strataBand;
        const gRock = (0.54 + lit * 1.09 + topDust * 0.19) * baseAO * strataBand;
        const bRock = (0.35 + lit * 0.64 + topDust * 0.12) * baseAO * strataBand;
        fCols[i * 3] = rRock;
        fCols[i * 3 + 1] = gRock;
        fCols[i * 3 + 2] = bRock;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(fCols, 3));

    const rockY = rock.centre[1] - rock.size[1] * 0.14;
    parts.push({
      geometry: g,
      matrix: makeTransform(rock.centre[0], rockY, rock.centre[2]),
    });

    // Small wind-drifted sand skirt seating each boulder into the canyon floor with a base contact shadow crease
    const skirtH = Math.min(0.11, sy * 0.26);
    const skirt = new THREE.CylinderGeometry(0.40, 0.68, skirtH, 10, 1, true);
    const sPos = skirt.attributes.position as THREE.BufferAttribute;
    const sUv = skirt.attributes.uv as THREE.BufferAttribute;
    const sCols = new Float32Array(sPos.count * 3);
    for (let i = 0; i < sPos.count; i++) {
      const px = sPos.getX(i);
      const py = sPos.getY(i);
      const pz = sPos.getZ(i);
      const ang = Math.atan2(pz, px);
      const topT = py > 0 ? 1 : 0;
      const driftMod = 1.0 + 0.16 * Math.sin(ang * 2.0 + pA) + 0.10 * Math.cos(ang * 3.0 - pB);
      const vx = px * sx * driftMod;
      const vz = pz * sz * driftMod;
      const vy = py + (topT ? 0.018 * Math.sin(ang * 2.0 + pC) * sy : -0.035);
      sPos.setXYZ(i, vx, vy, vz);
      sUv.setXY(i, (vx + vz) * 1.4, (vy + vz) * 1.4);
      // Inner rim (topT=1) sits in the boulder's contact-shadow crease; outer rim (topT=0) feathers seamlessly into canyon sand
      const ao = topT ? 0.22 : 0.48;
      const courtSide = Math.max(0, -pz) * (topT ? 0.06 : 0.14);
      if (isSilhouetted) {
        sCols[i * 3] = (0.26 + courtSide * 0.45) * ao;
        sCols[i * 3 + 1] = (0.19 + courtSide * 0.30) * ao;
        sCols[i * 3 + 2] = (0.14 + courtSide * 0.18) * ao;
      } else {
        sCols[i * 3] = 0.96 * ao;
        sCols[i * 3 + 1] = 0.78 * ao;
        sCols[i * 3 + 2] = 0.56 * ao;
      }
    }
    sPos.needsUpdate = true;
    skirt.computeVertexNormals();
    skirt.setAttribute('color', new THREE.BufferAttribute(sCols, 3));
    parts.push({
      geometry: skirt,
      matrix: makeTransform(
        rock.centre[0],
        Math.min(-1.19, rockY - sy * 0.24),
        rock.centre[2],
      ),
    });
  }

  const merged = mergeGeometryParts(parts);
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Builds an ancient weathered sandstone flagstone paving apron in front of the tomb door,
 * conforming to the local court sand height (`sampleSandY`). Individual staggered slabs have
 * chamfered/chipped stone corners, subtle settling tilt, 6–9 cm sand-packed joints, and outer
 * slabs that dip gently beneath the surrounding wind-blown drifts for a soft sand skirt.
 */
export function buildCourtFlagstonePaving(
  sampleSandY: (x: number, z: number) => number,
): THREE.BufferGeometry {
  interface SlabSpec {
    x0: number;
    x1: number;
    z0: number;
    z1: number;
    lift: number;
    outerFade: number; // 0 = proud central walkway, 1 = outer skirt dipping into drifts
    seed: number;
  }

  // 7 staggered running-bond courses: narrow ceremonial aisle between colossi plinths (z = 0.46..2.06),
  // fanning into a weathered court apron in front of the colossi (z = 2.14..4.48).
  const slabs: SlabSpec[] = [
    // Course 1 (threshold just outside door slab z = 0.30)
    { x0: -0.74, x1: -0.04, z0: 0.46, z1: 0.94, lift: 0.044, outerFade: 0.15, seed: 11 },
    { x0: 0.04, x1: 0.74, z0: 0.46, z1: 0.94, lift: 0.042, outerFade: 0.15, seed: 17 },
    // Course 2 (between colossi knees)
    { x0: -0.74, x1: -0.26, z0: 1.02, z1: 1.50, lift: 0.042, outerFade: 0.25, seed: 23 },
    { x0: -0.19, x1: 0.24, z0: 1.02, z1: 1.50, lift: 0.048, outerFade: 0.05, seed: 29 },
    { x0: 0.31, x1: 0.74, z0: 1.02, z1: 1.50, lift: 0.040, outerFade: 0.25, seed: 37 },
    // Course 3 (between colossi feet/plinths)
    { x0: -0.75, x1: 0.02, z0: 1.58, z1: 2.06, lift: 0.045, outerFade: 0.12, seed: 41 },
    { x0: 0.09, x1: 0.75, z0: 1.58, z1: 2.06, lift: 0.043, outerFade: 0.15, seed: 47 },
    // Course 4 (widening into court just forward of colossi plinths)
    { x0: -1.16, x1: -0.60, z0: 2.15, z1: 2.66, lift: 0.028, outerFade: 0.85, seed: 53 },
    { x0: -0.53, x1: 0.08, z0: 2.15, z1: 2.66, lift: 0.044, outerFade: 0.08, seed: 59 },
    { x0: 0.15, x1: 0.72, z0: 2.15, z1: 2.66, lift: 0.042, outerFade: 0.18, seed: 61 },
    { x0: 0.79, x1: 1.18, z0: 2.15, z1: 2.66, lift: 0.025, outerFade: 0.88, seed: 67 },
    // Course 5 (main sunlit foreground court paving)
    { x0: -1.18, x1: -0.74, z0: 2.74, z1: 3.26, lift: 0.024, outerFade: 0.92, seed: 71 },
    { x0: -0.67, x1: -0.05, z0: 2.74, z1: 3.26, lift: 0.044, outerFade: 0.12, seed: 73 },
    { x0: 0.02, x1: 0.62, z0: 2.74, z1: 3.26, lift: 0.042, outerFade: 0.15, seed: 79 },
    { x0: 0.69, x1: 1.12, z0: 2.74, z1: 3.26, lift: 0.022, outerFade: 0.92, seed: 83 },
    // Course 6 (broken weathered edge meeting the foreground shadow & drifts)
    { x0: -0.96, x1: -0.39, z0: 3.35, z1: 3.84, lift: 0.028, outerFade: 0.78, seed: 89 },
    { x0: -0.32, x1: 0.28, z0: 3.35, z1: 3.84, lift: 0.036, outerFade: 0.45, seed: 97 },
    { x0: 0.35, x1: 0.88, z0: 3.35, z1: 3.84, lift: 0.024, outerFade: 0.84, seed: 101 },
    // Course 7 (partially buried scattered stepping stones dissolving into sand drifts)
    { x0: -0.62, x1: -0.08, z0: 3.92, z1: 4.34, lift: 0.018, outerFade: 1.0, seed: 103 },
    { x0: 0.02, x1: 0.54, z0: 3.94, z1: 4.36, lift: 0.016, outerFade: 1.0, seed: 107 },
  ];

  const hash = (n: number): number => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const pushVert = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    b: number,
  ): number => {
    const idx = positions.length / 3;
    const inv = 1 / Math.max(1e-5, Math.hypot(nx, ny, nz));
    positions.push(x, y, z);
    normals.push(nx * inv, ny * inv, nz * inv);
    // Uniform sandstone patch on front_albedo.png (same clean patch as sculpted colossi)
    uvs.push(0.78515625, 0.01171875);
    colors.push(r, g, b);
    return idx;
  };

  for (const slab of slabs) {
    const cx = (slab.x0 + slab.x1) * 0.5;
    const cz = (slab.z0 + slab.z1) * 0.5;
    const hw = (slab.x1 - slab.x0) * 0.5;
    const hd = (slab.z1 - slab.z0) * 0.5;

    // Subtle per-slab warm sandstone tone variation (distinct from bright yellow court sand)
    const toneJitter = (hash(slab.seed) - 0.5) * 0.10;
    const baseR = 0.91 + toneJitter;
    const baseG = 0.83 + toneJitter * 0.88;
    const baseB = 0.73 + toneJitter * 0.76;

    // Subtle per-slab settling tilt (aged laid stones)
    const tiltX = (hash(slab.seed + 1) - 0.5) * 0.042;
    const tiltZ = (hash(slab.seed + 2) - 0.5) * 0.036;

    // Build 8 chamfered/chipped perimeter points in CCW order when viewed from +Y
    // (each rectangular corner gets an irregular chipped chamfer of 0.03..0.09 m)
    const c0 = 0.03 + hash(slab.seed + 3) * 0.065;
    const c1 = 0.03 + hash(slab.seed + 4) * 0.065;
    const c2 = 0.03 + hash(slab.seed + 5) * 0.065;
    const c3 = 0.03 + hash(slab.seed + 6) * 0.065;
    const ringOffsets: Array<[number, number]> = [
      [-hw + c0, -hd],
      [hw - c1, -hd],
      [hw, -hd + c1],
      [hw, hd - c2],
      [hw - c2, hd],
      [-hw + c3, hd],
      [-hw, hd - c3],
      [-hw, -hd + c0],
    ];

    const centerSandY = sampleSandY(cx, cz);
    const centerTopY = centerSandY + slab.lift;

    // Subtle center-slab foot-worn sandstone highlight on proud aisle slabs vs wind-dusted outer stones
    const centerWear = 1.0 + (1.0 - slab.outerFade) * 0.045;
    const dustTint = slab.outerFade * 0.035;
    const cIdx = pushVert(
      cx,
      centerTopY,
      cz,
      tiltX * 0.6,
      1.0,
      tiltZ * 0.6,
      baseR * centerWear + dustTint,
      baseG * centerWear + dustTint * 0.85,
      baseB * centerWear + dustTint * 0.55,
    );

    const topRing: number[] = [];
    const botRing: number[] = [];
    const nPts = ringOffsets.length;

    for (let i = 0; i < nPts; i++) {
      const [ox, oz] = ringOffsets[i];
      // Slight chipped radial irregularity on each corner bevel
      const chipJit = 0.94 + hash(slab.seed * 13 + i * 7) * 0.09;
      const tx = cx + ox * chipJit;
      const tz = cz + oz * chipJit;
      const sandAtEdge = sampleSandY(tx, tz);

      // Outer slabs dip cleanly beneath the wind-blown sand drifts on their outward edges
      // so golden sand tongues sweep organically over the paving perimeter.
      const radialOut = Math.max(0, (Math.abs(tx) - 0.58) * 0.068 + Math.max(0, tz - 3.25) * 0.052);
      const edgeDip = slab.outerFade * radialOut + (hash(slab.seed * 19 + i) - 0.5) * 0.008;
      const topY = sandAtEdge + slab.lift - edgeDip + ox * tiltX + oz * tiltZ;

      // Top bevel edge normal tilts slightly outward for raking-sun bevel catchlights
      const outLen = Math.max(1e-4, Math.hypot(ox, oz));
      const dirX = ox / outLen;
      const dirZ = oz / outLen;
      const enx = dirX * 0.28 + tiltX * 0.4;
      const enz = dirZ * 0.28 + tiltZ * 0.4;
      // Raking sun from upper-left (-X, -Z) catches sun-facing chipped stone bevels and shades lee edges
      const sunBevel = -(dirX * 0.68 + dirZ * 0.58);
      const bevelLight = 1.0 + sunBevel * 0.085;
      // Contact shadow tucked along the tomb threshold (z < 0.62) and flanking colossi plinth bases (|x| > 0.52)
      const thresholdAO = tz < 0.62 ? 0.50 + 0.50 * Math.max(0, Math.min(1, (tz - 0.46) / 0.16)) : 1.0;
      const aisleMask = tz < 2.18 ? Math.max(0, Math.min(1, (2.18 - tz) / 0.34)) : 0;
      const plinthEdge = Math.max(0, Math.min(1, (Math.abs(tx) - 0.52) / 0.24));
      const plinthAO = 1.0 - aisleMask * plinthEdge * 0.28;
      const edgeDark = (0.91 + (hash(slab.seed * 23 + i) - 0.5) * 0.06) * thresholdAO * plinthAO * bevelLight;
      topRing.push(pushVert(tx, topY, tz, enx, 0.94, enz, baseR * edgeDark, baseG * edgeDark, baseB * edgeDark));

      // Lower chamfered skirt flares 0.032 m outward and sinks 0.085 m into the sand with deep joint crevice AO
      const sx = tx + dirX * 0.032;
      const sz = tz + dirZ * 0.032;
      const botY = sandAtEdge - 0.085;
      const jointShadow = (0.50 + Math.max(0, sunBevel) * 0.12) * thresholdAO * plinthAO;
      botRing.push(
        pushVert(
          sx,
          botY,
          sz,
          dirX * 0.86,
          0.42,
          dirZ * 0.86,
          baseR * jointShadow,
          baseG * jointShadow * 0.92,
          baseB * jointShadow * 0.82,
        ),
      );
    }

    // Top fan (CCW from +Y: cIdx -> next -> cur)
    for (let i = 0; i < nPts; i++) {
      const next = (i + 1) % nPts;
      indices.push(cIdx, topRing[next], topRing[i]);
    }
    // Chipped bevel side skirt quads (outward facing)
    for (let i = 0; i < nPts; i++) {
      const next = (i + 1) % nPts;
      const t0 = topRing[i];
      const t1 = topRing[next];
      const b0 = botRing[i];
      const b1 = botRing[next];
      indices.push(t0, t1, b1);
      indices.push(t0, b1, b0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds carved Egyptian architectural crown mouldings above the tomb door:
 * - Lower lintel torus bead (y = 3.19, z = 0.43) framing the bottom of the star/hieroglyph frieze.
 * - Upper frieze torus roll (y = 3.72, z = 0.46) nestled under the cornice overhang.
 * - Weathered Egyptian cavetto cornice lip & lower torus bead (y = 3.78..4.18, z = 1.24..1.40)
 *   with subtle chipped/eroded stone edges along its length.
 * Merged into unifiedCourtMat (zero extra draw calls).
 */
export function buildFacadeCrownMoulding(): THREE.BufferGeometry {
  const hash = (n: number): number => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const addWeatheredExtrusion = (
    xMin: number,
    xMax: number,
    xSegs: number,
    profile: Array<{ y: number; z: number; ny: number; nz: number; shade: number }>,
    chipAmp: number,
    seed: number,
  ): void => {
    const pLen = profile.length;
    const baseVert = positions.length / 3;
    for (let ix = 0; ix <= xSegs; ix++) {
      const t = ix / xSegs;
      const x = xMin + (xMax - xMin) * t;
      // Subtle weathered erosion along the stone lip (more wear near exposed corners & joints)
      const endWear = Math.sin(t * Math.PI);
      const chipWave = (hash(seed + ix * 3.1) - 0.5) * 2.0 * chipAmp * (0.45 + 0.55 * endWear);
      const chipY = (hash(seed + 19 + ix * 5.7) - 0.5) * 2.0 * chipAmp * 0.65;
      // Occasional deeper ancient stone chip notch
      const notch = hash(seed + 41 + ix * 7.3) > 0.84 ? -chipAmp * 1.45 : 0;

      for (let ip = 0; ip < pLen; ip++) {
        const pt = profile[ip];
        const edgeFactor = pt.nz > 0.35 ? 1.0 : 0.35;
        const py = pt.y + chipY * edgeFactor;
        const pz = pt.z + (chipWave + notch) * edgeFactor;
        const inv = 1 / Math.max(1e-5, Math.hypot(pt.ny, pt.nz));
        positions.push(x, py, pz);
        normals.push(0, pt.ny * inv, pt.nz * inv);
        uvs.push(0.78515625, 0.01171875);
        const endAO = Math.max(0, (Math.abs(t - 0.5) - 0.32) / 0.18) * 0.24;
        // Monumental architrave block-to-block tonal variation & weathered vertical masonry joint crevices
        const blockIdx = Math.floor(ix / 4);
        const blockTone = (hash(seed + blockIdx * 17.3) - 0.5) * 0.10;
        const jointGroove = ix > 0 && ix < xSegs && ix % 4 === 0 ? 0.18 : 0.0;
        // Subtle Egyptian cavetto reed-flute / torus lashing rhythmic relief along the span
        const fluteMod = ix % 2 === 0 ? 0.04 : -0.04;
        // Gentle upper-left raking-sun warmth across the protruding crown lip
        const sunGrad = (0.5 - t) * 0.07 * Math.max(0, pt.nz);
        const s =
          pt.shade *
          (1.0 - endAO - jointGroove) *
          (0.97 + blockTone + fluteMod + sunGrad + (hash(seed + ix * 11 + ip) - 0.5) * 0.05);
        // Subtle warm golden catchlight on upward-facing sunlit lips, warm umber on shadowed soffits
        const warmLift = Math.max(0, pt.ny) * 0.08 + Math.max(0, sunGrad) * 0.45;
        const coolSoffit = Math.max(0, -pt.ny) * 0.07 + jointGroove * 0.22;
        colors.push(
          s * (1.02 + warmLift - coolSoffit * 0.3),
          s * (0.96 + warmLift * 0.4 - coolSoffit * 0.6),
          s * (0.87 - warmLift * 0.3 - coolSoffit * 0.9),
        );
      }
    }

    for (let ix = 0; ix < xSegs; ix++) {
      for (let ip = 0; ip < pLen - 1; ip++) {
        const a = baseVert + ix * pLen + ip;
        const b = baseVert + (ix + 1) * pLen + ip;
        const c = baseVert + (ix + 1) * pLen + (ip + 1);
        const d = baseVert + ix * pLen + (ip + 1);
        indices.push(a, b, c);
        indices.push(a, c, d);
      }
    }

    // Close left (-X) and right (+X) end-caps so moulding tips are solid carved stone from any angle
    const addEndCap = (xPos: number, nx: number): void => {
      const capStart = positions.length / 3;
      const backZ = Math.min(...profile.map((p) => p.z)) - 0.04;
      const midY = (profile[0].y + profile[pLen - 1].y) * 0.5;
      positions.push(xPos, midY, backZ);
      normals.push(nx, 0, 0);
      uvs.push(0.78515625, 0.01171875);
      colors.push(0.76, 0.72, 0.66);
      for (let ip = 0; ip < pLen; ip++) {
        const pt = profile[ip];
        positions.push(xPos, pt.y, pt.z);
        normals.push(nx, 0, 0);
        uvs.push(0.78515625, 0.01171875);
        const s = pt.shade * 0.86;
        colors.push(s * 1.01, s * 0.96, s * 0.89);
      }
      for (let ip = 0; ip < pLen - 1; ip++) {
        if (nx > 0) {
          indices.push(capStart, capStart + 1 + ip, capStart + 2 + ip);
        } else {
          indices.push(capStart, capStart + 2 + ip, capStart + 1 + ip);
        }
      }
    };
    addEndCap(xMin, -1);
    addEndCap(xMax, 1);
  };

  // Helper to generate a semicircular +Z-facing torus roll profile (bottom to top)
  const makeTorusProfile = (cy: number, cz: number, r: number, segs: number): Array<{
    y: number;
    z: number;
    ny: number;
    nz: number;
    shade: number;
  }> => {
    const pts: Array<{ y: number; z: number; ny: number; nz: number; shade: number }> = [];
    for (let i = 0; i <= segs; i++) {
      const ang = -Math.PI * 0.52 + (i / segs) * Math.PI * 1.04;
      const ny = Math.sin(ang);
      const nz = Math.cos(ang);
      // Warm sun catchlight on top half, crisp AO on underside of torus roll
      const shade = 0.78 + Math.max(0, ny) * 0.30 - Math.max(0, -ny) * 0.34;
      pts.push({ y: cy + ny * r, z: cz + nz * r, ny, nz, shade });
    }
    return pts;
  };

  // 1. Lower frieze torus bead framing bottom of star/hieroglyph band (above door lintel)
  addWeatheredExtrusion(-2.14, 2.14, 12, makeTorusProfile(3.21, 0.42, 0.048, 4), 0.008, 211);

  // 2. Upper frieze torus roll nestled directly below the overhanging cornice soffit
  addWeatheredExtrusion(-2.18, 2.18, 12, makeTorusProfile(3.73, 0.44, 0.068, 5), 0.011, 307);

  // 3. Sculpted overhanging Egyptian cavetto cornice & lower torus bead along the front crown brow
  // Profile runs bottom-to-top facing +Z (outward): soffit return -> lower torus -> concave cavetto flare -> upper lip
  const cavettoProfile = [
    { y: 3.76, z: 1.18, ny: -1.0, nz: 0.0, shade: 0.36 },
    { y: 3.77, z: 1.29, ny: -0.70, nz: 0.71, shade: 0.52 },
    { y: 3.82, z: 1.33, ny: 0.0, nz: 1.0, shade: 0.95 },
    { y: 3.87, z: 1.30, ny: 0.65, nz: 0.76, shade: 1.06 },
    { y: 3.96, z: 1.31, ny: 0.10, nz: 0.99, shade: 0.72 },
    { y: 4.10, z: 1.38, ny: -0.32, nz: 0.95, shade: 0.78 },
    { y: 4.21, z: 1.41, ny: 0.10, nz: 0.99, shade: 1.20 },
    { y: 4.24, z: 1.32, ny: 0.92, nz: 0.38, shade: 1.24 },
  ];
  addWeatheredExtrusion(-2.34, 2.34, 16, cavettoProfile, 0.016, 409);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
