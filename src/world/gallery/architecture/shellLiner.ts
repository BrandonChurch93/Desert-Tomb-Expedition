// The Gallery hall's liner: a plain dark box standing just outside the hall's own stone.
//
// The hall's stone is built of separate sheets (floor, side walls, beams, ceiling, the two end walls). Where two
// sheets meet, a single pixel can fall between them, and through such a pin-hole the picture showed whatever lay
// behind: another room's stone, or the bare background as a pale dot. The liner stands 10 cm behind every sheet
// (and inside the thickness of the south end wall), faces inward, and is dark, so a pin-hole shows dark and nothing
// else. It is never seen otherwise: from inside it is behind the hall's stone, and from outside its faces are
// turned away. Its south plate leaves the Key Room doorway open, a little larger than the opening itself, with the
// hole's edge inside the wall's body; the hall's north end (the burial doorway) is left open.
//
// Its faces cross one another (each runs on past the next) rather than meet edge to edge, so the liner itself has
// no seam a pixel could fall through. Both end plates sit inside the thickness of their end walls and leave their
// doorways open (Key Room doorway at the south end, Burial Chamber doorway at the north end).
import * as THREE from 'three';
import { GALLERY_BOUNDS } from '../spec';

/** How far behind the hall's own sheets the liner stands. */
export const SHELL_LINER_GAP_M = 0.1;
/** The liner's south plate: inside the south end wall (face at z -70.32, painted wall at -70.25, back at -70.02). */
export const SHELL_LINER_SOUTH_PLATE_Z = -70.12;
/** The lintel and sill strips of the south plate stand 1 cm in front of its two sides, so that no two faces share a plane. */
export const SHELL_LINER_STRIP_Z = -70.11;
/** The Key Room doorway's hole in the south plate: the opening (1.0 m wide, 2.005 m tall from the floor) and 5 mm to 1 cm more. */
export const SHELL_LINER_DOORWAY = {
  minX: -0.505,
  maxX: 0.505,
  minY: GALLERY_BOUNDS.floorLevel - 0.01,
  maxY: GALLERY_BOUNDS.floorLevel + 2.015,
} as const;
/** The liner's north plate: inside the north end wall's thickness (gallery face at z -104.5, burial face at -105.0). */
export const SHELL_LINER_NORTH_PLATE_Z = -104.7;
/** The lintel and sill strips of the north plate stand 1 cm in front of its two sides, so that no two faces share a plane. */
export const SHELL_LINER_NORTH_STRIP_Z = -104.69;
/** The Burial Chamber doorway's hole in the north plate: the opening (2.2 m wide, 2.6 m tall from the floor) and ~1 cm more. */
export const SHELL_LINER_NORTH_DOORWAY = {
  minX: -1.11,
  maxX: 1.11,
  minY: GALLERY_BOUNDS.floorLevel - 0.015,
  maxY: GALLERY_BOUNDS.floorLevel + 2.615,
} as const;
/** Sub-floor backing plate under the north Burial threshold seam (z = -105.0, y = -3.50) so no sky sliver shows between Gallery and Burial floors. */
export const SHELL_LINER_NORTH_SILL_Y = GALLERY_BOUNDS.floorLevel - 0.008;
export const SHELL_LINER_NORTH_SILL_MIN_Z = -105.08;
export const SHELL_LINER_NORTH_SILL_MAX_Z = -104.45;
/** How far each face runs on past the faces it crosses. */
const OVERRUN_M = 0.1;
/**
 * The strips run on this far to either side of the hole. They stand 1 cm in front of the plate's sides, and a line
 * of sight from the hall's far corner meets the plate at a slope of up to 15 to 1: half a metre covers 50 to 1.
 */
const STRIP_OVERRUN_M = 0.5;
/** The side faces, floor and lid run on this far past the north plate, still inside the north end wall (back at -105.0). */
const NORTH_OVERRUN_M = 0.07;
/** The side faces, floor and lid run on this far past the south plate, still inside the south end wall. */
const SOUTH_OVERRUN_M = 0.07;

export type LinerQuad = readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];

/** A point well inside the hall: every face of the liner looks toward it. */
export function shellLinerInside(): THREE.Vector3 {
  const { min, max } = GALLERY_BOUNDS;
  return new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
}

