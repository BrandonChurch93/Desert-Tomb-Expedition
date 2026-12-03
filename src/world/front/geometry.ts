// Pure Three.js BufferGeometry utilities and procedural builders for Area 2 (The canyon and the tomb front).
// 100% deterministic from SeededRandom, zero Math.random, zero external assets, zero bpy.

import * as THREE from 'three';
import { SeededRandom } from '../../core/random';
import type { FrontMaterials } from './materials';
import {
  FRONT_AREA_ID,
  FRONT_LOOSE_ROCKS,
  FRONT_SEATED_FIGURES,
  FRONT_SOLIDS,
  FRONT_TIER_CONFIG,
  FRONT_UNIT,
  type FrontTier,
} from './spec';

const DEG2RAD = Math.PI / 180;

export interface GeometryPart {
  geometry: THREE.BufferGeometry;
  matrix?: THREE.Matrix4;
}

export interface SandWispHandle {
  readonly mesh: THREE.Mesh;
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly fallSpan: number;
  readonly speed: number;
  readonly phase: number;
  readonly swayAmp: number;
}

export interface FrontGeometryBuild {
  readonly meshes: THREE.Mesh[];
  readonly entrySlab: THREE.Mesh;
  readonly sealSocket: THREE.Mesh;
  readonly sandWisps: SandWispHandle[];
  readonly disposables: Array<{ dispose(): void }>;
}

/**
 * Merges an array of BufferGeometries (with optional transforms) into one non-indexed
 * BufferGeometry with position, normal, and uv attributes. Disposes all input geometries.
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

/** Convenience helper to build a TRS matrix with YXZ rotation order (matching world/layout.json). */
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

/** Counts triangles in a single BufferGeometry. */
export function countGeometryTriangles(g: THREE.BufferGeometry): number {
  if (g.index) return Math.floor(g.index.count / 3);
  const pos = g.attributes.position;
  return pos ? Math.floor(pos.count / 3) : 0;
}

function tagFrontMesh(
  mesh: THREE.Mesh,
  solidName: string,
  kind: string,
  moves = false,
): THREE.Mesh {
  mesh.userData = {
    isStandIn: false,
    standin: false,
    unit: FRONT_UNIT,
    areaId: FRONT_AREA_ID,
    solidName,
    kind,
    moves,
  };
  return mesh;
}

/** Builds a five-point relief star geometry centred at the origin in XY, extruded along +Z. */
function createReliefStarGeometry(outerR: number, innerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.2,
    bevelSize: outerR * 0.08,
    bevelSegments: 1,
  });
  geom.translate(0, 0, -depth * 0.5);
  return geom;
}

/** Deterministically perturbs a rock geometry while keeping vertices within its target size envelope. */
function createSculptedRockGeometry(
  sx: number,
  sy: number,
  sz: number,
  detail: number,
  rng: SeededRandom,
  rockIndex: number,
): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.5, detail);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const stream = rng.fresh(`front.rock.${rockIndex}`);
  const phaseA = stream.range(0, Math.PI * 2);
  const phaseB = stream.range(0, Math.PI * 2);
  const phaseC = stream.range(0, Math.PI * 2);

  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);

    const n =
      0.86 +
      0.1 * Math.sin(vx * 7.2 + phaseA) * Math.cos(vz * 6.4 + phaseB) +
      0.06 * Math.sin(vy * 9.5 + phaseC);
    vx *= sx * n;
    vy *= sy * n;
    vz *= sz * n;
    // Slightly flatten bottom face so boulder seats naturally into sand
    if (vy < -sy * 0.34) {
      vy = -sy * 0.34 + (vy + sy * 0.34) * 0.35;
    }
    pos.setXYZ(i, vx, vy, vz);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** Builds the canyon floor, court ground, wind-blown sand drifts, and weathered threshold steps. */
