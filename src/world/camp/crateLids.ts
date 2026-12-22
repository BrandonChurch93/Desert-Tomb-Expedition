// Opens the closed crates of the loaded model (`camp_closed_crates.glb`). The model is one mesh of plank pieces;
// each crate has three top slats, a rim of rails round them and a plain inner box that fills the gaps between
// the planks. Here the three slats (with the inner box's top, which shows between them) are taken out as a lid
// that tips back on its far long edge, the inner box is shown from the inside without its top, and a bed of straw
// is laid in it. Nothing is modelled anew: the straw is the made straw of the open crate's model
// (`camp_open_crate.glb`), cut from it by code and laid to each bed's size, in that model's own material
// (Ruling 538rj). Where the open crate's model has not come, no straw is drawn.

import * as THREE from 'three';

/** Where one crate stands, in the space the mesh's own node places it in (world metres for the camp's models). */
export interface CrateLidRegion {
  readonly centre: readonly [number, number];
  readonly topY: number;
  readonly turnYRad: number;
  readonly halfLongM: number;
  readonly halfShortM: number;
}

/** The bed inside an open crate: its floor's middle, its two level directions and half sizes. */
export interface CrateBed {
  readonly centre: THREE.Vector3;
  readonly along: THREE.Vector3;
  readonly across: THREE.Vector3;
  readonly halfAlongM: number;
  readonly halfAcrossM: number;
}

export interface CrateLidCut {
  /** The lid's faces, in the mesh's own numbers (to be shown with the mesh's own node placement). */
  readonly lid: THREE.BufferGeometry;
  /** The inner box turned inside out, without its top; in the mesh's own numbers. */
  readonly inside: THREE.BufferGeometry;
  /** Middle of the hinge edge. */
  readonly hinge: THREE.Vector3;
  /** The turn about the hinge that tips the lid back. */
  readonly openQuaternion: THREE.Quaternion;
  readonly lidTriangles: number;
  readonly insideTriangles: number;
  /** The lid's size: along the hinge, and from the hinge to its free edge. */
  readonly longM: number;
  readonly shortM: number;
  readonly lidTopY: number;
  readonly bed: CrateBed;
}

export interface CrateLidCuts {
  /** The mesh without the lids' faces. */
  readonly base: THREE.BufferGeometry;
  /** One per region; null where the lid or the inner box was not found. */
  readonly lids: readonly (CrateLidCut | null)[];
}

// Heights in the model, below a crate's top (measured from camp_closed_crates.glb on join/candidate-494kc).
// The slats' top face is 0.010 m below the crate's top, their under face 0.026 m, the inner box's top 0.024 m.
// The uppermost side planks end 0.018 m below it, between the two: they are not part of the lid.
const SLATS_TOP_M = 0.010;
const SLATS_UNDER_FROM_M = 0.0215;
const SLATS_UNDER_TO_M = 0.0285;
const SLATS_TOL_M = 0.0025;
const INNER_TOP_M = 0.024;
const INNER_BOTTOM_M = 0.426;
const LEVEL_TOL_M = 0.003;
const UP = new THREE.Vector3(0, 1, 0);

type AnyAttribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

function component(attr: AnyAttribute, i: number, c: number): number {
  return c === 0 ? attr.getX(i) : c === 1 ? attr.getY(i) : c === 2 ? attr.getZ(i) : attr.getW(i);
}

/** Some of a mesh's faces as a geometry of their own: every attribute kept, in the same kind of numbers. */
function pickTriangles(source: THREE.BufferGeometry, corners: readonly number[], turnInsideOut: boolean): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  const order = corners.slice();
  if (turnInsideOut) {
    for (let t = 0; t + 2 < order.length; t += 3) { const k = order[t + 1]; order[t + 1] = order[t + 2]; order[t + 2] = k; }
  }
  for (const name of Object.keys(source.attributes)) {
    const attr = source.attributes[name] as AnyAttribute;
    const Ctor = attr.array.constructor as new (n: number) => THREE.TypedArray;
    const copy = new THREE.BufferAttribute(new Ctor(order.length * attr.itemSize), attr.itemSize, attr.normalized);
    const sign = turnInsideOut && name === 'normal' ? -1 : 1;
    for (let i = 0; i < order.length; i++) {
      for (let c = 0; c < attr.itemSize; c++) copy.setComponent(i, c, sign * component(attr, order[i], c));
    }
    out.setAttribute(name, copy);
  }
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/**
 * Finds each crate's lid and inner box in `source` and cuts them out. `placement` is the mesh's own node
 * placement (its `matrix`): regions, hinges and beds are in the space it places the mesh in.
 * `seenFrom` is where the crates are mostly looked at from: a lid's hinge is on the far side of it.
 */
