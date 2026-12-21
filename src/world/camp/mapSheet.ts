// Parts the flat map sheet from the mesh it is merged into (the sheet and the two rolled maps are one mesh,
// both in `camp_hero.glb` and in the mesh staged in code), so the sheet alone can leave the table.

import * as THREE from 'three';

export interface SplitMapSheet {
  /** The flat sheet alone, its points moved so its centre is the origin. */
  readonly sheet: THREE.BufferGeometry;
  /** Everything else of the mesh, where it was. */
  readonly rest: THREE.BufferGeometry;
  /** The sheet's centre before it was moved. */
  readonly centre: THREE.Vector3;
  readonly sheetTriangles: number;
  readonly restTriangles: number;
}

/**
 * Finds the joined pieces of a mesh by points that share a place, and takes out the flattest wide one:
 * the piece under 0.03 m thick with the largest footprint. Null when the mesh has no such piece or nothing else.
 */
export function splitFlatSheet(source: THREE.BufferGeometry): SplitMapSheet | null {
  const flat = source.index ? source.toNonIndexed() : source.clone();
  const pos = flat.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!pos || pos.count < 3) { flat.dispose(); return null; }
  const triCount = Math.floor(pos.count / 3);

  // Weld by place, then join the corners of each triangle.
  const idOf = new Map<string, number>();
  const pointId = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    let id = idOf.get(key);
    if (id === undefined) { id = idOf.size; idOf.set(key, id); }
    pointId[i] = id;
  }
  const parent = new Int32Array(idOf.size);
  for (let i = 0; i < parent.length; i++) parent[i] = i;
  const find = (a: number): number => {
    let r = a;
    while (parent[r] !== r) r = parent[r];
    while (parent[a] !== r) { const next = parent[a]; parent[a] = r; a = next; }
    return r;
  };
  for (let t = 0; t < triCount; t++) {
    const a = find(pointId[t * 3]), b = find(pointId[t * 3 + 1]), c = find(pointId[t * 3 + 2]);
    parent[b] = a;
    parent[find(c)] = a;
  }

  interface Piece { min: THREE.Vector3; max: THREE.Vector3; triangles: number }
  const pieces = new Map<number, Piece>();
  const v = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    const root = find(pointId[t * 3]);
    let piece = pieces.get(root);
    if (!piece) {
      piece = { min: new THREE.Vector3(Infinity, Infinity, Infinity), max: new THREE.Vector3(-Infinity, -Infinity, -Infinity), triangles: 0 };
      pieces.set(root, piece);
    }
    piece.triangles++;
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(pos, t * 3 + k);
      piece.min.min(v);
      piece.max.max(v);
    }
  }
  let sheetRoot = -1;
  let bestArea = 0;
  for (const [root, p] of pieces) {
    if (p.max.y - p.min.y >= 0.03) continue;
    const area = (p.max.x - p.min.x) * (p.max.z - p.min.z);
    if (area > bestArea) { bestArea = area; sheetRoot = root; }
  }
  const sheetPiece = pieces.get(sheetRoot);
  if (!sheetPiece || pieces.size < 2) { flat.dispose(); return null; }

  const centre = sheetPiece.min.clone().add(sheetPiece.max).multiplyScalar(0.5);
  const sheetTris: number[] = [];
  const restTris: number[] = [];
  for (let t = 0; t < triCount; t++) (find(pointId[t * 3]) === sheetRoot ? sheetTris : restTris).push(t);

  const take = (tris: readonly number[], shift: THREE.Vector3 | null): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    for (const name of Object.keys(flat.attributes)) {
      const src = flat.getAttribute(name) as THREE.BufferAttribute;
      const size = src.itemSize;
      const Ctor = src.array.constructor as new (n: number) => THREE.TypedArray;
      const out = new Ctor(tris.length * 3 * size);
      let o = 0;
      for (const t of tris) {
        for (let k = 0; k < 3; k++) {
          const i = t * 3 + k;
          for (let c = 0; c < size; c++) out[o++] = src.array[i * size + c];
        }
      }
      if (name === 'position' && shift) {
        for (let i = 0; i < out.length; i += 3) {
          out[i] -= shift.x;
          out[i + 1] -= shift.y;
          out[i + 2] -= shift.z;
        }
      }
      g.setAttribute(name, new THREE.BufferAttribute(out, size, src.normalized));
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  };

  const result: SplitMapSheet = {
    sheet: take(sheetTris, centre),
    rest: take(restTris, null),
    centre,
    sheetTriangles: sheetTris.length,
    restTriangles: restTris.length,
  };
  flat.dispose();
  return result;
}
