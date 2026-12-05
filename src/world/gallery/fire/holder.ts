/**
 * The gallery's own wall-torch holder, made by code (round 29A, ruled by the lead): a wide shallow bowl with a thin
 * rim on a pole that leans out from the column, a horizontal bracket arm, and a round plate on the shaft, as LOOK
 * shows. The shared prop `torch.glb` is not changed and the other rooms keep theirs: the gallery's loader swaps the
 * geometry of its one instanced draw for this one, so the draws stay as they were (one) and the triangles fall.
 *
 * Local frame of a placing (architecture/placement.json, part `torch`): +x points at the aisle, the column's axis
 * stands at x = -0.55 and its shaft's face (radius 0.45) at x = -0.10; the fire burns at (0, +0.5, 0); the piece is
 * 0.9 m high (y -0.45 .. +0.45), as the layout's box.
 */
import * as THREE from 'three';

export const GALLERY_HOLDER = {
  /** bowl: outer wall, flat rim, inner wall; [radius, y] from the pole's head to the rim and back down inside */
  bowlOuter: [
    [0.07, 0.3],
    [0.095, 0.322],
    [0.14, 0.366],
    [0.164, 0.42],
    [0.176, 0.44],
    [0.176, 0.455],
  ],
  bowlRim: [
    [0.176, 0.455],
    [0.162, 0.455],
  ],
  bowlInner: [
    [0.162, 0.455],
    [0.15, 0.425],
    [0.105, 0.375],
    [0.0, 0.36],
  ],
  bowlSides: 20,
  /** pole: from under the bowl, a little to the aisle, down to the shaft's face; thinner downward */
  poleTop: [0.03, 0.31, 0],
  poleBottom: [-0.095, -0.45, 0],
  // round 30A (the lead: the pole as stout as LOOK's): LOOK's pole is near half its bowl's width under the bowl
  poleTopRadius: 0.072,
  poleBottomRadius: 0.02,
  poleSides: 10,
  /** bracket arm: level, from the plate on the shaft to the pole */
  armY: 0.04,
  armRadius: 0.02,
  armSides: 6,
  /**
   * Round plate on the shaft's face, turned about the column's axis from the face that looks at the aisle towards
   * the hall's entrance (the piece's +z; a placing on the right-hand row is mirrored so it is the entrance there
   * too), so the plate and the arm's length are seen by one who walks in, as LOOK shows them.
   */
  columnAxisX: -0.55,
  columnRadius: 0.45,
  plateTurnDeg: 36,
  plateThickness: 0.042,
  plateSunk: 0.012,
  plateRadius: 0.085,
  plateSides: 12,
  /** round 30A: the boss at the plate's middle, out of which the arm runs */
  bossRadius: 0.038,
  bossHeight: 0.03,
  bossSides: 8,
} as const;

interface Build {
  positions: number[];
  indices: number[];
}

/** One smooth strip of rings about `axis`: a ring of `sides` points about each centre; radius 0 is one point. */
function strip(
  out: Build,
  centres: readonly THREE.Vector3[],
  radii: readonly number[],
  sides: number,
  axis: THREE.Vector3,
): void {
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  const ref = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  u.crossVectors(ref, axis).normalize();
  v.crossVectors(axis, u).normalize();
  const base = out.positions.length / 3;
  const ringStart: number[] = [];
  const ringCount: number[] = [];
  let at = base;
  centres.forEach((c, i) => {
    const r = radii[i]!;
    ringStart.push(at);
    if (r <= 1e-6) {
      out.positions.push(c.x, c.y, c.z);
      ringCount.push(1);
      at += 1;
      return;
    }
    for (let s = 0; s < sides; s += 1) {
      const t = (s / sides) * Math.PI * 2;
      const cs = Math.cos(t) * r;
      const sn = Math.sin(t) * r;
      out.positions.push(c.x + u.x * cs + v.x * sn, c.y + u.y * cs + v.y * sn, c.z + u.z * cs + v.z * sn);
    }
    ringCount.push(sides);
    at += sides;
  });
  for (let i = 0; i + 1 < centres.length; i += 1) {
    const a0 = ringStart[i]!;
    const b0 = ringStart[i + 1]!;
    const an = ringCount[i]!;
    const bn = ringCount[i + 1]!;
    for (let s = 0; s < sides; s += 1) {
      const s1 = (s + 1) % sides;
      if (an === 1 && bn === 1) continue;
      // wound so that a wall whose rings run along +axis looks outward, and a fan closing a ring looks along +axis
      if (bn === 1) out.indices.push(a0 + s, a0 + s1, b0);
      else if (an === 1) out.indices.push(a0, b0 + s1, b0 + s);
      else out.indices.push(a0 + s, a0 + s1, b0 + s, a0 + s1, b0 + s1, b0 + s);
    }
  }
}

