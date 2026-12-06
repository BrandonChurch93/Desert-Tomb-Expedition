import * as THREE from 'three';
import { ESCAPE_INTERIOR_SAND_ZONES, ESCAPE_SAND_CONES, ESCAPE_SAND_FLOOD_RANGE } from './spec';

const gallery = ESCAPE_INTERIOR_SAND_ZONES.find(zone => zone.areaId === '7')!;
const inGallery = (z: number) => z >= gallery.minZ && z <= gallery.maxZ;
const floorPins = ESCAPE_SAND_CONES.map(({ centre, size }) =>
  new THREE.Vector3(centre[0], centre[1] - size[1] / 2, centre[2]));
const bound = new WeakMap<THREE.Mesh, THREE.BufferGeometry>();

/**
 * One draw for several disconnected mounds. Their vertices are in room coordinates:
 * scaling the whole mesh would carry the sand down the hall, away from its own vent.
 * The two end poses pivot each mound at its base. The interior piles accumulate sand
 * as the surrounding sheet rises; their rims stay at floor level, never suspended.
 */
export function setEscapeSandGrowth(mesh: THREE.Mesh, progress: number): void {
  const g = mesh.geometry;
  if (bound.get(mesh) !== g) {
    const pos = g.getAttribute('position'), normal = g.getAttribute('normal');
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    const exteriorBox = new THREE.Box3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (!inGallery(v.z)) exteriorBox.expandByPoint(v);
    }
    // The shipped mesh also contains the separate doorway drift on its own ground.
    const exteriorPin = exteriorBox.getCenter(new THREE.Vector3());
    if (!exteriorBox.isEmpty()) exteriorPin.y = exteriorBox.min.y;
    const pins = [...floorPins, exteriorPin], pinIds = new Uint8Array(pos.count);
    const heights = new Float32Array(pins.length);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      let id = floorPins.length;
      if (inGallery(v.z)) {
        let closest = Infinity;
        for (let j = 0; j < floorPins.length; j++) {
          const d = (v.x - pins[j].x) ** 2 + (v.z - pins[j].z) ** 2;
          if (d < closest) { closest = d; id = j; }
        }
      }
      pinIds[i] = id;
      heights[id] = Math.max(heights[id], v.y - pins[id].y);
    }
    const positions: THREE.Float32BufferAttribute[] = [], normals: THREE.Float32BufferAttribute[] = [];
    for (const grown of [false, true]) {
      const radial = grown ? 1.10 : 0.55;
      const end = new Float32Array(pos.count * 3);
      const endNormals = normal && new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const id = pinIds[i], pin = pins[id];
        const fill = id < floorPins.length && heights[id] > 0
          ? ESCAPE_SAND_FLOOD_RANGE.maxOffsetY / heights[id] : 0;
        const vertical = grown ? 1.30 + fill : 0.25;
        end[3 * i]     = pin.x + (v.x - pin.x) * radial;
        end[3 * i + 1] = pin.y + (v.y - pin.y) * vertical;
        end[3 * i + 2] = pin.z + (v.z - pin.z) * radial;
        if (normal && endNormals) {
          n.fromBufferAttribute(normal, i);
          n.set(n.x / radial, n.y / vertical, n.z / radial).normalize().toArray(endNormals, 3 * i);
        }
      }
      positions.push(new THREE.Float32BufferAttribute(end, 3));
      if (endNormals) normals.push(new THREE.Float32BufferAttribute(endNormals, 3));
    }
    g.morphTargetsRelative = false;
    g.morphAttributes.position = positions;
    if (normals.length) g.morphAttributes.normal = normals;
    g.computeBoundingBox(); g.computeBoundingSphere();
    mesh.updateMorphTargets();
    bound.set(mesh, g);
  }
  const weights = mesh.morphTargetInfluences!;
  weights[0] = 1 - progress;
  weights[1] = progress;
  mesh.userData.escapeSandGrowth = progress;
}