function buildGroundAndDrifts(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const segs = FRONT_TIER_CONFIG[tier].terrainSegments;
  const sandStream = rng.stream('front.sand');
  const p0 = sandStream.range(0, Math.PI * 2);
  const p1 = sandStream.range(0, Math.PI * 2);

  const sandParts: GeometryPart[] = [];

  // 1. Straight canyon & court floor (exact layout bounds: [0, -1.35, 11.0], [7.0, 0.3, 22.0])
  const straightFloor = new THREE.BoxGeometry(
    FRONT_SOLIDS.canyonCourtGround.size[0],
    FRONT_SOLIDS.canyonCourtGround.size[1],
    FRONT_SOLIDS.canyonCourtGround.size[2],
    Math.max(4, Math.floor(segs / 2)),
    1,
    segs,
  );
  // Subtle sand undulation on interior top vertices (edges pinned so bounds remain exact)
  const sfPos = straightFloor.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sfPos.count; i++) {
    const x = sfPos.getX(i);
    const y = sfPos.getY(i);
    const z = sfPos.getZ(i);
    if (y > 0 && Math.abs(x) < 3.2 && Math.abs(z) < 10.6) {
      const ripple = Math.sin(z * 0.85 + p0) * 0.035 + Math.cos(x * 1.1 + z * 0.4 + p1) * 0.02;
      sfPos.setY(i, y + ripple);
    }
  }
  straightFloor.computeVertexNormals();
  sandParts.push({
    geometry: straightFloor,
    matrix: makeTransform(
      FRONT_SOLIDS.canyonCourtGround.centre[0],
      FRONT_SOLIDS.canyonCourtGround.centre[1],
      FRONT_SOLIDS.canyonCourtGround.centre[2],
    ),
  });

  // 2. Bent canyon floor leg (35° turn out to canyon mouth)
  const bentFloor = new THREE.BoxGeometry(
    FRONT_SOLIDS.canyonBentGround.size[0],
    FRONT_SOLIDS.canyonBentGround.size[1],
    FRONT_SOLIDS.canyonBentGround.size[2],
    4,
    1,
    Math.max(6, Math.floor(segs / 2)),
  );
  sandParts.push({
    geometry: bentFloor,
    matrix: makeTransform(
      FRONT_SOLIDS.canyonBentGround.centre[0],
      FRONT_SOLIDS.canyonBentGround.centre[1],
      FRONT_SOLIDS.canyonBentGround.centre[2],
      0,
      FRONT_SOLIDS.canyonBentGround.turnYDeg * DEG2RAD,
      0,
    ),
  });

  const groundGeom = mergeGeometryParts(sandParts);
  const groundMesh = tagFrontMesh(
    new THREE.Mesh(groundGeom, materials.rippledSand),
    'Canyon and court ground',
    'floor',
  );
  groundMesh.name = 'front_canyon_court_ground';
  groundMesh.receiveShadow = true;

  // 3. Wind-blown sand drifts (tilted ramp up to threshold + high right drift burying right guardian)
  const driftParts: GeometryPart[] = [];

  const mainDrift = new THREE.BoxGeometry(
    FRONT_SOLIDS.sandDriftMain.size[0],
    FRONT_SOLIDS.sandDriftMain.size[1],
    FRONT_SOLIDS.sandDriftMain.size[2],
    segs,
    2,
    segs,
  );
  const mdPos = mainDrift.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < mdPos.count; i++) {
    const x = mdPos.getX(i);
    const y = mdPos.getY(i);
    const z = mdPos.getZ(i);
    if (y > 0) {
      // Wind-swept dune crest rising slightly toward the right side (+x)
      const rightRise = Math.max(0, (x + 1.0) / 4.5) * 0.14;
      const windWave = Math.sin(z * 1.45 + x * 0.55 + p0) * 0.045;
      mdPos.setY(i, y + rightRise + windWave);
    }
  }
  mainDrift.computeVertexNormals();
  driftParts.push({
    geometry: mainDrift,
    matrix: makeTransform(
      FRONT_SOLIDS.sandDriftMain.centre[0],
      FRONT_SOLIDS.sandDriftMain.centre[1],
      FRONT_SOLIDS.sandDriftMain.centre[2],
      FRONT_SOLIDS.sandDriftMain.tiltXDeg * DEG2RAD,
      0,
      0,
    ),
  });

  // High right-side drift burying the right seated figure to the lap
  const highDrift = new THREE.BoxGeometry(
    FRONT_SOLIDS.sandDriftRightHigh.size[0],
    FRONT_SOLIDS.sandDriftRightHigh.size[1],
    FRONT_SOLIDS.sandDriftRightHigh.size[2],
    Math.max(8, Math.floor(segs / 2)),
    3,
    Math.max(8, Math.floor(segs / 2)),
  );
  const hdPos = highDrift.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hdPos.count; i++) {
    const x = hdPos.getX(i);
    const y = hdPos.getY(i);
    const z = hdPos.getZ(i);
    if (y > 0) {
      // Slope smoothly down toward the centre aisle (-x) and outward (+z)
      const nx = (x + 1.375) / 2.75; // 0 at aisle edge, 1 at right cliff
      const nz = (z + 1.45) / 2.9; // 0 at tomb face, 1 toward court
      const taper = Math.pow(nx, 0.72) * (1 - nz * 0.55);
      const ridge = Math.sin(z * 1.8 + p1) * 0.05;
      hdPos.setY(i, -0.75 + 1.5 * Math.max(0.18, taper) + ridge);
    }
  }
  highDrift.computeVertexNormals();
  driftParts.push({
    geometry: highDrift,
    matrix: makeTransform(
      FRONT_SOLIDS.sandDriftRightHigh.centre[0],
      FRONT_SOLIDS.sandDriftRightHigh.centre[1],
      FRONT_SOLIDS.sandDriftRightHigh.centre[2],
    ),
  });

  const driftGeom = mergeGeometryParts(driftParts);
  const driftMesh = tagFrontMesh(
    new THREE.Mesh(driftGeom, materials.rippledSand),
    'Sand drift up to the door',
    'floor',
  );
  driftMesh.name = 'front_sand_drifts';
  driftMesh.receiveShadow = true;

  // 4. Weathered sandstone entry steps partially emerging beneath the wind-blown sand drift
  const stepParts: GeometryPart[] = [];
  const stepSpecs = [
    { y: -0.08, z: 0.62, w: 1.65, h: 0.16, d: 0.52 },
    { y: -0.24, z: 1.18, w: 1.95, h: 0.16, d: 0.56 },
    { y: -0.4, z: 1.78, w: 2.25, h: 0.16, d: 0.58 },
  ];
  for (let i = 0; i < stepSpecs.length; i++) {
    const st = stepSpecs[i];
    const tiltZ = sandStream.range(-0.012, 0.012);
    stepParts.push({
      geometry: new THREE.BoxGeometry(st.w, st.h, st.d),
      matrix: makeTransform(0, st.y, st.z, 0, 0, tiltZ),
    });
  }
  const stepsGeom = mergeGeometryParts(stepParts);
  const stepsMesh = tagFrontMesh(
    new THREE.Mesh(stepsGeom, materials.weatheredStepStone),
    'Weathered tomb entry steps',
    'step',
  );
  stepsMesh.name = 'front_entry_steps';
  stepsMesh.receiveShadow = true;
  stepsMesh.castShadow = true;

  return {
    meshes: [groundMesh, driftMesh, stepsMesh],
    disposables: [groundGeom, driftGeom, stepsGeom],
  };
}

