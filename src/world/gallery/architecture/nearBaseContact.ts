// Local Bay 1 near-base contact geometry: asymmetric windward sand tongues and
// worn/chipped lower stone contact edges for the first pair of plinths (Left 1, Right 1).
// Leaves Bays 2–8, all kings, dust, lighting, and source GLBs untouched.
// Deterministic (zero Math.random, zero wall clock).

import * as THREE from 'three';

export interface PlacementLike {
  readonly id: string;
  readonly part: string;
  readonly position: readonly [number, number, number];
  readonly rotation?: readonly [number, number, number];
  readonly scale?: readonly [number, number, number];
  readonly lightmapRect: readonly [number, number, number, number];
  readonly uvOffset?: readonly [number, number];
}

export interface SandSample {
  readonly y: number;
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  readonly found: boolean;
}

export interface SandSurfaceSampler {
  sample(worldX: number, worldZ: number): SandSample;
}

interface Tri2D {
  ax: number; az: number; ay: number; au0: number; av0: number; au1: number; av1: number;
  bx: number; bz: number; by: number; bu0: number; bv0: number; bu1: number; bv1: number;
  cx: number; cz: number; cy: number; cu0: number; cv0: number; cu1: number; cv1: number;
  minX: number; maxX: number; minZ: number; maxZ: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Deterministic 2D value noise (zero Math.random). */
function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

/**
 * Builds an exact barycentric triangle sampler over `sand.glb`'s vertices in the Bay 1 z-band
 * so sculpted sand tongues match the existing sand height, UV0 texture grain, and UV1 baked firelight.
 */
export function createSandSurfaceSampler(
  sandGeom: THREE.BufferGeometry,
  sandOffset: readonly [number, number, number],
  zMin = -78.5,
  zMax = -72.0,
): SandSurfaceSampler {
  const pos = sandGeom.getAttribute('position');
  const uv0 = sandGeom.getAttribute('uv');
  const uv1 = sandGeom.getAttribute('uv1') ?? uv0;
  const idx = sandGeom.getIndex();
  const [ox, oy, oz] = sandOffset;
  const tris: Tri2D[] = [];

  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

    const az = pos.getZ(i0) + oz;
    const bz = pos.getZ(i1) + oz;
    const cz = pos.getZ(i2) + oz;
    const minZ = Math.min(az, bz, cz);
    const maxZ = Math.max(az, bz, cz);
    if (maxZ < zMin || minZ > zMax) continue;

    const ax = pos.getX(i0) + ox;
    const bx = pos.getX(i1) + ox;
    const cx = pos.getX(i2) + ox;
    tris.push({
      ax, az, ay: pos.getY(i0) + oy,
      au0: uv0 ? uv0.getX(i0) : 0, av0: uv0 ? uv0.getY(i0) : 0,
      au1: uv1 ? uv1.getX(i0) : 0, av1: uv1 ? uv1.getY(i0) : 0,
      bx, bz, by: pos.getY(i1) + oy,
      bu0: uv0 ? uv0.getX(i1) : 0, bv0: uv0 ? uv0.getY(i1) : 0,
      bu1: uv1 ? uv1.getX(i1) : 0, bv1: uv1 ? uv1.getY(i1) : 0,
      cx, cz, cy: pos.getY(i2) + oy,
      cu0: uv0 ? uv0.getX(i2) : 0, cv0: uv0 ? uv0.getY(i2) : 0,
      cu1: uv1 ? uv1.getX(i2) : 0, cv1: uv1 ? uv1.getY(i2) : 0,
      minX: Math.min(ax, bx, cx),
      maxX: Math.max(ax, bx, cx),
      minZ,
      maxZ,
    });
  }

  return {
    sample(worldX: number, worldZ: number): SandSample {
      let bestY = -3.45;
      let bestU0 = 0.5;
      let bestV0 = 0.5;
      let bestU1 = 0.5;
      let bestV1 = 0.5;
      let bestDist2 = Infinity;

      for (let i = 0; i < tris.length; i++) {
        const tr = tris[i];
        if (worldX >= tr.minX - 1e-4 && worldX <= tr.maxX + 1e-4 && worldZ >= tr.minZ - 1e-4 && worldZ <= tr.maxZ + 1e-4) {
          const v0x = tr.bx - tr.ax;
          const v0z = tr.bz - tr.az;
          const v1x = tr.cx - tr.ax;
          const v1z = tr.cz - tr.az;
          const v2x = worldX - tr.ax;
          const v2z = worldZ - tr.az;
          const denom = v0x * v1z - v1x * v0z;
          if (Math.abs(denom) > 1e-9) {
            const wB = (v2x * v1z - v1x * v2z) / denom;
            const wC = (v0x * v2z - v2x * v0z) / denom;
            const wA = 1 - wB - wC;
            if (wA >= -1e-3 && wB >= -1e-3 && wC >= -1e-3) {
              return {
                y: wA * tr.ay + wB * tr.by + wC * tr.cy,
                u0: wA * tr.au0 + wB * tr.bu0 + wC * tr.cu0,
                v0: wA * tr.av0 + wB * tr.bv0 + wC * tr.cv0,
                u1: wA * tr.au1 + wB * tr.bu1 + wC * tr.cu1,
                v1: wA * tr.av1 + wB * tr.bv1 + wC * tr.cv1,
                found: true,
              };
            }
          }
        }
        // Track nearest centroid fallback
        const mx = (tr.ax + tr.bx + tr.cx) / 3;
        const mz = (tr.az + tr.bz + tr.cz) / 3;
        const d2 = (worldX - mx) ** 2 + (worldZ - mz) ** 2;
        if (d2 < bestDist2) {
          bestDist2 = d2;
          bestY = (tr.ay + tr.by + tr.cy) / 3;
          bestU0 = (tr.au0 + tr.bu0 + tr.cu0) / 3;
          bestV0 = (tr.av0 + tr.bv0 + tr.cv0) / 3;
          bestU1 = (tr.au1 + tr.bu1 + tr.cu1) / 3;
          bestV1 = (tr.av1 + tr.bv1 + tr.cv1) / 3;
        }
      }
      return { y: bestY, u0: bestU0, v0: bestV0, u1: bestU1, v1: bestV1, found: bestDist2 < 1.0 };
    },
  };
}