/** The liner's faces as four corners each, in world metres, wound so that each face looks into the hall. */
export function shellLinerQuads(): LinerQuad[] {
  const { min, max } = GALLERY_BOUNDS;
  const west = min[0] - SHELL_LINER_GAP_M;
  const east = max[0] + SHELL_LINER_GAP_M;
  const floor = GALLERY_BOUNDS.floorLevel - SHELL_LINER_GAP_M;
  const lid = max[1] + SHELL_LINER_GAP_M;
  const north = SHELL_LINER_NORTH_PLATE_Z - NORTH_OVERRUN_M;
  const south = SHELL_LINER_SOUTH_PLATE_Z + SOUTH_OVERRUN_M;
  const low = floor - OVERRUN_M;
  const high = lid + OVERRUN_M;
  const door = SHELL_LINER_DOORWAY;
  const northDoor = SHELL_LINER_NORTH_DOORWAY;
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const acrossX = (x: number): LinerQuad => [v(x, low, north), v(x, low, south), v(x, high, south), v(x, high, north)];
  const acrossY = (y: number): LinerQuad => [
    v(west - OVERRUN_M, y, north),
    v(east + OVERRUN_M, y, north),
    v(east + OVERRUN_M, y, south),
    v(west - OVERRUN_M, y, south),
  ];
  const acrossZ = (z: number, x0: number, x1: number, y0: number, y1: number): LinerQuad => [v(x0, y0, z), v(x1, y0, z), v(x1, y1, z), v(x0, y1, z)];
  const quads: LinerQuad[] = [
    acrossX(west),
    acrossX(east),
    acrossY(floor),
    acrossY(lid),
    // the south plate: its two sides, then the strips over and under the Key Room doorway
    acrossZ(SHELL_LINER_SOUTH_PLATE_Z, west - OVERRUN_M, door.minX, low, high),
    acrossZ(SHELL_LINER_SOUTH_PLATE_Z, door.maxX, east + OVERRUN_M, low, high),
    acrossZ(SHELL_LINER_STRIP_Z, door.minX - STRIP_OVERRUN_M, door.maxX + STRIP_OVERRUN_M, door.maxY, high),
    acrossZ(SHELL_LINER_STRIP_Z, door.minX - STRIP_OVERRUN_M, door.maxX + STRIP_OVERRUN_M, low, door.minY),
    // the north plate: its two sides, then the strips over and under the Burial Chamber doorway
    acrossZ(SHELL_LINER_NORTH_PLATE_Z, west - OVERRUN_M, northDoor.minX, low, high),
    acrossZ(SHELL_LINER_NORTH_PLATE_Z, northDoor.maxX, east + OVERRUN_M, low, high),
    acrossZ(SHELL_LINER_NORTH_STRIP_Z, northDoor.minX - STRIP_OVERRUN_M, northDoor.maxX + STRIP_OVERRUN_M, northDoor.maxY, high),
    acrossZ(SHELL_LINER_NORTH_STRIP_Z, northDoor.minX - STRIP_OVERRUN_M, northDoor.maxX + STRIP_OVERRUN_M, low, northDoor.minY),
    // sub-floor backing under the north Burial threshold seam (y = -3.508, z = -104.45..-105.08)
    [
      v(northDoor.minX - 0.05, SHELL_LINER_NORTH_SILL_Y, SHELL_LINER_NORTH_SILL_MIN_Z),
      v(northDoor.maxX + 0.05, SHELL_LINER_NORTH_SILL_Y, SHELL_LINER_NORTH_SILL_MIN_Z),
      v(northDoor.maxX + 0.05, SHELL_LINER_NORTH_SILL_Y, SHELL_LINER_NORTH_SILL_MAX_Z),
      v(northDoor.minX - 0.05, SHELL_LINER_NORTH_SILL_Y, SHELL_LINER_NORTH_SILL_MAX_Z),
    ],
  ];
  // wound so that the front of each face (counter-clockwise) is the side the hall's inside is on
  const inside = shellLinerInside();
  const edgeA = new THREE.Vector3();
  const edgeB = new THREE.Vector3();
  const toInside = new THREE.Vector3();
  return quads.map(([a, b, c, d]) => {
    const normal = edgeA.subVectors(b, a).cross(edgeB.subVectors(c, a));
    return normal.dot(toInside.subVectors(inside, a)) > 0 ? ([a, b, c, d] as const) : ([a, d, c, b] as const);
  });
}