/** Builds the layered red sandstone cliff tie-ins, court walls, and dark water-worn slot canyon walls. */
function buildCliffAndCanyonWalls(
  materials: FrontMaterials,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const cliffStream = rng.stream('front.cliff');
  const cliffParts: GeometryPart[] = [];

  // 1. Court rock walls left & right (world/layout.json Area 2)
  cliffParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.courtWallLeft.size),
    matrix: makeTransform(...FRONT_SOLIDS.courtWallLeft.centre),
  });
  cliffParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.courtWallRight.size),
    matrix: makeTransform(...FRONT_SOLIDS.courtWallRight.centre),
  });

  // 2. Cliff tie-ins framing the recessed carved tomb front (left, right, over)
  cliffParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.cliffLeftRecess.size),
    matrix: makeTransform(...FRONT_SOLIDS.cliffLeftRecess.centre),
  });
  cliffParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.cliffRightRecess.size),
    matrix: makeTransform(...FRONT_SOLIDS.cliffRightRecess.centre),
  });
  cliffParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.cliffOverRecess.size),
    matrix: makeTransform(...FRONT_SOLIDS.cliffOverRecess.centre),
  });

  // 3. Stratified red-rock horizontal ledges & overhangs above the carved tomb front (S02 silhouette)
  const strataHeights = [4.05, 4.9, 5.85, 6.95, 8.2, 9.6];
  for (let i = 0; i < strataHeights.length; i++) {
    const y = strataHeights[i];
    const w = 5.4 + cliffStream.range(-0.4, 0.8);
    const h = 0.55 + cliffStream.range(0.0, 0.35);
    const d = 0.65 + (i % 2) * 0.25 + cliffStream.range(0.0, 0.25);
    const xOff = cliffStream.range(-0.35, 0.35);
    cliffParts.push({
      geometry: new THREE.BoxGeometry(w, h, d),
      matrix: makeTransform(xOff, y, 0.95 + d * 0.25, 0, cliffStream.range(-0.04, 0.04), cliffStream.range(-0.02, 0.02)),
    });
  }

  // Side buttress strata framing the court walls
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const z = 1.6 + k * 1.85;
      const h = 5.0 + k * 2.2 + cliffStream.range(0.0, 1.5);
      const w = 0.65 + cliffStream.range(0.0, 0.45);
      cliffParts.push({
        geometry: new THREE.BoxGeometry(w, h, 1.9),
        matrix: makeTransform(
          side * (3.42 - w * 0.25),
          -1.2 + h * 0.5,
          z,
          0,
          side * cliffStream.range(-0.08, 0.08),
          side * 0.04,
        ),
      });
    }
  }

  const cliffGeom = mergeGeometryParts(cliffParts);
  const cliffMesh = tagFrontMesh(
    new THREE.Mesh(cliffGeom, materials.layeredRedCliff),
    'Red layered sandstone cliffs and recess tie-ins',
    'rock',
  );
  cliffMesh.name = 'front_cliff_tie_ins';
  cliffMesh.castShadow = true;
  cliffMesh.receiveShadow = true;

  // 4. Dark water-worn slot canyon walls (straight leg z ∈ [10, 22] + 35° bent leg to mouth)
  const canyonParts: GeometryPart[] = [];
  const wallHeight = 16.0;
  const wallCenterY = -1.2 + wallHeight * 0.5;

  // Straight canyon leg (z = 10 to z = 22, inner faces at x = ±1.25 m)
  for (const side of [-1, 1]) {
    for (let seg = 0; seg < 6; seg++) {
      const zCenter = 11.0 + seg * 2.0;
      const inOut = cliffStream.range(-0.14, 0.14);
      const thickness = 2.4;
      const xCenter = side * (1.25 + thickness * 0.5 + inOut);
      canyonParts.push({
        geometry: new THREE.BoxGeometry(thickness, wallHeight, 2.25),
        matrix: makeTransform(
          xCenter,
          wallCenterY,
          zCenter,
          0,
          side * cliffStream.range(-0.07, 0.07),
          side * cliffStream.range(-0.03, 0.03),
        ),
      });
    }
  }

  // Bent canyon leg (8 m long at 35° turn about +y, centred near [2.065, -1.2, 24.949])
  const bendRad = FRONT_SOLIDS.canyonBentGround.turnYDeg * DEG2RAD;
  const sinB = Math.sin(bendRad);
  const cosB = Math.cos(bendRad);
  for (const side of [-1, 1]) {
    const lateralOffset = side * (1.25 + 1.2);
    const wx = FRONT_SOLIDS.canyonBentGround.centre[0] + lateralOffset * cosB;
    const wz = FRONT_SOLIDS.canyonBentGround.centre[2] - lateralOffset * sinB;
    canyonParts.push({
      geometry: new THREE.BoxGeometry(2.4, wallHeight, FRONT_SOLIDS.canyonBentGround.size[2]),
      matrix: makeTransform(wx, wallCenterY, wz, 0, bendRad, 0),
    });
  }

  const canyonGeom = mergeGeometryParts(canyonParts);
  const canyonMesh = tagFrontMesh(
    new THREE.Mesh(canyonGeom, materials.canyonRock),
    'Slot canyon walls',
    'rock',
  );
  canyonMesh.name = 'front_slot_canyon_walls';
  canyonMesh.castShadow = true;
  canyonMesh.receiveShadow = true;

  return {
    meshes: [cliffMesh, canyonMesh],
    disposables: [cliffGeom, canyonGeom],
  };
}

