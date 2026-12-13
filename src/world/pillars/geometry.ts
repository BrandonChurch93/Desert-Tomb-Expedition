// Procedural Three.js geometry builders for Area 4 (The hall of pillars).
// Pure Three.js, deterministic from seed, staging in code (stand-in), zero bpy, disposes intermediate buffers cleanly.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { SeededRandom } from '../../core/random';
import type { PillarsMaterials } from './materials';
import { createPlumeCardGeometry } from './softFx';
import {
  PILLARS_AREA_ID,
  PILLARS_BOUNDS,
  PILLARS_BRAZIERS,
  PILLARS_COLUMNS,
  PILLARS_FAR_DOOR,
  PILLARS_LIGHTING,
  PILLARS_MIRRORS,
  PILLARS_OIL_TROUGHS,
  PILLARS_OPENINGS,
  PILLARS_SCONCES,
  PILLARS_TIER_CONFIG,
  PILLARS_UNIT,
  type PillarsTier,
} from './spec';

const DEG2RAD = Math.PI / 180;

export interface GeometryPart {
  geometry: THREE.BufferGeometry;
  matrix?: THREE.Matrix4;
}

export interface FlameInstanceSeed {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly phase: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly isTrough: boolean;
}

export interface DustMoteSeed {
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly phase: number;
  readonly speed: number;
  readonly size: number;
}

export interface PillarsGeometryBuild {
  readonly meshes: THREE.Mesh[];
  readonly farDoorLeftPivot: THREE.Group;
  readonly farDoorRightPivot: THREE.Group;
  readonly mirrorHeadPivots: THREE.Group[];
  readonly mirrorBezelsMesh: THREE.InstancedMesh;
  readonly mirrorFacesMesh: THREE.InstancedMesh;
  readonly flameCoreMesh: THREE.InstancedMesh;
  readonly flameOuterMesh: THREE.InstancedMesh;
  readonly flameSeeds: readonly FlameInstanceSeed[];
  readonly sunShaftMesh: THREE.Mesh;
  readonly mirrorBeamMesh: THREE.Mesh;
  readonly dustMotesMesh: THREE.InstancedMesh;
  readonly dustMoteSeeds: readonly DustMoteSeed[];
  readonly disposables: Array<{ dispose(): void }>;
}

/**
 * Merges an array of BufferGeometries (with optional local/world transforms) into one
 * non-indexed BufferGeometry with position, normal, and uv attributes.
 * Disposes all input geometries after copying.
 */
export function mergeGeometryParts(parts: GeometryPart[]): THREE.BufferGeometry {
  let totalVertices = 0;
  const prepared: THREE.BufferGeometry[] = [];

  for (const part of parts) {
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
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
    totalVertices += pos.count;
    prepared.push(g);
    part.geometry.dispose();
  }

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);

  let offset = 0;
  for (const g of prepared) {
    const pos = g.attributes.position as THREE.BufferAttribute;
    const norm = g.attributes.normal as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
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
    }
    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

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

export function countGeometryTriangles(geometry: THREE.BufferGeometry): number {
  if (geometry.index) {
    return geometry.index.count / 3;
  }
  const pos = geometry.attributes.position;
  return pos ? pos.count / 3 : 0;
}

function tagMesh(mesh: THREE.Mesh, name: string, kind: string, moves = false): THREE.Mesh {
  mesh.name = name;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    unit: PILLARS_UNIT,
    areaId: PILLARS_AREA_ID,
    kind,
    moves,
  };
  return mesh;
}

/** Builds a cylinder connecting point A to point B (used for volumetric shafts and mirror beams). */
function makeBeamPart(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  radiusTop: number,
  radiusBottom: number,
  radialSegments = 12,
): GeometryPart {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);

  const geom = new THREE.CylinderGeometry(radiusTop, radiusBottom, len, radialSegments, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize(),
  );
  const matrix = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
  return { geometry: geom, matrix };
}

/** Builds one monumental gilded & painted column using LatheGeometry for authentic flared papyrus capital. */
function makeColumnGeometry(shaftRadius: number, shaftHeight: number, radialSegments: number): THREE.BufferGeometry {
  const r = shaftRadius;
  const h = shaftHeight;
  // Lathe profile from y = 0 (top of round plinth at -3.0) to y = h (ceiling underside at +5.5)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(r * 1.04, 0.0),
    new THREE.Vector2(r * 1.02, h * 0.03),
    new THREE.Vector2(r * 0.96, h * 0.06),
    new THREE.Vector2(r * 1.0, h * 0.16),
    new THREE.Vector2(r * 0.99, h * 0.3),
    new THREE.Vector2(r * 0.96, h * 0.56),
    new THREE.Vector2(r * 0.93, h * 0.78),
    new THREE.Vector2(r * 0.98, h * 0.81), // collar ring
    new THREE.Vector2(r * 0.91, h * 0.84), // necking under capital
    new THREE.Vector2(r * 1.06, h * 0.9),
    new THREE.Vector2(r * 1.32, h * 0.96), // flared papyrus bell
    new THREE.Vector2(r * 1.44, h * 0.985),
    new THREE.Vector2(r * 1.38, h * 1.0),
  ];
  const lathe = new THREE.LatheGeometry(profile, radialSegments);
  // Subtle vertical fluting displacement on the main shaft
  const pos = lathe.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    if (py > h * 0.3 && py < h * 0.79) {
      const ang = Math.atan2(pz, px);
      const flute = 1.0 + Math.cos(ang * 16) * 0.014;
      pos.setX(i, px * flute);
      pos.setZ(i, pz * flute);
    }
  }
  lathe.computeVertexNormals();
  return lathe;
}

/** Builds half of the sculpted rayed gold sun seal mounted on either far door leaf. */
function buildSunSealHalfParts(side: -1 | 1): GeometryPart[] {
  const parts: GeometryPart[] = [];
  const radius = PILLARS_FAR_DOOR.sealDiameter * 0.5;

  // Prominent turned gold sun orb: stepped undercut, beaded bezel shoulder, and deep convex dome.
  // Lathe Y is depth toward the approaching player; no vertex crosses the seam.
  const profile = [
    [0, 0.014], [radius * 0.35, 0.014], [radius * 0.37, 0.034],
    [radius * 0.33, 0.048], [radius * 0.31, 0.072], [radius * 0.25, 0.106],
    [radius * 0.17, 0.130], [radius * 0.08, 0.143], [0, 0.148],
  ].map(([r, z]) => new THREE.Vector2(r, z));
  const disc = new THREE.LatheGeometry(profile, 20, side === 1 ? 0 : Math.PI, Math.PI);
  parts.push({
    geometry: disc,
    matrix: makeTransform(0, 0, 0, Math.PI / 2, 0, 0),
  });

  // Close the exposed cut face of the boss when the leaves slide apart.
  const cut = new THREE.Shape();
  cut.moveTo(side * profile[0].y, 0);
  for (const q of profile.slice(1)) cut.lineTo(side * q.y, q.x);
  for (const q of profile.slice(1, -1).reverse()) cut.lineTo(side * q.y, -q.x);
  cut.closePath();
  parts.push({ geometry: new THREE.ShapeGeometry(cut), matrix: makeTransform(0, 0, 0, 0, -side * Math.PI / 2, 0) });
  parts.push({
    geometry: new THREE.TorusGeometry(radius * 0.365, 0.022, 8, 20, Math.PI),
    matrix: makeTransform(0, 0, 0.036, 0, 0, -side * Math.PI / 2),
  });

  // 20 bold sculpted alternating long & medium golden rays (10 per half), matching S04 scale.
  const rayCount = 10;
  const innerR = radius * 0.35;
  for (let i = 0; i < rayCount; i++) {
    const frac = (i + 0.5) / rayCount;
    const angle = (side === 1 ? -Math.PI / 2 : Math.PI / 2) + frac * Math.PI;
    const isLong = i % 2 === 0;
    const rayLen = radius * (isLong ? 0.65 : 0.45);
    const rayW = isLong ? 0.046 : 0.036;
    const dist = innerR + rayLen * 0.5;
    const rx = Math.cos(angle) * dist;
    const ry = Math.sin(angle) * dist;

    parts.push({
      geometry: new THREE.ConeGeometry(rayW, rayLen, 4),
      matrix: makeTransform(rx, ry, 0.034, 0, 0, angle - Math.PI / 2, 1, 1, 0.58),
    });
  }

  return parts;
}

/**
 * Builds the complete procedural Three.js geometry for Area 4 (The hall of pillars).
 */
