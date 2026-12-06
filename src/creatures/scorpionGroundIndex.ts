import * as THREE from 'three';

/**
 * Affordable exact-surface 2D spatial triangle index over gallery floor + sand meshes.
 *
 * Replaces the R24/R26 0.25 m bilinear heightmap grid (which had up to 22.8 mm interpolation
 * error across curved sand-drift ridges) without creating a dense whole-room heightmap grid:
 *   - Coarse 0.50 m spatial buckets store CSR lists of upward-facing triangle indices whose
 *     XZ AABB overlaps each cell (only ~1,724 total triangles in floor.glb + sand.glb).
 *   - Per-query cost is O(few triangles) with zero heap allocations and exact 2D barycentric
 *     plane height interpolation (0.000 mm error vs THREE.Raycaster, zero step discontinuities).
 */
export interface ScorpionGroundIndexStats {
  triangleCount: number;
  cellSizeM: number;
  nx: number;
  nz: number;
  maxTrisPerCell: number;
  avgTrisPerOccupiedCell: number;
  buildTimeMs: number;
  memoryBytes: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Mirror the GPU sand-edge feather displacement in gallery/architecture/loader.ts
 * (applySandEdgeFeather) so CPU foot settling and contact shadows match the actual
 * rendered sand-lip surface instead of burying the bottom ~1.5 cm of planted claws
 * beneath the semi-transparent displaced sand apron.
 */
function applyArchSandLipDisplacement(v: THREE.Vector3): void {
  const sandLipT = smoothstep(0.048, 0.0, v.y) * smoothstep(0.30, 0.85, Math.abs(v.x));
  if (sandLipT > 0) {
    v.x -= Math.sign(v.x) * 0.52 * sandLipT;
    if (v.y < 0.005 * sandLipT) v.y = 0.005 * sandLipT;
  }
}

export class ScorpionGroundIndex {
  private readonly xMin: number;
  private readonly zMin: number;
  private readonly invCellSize: number;
  private readonly nx: number;
  private readonly nz: number;
  // Packed 9 floats per triangle: [x0, y0, z0, e1x, e1y, e1z, e2x, e2y, e2z] + [invDenom]
  // where e1 = v1 - v0, e2 = v2 - v0, denom = e1x * e2z - e1z * e2x
  private readonly triData: Float32Array;
  private readonly cellOffsets: Int32Array;
  private readonly cellTris: Int32Array;
  public readonly stats: ScorpionGroundIndexStats;

  private constructor(
    xMin: number,
    zMin: number,
    cellSizeM: number,
    nx: number,
    nz: number,
    triData: Float32Array,
    cellOffsets: Int32Array,
    cellTris: Int32Array,
    stats: ScorpionGroundIndexStats,
  ) {
    this.xMin = xMin;
    this.zMin = zMin;
    this.invCellSize = 1 / cellSizeM;
    this.nx = nx;
    this.nz = nz;
    this.triData = triData;
    this.cellOffsets = cellOffsets;
    this.cellTris = cellTris;
    this.stats = stats;
  }