/**
 * Builds the monumental carved sandstone pylon facade, recessed doorframe, star frieze (11 five-point stars),
 * winged solar lintel relief, and weathered flanking obelisk pilasters.
 */
function buildPylonFacade(
  materials: FrontMaterials,
  tier: FrontTier,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const radSegs = FRONT_TIER_CONFIG[tier].radialSegments;
  const facadeParts: GeometryPart[] = [];

  // Core carved face walls (left, right, lintel from world/layout.json)
  facadeParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.carvedFaceLeft.size),
    matrix: makeTransform(...FRONT_SOLIDS.carvedFaceLeft.centre),
  });
  facadeParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.carvedFaceRight.size),
    matrix: makeTransform(...FRONT_SOLIDS.carvedFaceRight.centre),
  });
  facadeParts.push({
    geometry: new THREE.BoxGeometry(...FRONT_SOLIDS.lintelAndFrieze.size),
    matrix: makeTransform(...FRONT_SOLIDS.lintelAndFrieze.centre),
  });

  // Recessed stepped doorway jambs framing the 1.2 m × 3.2 m opening
  for (const side of [-1, 1]) {
    facadeParts.push({
      geometry: new THREE.BoxGeometry(0.18, 3.32, 0.42),
      matrix: makeTransform(side * 0.69, 1.66, 0.22),
    });
    // Inner recessed reveal lip
    facadeParts.push({
      geometry: new THREE.BoxGeometry(0.08, 3.24, 0.36),
      matrix: makeTransform(side * 0.62, 1.62, 0.19),
    });
  }
  // Stepped doorway architrave header & top pylon cornice moulding
  facadeParts.push({
    geometry: new THREE.BoxGeometry(1.56, 0.18, 0.44),
    matrix: makeTransform(0, 3.29, 0.23),
  });
  facadeParts.push({
    geometry: new THREE.BoxGeometry(4.42, 0.16, 0.46),
    matrix: makeTransform(0, 3.74, 0.28),
  });
  facadeParts.push({
    geometry: new THREE.BoxGeometry(4.36, 0.08, 0.38),
    matrix: makeTransform(0, 3.34, 0.26),
  });

  // Weathered flanking obelisk pilasters / engaged columns at outer pylon recess edges (x = ±2.06)
  for (const side of [-1, 1]) {
    const ox = side * 2.06;
    const oz = 0.42;
    // Stepped base plinth
    facadeParts.push({
      geometry: new THREE.BoxGeometry(0.42, 0.55, 0.42),
      matrix: makeTransform(ox, -0.35, oz),
    });
    // Tapered weathered sandstone obelisk-pilaster shaft (4-sided frustum)
    facadeParts.push({
      geometry: new THREE.CylinderGeometry(0.15, 0.22, 3.35, 4),
      matrix: makeTransform(ox, 1.58, oz, 0, Math.PI / 4, 0),
    });
    // Carved torus collar & flared capital neck
    facadeParts.push({
      geometry: new THREE.BoxGeometry(0.32, 0.12, 0.32),
      matrix: makeTransform(ox, 3.28, oz),
    });
    // Pyramidion obelisk cap
    facadeParts.push({
      geometry: new THREE.ConeGeometry(0.2, 0.34, 4),
      matrix: makeTransform(ox, 3.51, oz, 0, Math.PI / 4, 0),
    });
  }

  const facadeGeom = mergeGeometryParts(facadeParts);
  const facadeMesh = tagFrontMesh(
    new THREE.Mesh(facadeGeom, materials.carvedSandstone),
    'Tomb front carved pylon facade and flanking obelisks',
    'wall',
  );
  facadeMesh.name = 'front_pylon_facade';
  facadeMesh.castShadow = true;
  facadeMesh.receiveShadow = true;

  // High-relief star frieze (11 five-point stars) + winged solar lintel relief
  const reliefParts: GeometryPart[] = [];
  const { friezeWidth, starCount } = FRONT_SOLIDS.lintelAndFrieze;
  const starSpan = friezeWidth - 0.5;
  for (let i = 0; i < starCount; i++) {
    const t = starCount > 1 ? i / (starCount - 1) : 0.5;
    const sx = -starSpan * 0.5 + t * starSpan;
    reliefParts.push({
      geometry: createReliefStarGeometry(0.125, 0.052, 0.06),
      matrix: makeTransform(sx, 3.53, 0.34),
    });
  }

  // Winged solar lintel relief directly above the doorway (y = 3.28, z = 0.46)
  // Central solar disc boss
  reliefParts.push({
    geometry: new THREE.CylinderGeometry(0.13, 0.145, 0.07, radSegs),
    matrix: makeTransform(0, 3.28, 0.45, Math.PI / 2, 0, 0),
  });
  // Flanking swept sandstone wings (3 feather tiers per side)
  for (const side of [-1, 1]) {
    const tiers = [
      { x: 0.34, y: 3.31, w: 0.46, h: 0.06, rz: -side * 0.06 },
      { x: 0.39, y: 3.255, w: 0.54, h: 0.05, rz: -side * 0.1 },
      { x: 0.31, y: 3.205, w: 0.38, h: 0.042, rz: -side * 0.13 },
    ];
    for (const wt of tiers) {
      reliefParts.push({
        geometry: new THREE.BoxGeometry(wt.w, wt.h, 0.055),
        matrix: makeTransform(side * wt.x, wt.y, 0.45, 0, 0, wt.rz),
      });
    }
  }

  const reliefGeom = mergeGeometryParts(reliefParts);
  const reliefMesh = tagFrontMesh(
    new THREE.Mesh(reliefGeom, materials.carvedReliefLight),
    'Star frieze and winged solar lintel relief',
    'wall',
  );
  reliefMesh.name = 'front_star_frieze_and_solar_lintel';
  reliefMesh.castShadow = true;
  reliefMesh.receiveShadow = true;

  return {
    meshes: [facadeMesh, reliefMesh],
    disposables: [facadeGeom, reliefGeom],
  };
}