/** Returns true iff a plinth placement is one of the first pair (Bay 1 Left 1 or Right 1). */
export function isBay1NearPlinth(p: PlacementLike): boolean {
  return p.part === 'plinth' && p.position[2] > -76.5;
}

interface StoneChip {
  /** Local center [x, z] on the plinth perimeter (in plinth.glb local meters). */
  readonly x: number;
  readonly z: number;
  /** Offset above local sand height (m). */
  readonly dyAboveSand: number;
  /** Horizontal & vertical half-extents of the spalled chip (m). */
  readonly rx: number;
  readonly ry: number;
  /** Inward recess depth (m). */
  readonly depth: number;
}

const LEFT1_CHIPS: readonly StoneChip[] = [
  // Exposed mid-front lower stone edge (between L1 corner tongue and L2 outer drift)
  { x: 0.16, z: 0.60, dyAboveSand: 0.062, rx: 0.14, ry: 0.075, depth: 0.034 },
  { x: -0.14, z: 0.60, dyAboveSand: 0.042, rx: 0.10, ry: 0.060, depth: 0.025 },
  // Exposed aisle-side front-mid lower stone edge (ahead of L3 rear-aisle lap)
  { x: 0.80, z: 0.16, dyAboveSand: 0.058, rx: 0.145, ry: 0.078, depth: 0.035 },
  // Subtle lower wear near rear-aisle corner
  { x: 0.80, z: -0.46, dyAboveSand: 0.045, rx: 0.105, ry: 0.060, depth: 0.024 },
];

const RIGHT1_CHIPS: readonly StoneChip[] = [
  // Exposed inner-mid front lower edge (between R1 inner sweep and R2 outer-mid drift)
  { x: -0.36, z: 0.60, dyAboveSand: 0.065, rx: 0.145, ry: 0.078, depth: 0.035 },
  // Exposed front-outer lower edge notch
  { x: 0.42, z: 0.60, dyAboveSand: 0.044, rx: 0.105, ry: 0.060, depth: 0.024 },
  // Exposed aisle-side mid-rear lower stone edge (R54B handles the shaded rear pocket)
  { x: -0.80, z: -0.12, dyAboveSand: 0.060, rx: 0.15, ry: 0.078, depth: 0.036 },
  { x: -0.80, z: -0.48, dyAboveSand: 0.044, rx: 0.10, ry: 0.058, depth: 0.022 },
];

export type NearBaseContactDetail = 'film' | 'rough' | 'too_cheap';

export const NEAR_BASE_DETAIL_PRESETS: Record<
  NearBaseContactDetail,
  { readonly plinthSubdivPasses: number; readonly tongueSegU: number; readonly tongueSegV: number }
> = {
  film: { plinthSubdivPasses: 3, tongueSegU: 18, tongueSegV: 12 },
  rough: { plinthSubdivPasses: 2, tongueSegU: 8, tongueSegV: 4 },
  too_cheap: { plinthSubdivPasses: 1, tongueSegU: 2, tongueSegV: 1 },
};

/**
 * Subdivides `plinth.glb`'s side & lower triangles (preserving exact UV0/UV1 and untouched top face)
 * and sculpts worn/chipped stone contact edges strictly along the exposed lower sand seam of Bay 1.
 */