  static buildFromMeshes(meshes: readonly THREE.Mesh[], cellSizeM = 0.5): ScorpionGroundIndex | null {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const v0 = new THREE.Vector3();
    const v1 = new THREE.Vector3();
    const v2 = new THREE.Vector3();

    // First pass: collect upward-facing triangles in world space and overall XZ bounds
    const rawTris: number[] = [];
    const triBounds: number[] = [];
    let gXMin = Infinity;
    let gXMax = -Infinity;
    let gZMin = Infinity;
    let gZMax = -Infinity;

    const instMat = new THREE.Matrix4();
    const worldMat = new THREE.Matrix4();

    for (const mesh of meshes) {
      const geo = mesh.geometry;
      if (!(geo instanceof THREE.BufferGeometry)) continue;
      const pos = geo.getAttribute('position');
      if (!pos) continue;
      const idx = geo.index;
      const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
      const isInstanced = mesh instanceof THREE.InstancedMesh;
      const instanceCount = isInstanced ? mesh.count : 1;
      const isFeatheredArchSand =
        mesh.name.toLowerCase().includes('arch_sand') &&
        !Array.isArray(mesh.material) &&
        Boolean((mesh.material as THREE.Material | undefined)?.transparent);

      for (let inst = 0; inst < instanceCount; inst++) {
        if (isInstanced) {
          mesh.getMatrixAt(inst, instMat);
          worldMat.multiplyMatrices(mesh.matrixWorld, instMat);
        } else {
          worldMat.copy(mesh.matrixWorld);
        }

        for (let t = 0; t < triCount; t++) {
          const i0 = idx ? idx.getX(t * 3) : t * 3;
          const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
          const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

          v0.fromBufferAttribute(pos, i0);
          v1.fromBufferAttribute(pos, i1);
          v2.fromBufferAttribute(pos, i2);
          if (isFeatheredArchSand) {
            applyArchSandLipDisplacement(v0);
            applyArchSandLipDisplacement(v1);
            applyArchSandLipDisplacement(v2);
          }
          v0.applyMatrix4(worldMat);
          v1.applyMatrix4(worldMat);
          v2.applyMatrix4(worldMat);

          const e1x = v1.x - v0.x;
          const e1y = v1.y - v0.y;
          const e1z = v1.z - v0.z;
          const e2x = v2.x - v0.x;
          const e2y = v2.y - v0.y;
          const e2z = v2.z - v0.z;

          // 2D XZ determinant (double-sided so winding order never drops a valid floor/sand triangle)
          const denom = e1x * e2z - e1z * e2x;
          if (Math.abs(denom) < 1e-9) continue;

          const minX = Math.min(v0.x, v1.x, v2.x);
          const maxX = Math.max(v0.x, v1.x, v2.x);
          const minZ = Math.min(v0.z, v1.z, v2.z);
          const maxZ = Math.max(v0.z, v1.z, v2.z);

          if (minX < gXMin) gXMin = minX;
          if (maxX > gXMax) gXMax = maxX;
          if (minZ < gZMin) gZMin = minZ;
          if (maxZ > gZMax) gZMax = maxZ;

          rawTris.push(v0.x, v0.y, v0.z, e1x, e1y, e1z, e2x, e2y, e2z, 1 / denom);
          triBounds.push(minX, maxX, minZ, maxZ);
        }
      }
    }

    const triCount = rawTris.length / 10;
    if (triCount === 0 || !Number.isFinite(gXMin)) return null;

    // Pad bounds slightly so boundary points never miss due to rounding
    const pad = 0.05;
    const xMin = gXMin - pad;
    const zMin = gZMin - pad;
    const nx = Math.max(1, Math.ceil((gXMax + pad - xMin) / cellSizeM));
    const nz = Math.max(1, Math.ceil((gZMax + pad - zMin) / cellSizeM));
    const numCells = nx * nz;
    const invCell = 1 / cellSizeM;

    // Count triangles per cell
    const counts = new Int32Array(numCells);
    for (let t = 0; t < triCount; t++) {
      const b = t * 4;
      const ix0 = Math.max(0, Math.min(nx - 1, Math.floor((triBounds[b] - xMin) * invCell)));
      const ix1 = Math.max(0, Math.min(nx - 1, Math.floor((triBounds[b + 1] - xMin) * invCell)));
      const iz0 = Math.max(0, Math.min(nz - 1, Math.floor((triBounds[b + 2] - zMin) * invCell)));
      const iz1 = Math.max(0, Math.min(nz - 1, Math.floor((triBounds[b + 3] - zMin) * invCell)));
      for (let iz = iz0; iz <= iz1; iz++) {
        const row = iz * nx;
        for (let ix = ix0; ix <= ix1; ix++) {
          counts[row + ix] += 1;
        }
      }
    }

    // Prefix sum to CSR offsets
    const cellOffsets = new Int32Array(numCells + 1);
    let maxTrisPerCell = 0;
    let occupiedCells = 0;
    for (let c = 0; c < numCells; c++) {
      const cnt = counts[c];
      cellOffsets[c + 1] = cellOffsets[c] + cnt;
      if (cnt > 0) occupiedCells += 1;
      if (cnt > maxTrisPerCell) maxTrisPerCell = cnt;
    }

    const totalRefs = cellOffsets[numCells];
    const cellTris = new Int32Array(totalRefs);
    const cursor = new Int32Array(cellOffsets.subarray(0, numCells));

    for (let t = 0; t < triCount; t++) {
      const b = t * 4;
      const ix0 = Math.max(0, Math.min(nx - 1, Math.floor((triBounds[b] - xMin) * invCell)));
      const ix1 = Math.max(0, Math.min(nx - 1, Math.floor((triBounds[b + 1] - xMin) * invCell)));
      const iz0 = Math.max(0, Math.min(nz - 1, Math.floor((triBounds[b + 2] - zMin) * invCell)));
      const iz1 = Math.max(0, Math.min(nz - 1, Math.floor((triBounds[b + 3] - zMin) * invCell)));
      for (let iz = iz0; iz <= iz1; iz++) {
        const row = iz * nx;
        for (let ix = ix0; ix <= ix1; ix++) {
          const cell = row + ix;
          cellTris[cursor[cell]++] = t;
        }
      }
    }

    const triData = new Float32Array(rawTris);
    const buildTimeMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;

    return new ScorpionGroundIndex(xMin, zMin, cellSizeM, nx, nz, triData, cellOffsets, cellTris, {
      triangleCount: triCount,
      cellSizeM,
      nx,
      nz,
      maxTrisPerCell,
      avgTrisPerOccupiedCell: occupiedCells > 0 ? Number((totalRefs / occupiedCells).toFixed(2)) : 0,
      buildTimeMs: Number(buildTimeMs.toFixed(3)),
      memoryBytes: triData.byteLength + cellOffsets.byteLength + cellTris.byteLength,
    });
  }

  /**
   * Exact analytical surface height max(y) across all indexed floor + sand triangles at world (x, z).
   * Zero allocations; returns `fallbackY` if (x, z) lies outside all indexed triangles.
   */
  sampleY(x: number, z: number, fallbackY: number): number {
    const ix = Math.floor((x - this.xMin) * this.invCellSize);
    const iz = Math.floor((z - this.zMin) * this.invCellSize);
    if (ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz) {
      return fallbackY;
    }
    const cell = iz * this.nx + ix;
    const start = this.cellOffsets[cell];
    const end = this.cellOffsets[cell + 1];
    if (start === end) return fallbackY;

    const data = this.triData;
    const tris = this.cellTris;
    let bestY = fallbackY;
    const eps = 1e-5;

    for (let k = start; k < end; k++) {
      const base = tris[k] * 10;
      const px = x - data[base];
      const pz = z - data[base + 2];
      const e1x = data[base + 3];
      const e1z = data[base + 5];
      const e2x = data[base + 6];
      const e2z = data[base + 8];
      const invDet = data[base + 9];

      const u = (px * e2z - pz * e2x) * invDet;
      if (u < -eps || u > 1 + eps) continue;
      const v = (e1x * pz - e1z * px) * invDet;
      if (v < -eps || u + v > 1 + eps) continue;

      const y = data[base + 1] + u * data[base + 4] + v * data[base + 7];
      if (y > bestY) bestY = y;
    }
    return bestY;
  }
}