/** The liner's triangles (two for each face), not indexed. */
export function buildShellLinerGeometry(): THREE.BufferGeometry {
  const quads = shellLinerQuads();
  const positions = new Float32Array(quads.length * 18);
  let at = 0;
  for (const [a, b, c, d] of quads) {
    for (const p of [a, b, c, a, c, d]) {
      positions[at++] = p.x;
      positions[at++] = p.y;
      positions[at++] = p.z;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export interface ShellLiner {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  dispose(): void;
}

export interface ShellLinerOptions {
  /**
   * True while a picture is being taken in which the liner is to be left out (the room capture that the gold and
   * the stone mirror). It is asked each time the liner is about to be drawn; while it is true nothing is drawn.
   */
  readonly leftOutWhile?: () => boolean;
}

/**
 * The liner as it is made offline (pipeline/blender/gallery_hall/make_shell_liner.py): the model of its 13 faces and
 * the one map of its colour, black on every texel. The paths are written from the architecture folder, where the
 * loader reads; the files lie beside it, in the liner's own: public/assets/gallery/liner.
 */
export const GALLERY_SHELL_LINER = {
  glb: '../liner/shell_liner.glb',
  map: '../liner/maps/shell_liner_dark.png',
  triangles: 26,
  /** The row the made liner answers to in parts/PARTS.json, once the register holds one of that id. */
  partId: 'gallery.shell-liner',
} as const;

/**
 * The liner as one mesh in world metres (the hall's group stands at the world's origin), its faces and its black
 * written here in code. The page does not build this one: it loads the made model and map (createShellLinerFromModel).
 * It stays as the written account of where the faces stand, which the tests hold the made model against.
 */
export function createShellLiner(options: ShellLinerOptions = {}): ShellLiner {
  // plain black, the same in every light, at every distance and in every tier
  const material = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.FrontSide, fog: false, toneMapped: false });
  return finishShellLiner(buildShellLinerGeometry(), material, 'code', options);
}

/**
 * The liner the page draws: the made model's faces (any model that is not one mesh of the liner's triangles is
 * refused) with the made map as their colour. The map is black, so the liner is the same in every light, at every
 * distance and in every tier, as it was.
 */
export function createShellLinerFromModel(model: THREE.Object3D, map: THREE.Texture, options: ShellLinerOptions = {}): ShellLiner {
  const found: THREE.Mesh[] = [];
  model.traverse((child) => {
    if (child instanceof THREE.Mesh) found.push(child);
  });
  if (found.length !== 1) throw new Error(`gallery shell liner: ${GALLERY_SHELL_LINER.glb} holds ${found.length} meshes, not 1`);
  const geometry = found[0].geometry as THREE.BufferGeometry;
  const triangles = (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3;
  if (triangles !== GALLERY_SHELL_LINER.triangles) {
    throw new Error(`gallery shell liner: ${GALLERY_SHELL_LINER.glb} holds ${triangles} triangles, not ${GALLERY_SHELL_LINER.triangles}`);
  }
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff, map, side: THREE.FrontSide, fog: false, toneMapped: false });
  return finishShellLiner(geometry, material, 'blender', options);
}

function finishShellLiner(
  geometry: THREE.BufferGeometry,
  material: THREE.MeshBasicMaterial,
  builtBy: 'code' | 'blender',
  options: ShellLinerOptions,
): ShellLiner {
  material.name = 'gallery_shell_liner_dark';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'gallery_shell_liner';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.userData = { standin: false, builtBy, areaId: '7', unit: 'gallery', role: 'shell liner', state: 'in work' };
  // the made liner names its row; the liner written in code never had one and is left as it was
  if (builtBy === 'blender') mesh.userData.partId = GALLERY_SHELL_LINER.partId;
  const leftOut = options.leftOutWhile;
  if (leftOut) {
    // settled at each draw, just before the triangles are sent: none of them while it is left out, all of them
    // otherwise; and put back whole straight after, so that between draws the liner is always whole
    mesh.onBeforeRender = () => {
      geometry.setDrawRange(0, leftOut() ? 0 : Infinity);
    };
    mesh.onAfterRender = () => {
      geometry.setDrawRange(0, Infinity);
    };
  }
  return {
    mesh,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