export function cutCrateLids(
  source: THREE.BufferGeometry,
  placement: THREE.Matrix4,
  regions: readonly CrateLidRegion[],
  seenFrom: readonly [number, number],
  openRad = (100 * Math.PI) / 180,
): CrateLidCuts {
  const pos = source.getAttribute('position') as AnyAttribute;
  const index = source.index;
  const cornerCount = index ? index.count : pos.count;
  const triCount = Math.floor(cornerCount / 3);
  const corner = (k: number): number => (index ? index.getX(k) : k);
  // Every point once, where the node places it.
  const placed = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(placement);
    placed[i * 3] = p.x; placed[i * 3 + 1] = p.y; placed[i * 3 + 2] = p.z;
  }
  const taken = new Uint8Array(triCount);
  const lids: (CrateLidCut | null)[] = [];

  for (const r of regions) {
    const cos = Math.cos(r.turnYRad), sin = Math.sin(r.turnYRad);
    const inPlan = (i: number): boolean => {
      const dx = placed[i * 3] - r.centre[0], dz = placed[i * 3 + 2] - r.centre[1];
      return Math.abs(dx * cos - dz * sin) <= r.halfLongM && Math.abs(dx * sin + dz * cos) <= r.halfShortM;
    };
    const innerTop = r.topY - INNER_TOP_M, innerBottom = r.topY - INNER_BOTTOM_M;
    const lidTris: number[] = [];
    const insideTris: number[] = [];
    for (let t = 0; t < triCount; t++) {
      if (taken[t]) continue;
      let inBand = 0, atTop = 0, atBottom = 0, inside = 0;
      for (let k = 0; k < 3; k++) {
        const i = corner(t * 3 + k);
        if (!inPlan(i)) continue;
        inside++;
        const y = placed[i * 3 + 1];
        const below = r.topY - y;
        if (Math.abs(below - SLATS_TOP_M) <= SLATS_TOL_M || (below >= SLATS_UNDER_FROM_M && below <= SLATS_UNDER_TO_M)) inBand++;
        if (Math.abs(y - innerTop) <= LEVEL_TOL_M) atTop++;
        if (Math.abs(y - innerBottom) <= LEVEL_TOL_M) atBottom++;
      }
      if (inside < 3) continue;
      if (inBand === 3) lidTris.push(t);
      else if (atBottom > 0 && atTop + atBottom === 3) insideTris.push(t);
    }
    if (lidTris.length === 0 || insideTris.length === 0) { lids.push(null); continue; }
    for (const t of lidTris) taken[t] = 1;

    // The lid's own frame: of the directions its edges run in, the one whose box about the lid is smallest.
    const lidPoints: number[] = [];
    for (const t of lidTris) for (let k = 0; k < 3; k++) lidPoints.push(corner(t * 3 + k));
    let mx = 0, mz = 0, lidTopY = -Infinity;
    for (const i of lidPoints) { mx += placed[i * 3]; mz += placed[i * 3 + 2]; lidTopY = Math.max(lidTopY, placed[i * 3 + 1]); }
    mx /= lidPoints.length; mz /= lidPoints.length;
    let ux = 1, uz = 0;
    let u0 = 0, u1 = 0, v0 = 0, v1 = 0;
    let bestArea = Infinity;
    for (let e = 0; e < lidPoints.length; e++) {
      const i = lidPoints[e], j = lidPoints[e - (e % 3) + ((e % 3) + 1) % 3];
      const ex = placed[j * 3] - placed[i * 3], ez = placed[j * 3 + 2] - placed[i * 3 + 2];
      const el = Math.hypot(ex, ez);
      if (el < 1e-4) continue;
      const cx = ex / el, cz = ez / el;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const q of lidPoints) {
        const dx = placed[q * 3] - mx, dz = placed[q * 3 + 2] - mz;
        const along = dx * cx + dz * cz, across = -dx * cz + dz * cx;
        a0 = Math.min(a0, along); a1 = Math.max(a1, along); b0 = Math.min(b0, across); b1 = Math.max(b1, across);
      }
      const area = (a1 - a0) * (b1 - b0);
      if (area >= bestArea - 1e-9) continue;
      bestArea = area;
      if (a1 - a0 >= b1 - b0) { ux = cx; uz = cz; u0 = a0; u1 = a1; v0 = b0; v1 = b1; }
      else { ux = -cz; uz = cx; u0 = b0; u1 = b1; v0 = -a1; v1 = -a0; }
    }
    // u runs along the long side, v = (-uz, ux) across. The hinge is the long edge farther from where it is seen from.
    const vx = -uz, vz = ux;
    const uMid = (u0 + u1) * 0.5;
    const edge = (v: number): [number, number] => [mx + ux * uMid + vx * v, mz + uz * uMid + vz * v];
    const e0 = edge(v0), e1 = edge(v1);
    const far0 = Math.hypot(e0[0] - seenFrom[0], e0[1] - seenFrom[1]);
    const far1 = Math.hypot(e1[0] - seenFrom[0], e1[1] - seenFrom[1]);
    const hingeAt = far0 >= far1 ? e0 : e1;
    const toFree = far0 >= far1 ? 1 : -1; // along +v or -v from the hinge to the free edge
    const hinge = new THREE.Vector3(hingeAt[0], lidTopY, hingeAt[1]);
    const free = new THREE.Vector3(vx * toFree, 0, vz * toFree);
    const openQuaternion = new THREE.Quaternion().setFromAxisAngle(free.clone().cross(UP).normalize(), openRad);

    // The bed: the inner box's floor, in the lid's frame.
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity, floorY = Infinity;
    for (const t of insideTris) for (let k = 0; k < 3; k++) {
      const i = corner(t * 3 + k);
      const dx = placed[i * 3] - mx, dz = placed[i * 3 + 2] - mz;
      const along = dx * ux + dz * uz, across = dx * vx + dz * vz;
      a0 = Math.min(a0, along); a1 = Math.max(a1, along); b0 = Math.min(b0, across); b1 = Math.max(b1, across);
      floorY = Math.min(floorY, placed[i * 3 + 1]);
    }
    const aMid = (a0 + a1) * 0.5, bMid = (b0 + b1) * 0.5;
    const bed: CrateBed = {
      centre: new THREE.Vector3(mx + ux * aMid + vx * bMid, floorY, mz + uz * aMid + vz * bMid),
      along: new THREE.Vector3(ux, 0, uz),
      across: new THREE.Vector3(vx, 0, vz),
      halfAlongM: (a1 - a0) * 0.5,
      halfAcrossM: (b1 - b0) * 0.5,
    };

    const cornersOf = (tris: readonly number[]): number[] => {
      const list: number[] = [];
      for (const t of tris) for (let k = 0; k < 3; k++) list.push(corner(t * 3 + k));
      return list;
    };
    lids.push({
      lid: pickTriangles(source, cornersOf(lidTris), false),
      inside: pickTriangles(source, cornersOf(insideTris), true),
      hinge,
      openQuaternion,
      lidTriangles: lidTris.length,
      insideTriangles: insideTris.length,
      longM: u1 - u0,
      shortM: v1 - v0,
      lidTopY,
      bed,
    });
  }

  const kept: number[] = [];
  for (let t = 0; t < triCount; t++) {
    if (taken[t]) continue;
    kept.push(corner(t * 3), corner(t * 3 + 1), corner(t * 3 + 2));
  }
  const base = source.clone();
  base.setIndex(kept);
  return { base, lids };
}