export function buildWornNearPlinthGeometry(
  basePlinthGeom: THREE.BufferGeometry,
  plinthPos: readonly [number, number, number],
  side: 'left' | 'right',
  sandSampler: SandSurfaceSampler,
  chipScale = 1.0,
  detail: NearBaseContactDetail = 'film',
  turnYDeg = 0,
): THREE.BufferGeometry {
  const srcPos = basePlinthGeom.getAttribute('position');
  const srcUv0 = basePlinthGeom.getAttribute('uv');
  const srcUv1 = basePlinthGeom.getAttribute('uv1') ?? srcUv0;
  const srcIdx = basePlinthGeom.getIndex();

  interface Vtx {
    x: number; y: number; z: number;
    u0: number; v0: number; u1: number; v1: number;
  }

  let tris: Array<[Vtx, Vtx, Vtx]> = [];
  const triCount = srcIdx ? Math.floor(srcIdx.count / 3) : Math.floor(srcPos.count / 3);
  const getV = (i: number): Vtx => ({
    x: srcPos.getX(i), y: srcPos.getY(i), z: srcPos.getZ(i),
    u0: srcUv0 ? srcUv0.getX(i) : 0, v0: srcUv0 ? srcUv0.getY(i) : 0,
    u1: srcUv1 ? srcUv1.getX(i) : 0, v1: srcUv1 ? srcUv1.getY(i) : 0,
  });

  for (let t = 0; t < triCount; t++) {
    const i0 = srcIdx ? srcIdx.getX(t * 3) : t * 3;
    const i1 = srcIdx ? srcIdx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = srcIdx ? srcIdx.getX(t * 3 + 2) : t * 3 + 2;
    tris.push([getV(i0), getV(i1), getV(i2)]);
  }

  const mid = (a: Vtx, b: Vtx): Vtx => ({
    x: 0.5 * (a.x + b.x), y: 0.5 * (a.y + b.y), z: 0.5 * (a.z + b.z),
    u0: 0.5 * (a.u0 + b.u0), v0: 0.5 * (a.v0 + b.v0),
    u1: 0.5 * (a.u1 + b.u1), v1: 0.5 * (a.v1 + b.v1),
  });

  // Subdivide side triangles (any triangle not lying purely on the top face y > 0.33)
  // according to the active tier preset (film=3 passes, rough=2 passes, too_cheap=1 pass).
  const subdivPasses = NEAR_BASE_DETAIL_PRESETS[detail].plinthSubdivPasses;
  for (let pass = 0; pass < subdivPasses; pass++) {
    const next: Array<[Vtx, Vtx, Vtx]> = [];
    for (const [a, b, c] of tris) {
      const isTopFace = a.y > 0.33 && b.y > 0.33 && c.y > 0.33;
      const isBottomFace = a.y < -0.345 && b.y < -0.345 && c.y < -0.345;
      if (isTopFace || isBottomFace) {
        next.push([a, b, c]);
      } else {
        const ab = mid(a, b);
        const bc = mid(b, c);
        const ca = mid(c, a);
        next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      }
    }
    tris = next;
  }

  const [px, py, pz] = plinthPos;
  const chips = side === 'left' ? LEFT1_CHIPS : RIGHT1_CHIPS;
  const aisleSign = side === 'left' ? 1 : -1; // Left 1 aisle face is +x (+0.80); Right 1 aisle face is -x (-0.80)
  const rad = (turnYDeg * Math.PI) / 180;
  const cosY = Math.cos(rad);
  const sinY = Math.sin(rad);

  const displace = (v: Vtx): Vtx => {
    // Protect upper stone & top face completely (king feet & top silhouette unchanged)
    if (v.y > 0.14) return v;

    // World-oriented offset around plinth center (accounts for Right 1's turnYDeg = 180)
    const rx = v.x * cosY + v.z * sinY;
    const rz = -v.x * sinY + v.z * cosY;
    const wx = px + rx;
    const wy = py + v.y;
    const wz = pz + rz;
    const sandH = sandSampler ? sandSampler.sample(wx, wz).y : py - 0.28;
    const aboveSand = wy - sandH;

    // Only affect the lower contact band near the sand seam (-0.08 m .. +0.16 m above sand)
    const bandWeight =
      smoothstep(-0.08, -0.01, aboveSand) * (1 - smoothstep(0.08, 0.17, aboveSand));
    if (bandWeight <= 1e-4) return v;

    // Leave the shaded outer/wall side (facing the gallery wall) untouched where R54B already grounds it
    const isWallSide = side === 'left' ? rx < -0.62 : rx > 0.62;
    if (isWallSide) return v;

    // Outward horizontal normal direction of this stone perimeter vertex in world orientation
    const onFront = rz > 0.50;
    const onRear = rz < -0.50;
    const onAisle = aisleSign * rx > 0.68;
    if (!onFront && !onRear && !onAisle) return v;

    let nxW = 0;
    let nzW = 0;
    if (onAisle) nxW = aisleSign;
    if (onFront) nzW = 1;
    else if (onRear) nzW = -1;
    const nLen = Math.hypot(nxW, nzW) || 1;
    nxW /= nLen;
    nzW /= nLen;

    // 1. Subtle organic worn-edge erosion along the lower stone-to-sand seam (breaks dead-straight CAD line)
    const n1 = noise2(wx * 5.8 + 3.1, wz * 5.8 + wy * 6.5);
    const n2 = noise2(wx * 14.5 + 11.7, wz * 14.5 + wy * 13.0);
    const wearInward = (0.0055 * n1 + 0.0032 * n2) * bandWeight * chipScale;

    // 2. Localized asymmetric spalled stone chips right along the exposed lower contact edges
    let chipInward = 0;
    for (let i = 0; i < chips.length; i++) {
      const ch = chips[i];
      const dx = rx - ch.x;
      const dz = rz - ch.z;
      const dHoriz = Math.hypot(dx, dz) / ch.rx;
      const dVert = (aboveSand - ch.dyAboveSand) / ch.ry;
      const r2 = dHoriz * dHoriz + dVert * dVert;
      if (r2 < 1.0) {
        const profile = (1 - r2) * (1 - r2);
        // Slight crisp stone facet modulation inside the chip
        const facet = 0.78 + 0.44 * noise2(wx * 22.0 + i * 7.3, wz * 22.0 + wy * 18.0);
        chipInward = Math.max(chipInward, ch.depth * chipScale * profile * facet);
      }
    }

    // 3. Soften the exposed sharp front-aisle lower corner on Right 1 where sand.glb dips to its trough
    let cornerSoften = 0;
    if (side === 'right' && onFront && onAisle) {
      const cornerT = smoothstep(-0.06, 0.02, aboveSand) * (1 - smoothstep(0.06, 0.15, aboveSand));
      cornerSoften = 0.024 * cornerT * chipScale;
    }

    const totalInward = Math.min(0.055 * chipScale, wearInward + chipInward + cornerSoften);
    // Rotate world inward normal back into plinth-local space (inverse Y rotation)
    const nxL = nxW * cosY - nzW * sinY;
    const nzL = nxW * sinY + nzW * cosY;
    return {
      ...v,
      x: v.x - nxL * totalInward,
      z: v.z - nzL * totalInward,
      // Slight downward chamfer bevel on deeply chipped lower edges
      y: v.y - chipInward * 0.18,
    };
  };

  // Weld shared vertices per original face-normal group so computeVertexNormals() produces
  // smooth limestone shading on flat faces while keeping crisp bevel/corner creases.
  const outPos: number[] = [];
  const outUv0: number[] = [];
  const outUv1: number[] = [];
  const outIndices: number[] = [];
  const vMap = new Map<string, number>();

  const addVertex = (v: Vtx, faceKey: string): number => {
    const key = `${faceKey}:${Math.round(v.x * 2000)},${Math.round(v.y * 2000)},${Math.round(v.z * 2000)}`;
    const existing = vMap.get(key);
    if (existing !== undefined) return existing;
    const idx = outPos.length / 3;
    outPos.push(v.x, v.y, v.z);
    outUv0.push(v.u0, v.v0);
    outUv1.push(v.u1, v.v1);
    vMap.set(key, idx);
    return idx;
  };

  for (const [a0, b0, c0] of tris) {
    // Classify triangle by its pre-displacement face orientation so bevel edges stay crisp
    const ux = b0.x - a0.x, uy = b0.y - a0.y, uz = b0.z - a0.z;
    const vx = c0.x - a0.x, vy = c0.y - a0.y, vz = c0.z - a0.z;
    let fnx = uy * vz - uz * vy;
    let fny = uz * vx - ux * vz;
    let fnz = ux * vy - uy * vx;
    const fl = Math.hypot(fnx, fny, fnz) || 1;
    fnx /= fl; fny /= fl; fnz /= fl;
    const faceKey = `${Math.round(fnx * 2)},${Math.round(fny * 2)},${Math.round(fnz * 2)}`;

    const da = displace(a0);
    const db = displace(b0);
    const dc = displace(c0);
    outIndices.push(addVertex(da, faceKey), addVertex(db, faceKey), addVertex(dc, faceKey));
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(outUv0, 2));
  geom.setAttribute('uv1', new THREE.Float32BufferAttribute(outUv1, 2));
  geom.setIndex(outIndices);
  geom.computeVertexNormals();
  return geom;
}