export function buildPillarsGeometry(
  materials: PillarsMaterials,
  rng: SeededRandom,
  tier: PillarsTier = 'rough',
): PillarsGeometryBuild {
  const cfg = PILLARS_TIER_CONFIG[tier];
  const stream = rng.stream('pillars.geometry');
  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [];

  // -------------------------------------------------------------------------
  // 1. Hall floor: exact Area 4 bounds x ∈ [-5, 5], top y = -3.5, z ∈ [-53, -28]
  // -------------------------------------------------------------------------
  const floorGeom = mergeGeometryParts([
    {
      geometry: new THREE.BoxGeometry(PILLARS_BOUNDS.width, 0.3, PILLARS_BOUNDS.length),
      matrix: makeTransform(0.0, PILLARS_BOUNDS.floorLevel - 0.15, PILLARS_BOUNDS.centerZ),
    },
  ]);
  disposables.push(floorGeom);
  meshes.push(tagMesh(new THREE.Mesh(floorGeom, materials.sandstoneFloor), 'pillars_floor_sandstone', 'floor'));

  // -------------------------------------------------------------------------
  // 2. Hall ceiling with ragged 1.5 x 1.5 m roof hole + carved ceiling beams
  // -------------------------------------------------------------------------
  const ceilParts: GeometryPart[] = [];
  const ceilY = PILLARS_BOUNDS.ceilingLevel + 0.15; // underside at +5.5
  const holeHalfX = PILLARS_OPENINGS.roofHole.size[0] * 0.5; // 0.75
  const holeHalfZ = PILLARS_OPENINGS.roofHole.size[2] * 0.5; // 0.75
  const holeZ = PILLARS_OPENINGS.roofHole.centre[2]; // -40.0

  // 4 ceiling slabs framing the roof hole cleanly within x ∈ [-5, 5], z ∈ [-53, -28]
  const nearZLen = PILLARS_BOUNDS.max[2] - (holeZ + holeHalfZ); // -28 - (-39.25) = 11.25
  const farZLen = holeZ - holeHalfZ - PILLARS_BOUNDS.min[2]; // -40.75 - (-53) = 12.25
  const sideW = PILLARS_BOUNDS.width * 0.5 - holeHalfX; // 4.25

  ceilParts.push({
    geometry: new THREE.BoxGeometry(PILLARS_BOUNDS.width, 0.3, nearZLen),
    matrix: makeTransform(0, ceilY, PILLARS_BOUNDS.max[2] - nearZLen * 0.5),
  });
  ceilParts.push({
    geometry: new THREE.BoxGeometry(PILLARS_BOUNDS.width, 0.3, farZLen),
    matrix: makeTransform(0, ceilY, PILLARS_BOUNDS.min[2] + farZLen * 0.5),
  });
  ceilParts.push({
    geometry: new THREE.BoxGeometry(sideW, 0.3, PILLARS_OPENINGS.roofHole.size[2]),
    matrix: makeTransform(-PILLARS_BOUNDS.width * 0.5 + sideW * 0.5, ceilY, holeZ),
  });
  ceilParts.push({
    geometry: new THREE.BoxGeometry(sideW, 0.3, PILLARS_OPENINGS.roofHole.size[2]),
    matrix: makeTransform(PILLARS_BOUNDS.width * 0.5 - sideW * 0.5, ceilY, holeZ),
  });

  // Continuous ragged fractured limestone oculus collar is built into stoneworkGeom below
  // (replaces the old 12 detached dark cubes around the roof hole).

  // Carved transverse ceiling beams spanning across each of the 4 column pairs
  for (const bz of [-31.5, -37.0, -42.5, -48.0]) {
    ceilParts.push({
      geometry: new THREE.BoxGeometry(PILLARS_BOUNDS.width - 0.04, 0.55, 0.92),
      matrix: makeTransform(0.0, PILLARS_BOUNDS.ceilingLevel - 0.275, bz),
    });
    // Moulded lower soffit trim on each beam
    ceilParts.push({
      geometry: new THREE.BoxGeometry(PILLARS_BOUNDS.width - 0.4, 0.12, 0.64),
      matrix: makeTransform(0.0, PILLARS_BOUNDS.ceilingLevel - 0.58, bz),
    });
  }

  // Longitudinal architrave beams running along both column rows (x = ±3.9)
  for (const sx of [-3.9, 3.9]) {
    ceilParts.push({
      geometry: new THREE.BoxGeometry(1.15, 0.5, PILLARS_BOUNDS.length - 0.1),
      matrix: makeTransform(sx, PILLARS_BOUNDS.ceilingLevel - 0.25, PILLARS_BOUNDS.centerZ),
    });
  }

  const ceilingGeom = mergeGeometryParts(ceilParts);
  disposables.push(ceilingGeom);
  meshes.push(tagMesh(new THREE.Mesh(ceilingGeom, materials.ceilingStone), 'pillars_ceiling_stone', 'ceiling'));

  // -------------------------------------------------------------------------
  // 3. Sandstone relief walls (left, right with Treasury doorway, far with Bridge doorway, near entry)
  // -------------------------------------------------------------------------
  const wallParts: GeometryPart[] = [];

  // Left wall (solid): centre [-5.25, 1.0, -40.5], size [0.5, 9.0, 25.0]
  wallParts.push({
    geometry: new THREE.BoxGeometry(0.5, 9.0, 25.0),
    matrix: makeTransform(-5.25, 1.0, -40.5),
  });

  // Right wall split around Treasury doorway (opening z ∈ [-40.35, -39.15], y ∈ [-3.5, -1.5])
  wallParts.push({
    geometry: new THREE.BoxGeometry(0.6, 9.0, 11.15),
    matrix: makeTransform(5.3, 1.0, -33.575),
  });
  wallParts.push({
    geometry: new THREE.BoxGeometry(0.6, 7.0, 1.2),
    matrix: makeTransform(5.3, 2.0, -39.75),
  });
  wallParts.push({
    geometry: new THREE.BoxGeometry(0.6, 9.0, 12.65),
    matrix: makeTransform(5.3, 1.0, -46.675),
  });

  // Far wall split around Bridge doorway (opening x ∈ [-1.4, 1.4], y ∈ [-3.5, 1.4])
  wallParts.push({
    geometry: new THREE.BoxGeometry(3.6, 9.0, 1.0),
    matrix: makeTransform(-3.2, 1.0, -53.5),
  });
  wallParts.push({
    geometry: new THREE.BoxGeometry(2.8, 4.1, 1.0),
    matrix: makeTransform(0.0, 3.45, -53.5),
  });
  wallParts.push({
    geometry: new THREE.BoxGeometry(3.6, 9.0, 1.0),
    matrix: makeTransform(3.2, 1.0, -53.5),
  });

  // Near entry wall framing the 4.5 x 4.2 m ramp opening at z = -28.0 (kept inside z ∈ [-28.25, -28.0])
  wallParts.push({
    geometry: new THREE.BoxGeometry(2.75, 9.0, 0.25),
    matrix: makeTransform(-3.625, 1.0, -28.125),
  });
  wallParts.push({
    geometry: new THREE.BoxGeometry(4.5, 4.8, 0.25),
    matrix: makeTransform(0.0, 3.1, -28.125),
  });
  wallParts.push({
    geometry: new THREE.BoxGeometry(2.75, 9.0, 0.25),
    matrix: makeTransform(3.625, 1.0, -28.125),
  });

  // Recessed carved hieroglyphic relief pilasters along left and right walls
  for (const sx of [-1, 1]) {
    for (const pz of [-34.25, -45.25]) {
      wallParts.push({
        geometry: new THREE.BoxGeometry(0.14, 4.6, 3.2),
        matrix: makeTransform(sx * 4.94, -0.3, pz),
      });
    }
  }

  const wallsGeom = mergeGeometryParts(wallParts);
  // World-space triplanar UVs matching the 25 m x 9 m wall relief reference scale
  // (repeat 5x1, 6x16 blocks -> uniform 0.83 m x 0.56 m horizontal ashlar courses on every wall & pilaster)
  const wallPos = wallsGeom.getAttribute('position');
  const wallNor = wallsGeom.getAttribute('normal');
  const wallUv = wallsGeom.getAttribute('uv');
  for (let i = 0; i < wallPos.count; i++) {
    const wx = wallPos.getX(i);
    const wy = wallPos.getY(i);
    const wz = wallPos.getZ(i);
    const nx = Math.abs(wallNor.getX(i));
    const ny = Math.abs(wallNor.getY(i));
    const nz = Math.abs(wallNor.getZ(i));
    const vCoord = (wy + 3.5) / 9.0;
    if (nx >= ny && nx >= nz) {
      wallUv.setXY(i, (wz + 53.0) / 25.0, vCoord);
    } else if (nz >= ny) {
      wallUv.setXY(i, (wx + 5.0) / 25.0, vCoord);
    } else {
      wallUv.setXY(i, (wx + 5.0) / 25.0, (wz + 53.0) / 9.0);
    }
  }
  wallUv.needsUpdate = true;
  disposables.push(wallsGeom);
  meshes.push(tagMesh(new THREE.Mesh(wallsGeom, materials.sandstoneWallRelief), 'pillars_walls_relief', 'wall'));

  // -------------------------------------------------------------------------
  // 4. Carved stonework: 8 round column plinths, doorway frames, oil trough walls, abaci
  // -------------------------------------------------------------------------
  const stoneParts: GeometryPart[] = [];

  // 8 round sandstone plinth blocks + upper square abacus blocks
  for (const col of PILLARS_COLUMNS) {
    stoneParts.push({
      geometry: new THREE.CylinderGeometry(col.plinthRadius * 0.96, col.plinthRadius, col.plinthHeight, cfg.columnRadialSegments),
      matrix: makeTransform(col.x, col.plinthCentreY, col.z),
    });
    // Bevelled collar step at top of plinth
    stoneParts.push({
      geometry: new THREE.CylinderGeometry(col.shaftRadius * 1.06, col.plinthRadius * 0.96, 0.08, cfg.columnRadialSegments),
      matrix: makeTransform(col.x, PILLARS_BOUNDS.floorLevel + col.plinthHeight + 0.04, col.z),
    });
    // Square abacus cap under longitudinal architrave
    stoneParts.push({
      geometry: new THREE.BoxGeometry(1.9, 0.22, 1.9),
      matrix: makeTransform(col.x, PILLARS_BOUNDS.ceilingLevel - 0.56, col.z),
    });
  }

  // Far door monumental carved surround (4.0 x 6.0 m) + stepped reveals, torus moulding & angled cavetto cornice
  const farSurroundParts: GeometryPart[] = [
    {
      geometry: new THREE.BoxGeometry(
        PILLARS_FAR_DOOR.frameJambLeft.size[0],
        PILLARS_FAR_DOOR.frameJambLeft.size[1],
        PILLARS_FAR_DOOR.frameJambLeft.size[2],
      ),
      matrix: makeTransform(
        PILLARS_FAR_DOOR.frameJambLeft.centre[0],
        PILLARS_FAR_DOOR.frameJambLeft.centre[1],
        PILLARS_FAR_DOOR.frameJambLeft.centre[2],
      ),
    },
    {
      geometry: new THREE.BoxGeometry(
        PILLARS_FAR_DOOR.frameJambRight.size[0],
        PILLARS_FAR_DOOR.frameJambRight.size[1],
        PILLARS_FAR_DOOR.frameJambRight.size[2],
      ),
      matrix: makeTransform(
        PILLARS_FAR_DOOR.frameJambRight.centre[0],
        PILLARS_FAR_DOOR.frameJambRight.centre[1],
        PILLARS_FAR_DOOR.frameJambRight.centre[2],
      ),
    },
    {
      geometry: new THREE.BoxGeometry(
        PILLARS_FAR_DOOR.frameLintel.size[0],
        PILLARS_FAR_DOOR.frameLintel.size[1],
        PILLARS_FAR_DOOR.frameLintel.size[2],
      ),
      matrix: makeTransform(
        PILLARS_FAR_DOOR.frameLintel.centre[0],
        PILLARS_FAR_DOOR.frameLintel.centre[1],
        PILLARS_FAR_DOOR.frameLintel.centre[2],
      ),
    },
    // Wide monumental Egyptian pylon pocket piers housing the sliding door leaves cleanly when open
    { geometry: new THREE.BoxGeometry(1.38, 6.0, 0.26), matrix: makeTransform(-2.17, -0.5, -52.86) },
    { geometry: new THREE.BoxGeometry(1.38, 6.0, 0.26), matrix: makeTransform(2.17, -0.5, -52.86) },
    // Stepped inner reveal pilasters flanking the gilded doors (catches grazing aisle fire & torch light)
    { geometry: new THREE.BoxGeometry(0.22, 5.1, 0.3), matrix: makeTransform(-1.51, -0.95, -52.82) },
    { geometry: new THREE.BoxGeometry(0.22, 5.1, 0.3), matrix: makeTransform(1.51, -0.95, -52.82) },
    // Grounding base plinth blocks at foot of both pylon piers
    { geometry: new THREE.BoxGeometry(1.52, 0.44, 0.34), matrix: makeTransform(-2.14, -3.28, -52.82) },
    { geometry: new THREE.BoxGeometry(1.52, 0.44, 0.34), matrix: makeTransform(2.14, -3.28, -52.82) },
    // Stepped architrave band across the full pylon lintel face
    { geometry: new THREE.BoxGeometry(5.84, 0.28, 0.3), matrix: makeTransform(0.0, 1.54, -52.8) },
    // Egyptian torus roll moulding beneath the cavetto cornice
    {
      geometry: new THREE.CylinderGeometry(0.095, 0.095, 5.96, 10),
      matrix: makeTransform(0.0, 2.46, -52.72, 0, 0, Math.PI / 2),
    },
    // Cavetto cornice overhang atop the far door pylon lintel
    { geometry: new THREE.BoxGeometry(6.2, 0.38, 0.54), matrix: makeTransform(0.0, 2.68, -52.76) },
    // Angled downward-facing cavetto bevel lip catching warm uplight from existing braziers & oil troughs
    { geometry: new THREE.BoxGeometry(6.16, 0.26, 0.38), matrix: makeTransform(0.0, 2.54, -52.64, -0.46, 0, 0) },
  ];
  const farSurroundGeom = mergeGeometryParts(farSurroundParts);
  // World-space proportional UVs so the shared floor sandstone repeat (6x15 tiles of 4x4 blocks = 24x60)
  // reads as monumental ~0.85m x 0.70m dressed sandstone ashlar courses across piers, lintel, and cornice
  const surroundPos = farSurroundGeom.getAttribute('position');
  const surroundNor = farSurroundGeom.getAttribute('normal');
  const surroundUv = farSurroundGeom.getAttribute('uv');
  if (surroundPos && surroundNor && surroundUv) {
    for (let i = 0; i < surroundUv.count; i++) {
      const wx = surroundPos.getX(i);
      const wy = surroundPos.getY(i);
      const wz = surroundPos.getZ(i);
      const nx = Math.abs(surroundNor.getX(i));
      const ny = Math.abs(surroundNor.getY(i));
      const uWorld = nx > 0.5 ? wz : wx;
      const vWorld = ny > 0.5 ? wz : wy;
      surroundUv.setXY(i, (uWorld + 12.0) / 20.5, (vWorld + 8.0) / 42.0);
    }
    surroundUv.needsUpdate = true;
  }
  disposables.push(farSurroundGeom);
  meshes.push(tagMesh(new THREE.Mesh(farSurroundGeom, materials.farDoorSurround), 'pillars_far_door_surround', 'architecture'));

  // Treasury doorway monumental Egyptian pylon surround on right wall (x = 5.0, z = -39.75)
  // Fully masks Treasury's curved arch voussoirs and outer pilaster edges from the Hall side
  // while keeping inner opening flush with world/layout.json (z in [-40.35, -39.15], y in [-3.50, -1.50])
  stoneParts.push({
    geometry: new THREE.BoxGeometry(0.24, 2.28, 0.34),
    matrix: makeTransform(4.90, -2.36, -40.52),
  });
  stoneParts.push({
    geometry: new THREE.BoxGeometry(0.24, 2.28, 0.34),
    matrix: makeTransform(4.90, -2.36, -38.98),
  });
  stoneParts.push({
    geometry: new THREE.BoxGeometry(0.26, 0.56, 1.94),
    matrix: makeTransform(4.88, -1.22, -39.75),
  });
  stoneParts.push({
    geometry: new THREE.BoxGeometry(0.32, 0.26, 2.08),
    matrix: makeTransform(4.84, -0.82, -39.75),
  });

  // Carved sandstone entry threshold sill at z = -28.0 bridging the hall flagstones and the rising entry ramp
  stoneParts.push({
    geometry: new THREE.BoxGeometry(4.46, 0.055, 0.52, 16, 1, 4),
    matrix: makeTransform(0.0, PILLARS_BOUNDS.floorLevel + 0.0275, -28.26),
  });
  // Flush sandstone threshold seal sills at the Far Door (z = -53.0) and Treasury Door (x = 5.0)
  // bridging the 15-24 mm step and edge gap between pillars_hero.glb floor pavers and corridor threshold slabs (y = -3.50)
  {
    // Remap Far Door sill UVs inside one monolith sandstone course so no vertical ashlar seam splits x = 0
    const farSillGeom = new THREE.BoxGeometry(2.90, 0.076, 0.48, 1, 1, 1);
    const farSillUv = farSillGeom.getAttribute('uv');
    for (let i = 0; i < farSillUv.count; i++) {
      farSillUv.setXY(i, 0.06 + farSillUv.getX(i) * 0.38, 0.08 + farSillUv.getY(i) * 0.36);
    }
    stoneParts.push({
      geometry: farSillGeom,
      matrix: makeTransform(0.0, PILLARS_BOUNDS.floorLevel - 0.022, -52.96),
    });
  }
  stoneParts.push({
    geometry: new THREE.BoxGeometry(0.64, 0.076, 1.32, 1, 1, 1),
    matrix: makeTransform(4.92, PILLARS_BOUNDS.floorLevel - 0.022, -39.75),
  });
  // Stepped inner stone door-jamb bevels at the entrance threshold (z ∈ [-28.39, -28.13]) catching upward trough-flame graze
  for (const sx of [-1, 1]) {
    stoneParts.push({
      geometry: new THREE.BoxGeometry(0.11, 3.66, 0.26, 1, 8, 2),
      matrix: makeTransform(sx * 1.88, PILLARS_BOUNDS.floorLevel + 1.83, -28.26),
    });
  }

  // Helper: build a box with only the visible faces (drops buried undersides, wall backs, and internal caps)
  // and UV-tiled along Z so continuous sandstone strips never stretch texture or waste triangles.
  // Shared deterministic oil-trough burn-intensity profile along Z: alternating tall surging flare clusters
  // and lower simmering pockets, phase-offset left vs right so both flame peaks and curb-lip char match.
  const troughHeatAt = (side: 'left' | 'right', z: number): number => {
    const phase = side === 'left' ? 0.0 : 2.35;
    const w1 = 0.5 + 0.5 * Math.sin(z * 1.18 + phase);
    const w2 = 0.5 + 0.5 * Math.sin(z * 2.65 - phase * 1.4 + 0.9);
    const w3 = 0.5 + 0.5 * Math.cos(z * 0.62 + phase * 0.7);
    const raw = w1 * 0.52 + w2 * 0.30 + w3 * 0.18;
    const clamped = raw < 0 ? 0 : raw > 1 ? 1 : raw;
    return clamped * clamped * (3 - 2 * clamped);
  };

  const makeVisibleStoneBox = (
    w: number,
    h: number,
    d: number,
    opts: { skipBottom?: boolean; skipTop?: boolean; skipPosX?: boolean; skipNegX?: boolean; tileZ?: number; segsZ?: number } = {},
  ): THREE.BufferGeometry => {
    const hx = w * 0.5;
    const hy = h * 0.5;
    const hz = d * 0.5;
    const tz = opts.tileZ ?? Math.max(1, d / 1.15);
    const segsZ = Math.max(1, Math.round(opts.segsZ ?? 1));
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const addQuadUv = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
      n: [number, number, number],
      u0: number,
      v0: number,
      u1: number,
      v1: number,
    ): void => {
      const base = pos.length / 3;
      pos.push(...p0, ...p1, ...p2, ...p3);
      nor.push(...n, ...n, ...n, ...n);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const addQuad = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
      n: [number, number, number],
      uScale: number,
      vScale: number,
    ): void => addQuadUv(p0, p1, p2, p3, n, 0, 0, uScale, vScale);
    const vSide = Math.max(0.25, h / 0.8);
    const uCap = Math.max(0.25, w / 0.8);
    for (let s = 0; s < segsZ; s++) {
      const t0 = s / segsZ;
      const t1 = (s + 1) / segsZ;
      const zA = hz - t0 * d;
      const zB = hz - t1 * d;
      const u0 = t0 * tz;
      const u1 = t1 * tz;
      if (!opts.skipPosX) {
        addQuadUv([hx, -hy, zA], [hx, -hy, zB], [hx, hy, zB], [hx, hy, zA], [1, 0, 0], u0, 0, u1, vSide);
      }
      if (!opts.skipNegX) {
        const zN0 = -hz + t0 * d;
        const zN1 = -hz + t1 * d;
        addQuadUv([-hx, -hy, zN0], [-hx, -hy, zN1], [-hx, hy, zN1], [-hx, hy, zN0], [-1, 0, 0], u0, 0, u1, vSide);
      }
      if (!opts.skipTop) {
        addQuadUv([-hx, hy, zA], [hx, hy, zA], [hx, hy, zB], [-hx, hy, zB], [0, 1, 0], 0, u0, uCap, u1);
      }
      if (!opts.skipBottom) {
        const zB0 = -hz + t0 * d;
        const zB1 = -hz + t1 * d;
        addQuadUv([-hx, -hy, zB0], [hx, -hy, zB0], [hx, -hy, zB1], [-hx, -hy, zB1], [0, -1, 0], 0, u0, uCap, u1);
      }
    }
    // Front (+Z) and back (-Z) end caps
    addQuad([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], [0, 0, 1], uCap, vSide);
    addQuad([hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], [0, 0, -1], uCap, vSide);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };

  // Carved warm sandstone oil trough walls: stepped base plinth, dressed ashlar body,
  // vertical stone pilasters, and overhanging coping curbs with visible faces only (zero hidden underside/cap waste).
  for (const trough of PILLARS_OIL_TROUGHS) {
    const [tx, ty, tz] = trough.centre;
    const [tw, th, tl] = trough.size;
    const baseY = ty - th * 0.5; // -3.50 (flush with floor)
    const topY = ty + th * 0.5;  // -2.80 (coping top)
    const aisleSign = trough.side === 'left' ? 1 : -1;
    const blockCount = Math.max(4, Math.round(tl / 1.15));
    const blockLen = tl / blockCount;
    const zStart = tz - tl * 0.5;

    // 1. Continuous stepped sandstone plinth foot along floor (skip buried bottom)
    const plinthH = 0.11;
    stoneParts.push({
      geometry: makeVisibleStoneBox(tw + 0.07, plinthH, tl, { skipBottom: true }),
      matrix: makeTransform(tx, baseY + plinthH * 0.5, tz),
    });

    // 2. Main dressed sandstone trough body (1 Y-segment, drop buried floor bottom & oil-bed top)
    const bodyH = th * 0.78 - plinthH;
    const bodyY = baseY + plinthH + bodyH * 0.5;
    const bodyGeo = new THREE.BoxGeometry(tw, bodyH, tl, 1, 1, blockCount);
    const bodyPos = bodyGeo.attributes.position as THREE.BufferAttribute;
    const bodyNor = bodyGeo.attributes.normal as THREE.BufferAttribute;
    const bodyUv = bodyGeo.attributes.uv as THREE.BufferAttribute;
    for (let vi = 0; vi < bodyPos.count; vi++) {
      if (Math.abs(bodyNor.getX(vi)) > 0.5) {
        bodyUv.setX(vi, ((bodyPos.getZ(vi) + tl * 0.5) / 1.15));
      }
    }
    const bodyIdx = bodyGeo.getIndex()!;
    const keptIdx: number[] = [];
    for (let ii = 0; ii < bodyIdx.count; ii += 3) {
      const a = bodyIdx.getX(ii);
      if (Math.abs(bodyNor.getY(a)) > 0.5) continue; // drop buried bottom & oil-covered top
      keptIdx.push(a, bodyIdx.getX(ii + 1), bodyIdx.getX(ii + 2));
    }
    bodyGeo.setIndex(keptIdx);
    stoneParts.push({
      geometry: bodyGeo,
      matrix: makeTransform(tx, bodyY, tz),
    });

    // Subtle carved vertical stone pilaster ribs every 3 blocks on the aisle-facing side (drop hidden back & bottom)
    for (let b = 3; b < blockCount; b += 3) {
      stoneParts.push({
        geometry: makeVisibleStoneBox(0.032, bodyH + 0.04, 0.14, {
          skipBottom: true,
          skipNegX: aisleSign > 0,
          skipPosX: aisleSign < 0,
          tileZ: 0.25,
        }),
        matrix: makeTransform(tx + aisleSign * (tw * 0.5 + 0.012), bodyY + 0.02, zStart + b * blockLen),
      });
    }

    // 3. Left & right continuous overhanging coping curbs (drop buried bottoms; subdivide along Z for localized lip char).
    // Overhang the ashlar body by 0.01 m at front/back ends so the curb end faces never Z-fight with bodyGeo.
    const curbW = 0.12;
    const curbH = th * 0.24;
    const curbY = topY - curbH * 0.5;
    const curbLen = tl + 0.02;
    const curbSegsZ = blockCount * 2;
    stoneParts.push({
      geometry: makeVisibleStoneBox(curbW + 0.02, curbH, curbLen, { skipBottom: true, segsZ: curbSegsZ }),
      matrix: makeTransform(tx - (tw * 0.5 - curbW * 0.5) - 0.01, curbY, tz),
    });
    stoneParts.push({
      geometry: makeVisibleStoneBox(curbW + 0.02, curbH, curbLen, { skipBottom: true, segsZ: curbSegsZ }),
      matrix: makeTransform(tx + (tw * 0.5 - curbW * 0.5) + 0.01, curbY, tz),
    });

    // Moulded lower cornice trim strip under the overhanging aisle-side coping (drop hidden back)
    stoneParts.push({
      geometry: makeVisibleStoneBox(0.055, 0.055, tl, {
        skipNegX: aisleSign > 0,
        skipPosX: aisleSign < 0,
        segsZ: curbSegsZ,
      }),
      matrix: makeTransform(tx + aisleSign * (tw * 0.5 + 0.008), topY - curbH - 0.015, tz, 0, 0, aisleSign * 0.35),
    });

    // End caps fitted cleanly between the left & right coping curbs (zero coplanar overlap on top, sides, or end faces)
    const endCapW = Math.max(0.1, tw - curbW * 2);
    const endCapD = 0.13;
    stoneParts.push({
      geometry: makeVisibleStoneBox(endCapW, curbH, endCapD, { skipBottom: true, skipPosX: true, skipNegX: true, tileZ: 0.2 }),
      matrix: makeTransform(tx, curbY, tz - curbLen * 0.5 + endCapD * 0.5),
    });
    stoneParts.push({
      geometry: makeVisibleStoneBox(endCapW, curbH, endCapD, { skipBottom: true, skipPosX: true, skipNegX: true, tileZ: 0.2 }),
      matrix: makeTransform(tx, curbY, tz + curbLen * 0.5 - endCapD * 0.5),
    });
  }

  // Continuous ragged fractured limestone ceiling oculus around roof hole (0, 5.5, -40.0)
  // Flush with ceiling underside (no protruding oval bowl) + flat-faceted broken stone inner rim
  {
    const segs = 32;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const fractHash = (k: number): number => {
      const s = Math.sin(k * 127.1 + 19.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const oculusR = (i: number): { rx: number; rz: number; stepY: number } => {
      const k = i % segs;
      const a = (k / segs) * Math.PI * 2;
      // Crisp angular broken-slab silhouette matching S04 (wider in X, jagged fracture notch on left)
      const h1 = fractHash(k * 1.37) - 0.5;
      const h2 = fractHash(k * 3.11 + 5.2) - 0.5;
      const jag =
        0.13 * h1 +
        0.07 * h2 +
        0.08 * Math.sin(a * 3.0 + 0.5) +
        0.05 * Math.cos(a * 5.0 - 0.9);
      const leftNotch = Math.exp(-Math.pow(((a - Math.PI) + Math.PI * 3) % (Math.PI * 2) - Math.PI, 2) * 5.5) * 0.22;
      const rx = Math.max(0.42, Math.min(0.74, 0.63 + jag + leftNotch));
      const rz = Math.max(0.32, Math.min(0.68, 0.46 + jag * 0.72 + leftNotch * 0.35));
      const stepY = 0.012 + Math.abs(h1) * 0.032;
      return { rx, rz, stepY };
    };
    const ringCount = 4;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const { rx, rz, stepY } = oculusR(i);
      const u = (i / segs) * 4.0;
      // Ring 0: flush outer square-covering skirt tucked into ceiling slab (invisible seam)
      const outerX = Math.max(Math.abs(ca) > 0.001 ? Math.min(1.06, 0.76 / Math.max(Math.abs(ca), Math.abs(sa))) : 0.76, rx + 0.10);
      const outerZ = outerX;
      pos.push(ca * outerX, PILLARS_BOUNDS.ceilingLevel + 0.008, holeZ + sa * outerZ);
      uv.push(u, 0.0);
      // Ring 1: flush weathered fracture edge around the collapsed stone opening (no protruding geometric collar)
      pos.push(ca * (rx + 0.09), PILLARS_BOUNDS.ceilingLevel + 0.002 - stepY * 0.18, holeZ + sa * (rz + 0.08));
      uv.push(u, 0.35);
      // Ring 2: jagged inner broken limestone lip
      pos.push(ca * rx, PILLARS_BOUNDS.ceilingLevel + 0.032, holeZ + sa * rz);
      uv.push(u, 0.68);
      // Ring 3: upper fractured roof-slab wall rising toward desert sky
      pos.push(ca * (rx + 0.04), PILLARS_BOUNDS.ceilingLevel + 0.22, holeZ + sa * (rz + 0.03));
      uv.push(u, 1.0);
    }
    for (let i = 0; i < segs; i++) {
      const a0 = i * ringCount;
      const b0 = (i + 1) * ringCount;
      for (let r = 0; r < ringCount - 1; r++) {
        idx.push(a0 + r, b0 + r, b0 + r + 1);
        idx.push(a0 + r, b0 + r + 1, a0 + r + 1);
      }
    }
    // Recessed blazing desert-sky aperture cap at top of oculus shaft (y = ceilingLevel + 0.19, normal -Y)
    // Closes the dark ceiling void behind the hole with bright sunlit sky matching S04 (0 extra draw calls)
    const skyCenterIdx = pos.length / 3;
    pos.push(0.0, PILLARS_BOUNDS.ceilingLevel + 0.19, holeZ);
    uv.push(0.5, 0.5);
    const skyRingStart = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const { rx, rz } = oculusR(i);
      pos.push(Math.cos(a) * (rx + 0.04), PILLARS_BOUNDS.ceilingLevel + 0.19, holeZ + Math.sin(a) * (rz + 0.03));
      uv.push(0.5 + Math.cos(a) * 0.45, 0.5 + Math.sin(a) * 0.45);
    }
    for (let i = 0; i < segs; i++) {
      // Winding so face normal points downward (-Y) into the hall
      idx.push(skyCenterIdx, skyRingStart + i, skyRingStart + i + 1);
    }
    const indexedOculus = new THREE.BufferGeometry();
    indexedOculus.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    indexedOculus.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    indexedOculus.setIndex(idx);
    // Flat-faceted broken stone normals (crisp chiseled limestone, never a smooth torus)
    const oculusGeom = indexedOculus.toNonIndexed();
    indexedOculus.dispose();
    oculusGeom.computeVertexNormals();
    stoneParts.push({ geometry: oculusGeom, matrix: new THREE.Matrix4() });
  }

  const stoneworkGeom = mergeGeometryParts(stoneParts);
  // Bake per-block warm pale sandstone variation, base sand dusting, and charcoal oil-fire soot
  // into vertex colors so carvedSandstone needs zero per-pixel shader math at runtime.
  {
    const pos = stoneworkGeom.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const hash2 = (a: number, b: number): number => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
    const smoothstep = (e0: number, e1: number, x: number): number => {
      const t = clamp01((x - e0) / (e1 - e0));
      return t * t * (3 - 2 * t);
    };
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wy = pos.getY(i);
      const wz = pos.getZ(i);
      const inTroughX = smoothstep(1.95, 2.15, Math.abs(wx)) * (1 - smoothstep(2.92, 3.08, Math.abs(wx)));
      const inTroughY = (1 - smoothstep(-2.78, -2.65, wy)) * smoothstep(-3.55, -3.48, wy);
      const mask = inTroughX * inTroughY;
      let r = 1.0;
      let g = 1.0;
      let b = 1.0;
      if (mask > 0.01) {
        const blockId = Math.floor((wz + 52.0) / 1.15);
        const sideKey = wx >= 0 ? 7.3 : 0.0;
        const blockHash = hash2(blockId, sideKey);
        const blockTone = 0.86 + 0.22 * blockHash;
        const blockWarm = (hash2(blockId + 19.0, sideKey + 4.7) - 0.5) * 0.08;
        // Weathered dusty limestone-tan trough masonry with subtle per-block mineral variation matching S04's fire-aged curbs
        r = (0.90 + blockWarm) * blockTone;
        g = (0.835 + blockWarm * 0.45) * blockTone;
        b = (0.74 - blockWarm * 0.5) * blockTone;
        // Localized charcoal oil-fire soot & scorched char on the upper coping curb & top inner lip,
        // concentrated right beside the tallest flame tongues and settling softly into the top masonry joints
        const troughSide: 'left' | 'right' = wx < 0 ? 'left' : 'right';
        const heat = troughHeatAt(troughSide, wz);
        const flarePeak = smoothstep(0.24, 0.82, heat);
        const sootFloorY = -3.02 - flarePeak * 0.16;
        if (wy > sootFloorY) {
          const innerEdge = smoothstep(2.12, 2.34, Math.abs(wx));
          const topLip = smoothstep(-2.87, -2.80, wy);
          const sootVar = 0.72 + 0.28 * hash2(Math.floor(wz * 2.1), sideKey + 3.1);
          const heightGrad = smoothstep(sootFloorY, -2.802, wy);
          // Rich scorched-umber soot clinging to the top inner lip right beside the tallest flame tongues
          const innerLipSoot = topLip * innerEdge * (0.36 + 0.58 * flarePeak) * sootVar * 0.80;
          // Smoky scorch licking across the top coping rim and upper lip face right beside surging flame peaks
          const outerLickSoot = heightGrad * (0.18 + 0.72 * flarePeak) * (0.54 + 0.34 * innerEdge) * sootVar * 0.74;
          // Subtle soot darkening tucked into the upper coping masonry seams beside the hottest flames
          const seamPhase = (((wz + 52.0) / 1.15) % 1 + 1) % 1;
          const seamDist = Math.min(seamPhase, 1 - seamPhase, Math.abs(seamPhase - 0.5));
          const seamSoot = topLip * (0.32 + 0.56 * flarePeak) * (1 - smoothstep(0.0, 0.16, seamDist)) * 0.32;
          const soot = clamp01(Math.max(innerLipSoot, outerLickSoot) + seamSoot);
          r = r * (1 - soot) + 0.155 * soot;
          g = g * (1 - soot) + 0.105 * soot;
          b = b * (1 - soot) + 0.068 * soot;
          // Faint warm golden flame-bounce kept strictly on the oil-facing inner bevel of the trough curbs
          const innerBevel = topLip * smoothstep(2.18, 2.30, Math.abs(wx)) * (1 - smoothstep(2.30, 2.42, Math.abs(wx)));
          const flameBounce = innerBevel * (0.55 + 0.45 * flarePeak);
          r += flameBounce * 0.16;
          g += flameBounce * 0.10;
          b += flameBounce * 0.03;
        }
        // Subtle under-lip overhang contact shadow right beneath the projecting coping curb (y ~ -2.97..-3.06)
        const underLip = smoothstep(-3.12, -2.99, wy) * (1 - smoothstep(-2.98, -2.92, wy)) * 0.24;
        r *= 1 - underLip;
        g *= 1 - underLip;
        b *= 1 - underLip;
        // Grounded dusty-umber contact shadow + warm sand dusting where base plinth meets floor flagstones
        const baseContact = smoothstep(-3.32, -3.50, wy);
        const baseAo = 1 - baseContact * 0.44;
        const baseSand = baseContact * 0.22;
        r = (r * (1 - baseSand) + 0.84 * baseSand) * baseAo;
        g = (g * (1 - baseSand) + 0.76 * baseSand) * baseAo;
        b = (b * (1 - baseSand) + 0.64 * baseSand) * baseAo;
      } else if (wy > 5.0 && Math.abs(wz - holeZ) < 1.5 && Math.abs(wx) < 1.5) {
        // Ragged ceiling oculus: blazing sunlit desert-sky aperture inside the hole, crisp sunlit inner fracture bevel,
        // and dark ceiling-blended outer skirt matching S04
        const dist = Math.hypot(wx * 0.94, (wz - holeZ) * 1.18);
        if (wy > PILLARS_BOUNDS.ceilingLevel + 0.16 && wy < PILLARS_BOUNDS.ceilingLevel + 0.21) {
          // Recessed sky-aperture cap: hot sunlit white-gold core filling the jagged opening
          const core = clamp01(1.0 - smoothstep(0.22, 0.76, dist));
          r = 8.2 + 8.0 * core;
          g = 7.4 + 7.4 * core;
          b = 5.8 + 6.6 * core;
        } else {
          const grain = 0.84 + 0.32 * hash2(Math.floor((wx + 5.0) * 8.0), Math.floor((wz + 55.0) * 8.0));
          const upperLit = smoothstep(5.53, 5.70, wy);
          const fractureRim = (1.0 - smoothstep(0.46, 0.72, dist)) * (1.0 - upperLit);
          const outerBlend = smoothstep(0.58, 0.90, dist) * (1.0 - upperLit);
          // Deep coffered-ceiling umber outer skirt (no bright rectangular frame), dark jagged fracture lip,
          // and sunlit golden-white inner shaft bevel matching S04
          const baseR = 0.068 * outerBlend + 0.115 * (1.0 - outerBlend) + 0.15 * fractureRim;
          const baseG = 0.048 * outerBlend + 0.082 * (1.0 - outerBlend) + 0.11 * fractureRim;
          const baseB = 0.030 * outerBlend + 0.052 * (1.0 - outerBlend) + 0.065 * fractureRim;
          r = (baseR + 2.35 * upperLit) * grain;
          g = (baseG + 2.02 * upperLit) * grain;
          b = (baseB + 1.50 * upperLit) * grain;
        }
      } else if (wx > 4.60 && wz > -40.90 && wz < -38.60 && wy >= -3.45 && wy < -0.65) {
        // Treasury side doorway carved surround (x ~ 4.92, z ~ -39.75): deep soot-weathered limestone
        // seated into the darkened oil-fire wall with crisp under-lintel shadow, jamb-recess AO, and warm lower firelight graze
        const grain = 0.86 + 0.22 * hash2(Math.floor((wy + 4.0) * 3.2), Math.floor((wz + 42.0) * 3.2));
        const baseAo = 1.0 - smoothstep(-3.05, -3.50, wy) * 0.50;
        const wallRecess = 1.0 - smoothstep(4.82, 5.04, wx) * 0.48;
        const underLintel = 1.0 - smoothstep(-1.80, -1.48, wy) * (1.0 - smoothstep(-1.48, -1.32, wy)) * 0.68;
        const topCapAo = 1.0 - smoothstep(-1.32, -0.92, wy) * 0.56;
        const sootChar = 1.0 - (1.0 - smoothstep(-3.15, -1.55, wy)) * 0.38;
        const troughWarm = (1.0 - smoothstep(-3.18, -1.92, wy)) * wallRecess * 0.16;
        const shade = grain * baseAo * wallRecess * underLintel * topCapAo * sootChar;
        r = (0.17 + troughWarm * 0.62) * shade;
        g = (0.125 + troughWarm * 0.34) * shade;
        b = (0.082 + troughWarm * 0.11) * shade;
      } else if (wy > 4.5 && Math.abs(wx) > 2.5) {
        // Column square abacus blocks (y ~ 4.83..5.05 under longitudinal architraves):
        // warm shadowed temple sandstone with architrave contact AO so they seat naturally
        // between the gilded lotus capitals and dark ceiling beams instead of reading pale grey
        const grain = 0.90 + 0.18 * hash2(Math.floor((wx + 6.0) * 3.1), Math.floor((wz + 55.0) * 3.1));
        const topAo = 1.0 - smoothstep(4.85, 5.05, wy) * 0.34;
        const shade = grain * topAo;
        r = 0.34 * shade;
        g = 0.24 * shade;
        b = 0.15 * shade;
      } else if (wy < -2.80 && Math.abs(wx) > 2.75 && Math.abs(wx) < 5.05) {
        // 8 round sandstone column plinths & bevelled collar steps (y ~ -3.50..-2.92):
        // fire-aged dusty limestone with grounded floor contact AO and column-foot collar shadow matching S04
        const grain = 0.90 + 0.18 * hash2(Math.floor((wx + 6.0) * 3.5), Math.floor((wz + 55.0) * 3.5));
        const floorAo = 1.0 - smoothstep(-3.30, -3.50, wy) * 0.42;
        const collarAo = 1.0 - smoothstep(-3.04, -2.92, wy) * 0.36;
        const aisleSoot = 1.0 - (1.0 - smoothstep(2.80, 3.55, Math.abs(wx))) * smoothstep(-3.26, -2.94, wy) * 0.24;
        const shade = grain * floorAo * collarAo * aisleSoot;
        r = 0.80 * shade;
        g = 0.72 * shade;
        b = 0.60 * shade;
      } else if (wz > -28.56 && Math.abs(wx) < 2.30 && wy < -3.38) {
        // Entry doorway threshold sill (z ∈ [-28.52, -28.00]): weathered limestone sill with subtle warm amber firelight graze
        // across the central stone sill smoothing the transition from hall flagstones to the rising ramp,
        // tapering into deep jamb-base shadow at |x| -> 2.23 and ramp shadow at z -> -28.00
        const grain = 0.90 + 0.18 * hash2(Math.floor((wx + 4.0) * 2.4), Math.floor((wz + 30.0) * 6.0));
        const centerSpan = 1.0 - smoothstep(1.18, 2.20, Math.abs(wx));
        const rampFade = 1.0 - smoothstep(-28.28, -28.00, wz) * 0.68;
        const topLip = smoothstep(-3.50, -3.445, wy);
        const warmGraze = centerSpan * rampFade * (0.40 + 0.60 * topLip);
        r = (0.58 + 0.78 * warmGraze) * grain;
        g = (0.52 + 0.62 * warmGraze) * grain;
        b = (0.44 + 0.36 * warmGraze) * grain;
      } else if (wz > -28.45 && Math.abs(wx) > 1.78 && Math.abs(wx) < 2.02 && wy >= -3.52 && wy < 0.25) {
        // Stepped inner entry door-jamb bevels (z ∈ [-28.39, -28.13]): weathered limestone jambs with restrained upward trough-flame graze
        // and deeper floor-contact crease so the entry portal frames the dark ramp cleanly on walk.return
        const grain = 0.88 + 0.20 * hash2(Math.floor((wx + 4.0) * 5.0), Math.floor((wy + 4.0) * 3.2));
        const upwardFade = 1.0 - smoothstep(-3.20, -0.25, wy);
        const footContact = 0.50 + 0.50 * smoothstep(-3.50, -3.08, wy);
        const hallSide = 1.0 - smoothstep(-28.39, -28.13, wz) * 0.64;
        const innerEdge = 1.0 - smoothstep(1.825, 1.935, Math.abs(wx)) * 0.42;
        const flameGraze = upwardFade * footContact * hallSide * innerEdge;
        const floorBounce = (1.0 - smoothstep(-3.42, -1.75, wy)) * (0.42 + 0.58 * smoothstep(-28.39, -28.13, wz));
        r = (0.44 + 2.15 * flameGraze + 1.05 * floorBounce) * grain;
        g = (0.40 + 1.44 * flameGraze + 0.74 * floorBounce) * grain;
        b = (0.34 + 0.62 * flameGraze + 0.36 * floorBounce) * grain;
      } else if (wy < -3.45 && ((wz < -52.68 && Math.abs(wx) < 1.55) || (wx > 4.55 && wz > -40.50 && wz < -39.00))) {
        // Flush doorway threshold seal sills (Far Door z = -53.0 & Treasury Door x = 5.0):
        // warm weathered sandstone matching the adjacent flagstones and corridor threshold slabs
        const grain = 0.90 + 0.16 * hash2(Math.floor((wx + 6.0) * 3.2), Math.floor((wz + 55.0) * 3.2));
        const topLift = 0.78 + 0.22 * smoothstep(-3.55, -3.484, wy);
        r = 0.86 * grain * topLift;
        g = 0.74 * grain * topLift;
        b = 0.56 * grain * topLift;
      } else if (wx > 4.65 && wz > -40.75 && wz < -38.75 && wy >= -3.55 && wy < -1.05) {
        // Treasury doorway carved surround on right wall (x ~ 4.92, z ~ -39.75):
        // deep weathered limestone jambs & lintel with crisp lintel-soffit shadow, floor-contact AO, and restrained trough-fire graze
        const grain = 0.86 + 0.22 * hash2(Math.floor((wz + 42.0) * 4.5), Math.floor((wy + 4.0) * 4.5));
        const footAo = 0.38 + 0.62 * smoothstep(-3.50, -3.06, wy);
        const underLintelAo = 1.0 - smoothstep(-1.85, -1.48, wy) * (1.0 - smoothstep(-1.46, -1.34, wy)) * 0.58;
        const lintelTopShade = 1.0 - smoothstep(-1.32, -1.16, wy) * 0.42;
        const hallFace = 1.0 - smoothstep(4.78, 5.02, wx) * 0.48;
        const fireWarm = (1.0 - smoothstep(-3.15, -1.65, wy)) * footAo * hallFace;
        const baseShade = grain * footAo * underLintelAo * lintelTopShade * (0.52 + 0.48 * hallFace);
        r = (0.64 * baseShade + 0.38 * fireWarm);
        g = (0.58 * baseShade + 0.22 * fireWarm);
        b = (0.48 * baseShade + 0.08 * fireWarm);
      }
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    stoneworkGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  disposables.push(stoneworkGeom);
  meshes.push(tagMesh(new THREE.Mesh(stoneworkGeom, materials.carvedSandstone), 'pillars_carved_stonework', 'architecture'));

  // -------------------------------------------------------------------------
  // 5. Eight monumental gilded & painted columns
  // -------------------------------------------------------------------------
  const colParts: GeometryPart[] = [];
  for (const col of PILLARS_COLUMNS) {
    const colGeom = makeColumnGeometry(col.shaftRadius, col.shaftHeight, cfg.columnRadialSegments);
    // Deterministic slight rotation per column so weathering/cracks never look cloned
    const rotY = (col.index * 0.72 + (col.side === 'right' ? 1.55 : 0)) % (Math.PI * 2);
    colParts.push({
      geometry: colGeom,
      matrix: makeTransform(col.x, PILLARS_BOUNDS.floorLevel + col.plinthHeight, col.z, 0, rotY, 0),
    });
  }
  const columnsGeom = mergeGeometryParts(colParts);
  disposables.push(columnsGeom);
  meshes.push(tagMesh(new THREE.Mesh(columnsGeom, materials.gildedColumn), 'pillars_gilded_columns', 'pillar'));

  // -------------------------------------------------------------------------
  // 6. Twin sliding far door leaves + split gold sun seal
  // -------------------------------------------------------------------------
  const farDoorLeftPivot = new THREE.Group();
  farDoorLeftPivot.name = 'pillars_far_door_left_pivot';
  farDoorLeftPivot.position.set(
    PILLARS_FAR_DOOR.leafLeftCentre[0],
    PILLARS_FAR_DOOR.leafLeftCentre[1],
    PILLARS_FAR_DOOR.leafLeftCentre[2],
  );
  farDoorLeftPivot.userData = { isStandIn: true, standin: true, unit: PILLARS_UNIT, areaId: PILLARS_AREA_ID };

  const farDoorRightPivot = new THREE.Group();
  farDoorRightPivot.name = 'pillars_far_door_right_pivot';
  farDoorRightPivot.position.set(
    PILLARS_FAR_DOOR.leafRightCentre[0],
    PILLARS_FAR_DOOR.leafRightCentre[1],
    PILLARS_FAR_DOOR.leafRightCentre[2],
  );
  farDoorRightPivot.userData = { isStandIn: true, standin: true, unit: PILLARS_UNIT, areaId: PILLARS_AREA_ID };

  const leafGeomL = mergeGeometryParts([
    {
      geometry: new THREE.BoxGeometry(
        PILLARS_FAR_DOOR.leafSize[0],
        PILLARS_FAR_DOOR.leafSize[1],
        PILLARS_FAR_DOOR.leafSize[2],
      ),
    },
  ]);
  const leafGeomR = leafGeomL.clone();
  disposables.push(leafGeomL, leafGeomR);

  const leafMeshL = tagMesh(new THREE.Mesh(leafGeomL, materials.farDoorSurround), 'pillars_far_door_left_leaf', 'door', true);
  const leafMeshR = tagMesh(new THREE.Mesh(leafGeomR, materials.farDoorSurround), 'pillars_far_door_right_leaf', 'door', true);
  farDoorLeftPivot.add(leafMeshL);
  farDoorRightPivot.add(leafMeshR);
  meshes.push(leafMeshL, leafMeshR);

  // Split 1.0 m rayed gold sun seal positioned at world [0, -1.65, -52.96]
  const sealRelY = PILLARS_FAR_DOOR.sealCentre[1] - PILLARS_FAR_DOOR.leafLeftCentre[1];
  const sealRelZ = PILLARS_FAR_DOOR.sealCentre[2] - PILLARS_FAR_DOOR.leafLeftCentre[2];

  const sealLeftGeom = mergeGeometryParts(buildSunSealHalfParts(-1));
  const sealRightGeom = mergeGeometryParts(buildSunSealHalfParts(1));
  disposables.push(sealLeftGeom, sealRightGeom);

  const sealLeftMesh = tagMesh(new THREE.Mesh(sealLeftGeom, materials.sunSealGold), 'pillars_sun_seal_left', 'prop', true);
  sealLeftMesh.castShadow = sealLeftMesh.receiveShadow = true;
  sealLeftMesh.position.set(PILLARS_FAR_DOOR.leafSize[0] * 0.5, sealRelY, sealRelZ);
  farDoorLeftPivot.add(sealLeftMesh);

  const sealRightMesh = tagMesh(new THREE.Mesh(sealRightGeom, materials.sunSealGold), 'pillars_sun_seal_right', 'prop', true);
  sealRightMesh.castShadow = sealRightMesh.receiveShadow = true;
  sealRightMesh.position.set(-PILLARS_FAR_DOOR.leafSize[0] * 0.5, sealRelY, sealRelZ);
  farDoorRightPivot.add(sealRightMesh);
  meshes.push(sealLeftMesh, sealRightMesh);

  // -------------------------------------------------------------------------
  // 7. Recessed molten-oil beds inside the troughs (subdivided along Z for organic flame-cluster glow variation)
  // -------------------------------------------------------------------------
  const oilBedParts: GeometryPart[] = [];
  for (const trough of PILLARS_OIL_TROUGHS) {
    const [tx, ty, tz] = trough.centre;
    const [tw, th, tl] = trough.size;
    const segsZ = Math.max(8, Math.round(tl / 0.55));
    oilBedParts.push({
      geometry: new THREE.BoxGeometry(tw - 0.24, 0.04, tl - 0.26, 2, 1, segsZ),
      matrix: makeTransform(tx, ty + th * 0.32, tz),
    });
  }
  const oilBedGeom = mergeGeometryParts(oilBedParts);
  {
    const oPos = oilBedGeom.getAttribute('position');
    const oColors = new Float32Array(oPos.count * 3);
    for (let i = 0; i < oPos.count; i++) {
      const ox = oPos.getX(i);
      const oz = oPos.getZ(i);
      const side: 'left' | 'right' = ox < 0 ? 'left' : 'right';
      const heat = troughHeatAt(side, oz);
      // Darker glowing umber along the outer curb edges and in simmering pockets; warm molten amber under tall flame clusters
      const centerDist = Math.abs(Math.abs(ox) - 2.50) / 0.28;
      const edgeCool = 1.0 - Math.min(1, centerDist * centerDist) * 0.50;
      const pulse = (0.24 + 0.76 * heat) * edgeCool;
      oColors[i * 3] = Math.min(1, 0.22 + 0.78 * pulse);
      oColors[i * 3 + 1] = Math.min(1, 0.18 + 0.76 * pulse);
      oColors[i * 3 + 2] = Math.min(1, 0.12 + 0.62 * pulse);
    }
    oilBedGeom.setAttribute('color', new THREE.BufferAttribute(oColors, 3));
  }
  disposables.push(oilBedGeom);
  meshes.push(tagMesh(new THREE.Mesh(oilBedGeom, materials.darkOilBed), 'pillars_oil_beds', 'prop'));

  // -------------------------------------------------------------------------
  // 8. Patinated bronze mirror stands, ceremonial braziers, wall sconce bowls + forged iron hardware
  // -------------------------------------------------------------------------
  const bronzeStaticParts: GeometryPart[] = [];
  const ironParts: GeometryPart[] = [];
  const mirrorHeadPivots: THREE.Group[] = [];

  for (let i = 0; i < PILLARS_MIRRORS.length; i++) {
    const m = PILLARS_MIRRORS[i];
    const [mx, , mz] = m.centre;
    const floorY = PILLARS_BOUNDS.floorLevel;
    const sc = m.mirrorScale;

    // Stepped round patinated bronze foot + fluted stem + collar
    bronzeStaticParts.push({
      geometry: new THREE.CylinderGeometry(0.24 * sc, 0.3 * sc, 0.09, cfg.mirrorRadialSegments),
      matrix: makeTransform(mx, floorY + 0.045, mz),
    });
    bronzeStaticParts.push({
      geometry: new THREE.CylinderGeometry(0.12 * sc, 0.19 * sc, 0.14, cfg.mirrorRadialSegments),
      matrix: makeTransform(mx, floorY + 0.16, mz),
    });
    bronzeStaticParts.push({
      geometry: new THREE.CylinderGeometry(0.055 * sc, 0.075 * sc, 0.88 * sc, cfg.mirrorRadialSegments),
      matrix: makeTransform(mx, floorY + 0.23 + 0.44 * sc, mz),
    });
    // Neck collar ring
    bronzeStaticParts.push({
      geometry: new THREE.CylinderGeometry(0.095 * sc, 0.085 * sc, 0.08, cfg.mirrorRadialSegments),
      matrix: makeTransform(mx, floorY + 0.23 + 0.88 * sc, mz),
    });

    // Pivotable mirror head transform node (keeps per-mirror yaw for setMirrorAngle & tests)
    const pivotY = floorY + 0.27 + 0.88 * sc;
    const headPivot = new THREE.Group();
    headPivot.name = `pillars_${m.id}_pivot`;
    headPivot.position.set(mx, pivotY, mz);
    headPivot.rotation.y = m.initialYawDeg * DEG2RAD;
    headPivot.scale.setScalar(sc);
    headPivot.userData = { isStandIn: true, standin: true, unit: PILLARS_UNIT, areaId: PILLARS_AREA_ID };
    mirrorHeadPivots.push(headPivot);
  }

  // Four sizes use the same head profile; only the outer rim and fork scale in depth.
  const bezelParts: GeometryPart[] = [
    // Forked yoke arms
    { geometry: new THREE.BoxGeometry(0.36, 0.05, 0.06), matrix: makeTransform(0, 0.04, 0) },
    { geometry: new THREE.BoxGeometry(0.045, 0.44, 0.06), matrix: makeTransform(-0.28, 0.26, 0) },
    { geometry: new THREE.BoxGeometry(0.045, 0.44, 0.06), matrix: makeTransform(0.28, 0.26, 0) },
    // Oval bezel ring (scaled torus)
    {
      geometry: new THREE.TorusGeometry(0.3, 0.036, 8, cfg.mirrorRadialSegments),
      matrix: makeTransform(0, 0.46, 0, 0, 0, 0, 0.92, 1.38, 1.0),
    },
    // Backing plate
    {
      geometry: new THREE.CylinderGeometry(0.28, 0.28, 0.03, cfg.mirrorRadialSegments),
      matrix: makeTransform(0, 0.46, -0.015, Math.PI / 2, 0, 0, 0.92, 1.0, 1.36),
    },
    // Recessed forged-bronze back molding ring (visible on return walk)
    {
      geometry: new THREE.TorusGeometry(0.235, 0.018, 6, 16),
      matrix: makeTransform(0, 0.46, -0.028, 0, 0, 0, 0.92, 1.36, 1.0),
    },
    // Structural cross-bracing ribs tying the mirror back into the forked yoke pivot pins
    {
      geometry: new THREE.BoxGeometry(0.52, 0.034, 0.024),
      matrix: makeTransform(0, 0.46, -0.032),
    },
    {
      geometry: new THREE.BoxGeometry(0.034, 0.72, 0.024),
      matrix: makeTransform(0, 0.46, -0.032),
    },
    // Raised central Egyptian solar medallion boss & domed stud on the mirror back
    {
      geometry: new THREE.CylinderGeometry(0.082, 0.112, 0.026, 12),
      matrix: makeTransform(0, 0.46, -0.036, Math.PI / 2, 0, 0),
    },
    {
      geometry: new THREE.SphereGeometry(0.064, 10, 6),
      matrix: makeTransform(0, 0.46, -0.044, 0, 0, 0, 1.0, 1.0, 0.55),
    },
  ];
  const bezelGeom = mergeGeometryParts(bezelParts);
  {
    const sstep = (e0: number, e1: number, x: number): number => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    const bPos = bezelGeom.getAttribute('position');
    const bCol = new Float32Array(bPos.count * 3);
    for (let i = 0; i < bPos.count; i++) {
      const lx = bPos.getX(i);
      const ly = bPos.getY(i);
      const lz = bPos.getZ(i);
      // Relief contrast on the mirror back (visible on walk.return): warm burnished solar medallion boss,
      // lightly burnished cross-brace & molding ring crests, and deeper recessed backing-plate crevice AO.
      const dy = ly - 0.46;
      const radial = Math.hypot(lx / 0.92, dy / 1.36);
      let r = 1.0;
      let g = 1.0;
      let b = 1.0;
      if (lz < -0.008 && ly > 0.10) {
        const isBoss = lz < -0.036 && Math.hypot(lx, dy) < 0.12;
        const isBraceOrRing = lz < -0.029 && !isBoss;
        if (isBoss) {
          const domeLift = sstep(-0.036, -0.072, lz);
          r = 1.58 + 0.56 * domeLift;
          g = 1.20 + 0.40 * domeLift;
          b = 0.54 + 0.16 * domeLift;
        } else if (isBraceOrRing) {
          r = 1.34;
          g = 1.06;
          b = 0.64;
        } else {
          // Recessed backing plate seated behind the molding ring & cross-braces
          const edgeAo = 0.30 + 0.16 * (1.0 - sstep(0.12, 0.28, radial));
          r = edgeAo * 0.92;
          g = edgeAo * 0.84;
          b = edgeAo * 0.70;
        }
      } else if (ly > 0.10) {
        // Outer bezel rim & swivel neck: subtly burnished antique-bronze rim crest, darker collar seat
        const rimCrest = sstep(0.25, 0.33, radial);
        const collarAo = sstep(0.10, 0.22, ly);
        const shade = 0.72 + 0.28 * collarAo;
        r = shade * (1.04 + 0.22 * rimCrest);
        g = shade * (0.94 + 0.14 * rimCrest);
        b = shade * (0.78 + 0.04 * rimCrest);
      }
      bCol[i * 3] = r;
      bCol[i * 3 + 1] = g;
      bCol[i * 3 + 2] = b;
    }
    bezelGeom.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
  }
  disposables.push(bezelGeom);
  const mirrorBezelsMesh = new THREE.InstancedMesh(bezelGeom, materials.patinatedBronze, PILLARS_MIRRORS.length);
  tagMesh(mirrorBezelsMesh, 'pillars_mirror_bezels', 'prop', true);

  const faceGeom = mergeGeometryParts([
    {
      geometry: new THREE.CylinderGeometry(0.265, 0.265, 0.014, cfg.mirrorRadialSegments),
      matrix: makeTransform(0, 0.46, 0.008, Math.PI / 2, 0, 0, 0.9, 1.0, 1.34),
    },
  ]);
  disposables.push(faceGeom);
  const mirrorFacesMesh = new THREE.InstancedMesh(faceGeom, materials.polishedMirrorBronze, PILLARS_MIRRORS.length);
  tagMesh(mirrorFacesMesh, 'pillars_mirror_faces', 'prop', true);

  for (let i = 0; i < PILLARS_MIRRORS.length; i++) {
    const p = mirrorHeadPivots[i];
    p.updateMatrix();
    mirrorBezelsMesh.setMatrixAt(i, p.matrix);
    // The original face plate had a fixed axial thickness and offset at all sizes.
    mirrorFacesMesh.setMatrixAt(i, makeTransform(p.position.x, p.position.y, p.position.z, 0, p.rotation.y, 0, p.scale.x, p.scale.y, 1));
  }
  mirrorBezelsMesh.instanceMatrix.needsUpdate = true;
  mirrorFacesMesh.instanceMatrix.needsUpdate = true;
  mirrorBezelsMesh.computeBoundingBox();
  mirrorBezelsMesh.computeBoundingSphere();
  mirrorFacesMesh.computeBoundingBox();
  mirrorFacesMesh.computeBoundingSphere();
  meshes.push(mirrorBezelsMesh, mirrorFacesMesh);
  disposables.push(mirrorBezelsMesh, mirrorFacesMesh);

  // 2 ceremonial tripod braziers flanking the far door (separate mesh so hero GLB replaces cleanly)
  const brazierStandInParts: GeometryPart[] = [];
  for (const br of PILLARS_BRAZIERS) {
    const [bx, by, bz] = br.basePos;
    // Wide patinated bronze bowl
    brazierStandInParts.push({
      geometry: new THREE.CylinderGeometry(0.34, 0.16, 0.24, 12),
      matrix: makeTransform(bx, by + 1.08, bz),
    });
    // Tripod legs + ring
    for (let leg = 0; leg < 3; leg++) {
      const a = (leg / 3) * Math.PI * 2 + 0.4;
      brazierStandInParts.push({
        geometry: new THREE.CylinderGeometry(0.025, 0.035, 1.06, 6),
        matrix: makeTransform(bx + Math.cos(a) * 0.19, by + 0.52, bz + Math.sin(a) * 0.19, Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12),
      });
    }
    brazierStandInParts.push({
      geometry: new THREE.TorusGeometry(0.21, 0.02, 6, 12),
      matrix: makeTransform(bx, by + 0.44, bz, Math.PI / 2, 0, 0),
    });
  }
  const brazierStandInGeom = mergeGeometryParts(brazierStandInParts);
  {
    const cnt = brazierStandInGeom.getAttribute('position').count;
    const cols = new Float32Array(cnt * 3).fill(1.0);
    brazierStandInGeom.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
  disposables.push(brazierStandInGeom);
  meshes.push(tagMesh(new THREE.Mesh(brazierStandInGeom, materials.patinatedBronze), 'pillars_braziers_standin', 'prop'));

  // 4 wall sconces mounted on outer walls between columns
  for (const sc of PILLARS_SCONCES) {
    const dir = sc.side === 'left' ? 1 : -1;
    const [wx, wy, wz] = sc.wallPos;
    // Forged iron backplate + bracket arm
    ironParts.push({
      geometry: new THREE.BoxGeometry(0.06, 0.42, 0.16),
      matrix: makeTransform(wx + dir * 0.03, wy, wz),
    });
    ironParts.push({
      geometry: new THREE.BoxGeometry(0.28, 0.05, 0.06),
      matrix: makeTransform(wx + dir * 0.16, wy + 0.04, wz),
    });
    // Bronze fire cup
    bronzeStaticParts.push({
      geometry: new THREE.CylinderGeometry(0.14, 0.07, 0.24, 10),
      matrix: makeTransform(sc.flamePos[0], wy + 0.16, wz),
    });
  }

  const bronzeStaticGeom = mergeGeometryParts(bronzeStaticParts);
  {
    const cnt = bronzeStaticGeom.getAttribute('position').count;
    const cols = new Float32Array(cnt * 3).fill(1.0);
    bronzeStaticGeom.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
  const ironGeom = mergeGeometryParts(ironParts);
  disposables.push(bronzeStaticGeom, ironGeom);
  meshes.push(tagMesh(new THREE.Mesh(bronzeStaticGeom, materials.patinatedBronze), 'pillars_bronze_stands_and_braziers', 'prop'));
  meshes.push(tagMesh(new THREE.Mesh(ironGeom, materials.forgedIron), 'pillars_iron_sconces', 'prop'));

  // -------------------------------------------------------------------------
  // 9. Soft feathered wind-blown sand drifts along plinths/troughs + fallen rubble + cobwebs
  // -------------------------------------------------------------------------
  // Low organic domed drift disc seated cleanly above hall_pillars.glb pavers (y = -3.48)
  // so the feathered alpha perimeter never gets depth-sliced into hard-edged polygons
  const makeSandDriftDisc = (radius: number, crestH: number, segs = 12): THREE.BufferGeometry => {
    const baseLift = 0.023;
    const pos: number[] = [0, baseLift + crestH, 0];
    const nor: number[] = [0, 1, 0];
    const uv: number[] = [0.5, 0.5];
    const idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      pos.push(ca * radius, baseLift, sa * radius);
      nor.push(ca * 0.12, 0.993, sa * 0.12);
      uv.push(0.5 + ca * 0.5, 0.5 + sa * 0.5);
    }
    for (let i = 1; i <= segs; i++) {
      idx.push(0, i + 1, i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };

  const sandParts: GeometryPart[] = [];
  // 8 trough-foot & plinth-side windblown sand banks (positioned inside the visible walkway along trough edges)
  for (const col of PILLARS_COLUMNS) {
    const dir = col.side === 'left' ? 1 : -1;
    const bx = col.side === 'left' ? -1.76 : 1.76;
    sandParts.push({
      geometry: makeSandDriftDisc(0.72 + stream.next() * 0.18, 0.012 + stream.next() * 0.006, 12),
      matrix: makeTransform(bx + dir * 0.06, PILLARS_BOUNDS.floorLevel, col.z + (stream.next() - 0.5) * 0.9, 0, stream.next() * Math.PI, 0, 0.92, 1.0, 1.65),
    });
  }
  // 4 low feathered wind-blown sand patches across the central walkway flagstones + 2 far-door threshold banks
  const aislePatches: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-0.55, -31.4, 0.88, 0.006, 1.50],
    [0.62, -36.8, 0.86, 0.006, 1.55],
    [-0.48, -42.6, 0.90, 0.006, 1.55],
    [0.52, -47.6, 0.84, 0.006, 1.45],
    [-0.82, -50.6, 0.72, 0.010, 1.20],
    [0.84, -50.5, 0.72, 0.010, 1.20],
  ];
  for (const [ax, az, ar, ah, azScale] of aislePatches) {
    sandParts.push({
      geometry: makeSandDriftDisc(ar + stream.next() * 0.10, ah + stream.next() * 0.006, 12),
      matrix: makeTransform(ax, PILLARS_BOUNDS.floorLevel, az, 0, stream.next() * Math.PI, 0, 1.02, 1.0, azScale),
    });
  }
  const sandGeom = mergeGeometryParts(sandParts);
  disposables.push(sandGeom);
  meshes.push(tagMesh(new THREE.Mesh(sandGeom, materials.sandDrift), 'pillars_sand_drifts', 'prop'));

  // Instanced small weathered limestone chips & floor rubble embedded in the sand (matching S04)
  const debrisGeom = new THREE.DodecahedronGeometry(0.065, 0);
  {
    const pos = debrisGeom.attributes.position as THREE.BufferAttribute;
    const count = pos.count;
    const cols = new Float32Array(count * 3);
    for (let v = 0; v < count; v++) {
      // Deepen underside contact AO so chips embed cleanly into floor sand and dust top facets with pale desert limestone
      const ny = Math.max(0, Math.min(1, (pos.getY(v) + 0.065) / 0.13));
      const baseAo = 0.18 + 0.82 * Math.sqrt(ny);
      const topDust = 1.0 + ny * 0.42;
      cols[v * 3] = 0.76 * baseAo * topDust;
      cols[v * 3 + 1] = 0.88 * baseAo * topDust;
      cols[v * 3 + 2] = 1.12 * baseAo * topDust;
    }
    debrisGeom.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
  disposables.push(debrisGeom);
  const debrisMesh = new THREE.InstancedMesh(debrisGeom, materials.carvedSandstone, cfg.debrisCount);
  const debrisCol = new THREE.Color();
  for (let i = 0; i < cfg.debrisCount; i++) {
    const rx = (stream.next() - 0.5) * 4.4;
    const rz = -28.8 - stream.next() * 23.4;
    const s = 0.5 + stream.next() * 1.4;
    debrisMesh.setMatrixAt(
      i,
      makeTransform(rx, PILLARS_BOUNDS.floorLevel + 0.008 * s, rz, stream.next() * 3, stream.next() * 3, stream.next() * 3, s * 0.94, s * 0.34, s * 0.78),
    );
    // Deterministic per-chip mineral variation (mostly cool dusty pale limestone with occasional dark flint pebbles, matching S04)
    const h = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const tone = h - Math.floor(h);
    const luma = tone < 0.20 ? 0.48 + tone * 0.80 : 0.84 + (tone - 0.20) * 0.46;
    debrisCol.setRGB(luma * 0.80, luma * 0.90, luma * 1.08);
    debrisMesh.setColorAt(i, debrisCol);
  }
  debrisMesh.instanceMatrix.needsUpdate = true;
  if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  meshes.push(tagMesh(debrisMesh, 'pillars_floor_debris', 'prop'));

  // Gossamer cobwebs draped from the aisle-side oil-trough lip down to the floor near each column bay (matching S04)
  const webParts: GeometryPart[] = [];
  for (const col of PILLARS_COLUMNS) {
    const dir = col.side === 'left' ? 1 : -1;
    // Anchor top-left UV (u=0, v=1) at the aisle-side trough edge (x = ±2.10, y = -2.86) and drape down/inward to the floor
    const wx = col.side === 'left' ? -1.84 : 1.84;
    const wz = col.z + (col.side === 'left' ? 0.85 : 0.65);
    const ry = col.side === 'left' ? -0.42 : Math.PI + 0.42;
    webParts.push({
      geometry: new THREE.PlaneGeometry(0.76, 0.64),
      matrix: makeTransform(wx, PILLARS_BOUNDS.floorLevel + 0.33, wz, 0.08, ry, dir * 0.06),
    });
  }
  const webGeom = mergeGeometryParts(webParts);
  disposables.push(webGeom);
  meshes.push(tagMesh(new THREE.Mesh(webGeom, materials.cobweb), 'pillars_cobwebs', 'prop'));

  // -------------------------------------------------------------------------
  // 10. Animated dual-layer flames along oil troughs, wall sconces, and braziers
  // -------------------------------------------------------------------------
  const flameSeeds: FlameInstanceSeed[] = [];

  // Left oil trough flames (z ∈ [-51.6, -29.4])
  for (let i = 0; i < cfg.flameCountPerSide; i++) {
    const frac = (i + 0.5) / cfg.flameCountPerSide;
    const zPos = -29.4 - frac * 22.2;
    const heat = troughHeatAt('left', zPos);
    const xOff = (stream.next() - 0.5) * 0.16;
    const phase = stream.next() * Math.PI * 2;
    const randX = stream.next();
    const randY = stream.next();
    flameSeeds.push({
      x: -2.55 + xOff,
      y: -2.68,
      z: zPos,
      phase,
      scaleX: 0.78 + heat * 0.34 + randX * 0.32,
      scaleY: 0.42 + heat * 1.18 + randY * 0.50,
      isTrough: true,
    });
  }

  // Right oil trough flames (split around the 1.4 m Treasury doorway gap z ∈ [-40.45, -39.05])
  const nearRightCount = Math.floor(cfg.flameCountPerSide * 0.46);
  const farRightCount = cfg.flameCountPerSide - nearRightCount;
  for (let i = 0; i < nearRightCount; i++) {
    const frac = (i + 0.5) / nearRightCount;
    const zPos = -29.3 - frac * 9.4;
    const heat = troughHeatAt('right', zPos);
    const xOff = (stream.next() - 0.5) * 0.16;
    const phase = stream.next() * Math.PI * 2;
    const randX = stream.next();
    const randY = stream.next();
    flameSeeds.push({
      x: 2.55 + xOff,
      y: -2.68,
      z: zPos,
      phase,
      scaleX: 0.78 + heat * 0.34 + randX * 0.32,
      scaleY: 0.42 + heat * 1.18 + randY * 0.50,
      isTrough: true,
    });
  }
  for (let i = 0; i < farRightCount; i++) {
    const frac = (i + 0.5) / farRightCount;
    const zPos = -40.75 - frac * 10.9;
    const heat = troughHeatAt('right', zPos);
    const xOff = (stream.next() - 0.5) * 0.16;
    const phase = stream.next() * Math.PI * 2;
    const randX = stream.next();
    const randY = stream.next();
    flameSeeds.push({
      x: 2.55 + xOff,
      y: -2.68,
      z: zPos,
      phase,
      scaleX: 0.78 + heat * 0.34 + randX * 0.32,
      scaleY: 0.42 + heat * 1.18 + randY * 0.50,
      isTrough: true,
    });
  }

  // Wall sconce flames (far-door braziers are hidden to match S04 while their lights stay active)
  for (const sc of PILLARS_SCONCES) {
    flameSeeds.push({
      x: sc.flamePos[0],
      y: sc.flamePos[1],
      z: sc.flamePos[2],
      phase: stream.next() * Math.PI * 2,
      scaleX: 0.65,
      scaleY: 0.8,
      isTrough: false,
    });
  }

  // Upright cards for the plume shader (softFx.ts); each foot sits where the old flame's foot sat
  const flameCoreGeom = createPlumeCardGeometry(0.34, 1.1, 0.42, 0.05);
  const flameOuterGeom = createPlumeCardGeometry(0.56, 1.7, 0.72, 0.14);
  disposables.push(flameCoreGeom, flameOuterGeom);

  const flameCoreMesh = new THREE.InstancedMesh(flameCoreGeom, materials.flameCore, flameSeeds.length);
  const flameOuterMesh = new THREE.InstancedMesh(flameOuterGeom, materials.flameOuter, flameSeeds.length);
  meshes.push(
    tagMesh(flameCoreMesh, 'pillars_flames_core', 'effect', true),
    tagMesh(flameOuterMesh, 'pillars_flames_outer', 'effect', true),
  );

  // -------------------------------------------------------------------------
  // 11. Volumetric sun shaft from roof hole + warm golden mirror-to-seal light beams
  // Note: makeBeamPart(a, b, radiusAtB, radiusAtA) maps +Y (radiusTop, v=1) to b and -Y (radiusBottom, v=0) to a.
  // -------------------------------------------------------------------------
  const sunShaftGeom = mergeGeometryParts([
    // Single-pass feathered shaft with dual-curve core+halo profile in SHAFT_FRAGMENT
    makeBeamPart(PILLARS_LIGHTING.roofShaft.origin, PILLARS_LIGHTING.roofShaft.target, 1.24, 0.54, 24),
  ]);
  disposables.push(sunShaftGeom);
  const sunShaftMesh = tagMesh(new THREE.Mesh(sunShaftGeom, materials.sunShaft), 'pillars_sun_shaft', 'effect', true);
  meshes.push(sunShaftMesh);

  // Mirror-to-mirror warm golden beam path landing on the far door gold sun seal
  const m0Head: readonly [number, number, number] = [2.0, -2.05, -32.337];
  const m1Head: readonly [number, number, number] = [-1.867, -2.07, -37.996];
  const m2Head: readonly [number, number, number] = [2.0, -2.09, -38.382];
  const m3Head: readonly [number, number, number] = [2.0, -2.14, -44.993];
  const sealHit: readonly [number, number, number] = [0.0, -1.65, -52.92];

  const mirrorBeamGeom = mergeGeometryParts([
    // Single-pass dual-profile (slender warm core + wide feathered dusty halo) cylinder per mirror bounce
    makeBeamPart(m0Head, m1Head, 0.115, 0.095, 12),
    makeBeamPart(m1Head, m2Head, 0.092, 0.080, 12),
    makeBeamPart(m2Head, m3Head, 0.120, 0.098, 12),
    // Final bounce m3 -> sealHit opening softly into a warm golden atmospheric bloom on the sun seal
    makeBeamPart(sealHit, m3Head, 0.098, 0.175, 12),
  ]);
  disposables.push(mirrorBeamGeom);
  const mirrorBeamMesh = tagMesh(new THREE.Mesh(mirrorBeamGeom, materials.mirrorBeam), 'pillars_mirror_beams', 'effect', true);
  meshes.push(mirrorBeamMesh);

  // -------------------------------------------------------------------------
  // 12. Fine floating dust motes concentrated inside the sun shaft & warm fire air
  // -------------------------------------------------------------------------
  const dustMoteSeeds: DustMoteSeed[] = [];
  for (let i = 0; i < cfg.dustMoteCount; i++) {
    const inShaft = i < Math.floor(cfg.dustMoteCount * 0.72);
    let mx: number;
    let my: number;
    let mz: number;
    if (inShaft) {
      const t = 0.06 + stream.next() * 0.90;
      const spread = 0.55 + t * 0.55;
      mx = PILLARS_LIGHTING.roofShaft.origin[0] * (1 - t) + PILLARS_LIGHTING.roofShaft.target[0] * t + (stream.next() - 0.5) * spread * 1.4;
      my = PILLARS_LIGHTING.roofShaft.origin[1] * (1 - t) + PILLARS_LIGHTING.roofShaft.target[1] * t + (stream.next() - 0.5) * 0.55;
      mz = PILLARS_LIGHTING.roofShaft.origin[2] * (1 - t) + PILLARS_LIGHTING.roofShaft.target[2] * t + (stream.next() - 0.5) * spread * 1.4;
    } else {
      // Cluster the remaining fine sunlit dust motes right around the four beam-to-mirror impact spots
      // and along the central horizontal mirror-beam path for subtle dust-mote shimmer (zero extra instances)
      const anchorIdx = i % 5;
      const anchor =
        anchorIdx === 0 ? m0Head :
        anchorIdx === 1 ? m1Head :
        anchorIdx === 2 ? m2Head :
        anchorIdx === 3 ? m3Head :
        sealHit;
      mx = anchor[0] + (stream.next() - 0.5) * 0.85;
      my = anchor[1] + (stream.next() - 0.5) * 0.42;
      mz = anchor[2] + (stream.next() - 0.5) * 0.95;
    }
    dustMoteSeeds.push({
      baseX: mx,
      baseY: my,
      baseZ: mz,
      phase: stream.next() * Math.PI * 2,
      speed: 0.35 + stream.next() * 0.65,
      size: inShaft ? (0.0045 + stream.next() * 0.0075) : (0.0070 + stream.next() * 0.0085),
    });
  }

  const moteGeom = createSoftMoteGeometry(1.0);
  disposables.push(moteGeom);
  const dustMotesMesh = new THREE.InstancedMesh(moteGeom, materials.dustMote, dustMoteSeeds.length);
  meshes.push(tagMesh(dustMotesMesh, 'pillars_dust_motes', 'effect', true));

  return {
    meshes,
    farDoorLeftPivot,
    farDoorRightPivot,
    mirrorHeadPivots,
    mirrorBezelsMesh,
    mirrorFacesMesh,
    flameCoreMesh,
    flameOuterMesh,
    flameSeeds,
    sunShaftMesh,
    mirrorBeamMesh,
    dustMotesMesh,
    dustMoteSeeds,
    disposables,
  };
}