/**
 * The straw of a made open crate, as cut from its model: its points where the mesh's node places them, the
 * model's own picture coordinates, and the level box the bed lies in.
 */
export interface MadeStraw {
  /** x, y, z of each point, where the node places it. */
  readonly points: Float32Array;
  /** The model's own picture coordinates of each point (u, v). */
  readonly uv: Float32Array;
  /** Three points to a face. */
  readonly faces: Uint32Array;
  readonly triangles: number;
  /** The bed's middle on the level, its two level directions (x, z) and half sizes. */
  readonly centre: readonly [number, number];
  readonly along: readonly [number, number];
  readonly across: readonly [number, number];
  readonly halfAlongM: number;
  readonly halfAcrossM: number;
  readonly lowY: number;
  readonly highY: number;
}

/** A made bed has at least this many faces: a plank of the crate is a box of 12, and no box is all upward faces. */
const MADE_STRAW_MIN_TRIANGLES = 24;
const MADE_STRAW_FACES_UP = 0.2;

/**
 * Finds the straw in a made open crate's mesh (`camp_open_crate.glb`): of the mesh's separate pieces (faces that
 * share a point's place), the one whose every face looks up, and of those the one with the most faces. Null when
 * the mesh has no such piece or no picture coordinates. `placement` is the mesh's own node placement.
 */