export interface SandTongueSpec {
  readonly id: string;
  /** World-space anchor on the plinth's lower perimeter [x, z]. */
  readonly anchorX: number;
  readonly anchorZ: number;
  /** Outward direction unit vector away from the plinth into the aisle/front sand [dx, dz]. */
  readonly outX: number;
  readonly outZ: number;
  /** Width along the plinth face (m). */
  readonly spanM: number;
  /** Forward projection out across the sand/flagstones (m). */
  readonly reachM: number;
  /** Peak climb height above local sand.glb surface right against the stone face (m). */
  readonly peakRiseM: number;
  /** Lateral wind skew along the tangent as the tongue trails outward (m). */
  readonly windSkewM: number;
  /** Slight penetration into the plinth interior so there is zero gap against chipped stone (m). */
  readonly tuckInM: number;
}

/**
 * 5 asymmetric windward sand tongues across Bay 1 (3 on Left 1, 2 on Right 1).
 * Leaves open stretches for the worn/chipped stone contact edge and leaves shaded
 * outer/wall pockets untouched where R54B's contact shade already grounds the base.
 */
export const BAY1_SAND_TONGUE_SPECS: readonly SandTongueSpec[] = [
  // Left 1 (x in [-4.25, -2.65], z in [-76.00, -74.80]):
  // L1: Windward front-aisle corner sweep — low, wide drift cleanly wrapping the exposed V-corner
  {
    id: 'L1_front_aisle_corner',
    anchorX: -2.65,
    anchorZ: -74.80,
    outX: 0.62,
    outZ: 0.78,
    spanM: 0.94,
    reachM: 0.45,
    peakRiseM: 0.118,
    windSkewM: -0.09,
    tuckInM: 0.16,
  },
  // L2: Asymmetric front-outer windward drift — low, broad apron lapping softly onto the outer-left
  // front face, leaving the center-right front edge open for worn/chipped stone relief
  {
    id: 'L2_front_outer_drift',
    anchorX: -3.76,
    anchorZ: -74.80,
    outX: 0.12,
    outZ: 0.99,
    spanM: 0.82,
    reachM: 0.46,
    peakRiseM: 0.080,
    windSkewM: 0.09,
    tuckInM: 0.12,
  },
  // L3: Shallow aisle-side mid-rear lap — breaks the blunt 2-segment zigzag on the aisle face
  {
    id: 'L3_aisle_mid_rear_lap',
    anchorX: -2.65,
    anchorZ: -75.54,
    outX: 0.97,
    outZ: 0.24,
    spanM: 0.72,
    reachM: 0.35,
    peakRiseM: 0.072,
    windSkewM: 0.07,
    tuckInM: 0.11,
  },
  // Right 1 (x in [+2.65, +4.25], z in [-76.00, -74.80]):
  // R1: Broad, low windward drift filling sand.glb's deep trough (-3.385 m) right at the
  // front-aisle corner (+2.65, -74.80) so the exposed lower corner no longer hangs in a sharp
  // V-cut, while staying within the opaque sand bank (reachM=0.56 -> x>=2.28)
  {
    id: 'R1_front_aisle_sweep',
    anchorX: 2.66,
    anchorZ: -74.81,
    outX: -0.68,
    outZ: 0.73,
    spanM: 1.28,
    reachM: 0.56,
    peakRiseM: 0.195,
    windSkewM: 0.02,
    tuckInM: 0.22,
  },
  // R2: Asymmetric front-outer-mid drift (offset vs Left 1), leaving inner-mid front
  // open for worn stone chips
  {
    id: 'R2_front_mid_outer_drift',
    anchorX: 3.60,
    anchorZ: -74.80,
    outX: -0.15,
    outZ: 0.99,
    spanM: 0.80,
    reachM: 0.44,
    peakRiseM: 0.076,
    windSkewM: -0.09,
    tuckInM: 0.12,
  },
  // R3: Asymmetric aisle-side mid pocket (offset forward at z=-75.22 vs Left 1's L3 at z=-75.54),
  // bridging softly from R1 while keeping the rear-aisle worn stone exposed
  {
    id: 'R3_aisle_mid_pocket',
    anchorX: 2.65,
    anchorZ: -75.22,
    outX: -0.96,
    outZ: 0.28,
    spanM: 0.74,
    reachM: 0.38,
    peakRiseM: 0.095,
    windSkewM: -0.06,
    tuckInM: 0.12,
  },
];

