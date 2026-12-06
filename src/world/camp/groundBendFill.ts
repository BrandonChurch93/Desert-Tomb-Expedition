// Camp / canyon ground, round 3: the fill at the bend.
//
// The court slab (the front unit's, 0.3 m thick) ends at z 22. Rounds 1 and 2 kept the apron's sand 3 cm under the
// slabs' top at their rim and let it climb from there, so beside the slab's end there was a narrow trough and, at its
// back, the top 3 cm of the slab's end face: a dark line seen walking in on the bent leg.
//
// This is a small level sheet of the same sand that fills that trough: it starts on the end face's own line, a fifth of a
// millimetre under the slab's top, and runs out under the apron, which is higher than it within a hand or two. What
// shows is the part the apron does not cover, so its outline is the apron's own uneven line, not a straight one.
//
// It lies wholly outside both slabs: nothing of it is over a walked surface (round 2's edge-lap trial was, and
// failed the tests that guard that). New geometry only; it wears the apron's material. No cliff point, collider, fog,
// light, camera, walker or camp asset is changed. Switch it off and round 2's ground is what is drawn.

import * as THREE from 'three';
import { campGroundTone, groundNoise, straightStripUv } from './groundSurface';

/** Off: the ground is round 2's, trough and dark line included. */
export const CAMP_GROUND_BEND_FILL = true;

export const CAMP_GROUND_BEND_FILL_MESH = 'camp_sand_terrain_bend_fill';

const FLOOR_Y = -1.2;
const BEND_Z = 22.0;
const TURN = (35 * Math.PI) / 180;
const SIN = Math.sin(TURN);
const COS = Math.cos(TURN);
const STRAIGHT_HALF = 3.5;
const BENT_HALF = 1.25;

/** Under the slabs' top by this much, everywhere: never level with a walked surface, never over one. */
export const BEND_FILL_UNDER = 0.0002;
/** Clear of the bent slab's side by this much. */
export const BEND_FILL_CLEAR = 0.0002;
/** Past the slab's corner by this much, going down. */
const PAST_CORNER = 0.25;
/** Down by this much at its outer edges, which is under the apron everywhere (the apron's lowest is 3 cm under). */
const SINK = 0.035;
const COLS = 20;
const ROW_STEP = 0.0625;

/** How far out from the end face the sheet reaches at a place along it: 0.45 to 0.75 m, uneven. */
export const bendFillReach = (x: number): number => 0.6 + 0.15 * groundNoise(x * 1.3 + 5, 2.7);

/** The x at which the bent slab's side stands, `dz` metres out from the end face; `right` is the +x side. */
export const bentSideX = (dz: number, right: boolean): number => ((right ? BENT_HALF : -BENT_HALF) + dz * SIN) / COS;

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Height of the sheet: level just under the slab's top, going down at its far edge and past the slab's corners. */
export function bendFillHeight(x: number, z: number): number {
  const dz = z - BEND_Z;
  const reach = bendFillReach(x);
  const far = smooth(0.6 * reach, reach, dz);
  const corner = smooth(STRAIGHT_HALF, STRAIGHT_HALF + PAST_CORNER, Math.abs(x));
  return FLOOR_Y - BEND_FILL_UNDER - SINK * Math.max(far, corner);
}

/** The sheet: two pieces, one each side of the bent slab, each from that slab's side out past the court slab's corner. */
export function buildCampBendFill(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const index: number[] = [];
  const rows = Math.round(0.75 / ROW_STEP) + 1;
  for (const right of [false, true]) {
    const base = positions.length / 3;
    for (let j = 0; j < rows; j++) {
      const dz = j * ROW_STEP;
      const z = BEND_Z + dz;
      const inner = bentSideX(dz, right) + (right ? 1 : -1) * (BEND_FILL_CLEAR / COS);
      const outer = (right ? 1 : -1) * (STRAIGHT_HALF + PAST_CORNER);
      for (let i = 0; i <= COLS; i++) {
        const x = inner + ((outer - inner) * i) / COLS;
        positions.push(x, bendFillHeight(x, z), z);
        const [u, v] = straightStripUv(x, z);
        uvs.push(u, v);
        const tone = campGroundTone(x, z);
        colors.push(tone[0], tone[1], tone[2]);
      }
    }
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < COLS; i++) {
        const a = base + j * (COLS + 1) + i;
        const b = a + 1;
        const c = a + COLS + 1;
        const d = c + 1;
        // facing up on both sides: the right piece runs toward +x, the left toward -x
        if (right) index.push(a, c, b, b, c, d);
        else index.push(a, b, c, b, d, c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** The sheet as a mesh in the apron's own material (shared, not copied; the apron's to dispose). */
export function buildCampBendFillMesh(material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(buildCampBendFill(), material);
  mesh.name = CAMP_GROUND_BEND_FILL_MESH;
  mesh.userData = { partId: 'camp.dunes-and-sand-ground' };
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}