export function cutMadeStraw(source: THREE.BufferGeometry, placement: THREE.Matrix4): MadeStraw | null {
  const pos = source.getAttribute('position') as AnyAttribute | undefined;
  const uvs = source.getAttribute('uv') as AnyAttribute | undefined;
  if (!pos || !uvs) return null;
  const index = source.index;
  const cornerCount = index ? index.count : pos.count;
  const triCount = Math.floor(cornerCount / 3);
  const corner = (k: number): number => (index ? index.getX(k) : k);
  const placed = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  // Points at one place are one point of a piece, whatever their picture coordinates.
  const root = new Int32Array(pos.count);
  const find = (a: number): number => {
    while (root[a] !== a) { root[a] = root[root[a]]; a = root[a]; }
    return a;
  };
  const firstAt = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    root[i] = i;
    const key = `${pos.getX(i)},${pos.getY(i)},${pos.getZ(i)}`;
    const first = firstAt.get(key);
    if (first === undefined) firstAt.set(key, i);
    else root[i] = first;
    p.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(placement);
    placed[i * 3] = p.x; placed[i * 3 + 1] = p.y; placed[i * 3 + 2] = p.z;
  }
  for (let t = 0; t < triCount; t++) {
    const a = find(corner(t * 3));
    root[find(corner(t * 3 + 1))] = a;
    root[find(corner(t * 3 + 2))] = a;
  }
  // Each piece: its faces, and whether every one of them looks up.
  const pieces = new Map<number, { tris: number[]; up: boolean }>();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    const i0 = corner(t * 3), i1 = corner(t * 3 + 1), i2 = corner(t * 3 + 2);
    const r = find(i0);
    let piece = pieces.get(r);
    if (!piece) { piece = { tris: [], up: true }; pieces.set(r, piece); }
    piece.tris.push(t);
    e1.set(placed[i1 * 3] - placed[i0 * 3], placed[i1 * 3 + 1] - placed[i0 * 3 + 1], placed[i1 * 3 + 2] - placed[i0 * 3 + 2]);
    e2.set(placed[i2 * 3] - placed[i0 * 3], placed[i2 * 3 + 1] - placed[i0 * 3 + 1], placed[i2 * 3 + 2] - placed[i0 * 3 + 2]);
    n.crossVectors(e1, e2);
    const len = n.length();
    if (len > 1e-12 && n.y / len < MADE_STRAW_FACES_UP) piece.up = false;
  }
  let best: number[] | null = null;
  for (const piece of pieces.values()) {
    if (!piece.up || piece.tris.length < MADE_STRAW_MIN_TRIANGLES) continue;
    if (!best || piece.tris.length > best.length) best = piece.tris;
  }
  if (!best) return null;

  // The piece's own points, each once, and its faces.
  const newOf = new Map<number, number>();
  const points: number[] = [];
  const uv: number[] = [];
  const faces = new Uint32Array(best.length * 3);
  let lowY = Infinity, highY = -Infinity, mx = 0, mz = 0;
  best.forEach((t, f) => {
    for (let k = 0; k < 3; k++) {
      const i = corner(t * 3 + k);
      let j = newOf.get(i);
      if (j === undefined) {
        j = points.length / 3;
        newOf.set(i, j);
        points.push(placed[i * 3], placed[i * 3 + 1], placed[i * 3 + 2]);
        uv.push(uvs.getX(i), uvs.getY(i));
        lowY = Math.min(lowY, placed[i * 3 + 1]);
        highY = Math.max(highY, placed[i * 3 + 1]);
        mx += placed[i * 3]; mz += placed[i * 3 + 2];
      }
      faces[f * 3 + k] = j;
    }
  });
  const count = points.length / 3;
  mx /= count; mz /= count;
  // Its level box: of the directions its edges run in, the one whose box about the bed is smallest.
  let ux = 1, uz = 0, u0 = 0, u1 = 0, v0 = 0, v1 = 0, bestArea = Infinity;
  for (let f = 0; f < faces.length; f++) {
    const i = faces[f], j = faces[f - (f % 3) + ((f % 3) + 1) % 3];
    const ex = points[j * 3] - points[i * 3], ez = points[j * 3 + 2] - points[i * 3 + 2];
    const el = Math.hypot(ex, ez);
    if (el < 1e-4) continue;
    const cx = ex / el, cz = ez / el;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let q = 0; q < count; q++) {
      const dx = points[q * 3] - mx, dz = points[q * 3 + 2] - mz;
      const along = dx * cx + dz * cz, across = -dx * cz + dz * cx;
      a0 = Math.min(a0, along); a1 = Math.max(a1, along); b0 = Math.min(b0, across); b1 = Math.max(b1, across);
    }
    const area = (a1 - a0) * (b1 - b0);
    if (area >= bestArea - 1e-9) continue;
    bestArea = area;
    if (a1 - a0 >= b1 - b0) { ux = cx; uz = cz; u0 = a0; u1 = a1; v0 = b0; v1 = b1; }
    else { ux = -cz; uz = cx; u0 = b0; u1 = b1; v0 = -a1; v1 = -a0; }
  }
  const vx = -uz, vz = ux;
  const uMid = (u0 + u1) * 0.5, vMid = (v0 + v1) * 0.5;
  return {
    points: new Float32Array(points),
    uv: new Float32Array(uv),
    faces,
    triangles: best.length,
    centre: [mx + ux * uMid + vx * vMid, mz + uz * uMid + vz * vMid],
    along: [ux, uz],
    across: [vx, vz],
    halfAlongM: (u1 - u0) * 0.5,
    halfAcrossM: (v1 - v0) * 0.5,
    lowY,
    highY,
  };
}