/**
 * Builds the merged BufferGeometry for the asymmetric windward sand tongues in world space
 * (or relative to `sandOffset` so it shares `arch_sand`'s exact transform & lightmapRect).
 */
export function buildNearBaseSandTonguesGeometry(
  sandSampler: SandSurfaceSampler,
  sandOffset: readonly [number, number, number],
  specs: readonly SandTongueSpec[] = BAY1_SAND_TONGUE_SPECS,
  riseScale = 1.0,
  detail: NearBaseContactDetail = 'film',
): THREE.BufferGeometry {
  const [ox, oy, oz] = sandOffset;
  const { tongueSegU: segU, tongueSegV: segV } = NEAR_BASE_DETAIL_PRESETS[detail];

  const positions: number[] = [];
  const uv0s: number[] = [];
  const uv1s: number[] = [];
  const indices: number[] = [];
  // Track world XZ and perimeter blend weight so perimeter vertex normals smoothly match
  // sand.glb's exact surface normal (eliminates the hard dark shadow crease along tongue skirts).
  const worldXZ: Array<[number, number, number]> = [];
  let vertexOffset = 0;

  for (let sIdx = 0; sIdx < specs.length; sIdx++) {
    const sp = specs[sIdx];
    const len = Math.hypot(sp.outX, sp.outZ) || 1;
    const nx = sp.outX / len;
    const nz = sp.outZ / len;
    // Right-handed tangent along the plinth face
    const tx = -nz;
    const tz = nx;

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = tucked against plinth, 1 = outer feathered toe
      // Distance outward from anchor: starts slightly tucked into plinth (-tuckInM) to +reachM
      const distOut = -sp.tuckInM + v * (sp.reachM + sp.tuckInM);
      // Taper width smoothly as the windward tongue extends outward
      const halfSpan = 0.5 * sp.spanM * (1.0 - 0.55 * v * v);
      // Wind skew curves the tongue's spine gently along the wind direction
      const skew = sp.windSkewM * Math.pow(v, 1.35);

      for (let iu = 0; iu <= segU; iu++) {
        const uNorm = (iu / segU) * 2 - 1; // -1 .. +1 across tongue width
        const along = uNorm * halfSpan + skew;

        const wx = sp.anchorX + nx * distOut + tx * along;
        const wz = sp.anchorZ + nz * distOut + tz * along;
        const base = sandSampler.sample(wx, wz);

        // Smooth broad bell profile across width (0 at edges so skirt tucks cleanly under sand.glb)
        const acrossBell = Math.pow(Math.max(0, 1 - uNorm * uNorm), 1.10);
        // Banked concave wind-drift profile:
        // stays at full crest across the plinth intersection and corner tip (v <= 0.28), then sweeps
        // smoothly down in a natural concave windward sand apron that feathers to 0 at v = 1.
        const outT = clamp01((v - 0.28) / 0.72);
        const crestT = Math.pow(1 - outT, 1.55);
        // Subtle wind-ripple undulation
        const ripple =
          (noise2(wx * 4.2 + sIdx * 3.7, wz * 4.2 + 1.9) - 0.5) * 0.011 +
          Math.sin((wx * 0.6 + wz * 0.8) * 14.0 + sIdx * 2.1) * 0.0026;

        // Tuck outer perimeter (uNorm = +-1 or v = 1) 1.8 cm below sand.glb so there is zero floating edge;
        // at v = 0 (inside plinth) keep crest high so the sand hugs the stone face seamlessly.
        const outerFade = acrossBell * (1 - smoothstep(0.72, 1.0, v));
        const tuckBelow = -0.018 * (1 - outerFade);
        const rise = sp.peakRiseM * riseScale * acrossBell * crestT + ripple * outerFade + tuckBelow;

        const wy = base.y + rise;

        positions.push(wx - ox, wy - oy, wz - oz);
        uv0s.push(base.u0, base.v0);
        uv1s.push(base.u1, base.v1);
        worldXZ.push([wx, wz, smoothstep(0.05, 0.48, outerFade)]);
      }
    }

    // Counter-clockwise winding viewed from +Y so FrontSide normals point UPWARD (+Y)
    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = vertexOffset + iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    vertexOffset += (segU + 1) * (segV + 1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv0s, 2));
  geom.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1s, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  // Blend outer-skirt vertex normals into sand.glb's finite-difference surface normal so
  // the tongue merges smoothly into the sand floor with zero grazing-light shadow step.
  const normAttr = geom.getAttribute('normal') as THREE.BufferAttribute;
  const eps = 0.06;
  for (let i = 0; i < worldXZ.length; i++) {
    const [wx, wz, keepTongueNormal] = worldXZ[i];
    if (keepTongueNormal >= 0.999) continue;
    const hL = sandSampler.sample(wx - eps, wz).y;
    const hR = sandSampler.sample(wx + eps, wz).y;
    const hD = sandSampler.sample(wx, wz - eps).y;
    const hU = sandSampler.sample(wx, wz + eps).y;
    let snx = -(hR - hL) / (2 * eps);
    let sny = 1.0;
    let snz = -(hU - hD) / (2 * eps);
    const sLen = Math.hypot(snx, sny, snz) || 1;
    snx /= sLen;
    sny /= sLen;
    snz /= sLen;

    const t = keepTongueNormal;
    let bx = normAttr.getX(i) * t + snx * (1 - t);
    let by = normAttr.getY(i) * t + sny * (1 - t);
    let bz = normAttr.getZ(i) * t + snz * (1 - t);
    const bLen = Math.hypot(bx, by, bz) || 1;
    normAttr.setXYZ(i, bx / bLen, by / bLen, bz / bLen);
  }
  normAttr.needsUpdate = true;
  return geom;
}