/** Builds the two monumental seated carved sandstone guardian figures with rayed sun headdresses. */
function buildSeatedFigures(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const radSegs = Math.max(8, Math.floor(FRONT_TIER_CONFIG[tier].radialSegments * 0.75));
  const figStream = rng.stream('front.figures');
  const parts: GeometryPart[] = [];

  for (const spec of FRONT_SEATED_FIGURES) {
    const [cx, cy, cz] = spec.centre;
    // Foot base is at cy - 1.8 = -1.2 m (court floor), crown top at cy + 1.8 = +2.4 m
    const baseY = cy - spec.size[1] * 0.5;
    const yaw = spec.side === 'left' ? 0.04 : -0.04;
    const wearShift = figStream.range(-0.02, 0.02);

    // Carved stone throne block behind & beneath seated figure
    parts.push({
      geometry: new THREE.BoxGeometry(1.18, 1.35, 0.96),
      matrix: makeTransform(cx, baseY + 0.68, cz - 0.16, 0, yaw, 0),
    });
    // Throne high back slab
    parts.push({
      geometry: new THREE.BoxGeometry(1.14, 2.15, 0.24),
      matrix: makeTransform(cx, baseY + 1.55, cz - 0.54, 0, yaw, 0),
    });

    // Seated thighs, knees, and vertical shins/feet
    for (const legSide of [-1, 1]) {
      const lx = cx + legSide * 0.3;
      // Thigh extending forward (+z)
      parts.push({
        geometry: new THREE.BoxGeometry(0.36, 0.34, 0.72),
        matrix: makeTransform(lx, baseY + 1.24, cz + 0.18, 0, yaw, 0),
      });
      // Shin descending vertically from knee
      parts.push({
        geometry: new THREE.CylinderGeometry(0.16, 0.145, 1.05, radSegs),
        matrix: makeTransform(lx, baseY + 0.62, cz + 0.48),
      });
      // Foot block
      parts.push({
        geometry: new THREE.BoxGeometry(0.28, 0.18, 0.42),
        matrix: makeTransform(lx, baseY + 0.09, cz + 0.54),
      });
    }

    // Broad sculpted torso & chest
    parts.push({
      geometry: new THREE.CylinderGeometry(0.46, 0.38, 1.12, radSegs),
      matrix: makeTransform(cx, baseY + 1.88, cz - 0.08, 0, yaw, 0, 1.12, 1.0, 0.72),
    });
    // Broad shoulder mantle
    parts.push({
      geometry: new THREE.BoxGeometry(1.16, 0.32, 0.52),
      matrix: makeTransform(cx, baseY + 2.34, cz - 0.08, 0, yaw, 0),
    });

    // Upper arms descending & forearms resting on knees/lap
    for (const armSide of [-1, 1]) {
      const ax = cx + armSide * 0.52;
      parts.push({
        geometry: new THREE.CylinderGeometry(0.14, 0.125, 0.76, radSegs),
        matrix: makeTransform(ax, baseY + 1.94, cz - 0.02, 0.14, 0, armSide * 0.08),
      });
      // Forearm & hand resting on thigh
      parts.push({
        geometry: new THREE.CylinderGeometry(0.115, 0.1, 0.62, radSegs),
        matrix: makeTransform(cx + armSide * 0.38, baseY + 1.46, cz + 0.28, Math.PI * 0.44, -armSide * 0.25, 0),
      });
    }

    // Neck & helmeted head
    parts.push({
      geometry: new THREE.CylinderGeometry(0.16, 0.2, 0.24, radSegs),
      matrix: makeTransform(cx, baseY + 2.58, cz - 0.04),
    });
    const headY = baseY + 2.92;
    parts.push({
      geometry: new THREE.CylinderGeometry(0.21, 0.23, 0.54, radSegs),
      matrix: makeTransform(cx, headY, cz + 0.02, 0, yaw, 0, 0.92, 1.0, 1.04),
    });
    // Helmet dome cap
    parts.push({
      geometry: new THREE.SphereGeometry(0.225, radSegs, Math.max(6, Math.floor(radSegs / 2))),
      matrix: makeTransform(cx, headY + 0.24, cz + 0.02, 0, 0, 0, 0.95, 0.85, 1.0),
    });
    // Sculpted brow ridge & nose bridge for clear raking-light face silhouette
    parts.push({
      geometry: new THREE.BoxGeometry(0.32, 0.08, 0.12),
      matrix: makeTransform(cx, headY + 0.08, cz + 0.22),
    });
    parts.push({
      geometry: new THREE.BoxGeometry(0.08, 0.16, 0.12),
      matrix: makeTransform(cx, headY - 0.02, cz + 0.24),
    });

    // Iconic 17-ray sandstone sun headdress fanning around the head
    const rayCount = 17;
    for (let r = 0; r < rayCount; r++) {
      const frac = r / (rayCount - 1);
      const angle = (-0.58 + frac * 1.16) * Math.PI; // -104° to +104° fan
      const rayLen = 0.52 + Math.cos(angle * 0.9) * 0.12 + wearShift * ((r % 3) - 1);
      const radius = 0.26 + rayLen * 0.46;
      const rxPos = cx + Math.sin(angle) * radius;
      const ryPos = headY + 0.14 + Math.cos(angle) * radius;
      parts.push({
        geometry: new THREE.ConeGeometry(0.046, rayLen, 4),
        matrix: makeTransform(rxPos, ryPos, cz - 0.08, 0, 0, -angle),
      });
    }
  }

  const figGeom = mergeGeometryParts(parts);
  const figMesh = tagFrontMesh(
    new THREE.Mesh(figGeom, materials.carvedReliefLight),
    'Seated stone guardian figures with rayed headdresses',
    'statue',
  );
  figMesh.name = 'front_seated_guardians';
  figMesh.castShadow = true;
  figMesh.receiveShadow = true;

  return {
    meshes: [figMesh],
    disposables: [figGeom],
  };
}