const STRAW_LIFT_M = 0.035;
const STRAW_INSET_M = 0.004;

/**
 * The made straw laid in an open crate's bed: its long side along the bed's, drawn in to the bed's size on the
 * level (less a small inset), its heights drawn in by the smaller of the two, its lowest point `STRAW_LIFT_M`
 * above the bed's floor. The model's picture coordinates are kept; every face still looks up.
 */
export function layMadeStraw(straw: MadeStraw, bed: CrateBed): THREE.BufferGeometry {
  const sa = Math.max(0, bed.halfAlongM - STRAW_INSET_M) / straw.halfAlongM;
  const sb = Math.max(0, bed.halfAcrossM - STRAW_INSET_M) / straw.halfAcrossM;
  const sy = Math.min(1, sa, sb);
  const count = straw.points.length / 3;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const dx = straw.points[i * 3] - straw.centre[0], dz = straw.points[i * 3 + 2] - straw.centre[1];
    const a = (dx * straw.along[0] + dz * straw.along[1]) * sa;
    const b = (dx * straw.across[0] + dz * straw.across[1]) * sb;
    positions[i * 3] = bed.centre.x + bed.along.x * a + bed.across.x * b;
    positions[i * 3 + 1] = bed.centre.y + STRAW_LIFT_M + (straw.points[i * 3 + 1] - straw.lowY) * sy;
    positions[i * 3 + 2] = bed.centre.z + bed.along.z * a + bed.across.z * b;
  }
  // Where the bed's two directions turn the other way round from the model's, the faces are wound back to look up.
  const faces = straw.faces.slice();
  const turnOfModel = straw.along[1] * straw.across[0] - straw.along[0] * straw.across[1];
  const turnOfBed = bed.along.z * bed.across.x - bed.along.x * bed.across.z;
  if (turnOfModel * turnOfBed < 0) {
    for (let t = 0; t + 2 < faces.length; t += 3) { const k = faces[t + 1]; faces[t + 1] = faces[t + 2]; faces[t + 2] = k; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const uv = new THREE.BufferAttribute(straw.uv.slice(), 2);
  g.setAttribute('uv', uv);
  g.setAttribute('uv1', uv); // as the camp's loader gives every made mesh, for the film tier's shade map
  g.setIndex(new THREE.BufferAttribute(faces, 1));
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** What the camp unit holds of the crates' lids once the model has loaded. */
export interface MountedCrateLids {
  /** Lids, insides and straw beds, in region order (null where a region gave none; `straw` null without the made straw). */
  readonly parts: readonly ({ lid: THREE.Group; inside: THREE.Mesh; straw: THREE.Mesh | null } | null)[];
  /** Every mesh added. */
  readonly meshes: readonly THREE.Mesh[];
  /** Shows each region's crate shut or with its lid tipped back. */
  readonly set: (open: readonly boolean[]) => void;
  readonly dispose: () => void;
}

/**
 * Swaps the loaded crates' mesh for one without its lids and adds, beside it, each lid on its hinge, what shows
 * inside and the straw. The lids and insides use the mesh's own material. The straw is cut from `strawFrom`, the
 * made open crate's mesh, and drawn in that mesh's own material; with no such mesh (or none with straw in it)
 * no straw is added: nothing is drawn in its place.
 */
export function mountCrateLids(
  mesh: THREE.Mesh,
  regions: readonly CrateLidRegion[],
  ids: readonly string[],
  seenFrom: readonly [number, number],
  strawFrom: THREE.Mesh | null,
): MountedCrateLids {
  mesh.updateMatrix();
  const original = mesh.geometry;
  const cut = cutCrateLids(original, mesh.matrix, regions, seenFrom);
  if (!mesh.parent || cut.lids.every((c) => c === null)) {
    // Not the crates' model (or not in a scene yet): leave it as it is.
    cut.base.dispose();
    return { parts: regions.map(() => null), meshes: [], set: () => {}, dispose: () => {} };
  }
  const parent = mesh.parent;
  let madeStraw: MadeStraw | null = null;
  if (strawFrom) {
    strawFrom.updateWorldMatrix(true, false);
    madeStraw = cutMadeStraw(strawFrom.geometry, strawFrom.matrixWorld);
  }
  const made: THREE.BufferGeometry[] = [cut.base];
  const meshes: THREE.Mesh[] = [];
  const dress = (m: THREE.Mesh, name: string): THREE.Mesh => {
    m.name = name;
    m.castShadow = mesh.castShadow;
    m.receiveShadow = mesh.receiveShadow;
    m.userData = { ...mesh.userData };
    meshes.push(m);
    return m;
  };
  const parts = cut.lids.map((c, i) => {
    if (!c) return null;
    const lid = new THREE.Group();
    lid.name = `camp_closed_crate_lid_${ids[i]}`;
    lid.position.copy(c.hinge);
    const lidMesh = dress(new THREE.Mesh(c.lid, mesh.material), `camp_closed_crate_lid_${ids[i]}_mesh`);
    lidMesh.position.copy(mesh.position).sub(c.hinge);
    lidMesh.quaternion.copy(mesh.quaternion);
    lidMesh.scale.copy(mesh.scale);
    lid.add(lidMesh);
    const inside = dress(new THREE.Mesh(c.inside, mesh.material), `camp_closed_crate_inside_${ids[i]}`);
    inside.position.copy(mesh.position);
    inside.quaternion.copy(mesh.quaternion);
    inside.scale.copy(mesh.scale);
    inside.visible = false;
    parent.add(lid, inside);
    made.push(c.lid, c.inside);
    let straw: THREE.Mesh | null = null;
    if (madeStraw && strawFrom) {
      const strawGeometry = layMadeStraw(madeStraw, c.bed);
      straw = dress(new THREE.Mesh(strawGeometry, strawFrom.material), `camp_closed_crate_straw_${ids[i]}`);
      straw.castShadow = false;
      straw.visible = false;
      parent.add(straw);
      made.push(strawGeometry);
    }
    return { lid, inside, straw, open: c.openQuaternion };
  });
  mesh.geometry = cut.base;
  return {
    parts,
    meshes,
    set: (open) => {
      parts.forEach((part, i) => {
        if (!part) return;
        const isOpen = Boolean(open[i]);
        if (isOpen) part.lid.quaternion.copy(part.open);
        else part.lid.quaternion.identity();
        part.inside.visible = isOpen;
        if (part.straw) part.straw.visible = isOpen;
      });
    },
    dispose: () => {
      for (const part of parts) {
        if (!part) continue;
        part.lid.removeFromParent();
        part.inside.removeFromParent();
        part.straw?.removeFromParent();
      }
      mesh.geometry = original;
      for (const g of made) g.dispose();
    },
  };
}