interface WorldXZBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Conformal Red-Green (1:4 + 1:2 / 1:3) local subdivision of an indexed sand mesh strictly
 * inside `bounds` (world XZ). Produces a 100% watertight manifold with ZERO T-junctions
 * while leaving all triangles outside the local neighborhood (Left 1, Bays 2-8, outer perimeter)
 * bit-identical.
 */
export function subdivideSandRegionConformal(
  srcGeom: THREE.BufferGeometry,
  sandOffset: readonly [number, number, number],
  bounds: WorldXZBox,
): THREE.BufferGeometry {
  const [ox, , oz] = sandOffset;
  const posAttr = srcGeom.getAttribute('position') as THREE.BufferAttribute;
  const uv0Attr = srcGeom.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const uv1Attr = srcGeom.getAttribute('uv1') as THREE.BufferAttribute | undefined;
  const idxAttr = srcGeom.getIndex();

  const positions: number[] = Array.from(posAttr.array as Float32Array);
  const uv0s: number[] = uv0Attr ? Array.from(uv0Attr.array as Float32Array) : [];
  const uv1s: number[] = uv1Attr ? Array.from(uv1Attr.array as Float32Array) : [];

  const srcIndices: number[] = idxAttr
    ? Array.from(idxAttr.array)
    : Array.from({ length: posAttr.count }, (_, i) => i);

  const edgeMid = new Map<string, number>();
  const getOrCreateMid = (i0: number, i1: number): number => {
    const a = i0 < i1 ? i0 : i1;
    const b = i0 < i1 ? i1 : i0;
    const key = `${a}_${b}`;
    const existing = edgeMid.get(key);
    if (existing !== undefined) return existing;

    const newIdx = positions.length / 3;
    positions.push(
      0.5 * (positions[a * 3] + positions[b * 3]),
      0.5 * (positions[a * 3 + 1] + positions[b * 3 + 1]),
      0.5 * (positions[a * 3 + 2] + positions[b * 3 + 2]),
    );
    if (uv0Attr) {
      uv0s.push(
        0.5 * (uv0s[a * 2] + uv0s[b * 2]),
        0.5 * (uv0s[a * 2 + 1] + uv0s[b * 2 + 1]),
      );
    }
    if (uv1Attr) {
      uv1s.push(
        0.5 * (uv1s[a * 2] + uv1s[b * 2]),
        0.5 * (uv1s[a * 2 + 1] + uv1s[b * 2 + 1]),
      );
    }
    edgeMid.set(key, newIdx);
    return newIdx;
  };

  // Pass A: mark edges of triangles whose centroid lies inside `bounds` (strictly Right 1 foot)
  for (let t = 0; t < srcIndices.length; t += 3) {
    const i0 = srcIndices[t];
    const i1 = srcIndices[t + 1];
    const i2 = srcIndices[t + 2];
    const cx = ox + (positions[i0 * 3] + positions[i1 * 3] + positions[i2 * 3]) / 3;
    const cz = oz + (positions[i0 * 3 + 2] + positions[i1 * 3 + 2] + positions[i2 * 3 + 2]) / 3;
    if (cx >= bounds.minX && cx <= bounds.maxX && cz >= bounds.minZ && cz <= bounds.maxZ) {
      getOrCreateMid(i0, i1);
      getOrCreateMid(i1, i2);
      getOrCreateMid(i2, i0);
    }
  }

  const lookupMid = (i0: number, i1: number): number | undefined => {
    const a = i0 < i1 ? i0 : i1;
    const b = i0 < i1 ? i1 : i0;
    return edgeMid.get(`${a}_${b}`);
  };

  // Pass B: emit conformal 1:4 (RED), 1:3 / 1:2 (GREEN), or untouched triangles
  const outIndices: number[] = [];
  for (let t = 0; t < srcIndices.length; t += 3) {
    const a = srcIndices[t];
    const b = srcIndices[t + 1];
    const c = srcIndices[t + 2];
    const mab = lookupMid(a, b);
    const mbc = lookupMid(b, c);
    const mca = lookupMid(c, a);
    const count = (mab !== undefined ? 1 : 0) + (mbc !== undefined ? 1 : 0) + (mca !== undefined ? 1 : 0);

    if (count === 0) {
      outIndices.push(a, b, c);
    } else if (count === 3) {
      outIndices.push(
        a, mab!, mca!,
        mab!, b, mbc!,
        mca!, mbc!, c,
        mab!, mbc!, mca!,
      );
    } else if (count === 1) {
      if (mab !== undefined) {
        outIndices.push(a, mab, c, mab, b, c);
      } else if (mbc !== undefined) {
        outIndices.push(b, mbc, a, mbc, c, a);
      } else {
        outIndices.push(c, mca!, b, mca!, a, b);
      }
    } else {
      // count === 2: rotate so the unsplit edge is (c, a) -> split edges are (a,b) and (b,c)
      let r0 = a;
      let r1 = b;
      let r2 = c;
      let m01 = mab;
      let m12 = mbc;
      if (mab === undefined) {
        // unsplit is (a,b) -> rotate so c is r1: (b, c, a) -> splits (b,c) and (c,a)
        r0 = b; r1 = c; r2 = a; m01 = mbc; m12 = mca;
      } else if (mbc === undefined) {
        // unsplit is (b,c) -> rotate so a is r1: (c, a, b) -> splits (c,a) and (a,b)
        r0 = c; r1 = a; r2 = b; m01 = mca; m12 = mab;
      }
      outIndices.push(
        r0, m01!, r2,
        m01!, r1, m12!,
        m01!, m12!, r2,
      );
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (uv0Attr) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv0s, 2));
  if (uv1Attr) out.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1s, 2));
  out.setIndex(outIndices);
  out.computeVertexNormals();
  return out;
}