/**
 * The holder's geometry. `source` is the shared prop's geometry: every other attribute it carries (its two sets of
 * UVs: the maps and the baked light's chart) is taken, vertex by vertex, from the prop's nearest vertex, so the new
 * piece draws with the same maps, the same material and the same baked light's chart as the old one.
 */
export function buildGalleryHolderGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const H = GALLERY_HOLDER;
  const out: Build = { positions: [], indices: [] };
  const up = new THREE.Vector3(0, 1, 0);
  const lathe = (profile: readonly (readonly [number, number])[]): void => {
    strip(
      out,
      profile.map(([, y]) => new THREE.Vector3(0, y, 0)),
      profile.map(([r]) => r),
      H.bowlSides,
      up,
    );
  };
  lathe(H.bowlOuter);
  lathe(H.bowlRim);
  lathe(H.bowlInner);

  const top = new THREE.Vector3(...H.poleTop);
  const bottom = new THREE.Vector3(...H.poleBottom);
  const poleAxis = top.clone().sub(bottom).normalize();
  // pole with its closed foot
  strip(out, [bottom, bottom, top], [0, H.poleBottomRadius, H.poleTopRadius], H.poleSides, poleAxis);

  const armT = (H.armY - bottom.y) / (top.y - bottom.y);
  const armEnd = bottom.clone().lerp(top, armT);
  const turn = (H.plateTurnDeg * Math.PI) / 180;
  const plateAxis = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
  const onShaft = new THREE.Vector3(H.columnAxisX, H.armY, 0).addScaledVector(plateAxis, H.columnRadius);
  const plateBack = onShaft.clone().addScaledVector(plateAxis, -H.plateSunk);
  const plateFront = plateBack.clone().addScaledVector(plateAxis, H.plateThickness);
  strip(out, [plateBack, plateFront], [H.plateRadius, H.plateRadius], H.plateSides, plateAxis);
  strip(out, [plateFront, plateFront], [H.plateRadius, 0], H.plateSides, plateAxis);

  // the boss: a low drum with a domed head at the plate's middle
  const bossFront = plateFront.clone().addScaledVector(plateAxis, H.bossHeight);
  const bossHead = bossFront.clone().addScaledVector(plateAxis, H.bossHeight * 0.3);
  strip(out, [plateFront, bossFront, bossHead], [H.bossRadius, H.bossRadius * 0.86, 0], H.bossSides, plateAxis);

  const armAxis = armEnd.clone().sub(bossFront).normalize();
  strip(out, [bossFront, armEnd], [H.armRadius, H.armRadius], H.armSides, armAxis);

  const geometry = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(out.positions, 3);
  geometry.setAttribute('position', position);
  geometry.setIndex(out.indices);
  geometry.computeVertexNormals();

  const count = position.count;
  const src = source.getAttribute('position') as THREE.BufferAttribute;
  const nearest = new Uint32Array(count);
  for (let i = 0; i < count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    let best = 0;
    let bestD = Infinity;
    for (let k = 0; k < src.count; k += 1) {
      const dx = src.getX(k) - x;
      const dy = src.getY(k) - y;
      const dz = src.getZ(k) - z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    nearest[i] = best;
  }
  for (const name of Object.keys(source.attributes)) {
    if (name === 'position' || name === 'normal') continue;
    const from = source.getAttribute(name) as THREE.BufferAttribute;
    if ((from as unknown as { isInstancedBufferAttribute?: boolean }).isInstancedBufferAttribute) continue;
    const data = new Float32Array(count * from.itemSize);
    for (let i = 0; i < count; i += 1) {
      for (let c = 0; c < from.itemSize; c += 1) data[i * from.itemSize + c] = from.getComponent(nearest[i]!, c);
    }
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, from.itemSize));
  }
  geometry.name = 'gallery_torch_holder_by_code';
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Triangles of a geometry made here. */
export function galleryHolderTriangles(geometry: THREE.BufferGeometry): number {
  return (geometry.getIndex()?.count ?? 0) / 3;
}

