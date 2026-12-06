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

/** Builds half of the 1.0 m rayed gold sun seal mounted on either far door leaf. */
function buildSunSealHalfParts(side: -1 | 1): GeometryPart[] {
  const parts: GeometryPart[] = [];
  const radius = PILLARS_FAR_DOOR.sealDiameter * 0.5;

  // Turned gold boss: a narrow undercut, a rolled shoulder, and a domed face.
  // Lathe Y is depth toward the approaching player; no vertex crosses the seam.
  const profile = [
    [0, 0.012], [radius * 0.38, 0.012], [radius * 0.40, 0.026],
    [radius * 0.37, 0.037], [radius * 0.35, 0.055], [radius * 0.29, 0.079],
    [radius * 0.19, 0.096], [radius * 0.09, 0.105], [0, 0.108],
  ].map(([r, z]) => new THREE.Vector2(r, z));
  const disc = new THREE.LatheGeometry(profile, 18, side === 1 ? 0 : Math.PI, Math.PI);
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
    geometry: new THREE.TorusGeometry(radius * 0.415, 0.014, 6, 18, Math.PI),
    matrix: makeTransform(0, 0, 0.032, 0, 0, -side * Math.PI / 2),
  });

  // The R5 24-ray design, fitted to the layout's diameter rather than enlarged.
  const rayCount = 12;
  for (let i = 0; i < rayCount; i++) {
    const frac = (i + 0.5) / rayCount;
    const angle = (side === 1 ? -Math.PI / 2 : Math.PI / 2) + frac * Math.PI;
    const isLong = i % 2 === 0;
    const rayLen = radius * (isLong ? 0.60 : 0.44);
    const rayW = isLong ? 0.024 : 0.019;
    const dist = radius * 0.40 + rayLen * 0.5;
    const rx = Math.cos(angle) * dist;
    const ry = Math.sin(angle) * dist;

    parts.push({
      geometry: new THREE.ConeGeometry(rayW, rayLen, 4),
      matrix: makeTransform(rx, ry, 0.028, 0, 0, angle - Math.PI / 2, 1, 1, 0.52),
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

  // Ragged broken stone blocks around the roof hole edge
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const rx = Math.cos(ang) * (holeHalfX + 0.08 + stream.next() * 0.14);
    const rz = holeZ + Math.sin(ang) * (holeHalfZ + 0.08 + stream.next() * 0.14);
    ceilParts.push({
      geometry: new THREE.BoxGeometry(0.28 + stream.next() * 0.24, 0.22 + stream.next() * 0.14, 0.24 + stream.next() * 0.2),
      matrix: makeTransform(rx, PILLARS_BOUNDS.ceilingLevel + 0.02, rz, (stream.next() - 0.5) * 0.2, ang, (stream.next() - 0.5) * 0.2),
    });
  }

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
  // Scale UVs so the shared floor sandstone repeat (tiled for a 25 m floor) reads as monumental ashlar blocks on the pylon piers
  const surroundUv = farSurroundGeom.getAttribute('uv');
  if (surroundUv) {
    for (let i = 0; i < surroundUv.count; i++) {
      surroundUv.setXY(i, surroundUv.getX(i) * 0.25, surroundUv.getY(i) * 0.25);
    }
    surroundUv.needsUpdate = true;
  }
  disposables.push(farSurroundGeom);
  meshes.push(tagMesh(new THREE.Mesh(farSurroundGeom, materials.farDoorSurround), 'pillars_far_door_surround', 'architecture'));

  // Treasury doorway carved surround on right wall (x = 5.0, z = -39.75)
  stoneParts.push({
    geometry: new THREE.BoxGeometry(0.18, 2.25, 0.22),
    matrix: makeTransform(4.92, -2.375, -40.46),
  });
  stoneParts.push({
    geometry: new THREE.BoxGeometry(0.18, 2.25, 0.22),
    matrix: makeTransform(4.92, -2.375, -39.04),
  });
  stoneParts.push({
    geometry: new THREE.BoxGeometry(0.24, 0.34, 1.72),
    matrix: makeTransform(4.9, -1.33, -39.75),
  });

  // Carved sandstone oil troughs: stepped floor plinth, monolithic ashlar kerb, overhanging beveled coping lip
  const troughParts: GeometryPart[] = [];
  const troughMountParts: GeometryPart[] = [];
  const floorY = PILLARS_BOUNDS.floorLevel;
  for (const trough of PILLARS_OIL_TROUGHS) {
    const [tx, , tz] = trough.centre;
    const [, , tl] = trough.size;
    const aisleDir = trough.side === 'left' ? 1 : -1;
    // Shift body 2 cm toward the columns so the aisle plinth clears every mirror base cleanly
    const bodyX = tx - aisleDir * 0.02;

    // 1. Stepped floor plinth & beveled base shoe grounding the trough onto the flagstones (y ∈ [-3.50, -3.37])
    const plinthW = 0.56;
    const plinthH = 0.09;
    troughParts.push({
      geometry: new THREE.BoxGeometry(plinthW, plinthH, tl + 0.04),
      matrix: makeTransform(bodyX, floorY + plinthH * 0.5, tz),
    });
    // Angled floor-plinth shoulder bevel on the aisle face (grounds the kerb into the flagstones)
    troughParts.push({
      geometry: new THREE.BoxGeometry(0.065, 0.055, tl + 0.02),
      matrix: makeTransform(
        bodyX + aisleDir * (plinthW * 0.5 - 0.032),
        floorY + plinthH + 0.012,
        tz,
        0,
        0,
        aisleDir * 0.58,
      ),
    });

    // 2. Recessed monolithic ashlar kerb wall (y ∈ [-3.41, -2.99], low profile matching S04)
    const wallW = 0.48;
    const wallH = 0.42;
    const wallBaseY = floorY + plinthH;
    troughParts.push({
      geometry: new THREE.BoxGeometry(wallW, wallH, tl),
      matrix: makeTransform(bodyX, wallBaseY + wallH * 0.5, tz),
    });

    // Carved stone vertical ashlar piers & flush patinated-bronze masonry cramps at block joints
    const bayCount = Math.max(3, Math.round(tl / 2.2));
    const bayStep = tl / bayCount;
    const lipBaseY = wallBaseY + wallH; // -2.99
    const lipH = 0.11;
    const lipMidY = lipBaseY + lipH * 0.5; // -2.935
    const aisleCurbW = 0.185;
    const outerCurbW = 0.13;
    const aisleCurbCenterX = bodyX + aisleDir * (wallW * 0.5 - 0.02);

    for (let b = 0; b <= bayCount; b++) {
      const bz = tz - tl * 0.5 + b * bayStep;
      const pilasterZLen = b === 0 || b === bayCount ? 0.16 : 0.12;
      const clampedZ =
        b === 0 ? bz + pilasterZLen * 0.5 : b === bayCount ? bz - pilasterZLen * 0.5 : bz;
      // Subtle stepped stone buttress joint flush between plinth and coping overhang
      troughParts.push({
        geometry: new THREE.BoxGeometry(0.028, wallH - 0.015, pilasterZLen),
        matrix: makeTransform(bodyX + aisleDir * (wallW * 0.5 + 0.012), wallBaseY + wallH * 0.5, clampedZ),
      });

      // Flush bronze masonry coping cramps & base plinth anchor brackets at interior joints (skip mirror Z zones)
      if (b > 0 && b < bayCount) {
        const nearMirror = PILLARS_MIRRORS.some(
          (mir) => (mir.centre[0] < 0 ? 'left' : 'right') === trough.side && Math.abs(mir.centre[2] - clampedZ) < 0.75,
        );
        if (!nearMirror) {
          // Low bronze coping cramp straddling the overhanging stone lip joint
          troughMountParts.push({
            geometry: new THREE.BoxGeometry(0.11, 0.024, 0.085),
            matrix: makeTransform(aisleCurbCenterX + aisleDir * 0.015, lipBaseY + lipH + 0.008, clampedZ),
          });
          troughMountParts.push({
            geometry: new THREE.BoxGeometry(0.024, 0.095, 0.075),
            matrix: makeTransform(aisleCurbCenterX + aisleDir * (aisleCurbW * 0.5 + 0.006), lipMidY + 0.006, clampedZ),
          });
          // Low bronze floor-contact anchor cleat hugging the stepped plinth at the flagstones
          troughMountParts.push({
            geometry: new THREE.BoxGeometry(0.055, 0.032, 0.095),
            matrix: makeTransform(bodyX + aisleDir * (plinthW * 0.5 + 0.01), floorY + 0.016, clampedZ),
          });
          troughMountParts.push({
            geometry: new THREE.BoxGeometry(0.03, 0.085, 0.075),
            matrix: makeTransform(bodyX + aisleDir * (plinthW * 0.5 + 0.002), floorY + 0.05, clampedZ),
          });
        }
      }
    }

    // 3. Overhanging beveled stone coping lip containing the fire channel (y ∈ [-2.99, -2.88])
    // Aisle-facing overhanging coping slab (projects 7 cm proud of the recessed ashlar wall)
    troughParts.push({
      geometry: new THREE.BoxGeometry(aisleCurbW, lipH, tl + 0.05),
      matrix: makeTransform(aisleCurbCenterX, lipMidY, tz),
    });
    // Wide angled upper-edge stone bevel along the aisle lip catching warm firelight directly from the oil flames
    troughParts.push({
      geometry: new THREE.BoxGeometry(0.076, 0.052, tl + 0.045),
      matrix: makeTransform(
        aisleCurbCenterX + aisleDir * (aisleCurbW * 0.5 - 0.028),
        lipBaseY + lipH - 0.018,
        tz,
        0,
        0,
        aisleDir * 0.55,
      ),
    });
    // Under-lip carved shadow fillet tucked beneath the overhang
    troughParts.push({
      geometry: new THREE.BoxGeometry(0.05, 0.032, tl + 0.02),
      matrix: makeTransform(
        bodyX + aisleDir * (wallW * 0.5 + 0.02),
        lipBaseY - 0.014,
        tz,
      ),
    });
    // Column-side coping slab
    const outerCurbCenterX = bodyX - aisleDir * (wallW * 0.5 - outerCurbW * 0.5 + 0.01);
    troughParts.push({
      geometry: new THREE.BoxGeometry(outerCurbW, lipH, tl + 0.04),
      matrix: makeTransform(outerCurbCenterX, lipMidY, tz),
    });
    // Stepped stone end-cap coping returns at both ends of each trough segment
    const endCapW = wallW + 0.14;
    const endCapX = bodyX + aisleDir * 0.03;
    troughParts.push({
      geometry: new THREE.BoxGeometry(endCapW, lipH, 0.16),
      matrix: makeTransform(endCapX, lipMidY, tz - tl * 0.5 + 0.06),
    });
    troughParts.push({
      geometry: new THREE.BoxGeometry(endCapW, lipH, 0.16),
      matrix: makeTransform(endCapX, lipMidY, tz + tl * 0.5 - 0.06),
    });
  }

  const troughGeom = mergeGeometryParts(troughParts);
  // Monumental world-space box-projected UVs (matched to sandstoneFloor texture repeat so blocks read as large cut stone slabs, not small bricks)
  const tPos = troughGeom.getAttribute('position');
  const tNorm = troughGeom.getAttribute('normal');
  const tUv = troughGeom.getAttribute('uv');
  if (tPos && tNorm && tUv) {
    const scaleU = 0.042;
    const scaleV = 0.052;
    for (let i = 0; i < tPos.count; i++) {
      const px = tPos.getX(i);
      const py = tPos.getY(i);
      const pz = tPos.getZ(i);
      const nx = Math.abs(tNorm.getX(i));
      const ny = Math.abs(tNorm.getY(i));
      const nz = Math.abs(tNorm.getZ(i));
      if (ny >= nx && ny >= nz) {
        tUv.setXY(i, pz * scaleU, px * scaleV);
      } else if (nx >= nz) {
        tUv.setXY(i, pz * scaleU, (py - floorY) * scaleV);
      } else {
        tUv.setXY(i, px * scaleU, (py - floorY) * scaleV);
      }
    }
    tUv.needsUpdate = true;
  }
  disposables.push(troughGeom);
  meshes.push(tagMesh(new THREE.Mesh(troughGeom, materials.troughStone), 'pillars_oil_troughs', 'architecture'));

  const stoneworkGeom = mergeGeometryParts(stoneParts);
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

  const leafMeshL = tagMesh(new THREE.Mesh(leafGeomL, materials.carvedSandstone), 'pillars_far_door_left_leaf', 'door', true);
  const leafMeshR = tagMesh(new THREE.Mesh(leafGeomR, materials.carvedSandstone), 'pillars_far_door_right_leaf', 'door', true);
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
  // 7. Recessed dark oil beds inside the troughs
  // -------------------------------------------------------------------------
  const oilBedParts: GeometryPart[] = [];
  for (const trough of PILLARS_OIL_TROUGHS) {
    const [tx, , tz] = trough.centre;
    const [, , tl] = trough.size;
    const aisleDir = trough.side === 'left' ? 1 : -1;
    const bodyX = tx - aisleDir * 0.02;
    oilBedParts.push({
      geometry: new THREE.BoxGeometry(0.28, 0.04, tl - 0.28),
      matrix: makeTransform(bodyX, PILLARS_BOUNDS.floorLevel + 0.52, tz),
    });
  }
  const oilBedGeom = mergeGeometryParts(oilBedParts);
  disposables.push(oilBedGeom);
  meshes.push(tagMesh(new THREE.Mesh(oilBedGeom, materials.darkOilBed), 'pillars_oil_beds', 'prop'));

  // -------------------------------------------------------------------------
  // 8. Patinated bronze mirror stands, ceremonial braziers, wall sconce bowls + forged iron hardware
  // -------------------------------------------------------------------------
  const bronzeStaticParts: GeometryPart[] = [...troughMountParts];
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
  ];
  const bezelGeom = mergeGeometryParts(bezelParts);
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
  const ironGeom = mergeGeometryParts(ironParts);
  disposables.push(bronzeStaticGeom, ironGeom);
  meshes.push(tagMesh(new THREE.Mesh(bronzeStaticGeom, materials.patinatedBronze), 'pillars_bronze_stands_and_braziers', 'prop'));
  meshes.push(tagMesh(new THREE.Mesh(ironGeom, materials.forgedIron), 'pillars_iron_sconces', 'prop'));

  // -------------------------------------------------------------------------
  // 9. Sand drifts along plinths/troughs + instanced fallen rubble/stones + cobwebs
  // -------------------------------------------------------------------------
  const sandParts: GeometryPart[] = [];
  for (const col of PILLARS_COLUMNS) {
    const dir = col.side === 'left' ? 1 : -1;
    sandParts.push({
      geometry: new THREE.ConeGeometry(0.75 + stream.next() * 0.35, 0.18 + stream.next() * 0.12, 8),
      matrix: makeTransform(col.x + dir * 0.95, PILLARS_BOUNDS.floorLevel + 0.06, col.z + (stream.next() - 0.5) * 1.1, 0, stream.next() * Math.PI, 0, 1.3, 1.0, 1.6),
    });
  }
  // Sand banks along base of far door and trough edges
  for (let i = 0; i < 6; i++) {
    const sx = (i % 2 === 0 ? -1 : 1) * (2.15 + stream.next() * 0.25);
    const sz = -30.5 - i * 3.8;
    sandParts.push({
      geometry: new THREE.ConeGeometry(0.65 + stream.next() * 0.3, 0.12 + stream.next() * 0.08, 7),
      matrix: makeTransform(sx, PILLARS_BOUNDS.floorLevel + 0.04, sz, 0, stream.next() * Math.PI, 0, 0.9, 1.0, 2.2),
    });
  }
  const sandGeom = mergeGeometryParts(sandParts);
  disposables.push(sandGeom);
  meshes.push(tagMesh(new THREE.Mesh(sandGeom, materials.sandDrift), 'pillars_sand_drifts', 'prop'));

  // Instanced small stones & floor rubble scattered across flagstones
  const debrisGeom = new THREE.DodecahedronGeometry(0.065, 0);
  disposables.push(debrisGeom);
  const debrisMesh = new THREE.InstancedMesh(debrisGeom, materials.carvedSandstone, cfg.debrisCount);
  for (let i = 0; i < cfg.debrisCount; i++) {
    const rx = (stream.next() - 0.5) * 4.4;
    const rz = -28.8 - stream.next() * 23.4;
    const s = 0.5 + stream.next() * 1.4;
    debrisMesh.setMatrixAt(
      i,
      makeTransform(rx, PILLARS_BOUNDS.floorLevel + 0.03 * s, rz, stream.next() * 3, stream.next() * 3, stream.next() * 3, s * 1.2, s * 0.65, s),
    );
  }
  debrisMesh.instanceMatrix.needsUpdate = true;
  meshes.push(tagMesh(debrisMesh, 'pillars_floor_debris', 'prop'));

  // Gossamer cobwebs around column bases and oil trough ends
  const webParts: GeometryPart[] = [];
  for (const col of PILLARS_COLUMNS) {
    const dir = col.side === 'left' ? 1 : -1;
    webParts.push({
      geometry: new THREE.PlaneGeometry(0.95, 0.65),
      matrix: makeTransform(col.x + dir * 0.85, PILLARS_BOUNDS.floorLevel + 0.38, col.z + 0.68, 0.15, dir * 0.55, 0.2),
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
    flameSeeds.push({
      x: -2.55 + (stream.next() - 0.5) * 0.16,
      y: -2.68,
      z: -29.4 - frac * 22.2,
      phase: stream.next() * Math.PI * 2,
      scaleX: 0.85 + stream.next() * 0.45,
      scaleY: 0.85 + stream.next() * 0.65,
      isTrough: true,
    });
  }

  // Right oil trough flames (split around the 1.4 m Treasury doorway gap z ∈ [-40.45, -39.05])
  const nearRightCount = Math.floor(cfg.flameCountPerSide * 0.46);
  const farRightCount = cfg.flameCountPerSide - nearRightCount;
  for (let i = 0; i < nearRightCount; i++) {
    const frac = (i + 0.5) / nearRightCount;
    flameSeeds.push({
      x: 2.55 + (stream.next() - 0.5) * 0.16,
      y: -2.68,
      z: -29.3 - frac * 9.4,
      phase: stream.next() * Math.PI * 2,
      scaleX: 0.85 + stream.next() * 0.45,
      scaleY: 0.85 + stream.next() * 0.65,
      isTrough: true,
    });
  }
  for (let i = 0; i < farRightCount; i++) {
    const frac = (i + 0.5) / farRightCount;
    flameSeeds.push({
      x: 2.55 + (stream.next() - 0.5) * 0.16,
      y: -2.68,
      z: -40.75 - frac * 10.9,
      phase: stream.next() * Math.PI * 2,
      scaleX: 0.85 + stream.next() * 0.45,
      scaleY: 0.85 + stream.next() * 0.65,
      isTrough: true,
    });
  }

  // Sconce and brazier flames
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
  for (const br of PILLARS_BRAZIERS) {
    flameSeeds.push({
      x: br.flamePos[0],
      y: br.flamePos[1],
      z: br.flamePos[2],
      phase: stream.next() * Math.PI * 2,
      scaleX: 1.05,
      scaleY: 1.15,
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
  // 11. Volumetric sun shaft from roof hole + pale-gold mirror-to-seal light beams
  // -------------------------------------------------------------------------
  const sunShaftGeom = mergeGeometryParts([
    makeBeamPart(PILLARS_LIGHTING.roofShaft.origin, PILLARS_LIGHTING.roofShaft.target, 0.68, 1.08, 16),
    makeBeamPart(PILLARS_LIGHTING.roofShaft.origin, PILLARS_LIGHTING.roofShaft.target, 0.34, 0.52, 12),
  ]);
  disposables.push(sunShaftGeom);
  const sunShaftMesh = tagMesh(new THREE.Mesh(sunShaftGeom, materials.sunShaft), 'pillars_sun_shaft', 'effect', true);
  meshes.push(sunShaftMesh);

  // Mirror-to-mirror pale gold beam path landing on the far door gold sun seal
  const m0Head: readonly [number, number, number] = [2.0, -2.05, -32.337];
  const m1Head: readonly [number, number, number] = [-1.867, -2.07, -37.996];
  const m2Head: readonly [number, number, number] = [2.0, -2.09, -38.382];
  const m3Head: readonly [number, number, number] = [2.0, -2.14, -44.993];
  const sealHit: readonly [number, number, number] = [0.0, -1.65, -52.92];

  const mirrorBeamGeom = mergeGeometryParts([
    makeBeamPart(m0Head, m1Head, 0.14, 0.16, 10),
    makeBeamPart(m1Head, m2Head, 0.14, 0.15, 10),
    makeBeamPart(m2Head, m3Head, 0.13, 0.15, 10),
    makeBeamPart(m3Head, sealHit, 0.13, 0.24, 10),
  ]);
  disposables.push(mirrorBeamGeom);
  const mirrorBeamMesh = tagMesh(new THREE.Mesh(mirrorBeamGeom, materials.mirrorBeam), 'pillars_mirror_beams', 'effect', true);
  meshes.push(mirrorBeamMesh);

  // -------------------------------------------------------------------------
  // 12. Floating dust motes concentrated in the sun shaft and firelight pools
  // -------------------------------------------------------------------------
  const dustMoteSeeds: DustMoteSeed[] = [];
  for (let i = 0; i < cfg.dustMoteCount; i++) {
    const inShaft = i < Math.floor(cfg.dustMoteCount * 0.55);
    let mx: number;
    let my: number;
    let mz: number;
    if (inShaft) {
      const t = stream.next();
      mx = PILLARS_LIGHTING.roofShaft.origin[0] * (1 - t) + PILLARS_LIGHTING.roofShaft.target[0] * t + (stream.next() - 0.5) * 1.6;
      my = PILLARS_LIGHTING.roofShaft.origin[1] * (1 - t) + PILLARS_LIGHTING.roofShaft.target[1] * t + (stream.next() - 0.5) * 0.8;
      mz = PILLARS_LIGHTING.roofShaft.origin[2] * (1 - t) + PILLARS_LIGHTING.roofShaft.target[2] * t + (stream.next() - 0.5) * 1.6;
    } else {
      mx = (stream.next() - 0.5) * 5.2;
      my = PILLARS_BOUNDS.floorLevel + 0.35 + stream.next() * 4.5;
      mz = -29.5 - stream.next() * 22.0;
    }
    dustMoteSeeds.push({
      baseX: mx,
      baseY: my,
      baseZ: mz,
      phase: stream.next() * Math.PI * 2,
      speed: 0.35 + stream.next() * 0.65,
      size: 0.014 + stream.next() * 0.022,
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