/**
 * Directly deforms `sand.glb`'s own Bay 1 vertices in-place (zero overlay patches) after
 * applying a bounded two-pass conformal Red-Green local subdivision strictly at the foot
 * of the first right plinth (`Plinth, right 1`), so `arch_sand` (`transparent: true,
 * depthWrite: false`) stays a single continuous watertight surface with smooth ~0.11 m
 * local resolution right at `(2.65, -74.80)` while keeping Left 1 (negative control),
 * the feathered flagstone lip (`|wx| <= 2.12`), and Bays 2-8 (`wz < -76.4`) untouched.
 */
export function buildDeformedBay1SandGeometry(
  sandBaseGeom: THREE.BufferGeometry,
  sandOffset: readonly [number, number, number],
  riseScale = 1.0,
  skipRight1 = false,
): THREE.BufferGeometry {
  // Two bounded conformal passes strictly at Right 1's foot (zero blanket raise, zero T-junctions);
  // skipped when Right 1 is owned by R64B v2's buildRight1SandEdgeGeometry to avoid double-subdivision/double-lift.
  let geom: THREE.BufferGeometry;
  if (skipRight1) {
    geom = sandBaseGeom.clone();
  } else {
    const pass1 = subdivideSandRegionConformal(sandBaseGeom, sandOffset, {
      minX: 2.25,
      maxX: 3.85,
      minZ: -75.65,
      maxZ: -74.40,
    });
    geom = subdivideSandRegionConformal(pass1, sandOffset, {
      minX: 2.40,
      maxX: 3.18,
      minZ: -75.20,
      maxZ: -74.52,
    });
    pass1.dispose();
  }

  const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
  const [ox, , oz] = sandOffset;

  // Asymmetric Bay 1 drift lobes in world XZ:
  // Primary lobe fills sand.glb's deep trough right at Right 1's front-aisle corner (2.65, -74.80);
  // tight corner fillet uses the locally subdivided foot vertices to remove the small V without
  // creating a bulbous lump or faceted shelf. Left 1 lobes are unchanged (negative control).
  const lobes = [
    // Right 1 front-aisle corner trough fill (raises -3.46..-3.38 up to a natural soft drift)
    { cx: 2.74, cz: -74.76, rx: 0.62, rz: 0.56, rise: 0.165 },
    // Right 1 tight corner-foot fillet (resolved by local Red-Green subdivision right at (2.65, -74.80))
    { cx: 2.68, cz: -74.84, rx: 0.42, rz: 0.42, rise: 0.072 },
    // Right 1 front-outer gentle shoulder
    { cx: 3.48, cz: -74.76, rx: 0.62, rz: 0.44, rise: 0.072 },
    // Right 1 aisle-mid soft pocket
    { cx: 2.68, cz: -75.28, rx: 0.46, rz: 0.44, rise: 0.065 },
    // Left 1 asymmetric front-aisle drift (unchanged negative control vs R60B)
    { cx: -2.72, cz: -74.78, rx: 0.54, rz: 0.48, rise: 0.088 },
    // Left 1 front-outer shoulder (unchanged negative control vs R60B)
    { cx: -3.56, cz: -74.76, rx: 0.52, rz: 0.42, rise: 0.055 },
  ];

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const ly = posAttr.getY(i);
    const lz = posAttr.getZ(i);
    const wx = ox + lx;
    const wz = oz + lz;

    // Strict Bay 1 bounding box: Bays 2-8 (wz < -76.4) and center aisle (|wx| < 1.95) are untouched
    if (wz < -76.4 || wz > -73.6 || Math.abs(wx) < 1.95) continue;
    if (skipRight1 && wx > 0) continue;

    // Never lift the feathered inner flagstone lip (|wx| <= 2.12 or ly <= 0.008) so the alpha edge stays soft on flagstones,
    // while allowing Right 1's deep corner trough vertices around (2.58..2.75, -74.61..-74.95) to receive the full smooth drift fill.
    const lipGuard = smoothstep(0.008, 0.030, ly) * smoothstep(2.12, 2.42, Math.abs(wx));
    if (lipGuard <= 1e-4) continue;

    let addY = 0;
    for (let k = 0; k < lobes.length; k++) {
      const l = lobes[k];
      const dx = (wx - l.cx) / l.rx;
      const dz = (wz - l.cz) / l.rz;
      const r2 = dx * dx + dz * dz;
      if (r2 < 1.0) {
        const w = (1 - r2) * (1 - r2);
        // Additive only for the tight Right 1 corner fillet (k === 1) on top of primary trough fill
        if (k === 1) {
          addY += l.rise * riseScale * w;
        } else {
          addY = Math.max(addY, l.rise * riseScale * w);
        }
      }
    }

    if (addY > 1e-5) {
      const ripple = (noise2(wx * 3.8 + 1.7, wz * 3.8 + 4.3) - 0.5) * 0.012;
      posAttr.setY(i, ly + (addY + ripple * Math.min(1, addY * 8)) * lipGuard);
    }
  }

  posAttr.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Appends local Bay 1 sand tongues directly into `arch_sand`'s BufferGeometry (same sand-local
 * space, exact UV0/UV1, drawn after `sand.glb`'s own triangles) so rough tier adds ZERO draw calls.
 */