/**
 * Builds the massive stone entry door slab (`entrySlab`) and its bronze-inlaid sun-disc seal socket (`sealSocket`).
 * `sealSocket` is parented to `entrySlab` at local [0, -0.7, 0.17] so world rest centre is [0, 0.9, 0.32]
 * and lowering `entrySlab.position.y` descends the entire slab + socket together.
 */
function buildEntrySlabAndSealSocket(
  materials: FrontMaterials,
  tier: FrontTier,
): {
  entrySlab: THREE.Mesh;
  sealSocket: THREE.Mesh;
  meshes: THREE.Mesh[];
  disposables: Array<{ dispose(): void }>;
} {
  const radSegs = FRONT_TIER_CONFIG[tier].radialSegments;
  const [sw, sh, sd] = FRONT_SOLIDS.entrySlab.size;
  const slabParts: GeometryPart[] = [];

  // Core monolithic door slab centred at local [0, 0, 0] matching [1.2, 3.2, 0.3]
  slabParts.push({
    geometry: new THREE.BoxGeometry(sw, sh, sd),
    matrix: makeTransform(0, 0, 0),
  });
  // Recessed carved sandstone border pilasters & cross-bars on front face (+z)
  for (const side of [-1, 1]) {
    slabParts.push({
      geometry: new THREE.BoxGeometry(0.12, sh - 0.16, 0.04),
      matrix: makeTransform(side * (sw * 0.5 - 0.08), 0, sd * 0.5 - 0.01),
    });
  }
  slabParts.push({
    geometry: new THREE.BoxGeometry(sw - 0.12, 0.14, 0.04),
    matrix: makeTransform(0, sh * 0.5 - 0.09, sd * 0.5 - 0.01),
  });
  slabParts.push({
    geometry: new THREE.BoxGeometry(sw - 0.12, 0.14, 0.04),
    matrix: makeTransform(0, 0.12, sd * 0.5 - 0.01),
  });
  slabParts.push({
    geometry: new THREE.BoxGeometry(sw - 0.12, 0.16, 0.04),
    matrix: makeTransform(0, -sh * 0.5 + 0.1, sd * 0.5 - 0.01),
  });

  const slabGeom = mergeGeometryParts(slabParts);
  const entrySlab = tagFrontMesh(
    new THREE.Mesh(slabGeom, materials.carvedSandstone),
    'Door slab with the socket ring',
    'wall',
    true,
  );
  entrySlab.name = 'front_entry_slab';
  entrySlab.position.set(...FRONT_SOLIDS.entrySlab.centre);
  entrySlab.castShadow = true;
  entrySlab.receiveShadow = true;

  // Bronze sun-disc seal socket (inner recessed bronze seat exposed directly as `sealSocket`)
  const socketSpec = FRONT_SOLIDS.sealSocket;
  const bronzeParts: GeometryPart[] = [];
  const innerR = socketSpec.innerSeatDiameter * 0.5;
  // Recessed circular bronze backplate
  bronzeParts.push({
    geometry: new THREE.CylinderGeometry(innerR, innerR, 0.024, radSegs),
    matrix: makeTransform(0, 0, -0.004, Math.PI / 2, 0, 0),
  });
  // Raised bronze lock rim collar
  bronzeParts.push({
    geometry: new THREE.TorusGeometry(innerR, 0.022, Math.max(6, Math.floor(radSegs / 2)), radSegs),
    matrix: makeTransform(0, 0, 0.01),
  });
  // Central alignment boss & 8 radial bronze lock notches
  bronzeParts.push({
    geometry: new THREE.CylinderGeometry(0.045, 0.055, 0.03, radSegs),
    matrix: makeTransform(0, 0, 0.008, Math.PI / 2, 0, 0),
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    bronzeParts.push({
      geometry: new THREE.BoxGeometry(0.022, 0.085, 0.018),
      matrix: makeTransform(Math.cos(a) * (innerR * 0.62), Math.sin(a) * (innerR * 0.62), 0.01, 0, 0, a + Math.PI / 2),
    });
  }
  const bronzeSeatGeom = mergeGeometryParts(bronzeParts);
  const sealSocket = tagFrontMesh(
    new THREE.Mesh(bronzeSeatGeom, materials.agedBronze),
    'Bronze sun-disc seal socket',
    'prop',
    true,
  );
  sealSocket.name = 'front_seal_socket';
  sealSocket.position.set(...socketSpec.localOffset);
  sealSocket.castShadow = true;
  sealSocket.receiveShadow = true;

  // Outer carved sandstone 16-ray socket ring (diameter 0.9 m) parented to `sealSocket`
  const outerR = socketSpec.outerDiameter * 0.5;
  const ringParts: GeometryPart[] = [];
  // Outer carved circular collar
  ringParts.push({
    geometry: new THREE.TorusGeometry(outerR - 0.035, 0.035, Math.max(6, Math.floor(radSegs / 2)), radSegs),
    matrix: makeTransform(0, 0, 0.004),
  });
  // 16 short carved sandstone rays radiating between inner bronze collar and outer ring
  for (let i = 0; i < socketSpec.rayCount; i++) {
    const a = (i / socketSpec.rayCount) * Math.PI * 2;
    const midR = (innerR + outerR - 0.02) * 0.5;
    const rayLen = outerR - innerR - 0.04;
    ringParts.push({
      geometry: new THREE.ConeGeometry(0.042, rayLen, 4),
      matrix: makeTransform(Math.cos(a) * midR, Math.sin(a) * midR, 0.006, 0, 0, a - Math.PI / 2),
    });
  }
  const rayRingGeom = mergeGeometryParts(ringParts);
  const rayRingMesh = tagFrontMesh(
    new THREE.Mesh(rayRingGeom, materials.carvedReliefLight),
    'Socket ring on the door slab',
    'prop',
    true,
  );
  rayRingMesh.name = 'front_seal_socket_ray_ring';
  rayRingMesh.castShadow = true;
  rayRingMesh.receiveShadow = true;

  sealSocket.add(rayRingMesh);
  entrySlab.add(sealSocket);

  return {
    entrySlab,
    sealSocket,
    meshes: [entrySlab, sealSocket, rayRingMesh],
    disposables: [slabGeom, bronzeSeatGeom, rayRingGeom],
  };
}

/** Builds all 8 loose dark red boulders at the canyon mouth matching world/layout.json Area 2. */
function buildLooseRocks(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; disposables: Array<{ dispose(): void }> } {
  const detail = tier === 'film' ? 2 : 1;
  const rockStream = rng.stream('front.looseRocks');
  const parts: GeometryPart[] = [];

  for (const spec of FRONT_LOOSE_ROCKS) {
    const geom = createSculptedRockGeometry(
      spec.size[0],
      spec.size[1],
      spec.size[2],
      detail,
      rng,
      spec.index,
    );
    parts.push({
      geometry: geom,
      matrix: makeTransform(
        spec.centre[0],
        spec.centre[1],
        spec.centre[2],
        rockStream.range(-0.12, 0.12),
        rockStream.range(0, Math.PI * 2),
        rockStream.range(-0.12, 0.12),
      ),
    });
  }

  const mergedGeom = mergeGeometryParts(parts);
  const mesh = tagFrontMesh(
    new THREE.Mesh(mergedGeom, materials.looseBoulderRock),
    'Loose rocks at the canyon mouth',
    'rock',
  );
  mesh.name = 'front_loose_rocks';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return {
    meshes: [mesh],
    disposables: [mergedGeom],
  };
}

/** Builds animated falling sand wisps descending from the cliff lip above the carved tomb front. */
function buildSandWisps(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): { meshes: THREE.Mesh[]; wisps: SandWispHandle[]; disposables: Array<{ dispose(): void }> } {
  const count = FRONT_TIER_CONFIG[tier].wispCount;
  const wispStream = rng.stream('front.sandWisps');
  const sharedGeom = new THREE.PlaneGeometry(0.28, 1.35, 1, 3);
  const meshes: THREE.Mesh[] = [];
  const wisps: SandWispHandle[] = [];

  for (let i = 0; i < count; i++) {
    const mesh = tagFrontMesh(
      new THREE.Mesh(sharedGeom, materials.sandWisp),
      `Falling sand wisp ${i + 1}`,
      'prop',
      true,
    );
    mesh.name = `front_sand_wisp_${i + 1}`;
    const baseX = -1.75 + (i / Math.max(1, count - 1)) * 3.5 + wispStream.range(-0.15, 0.15);
    const baseY = 4.25 + wispStream.range(-0.2, 0.35);
    const baseZ = 0.58 + wispStream.range(0.0, 0.65);
    const fallSpan = 3.2 + wispStream.range(0.0, 0.9);
    const speed = 0.35 + wispStream.range(0.0, 0.25);
    const phase = wispStream.range(0.0, 1.0);
    const swayAmp = 0.08 + wispStream.range(0.0, 0.09);

    mesh.position.set(baseX, baseY - phase * fallSpan, baseZ);
    meshes.push(mesh);
    wisps.push({ mesh, baseX, baseY, baseZ, fallSpan, speed, phase, swayAmp });
  }

  return {
    meshes,
    wisps,
    disposables: [sharedGeom],
  };
}

/** Builds all procedural meshes for Area 2 (The canyon and the tomb front). */
export function buildFrontGeometry(
  materials: FrontMaterials,
  tier: FrontTier,
  rng: SeededRandom,
): FrontGeometryBuild {
  const ground = buildGroundAndDrifts(materials, tier, rng);
  const cliffs = buildCliffAndCanyonWalls(materials, rng);
  const pylon = buildPylonFacade(materials, tier);
  const guardians = buildSeatedFigures(materials, tier, rng);
  const door = buildEntrySlabAndSealSocket(materials, tier);
  const rocks = buildLooseRocks(materials, tier, rng);
  const wisps = buildSandWisps(materials, tier, rng);

  return {
    meshes: [
      ...ground.meshes,
      ...cliffs.meshes,
      ...pylon.meshes,
      ...guardians.meshes,
      ...door.meshes,
      ...rocks.meshes,
      ...wisps.meshes,
    ],
    entrySlab: door.entrySlab,
    sealSocket: door.sealSocket,
    sandWisps: wisps.wisps,
    disposables: [
      ...ground.disposables,
      ...cliffs.disposables,
      ...pylon.disposables,
      ...guardians.disposables,
      ...door.disposables,
      ...rocks.disposables,
      ...wisps.disposables,
    ],
  };
}
