// Opens the closed crates of the loaded model (`camp_closed_crates.glb`). The model is one mesh of plank pieces;
// each crate has three top slats, a rim of rails round them and a plain inner box that fills the gaps between
// the planks. Here the three slats (with the inner box's top, which shows between them) are taken out as a lid
// that tips back on its far long edge, the inner box is shown from the inside without its top, and a bed of straw
// is laid in it. Nothing is modelled anew but the straw.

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

/** A whole number turned into a number from 0 to 1, the same every time (no chance, no clock). */
function scatter(n: number): number {
  let h = (n | 0) * 374761393 + 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const STRAW_DEPTH_M = 0.06;
const STRAW_BUMP_M = 0.018;
const STRAW_INSET_M = 0.004;
const STRAW_ALONG_CELLS = 12;
const STRAW_ACROSS_CELLS = 8;

/** The straw lying in an open crate: a low uneven bed over the floor, in the lid's frame. */
export function buildStrawBed(bed: CrateBed, seed: number): THREE.BufferGeometry {
  const nx = STRAW_ALONG_CELLS, nz = STRAW_ACROSS_CELLS;
  const ha = bed.halfAlongM - STRAW_INSET_M, hb = bed.halfAcrossM - STRAW_INSET_M;
  const at = (ix: number, iz: number): THREE.Vector3 => {
    const a = -ha + (2 * ha * ix) / nx, b = -hb + (2 * hb * iz) / nz;
    const rim = ix === 0 || iz === 0 || ix === nx || iz === nz;
    const lift = STRAW_DEPTH_M + (rim ? 0.5 : scatter(seed * 7919 + ix * 131 + iz * 17) * 2 - 1) * STRAW_BUMP_M;
    return new THREE.Vector3(
      bed.centre.x + bed.along.x * a + bed.across.x * b,
      bed.centre.y + lift,
      bed.centre.z + bed.along.z * a + bed.across.z * b,
    );
  };
  const positions: number[] = [];
  const colours: number[] = [];
  const pale = new THREE.Color(0xc9ad6a), deep = new THREE.Color(0x8f7438), mix = new THREE.Color();
  const put = (v: THREE.Vector3, shade: number): void => {
    positions.push(v.x, v.y, v.z);
    mix.copy(deep).lerp(pale, shade);
    colours.push(mix.r, mix.g, mix.b);
  };
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const p00 = at(ix, iz), p10 = at(ix + 1, iz), p01 = at(ix, iz + 1), p11 = at(ix + 1, iz + 1);
      const shade = scatter(seed * 104729 + ix * 31 + iz * 577);
      // Wound so the faces look up whichever way the frame's two directions turn.
      const up = new THREE.Vector3().subVectors(p01, p00).cross(new THREE.Vector3().subVectors(p10, p00)).y >= 0;
      const tri = up ? [p00, p01, p10, p10, p01, p11] : [p00, p10, p01, p10, p11, p01];
      for (const v of tri) put(v, shade);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colours), 3));
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** What the camp unit holds of the crates' lids once the model has loaded. */
export interface MountedCrateLids {
  /** Lids, insides and straw beds, in region order (null where a region gave none). */
  readonly parts: readonly ({ lid: THREE.Group; inside: THREE.Mesh; straw: THREE.Mesh } | null)[];
  /** Every mesh added. */
  readonly meshes: readonly THREE.Mesh[];
  /** Shows each region's crate shut or with its lid tipped back. */
  readonly set: (open: readonly boolean[]) => void;
  readonly dispose: () => void;
}

/**
 * Swaps the loaded crates' mesh for one without its lids and adds, beside it, each lid on its hinge, what shows
 * inside and the straw. The lids and insides use the mesh's own material; the straw uses `strawMaterial`.
 */
export function mountCrateLids(
  mesh: THREE.Mesh,
  regions: readonly CrateLidRegion[],
  ids: readonly string[],
  seenFrom: readonly [number, number],
  strawMaterial: THREE.Material,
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
    const strawGeometry = buildStrawBed(c.bed, i + 1);
    const straw = dress(new THREE.Mesh(strawGeometry, strawMaterial), `camp_closed_crate_straw_${ids[i]}`);
    straw.castShadow = false;
    inside.visible = false;
    straw.visible = false;
    parent.add(lid, inside, straw);
    made.push(c.lid, c.inside, strawGeometry);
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
        part.straw.visible = isOpen;
      });
    },
    dispose: () => {
      for (const part of parts) {
        if (!part) continue;
        part.lid.removeFromParent();
        part.inside.removeFromParent();
        part.straw.removeFromParent();
      }
      mesh.geometry = original;
      for (const g of made) g.dispose();
    },
  };
}