export function mergeSandWithNearTonguesGeometry(
  sandBaseGeom: THREE.BufferGeometry,
  tonguesLocalGeom: THREE.BufferGeometry,
): THREE.BufferGeometry {
  const parts = [sandBaseGeom, tonguesLocalGeom];
  const positions: number[] = [];
  const normals: number[] = [];
  const uv0s: number[] = [];
  const uv1s: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  for (const g of parts) {
    const pos = g.getAttribute('position');
    const nrm = g.getAttribute('normal');
    const uv0 = g.getAttribute('uv');
    const uv1 = g.getAttribute('uv1') ?? uv0;
    const idx = g.getIndex();

    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(nrm ? nrm.getX(i) : 0, nrm ? nrm.getY(i) : 1, nrm ? nrm.getZ(i) : 0);
      uv0s.push(uv0 ? uv0.getX(i) : 0, uv0 ? uv0.getY(i) : 0);
      uv1s.push(uv1 ? uv1.getX(i) : 0, uv1 ? uv1.getY(i) : 0);
    }
    if (idx) {
      for (let i = 0; i < idx.count; i++) {
        indices.push(idx.getX(i) + vertexOffset);
      }
    } else {
      for (let i = 0; i < pos.count; i++) {
        indices.push(i + vertexOffset);
      }
    }
    vertexOffset += pos.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv0s, 2));
  merged.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1s, 2));
  merged.setIndex(indices);
  return merged;
}

export interface PlinthPlacementInput {
  readonly id: string;
  readonly part: string;
  readonly position: readonly [number, number, number];
  readonly turnYDeg: number;
  readonly lightmapRect: readonly [number, number, number, number];
  readonly uvOffset?: readonly [number, number];
}

/**
 * Merges all static `arch_plinth` placements (Bays 2–8 untouched + Bay 1 locally worn at `detail`)
 * into a single BufferGeometry with per-vertex `aLmRect` and `aUvOff`, keeping all 15 plinths
 * inside ONE draw call (zero added gallery draw calls on rough tier).
 */
export function buildMergedAllPlinthsGeometry(
  basePlinthGeom: THREE.BufferGeometry,
  placings: readonly PlinthPlacementInput[],
  sandSampler: SandSurfaceSampler,
  detail: NearBaseContactDetail = 'rough',
  chipScale = 1.0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uv0s: number[] = [];
  const uv1s: number[] = [];
  const lmRects: number[] = [];
  const uvOffs: number[] = [];
  const indices: number[] = [];

  const vTmp = new THREE.Vector3();
  const nTmp = new THREE.Vector3();
  const mat = new THREE.Matrix4();
  const nMat = new THREE.Matrix3();
  const q = new THREE.Quaternion();
  const posVec = new THREE.Vector3();
  const oneVec = new THREE.Vector3(1, 1, 1);
  const yAxis = new THREE.Vector3(0, 1, 0);

  let vertexOffset = 0;

  for (const p of placings) {
    const isNear = isBay1NearPlinth(p);
    const side: 'left' | 'right' = p.position[0] < 0 ? 'left' : 'right';
    const srcGeom = isNear
      ? buildWornNearPlinthGeometry(
          basePlinthGeom,
          p.position,
          side,
          sandSampler,
          chipScale,
          detail,
          p.turnYDeg,
        )
      : basePlinthGeom;

    q.setFromAxisAngle(yAxis, (p.turnYDeg * Math.PI) / 180);
    posVec.set(p.position[0], p.position[1], p.position[2]);
    mat.compose(posVec, q, oneVec);
    nMat.getNormalMatrix(mat);

    const pos = srcGeom.getAttribute('position');
    const nrm = srcGeom.getAttribute('normal');
    const uv0 = srcGeom.getAttribute('uv');
    const uv1 = srcGeom.getAttribute('uv1') ?? uv0;
    const idx = srcGeom.getIndex();
    const [r0, r1, r2, r3] = p.lightmapRect;
    const [uo0, uo1] = p.uvOffset ?? [0, 0];

    for (let i = 0; i < pos.count; i++) {
      vTmp.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mat);
      positions.push(vTmp.x, vTmp.y, vTmp.z);
      if (nrm) {
        nTmp.set(nrm.getX(i), nrm.getY(i), nrm.getZ(i)).applyMatrix3(nMat).normalize();
        normals.push(nTmp.x, nTmp.y, nTmp.z);
      } else {
        normals.push(0, 1, 0);
      }
      uv0s.push(uv0 ? uv0.getX(i) : 0, uv0 ? uv0.getY(i) : 0);
      uv1s.push(uv1 ? uv1.getX(i) : 0, uv1 ? uv1.getY(i) : 0);
      lmRects.push(r0, r1, r2, r3);
      uvOffs.push(uo0, uo1);
    }

    if (idx) {
      for (let i = 0; i < idx.count; i++) {
        indices.push(idx.getX(i) + vertexOffset);
      }
    } else {
      for (let i = 0; i < pos.count; i++) {
        indices.push(i + vertexOffset);
      }
    }

    vertexOffset += pos.count;
    if (isNear) srcGeom.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv0s, 2));
  merged.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1s, 2));
  merged.setAttribute('aLmRect', new THREE.Float32BufferAttribute(lmRects, 4));
  merged.setAttribute('aUvOff', new THREE.Float32BufferAttribute(uvOffs, 2));
  merged.setIndex(indices);
  return merged;
}