export interface GalleryHolderPlacing {
  /** the placing's place and turn in the hall */
  readonly matrix: THREE.Matrix4;
  /** true on the right-hand row: the piece is mirrored front to back, so its plate looks at the entrance there too */
  readonly mirror: boolean;
  readonly lightmapRect: readonly number[];
  readonly uvOffset: readonly number[];
}

/**
 * Every holder of the hall in one geometry, in the hall's own space: one draw, as the instanced prop was. A
 * mirrored placing has its triangles wound the other way, so every face still looks outward. The baked light's
 * rectangle and the maps' offset of each placing ride on its vertices under the names the hall's shader reads
 * (`aLmRect`, `aUvOff`).
 */
export function buildGalleryHolders(
  source: THREE.BufferGeometry,
  placings: readonly GalleryHolderPlacing[],
): THREE.BufferGeometry {
  const one = buildGalleryHolderGeometry(source);
  const index = one.getIndex()!;
  const n = one.getAttribute('position').count;
  const names = Object.keys(one.attributes);
  const merged = new THREE.BufferGeometry();
  const indices: number[] = [];
  const data = new Map<string, Float32Array>();
  for (const name of names) data.set(name, new Float32Array(n * placings.length * one.getAttribute(name).itemSize));
  const rects = new Float32Array(n * placings.length * 4);
  const offs = new Float32Array(n * placings.length * 2);
  const p = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  placings.forEach((placing, at) => {
    const sign = placing.mirror ? -1 : 1;
    normalMatrix.getNormalMatrix(placing.matrix);
    for (const name of names) {
      const from = one.getAttribute(name) as THREE.BufferAttribute;
      const to = data.get(name)!;
      for (let i = 0; i < n; i += 1) {
        if (name === 'position' || name === 'normal') {
          p.set(from.getX(i), from.getY(i), from.getZ(i) * sign);
          if (name === 'position') p.applyMatrix4(placing.matrix);
          else p.applyMatrix3(normalMatrix).normalize();
          to.set([p.x, p.y, p.z], (at * n + i) * 3);
        } else {
          for (let c = 0; c < from.itemSize; c += 1) to[(at * n + i) * from.itemSize + c] = from.getComponent(i, c);
        }
      }
    }
    for (let i = 0; i < n; i += 1) {
      rects.set(placing.lightmapRect, (at * n + i) * 4);
      offs.set(placing.uvOffset, (at * n + i) * 2);
    }
    for (let k = 0; k < index.count; k += 3) {
      const a = index.getX(k) + at * n;
      const b = index.getX(k + 1) + at * n;
      const c = index.getX(k + 2) + at * n;
      if (placing.mirror) indices.push(a, c, b);
      else indices.push(a, b, c);
    }
  });
  for (const name of names) {
    merged.setAttribute(name, new THREE.Float32BufferAttribute(data.get(name)!, one.getAttribute(name).itemSize));
  }
  merged.setAttribute('aLmRect', new THREE.Float32BufferAttribute(rects, 4));
  merged.setAttribute('aUvOff', new THREE.Float32BufferAttribute(offs, 2));
  merged.setIndex(indices);
  merged.name = 'gallery_torch_holders_by_code';
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  one.dispose();
  return merged;
}
