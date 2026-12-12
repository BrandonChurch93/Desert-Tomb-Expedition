// Pure Three.js procedural geometry builders for Area 3 (The entry ramp / entry corridor).
// Deterministic from SeededRandom, low-draw-call merged & instanced staging meshes (stand-in), zero bpy.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { createTorchPlumeGeometry } from '../shared/softFlames';
import { SeededRandom } from '../../core/random';
import type { RampMaterials } from './materials';
import {
  getRampTierConfig,
  RAMP_ARCH_SOLIDS,
  RAMP_AREA_ID,
  RAMP_BOUNDS,
  RAMP_BRAZIER,
  RAMP_DART_HOLES,
  RAMP_FOOT_WALL_SOLIDS,
  RAMP_TILT_X_RAD,
  RAMP_TRAP_STONE,
  RAMP_UNIT,
  RAMP_WALKER_TORCH_HOLDERS,
  RAMP_WALL_TORCHES,
  rampSurfacePoint,
  type RampTier,
} from './spec';

export interface GeometryPart {
  geometry: THREE.BufferGeometry;
  matrix?: THREE.Matrix4;
}

export interface DustMoteSeed {
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly phase: number;
  readonly speed: number;
  readonly scale: number;
}

export interface RampGeometryResult {
  readonly meshes: THREE.Mesh[];
  readonly trapStoneMesh: THREE.Mesh;
  readonly emberMesh: THREE.Mesh;
  readonly flameCores: THREE.InstancedMesh;
  readonly flameOuters: THREE.InstancedMesh;
  readonly daylightShaftMesh: THREE.Mesh;
  readonly dustMotes: THREE.InstancedMesh;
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

/** Convenience helper to build a YXZ TRS matrix cleanly. */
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

function tagMesh<T extends THREE.Mesh>(
  mesh: T,
  name: string,
  kind: string,
  moves = false,
): T {
  mesh.name = name;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    areaId: RAMP_AREA_ID,
    unit: RAMP_UNIT,
    solidName: name,
    kind,
    moves,
  };
  return mesh;
}

/** Builds a sculpted terracotta amphora / broken jar profile via LatheGeometry. */
function createClayJarGeometry(
  radialSegments: number,
  broken: boolean,
  scale = 1,
): THREE.BufferGeometry {
  const profile = broken
    ? [
        new THREE.Vector2(0.01 * scale, 0.0),
        new THREE.Vector2(0.11 * scale, 0.02 * scale),
        new THREE.Vector2(0.17 * scale, 0.14 * scale),
        new THREE.Vector2(0.16 * scale, 0.25 * scale),
        new THREE.Vector2(0.13 * scale, 0.31 * scale),
      ]
    : [
        new THREE.Vector2(0.01 * scale, 0.0),
        new THREE.Vector2(0.11 * scale, 0.02 * scale),
        new THREE.Vector2(0.18 * scale, 0.18 * scale),
        new THREE.Vector2(0.16 * scale, 0.34 * scale),
        new THREE.Vector2(0.09 * scale, 0.44 * scale),
        new THREE.Vector2(0.115 * scale, 0.52 * scale),
        new THREE.Vector2(0.095 * scale, 0.53 * scale),
      ];
  return new THREE.LatheGeometry(profile, radialSegments);
}

/** Builds all procedural meshes for Area 3 (The entry ramp). */
export function buildRampGeometry(
  materials: RampMaterials,
  rng: SeededRandom,
  tier: RampTier,
): RampGeometryResult {
  const cfg = getRampTierConfig(tier);
  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [];

  // 1. Sloping dressed-limestone floor (exact world/layout.json solid)
  const floorSolid = RAMP_ARCH_SOLIDS.floor;
  const floorGeom = new THREE.BoxGeometry(
    floorSolid.size[0],
    floorSolid.size[1],
    floorSolid.size[2],
  );
  disposables.push(floorGeom);
  const floorMesh = tagMesh(
    new THREE.Mesh(floorGeom, materials.limestoneFloor),
    'ramp_floor_limestone',
    'floor',
  );
  floorMesh.position.set(floorSolid.centre[0], floorSolid.centre[1], floorSolid.centre[2]);
  floorMesh.rotation.order = 'YXZ';
  floorMesh.rotation.x = RAMP_TILT_X_RAD;
  meshes.push(floorMesh);

  // 2. Sculpted sand drifts banked along both corridor floor-wall edges + trap stone edge
  const sandRng = rng.fresh('ramp.geom.sand');
  const sandParts: GeometryPart[] = [];
  for (const side of [-1, 1] as const) {
    const moundCount = 16;
    for (let i = 0; i < moundCount; i++) {
      const t = (i + 0.5) / moundCount;
      const z = -0.6 - t * (RAMP_BOUNDS.length - 1.2);
      const width = sandRng.range(0.42, 0.78);
      const height = sandRng.range(0.11, 0.28);
      const len = sandRng.range(1.6, 2.7);
      const x = side * (RAMP_BOUNDS.halfWidth - width * 0.45);
      const [px, py, pz] = rampSurfacePoint(x, z, height * 0.22);
      sandParts.push({
        geometry: new THREE.SphereGeometry(
          1,
          cfg.sandDriftSegments,
          Math.max(6, Math.floor(cfg.sandDriftSegments * 0.6)),
          0,
          Math.PI * 2,
          0,
          Math.PI * 0.55,
        ),
        matrix: makeTransform(
          px,
          py - 0.04,
          pz,
          RAMP_TILT_X_RAD,
          sandRng.range(-0.14, 0.14),
          0,
          width,
          height,
          len * 0.55,
        ),
      });
    }
  }
  // Low windblown sand apron around the raised trap stone seam
  const [tsx, tsy, tsz] = rampSurfacePoint(0.45, -7.8, 0.02);
  sandParts.push({
    geometry: new THREE.CylinderGeometry(0.95, 1.15, 0.07, cfg.radialSegments),
    matrix: makeTransform(tsx, tsy - 0.02, tsz, RAMP_TILT_X_RAD, 0.12, 0, 1.0, 1.0, 0.68),
  });
  const sandGeom = mergeGeometryParts(sandParts);
  disposables.push(sandGeom);
  meshes.push(tagMesh(new THREE.Mesh(sandGeom, materials.sandDrift), 'ramp_sand_drifts', 'floor'));

  // 3. Stepped corbelled stone ceiling (main sloped ceiling slab + 3-tier corbels + transverse lintel ribs)
  const ceilParts: GeometryPart[] = [];
  const ceilSolid = RAMP_ARCH_SOLIDS.ceiling;
  ceilParts.push({
    geometry: new THREE.BoxGeometry(ceilSolid.size[0], ceilSolid.size[1], ceilSolid.size[2]),
    matrix: makeTransform(
      ceilSolid.centre[0],
      ceilSolid.centre[1],
      ceilSolid.centre[2],
      RAMP_TILT_X_RAD,
    ),
  });
  // Three stepped corbelled stone courses stepping inward along both upper walls
  const corbelSteps = [
    { heightAboveFloor: 3.64, stepWidth: 0.24, thickness: 0.18 },
    { heightAboveFloor: 3.84, stepWidth: 0.44, thickness: 0.18 },
    { heightAboveFloor: 4.04, stepWidth: 0.66, thickness: 0.18 },
  ];
  for (const step of corbelSteps) {
    for (const side of [-1, 1] as const) {
      const [cx, cy, cz] = rampSurfacePoint(
        side * (RAMP_BOUNDS.halfWidth - step.stepWidth * 0.5),
        -14.0,
        step.heightAboveFloor,
      );
      ceilParts.push({
        geometry: new THREE.BoxGeometry(step.stepWidth, step.thickness, RAMP_BOUNDS.slopedLength - 0.4),
        matrix: makeTransform(cx, cy, cz, RAMP_TILT_X_RAD),
      });
    }
  }
  // Transverse stone lintel ribs every 3.5 m down the corridor
  for (let z = -1.75; z >= -26.25; z -= 3.5) {
    const [rx, ry, rz] = rampSurfacePoint(0, z, 4.12);
    ceilParts.push({
      geometry: new THREE.BoxGeometry(RAMP_BOUNDS.width - 0.2, 0.22, 0.34),
      matrix: makeTransform(rx, ry, rz, RAMP_TILT_X_RAD),
    });
  }
  const ceilGeom = mergeGeometryParts(ceilParts);
  disposables.push(ceilGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(ceilGeom, materials.corbelCeiling), 'ramp_ceiling_corbelled', 'ceiling'),
  );

  // 4. Painted corridor side walls (exact world/layout.json solids)
  const wallParts: GeometryPart[] = [
    {
      geometry: new THREE.BoxGeometry(
        RAMP_ARCH_SOLIDS.leftWall.size[0],
        RAMP_ARCH_SOLIDS.leftWall.size[1],
        RAMP_ARCH_SOLIDS.leftWall.size[2],
      ),
      matrix: makeTransform(
        RAMP_ARCH_SOLIDS.leftWall.centre[0],
        RAMP_ARCH_SOLIDS.leftWall.centre[1],
        RAMP_ARCH_SOLIDS.leftWall.centre[2],
        RAMP_TILT_X_RAD,
      ),
    },
    {
      geometry: new THREE.BoxGeometry(
        RAMP_ARCH_SOLIDS.rightWall.size[0],
        RAMP_ARCH_SOLIDS.rightWall.size[1],
        RAMP_ARCH_SOLIDS.rightWall.size[2],
      ),
      matrix: makeTransform(
        RAMP_ARCH_SOLIDS.rightWall.centre[0],
        RAMP_ARCH_SOLIDS.rightWall.centre[1],
        RAMP_ARCH_SOLIDS.rightWall.centre[2],
        RAMP_TILT_X_RAD,
      ),
    },
  ];
  const wallGeom = mergeGeometryParts(wallParts);
  disposables.push(wallGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(wallGeom, materials.hieroglyphWall), 'ramp_walls_painted', 'wall'),
  );

  // 5. Framing wall at the foot of the ramp (3 layout solids opening into Area 4)
  const footWallParts: GeometryPart[] = RAMP_FOOT_WALL_SOLIDS.map((solid) => ({
    geometry: new THREE.BoxGeometry(solid.size[0], solid.size[1], solid.size[2]),
    matrix: makeTransform(solid.centre[0], solid.centre[1], solid.centre[2]),
  }));
  const footWallGeom = mergeGeometryParts(footWallParts);
  disposables.push(footWallGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(footWallGeom, materials.footWallStone), 'ramp_foot_wall', 'wall'),
  );

  // 6. Carved hieroglyph frieze panel frames, pilasters, dado rails, and cornice moldings on both walls
  const friezeParts: GeometryPart[] = [];
  const goldDiscParts: GeometryPart[] = [];
  for (const side of [-1, 1] as const) {
    const innerX = side * (RAMP_BOUNDS.halfWidth - 0.045);

    // Continuous stepped dado molding rail (1.0 m above floor) and top star-band cornice (3.42 m)
    const [dx, dy, dz] = rampSurfacePoint(innerX, -14.0, 1.02);
    friezeParts.push({
      geometry: new THREE.BoxGeometry(0.09, 0.11, RAMP_BOUNDS.slopedLength - 0.6),
      matrix: makeTransform(dx, dy, dz, RAMP_TILT_X_RAD),
    });
    const [tx, ty, tz] = rampSurfacePoint(innerX, -14.0, 3.42);
    friezeParts.push({
      geometry: new THREE.BoxGeometry(0.11, 0.13, RAMP_BOUNDS.slopedLength - 0.6),
      matrix: makeTransform(tx, ty, tz, RAMP_TILT_X_RAD),
    });

    // Vertical carved pilaster dividers separating 8 hieroglyph frieze bays per side
    for (let i = 0; i <= 8; i++) {
      const z = -0.5 - i * 3.375;
      const [px, py, pz] = rampSurfacePoint(innerX, z, 2.22);
      friezeParts.push({
        geometry: new THREE.BoxGeometry(0.09, 2.45, 0.22),
        matrix: makeTransform(px, py, pz, RAMP_TILT_X_RAD),
      });
    }

    // Recessed carved stone hieroglyph panel surrounds in each bay
    for (let bay = 0; bay < 8; bay++) {
      const bayZ = -2.1875 - bay * 3.375;
      const [bxTop, byTop, bzTop] = rampSurfacePoint(innerX, bayZ, 2.94);
      const [bxBot, byBot, bzBot] = rampSurfacePoint(innerX, bayZ, 1.24);
      friezeParts.push({
        geometry: new THREE.BoxGeometry(0.06, 0.07, 2.96),
        matrix: makeTransform(bxTop, byTop, bzTop, RAMP_TILT_X_RAD),
      });
      friezeParts.push({
        geometry: new THREE.BoxGeometry(0.06, 0.07, 2.96),
        matrix: makeTransform(bxBot, byBot, bzBot, RAMP_TILT_X_RAD),
      });
    }

    // Two sculpted gilded rayed sun discs per wall above the standing figures (world/inventory.json)
    for (const sunZ of [-6.2, -17.6]) {
      const [sx, sy, sz] = rampSurfacePoint(side * (RAMP_BOUNDS.halfWidth - 0.05), sunZ, 3.08);
      // Central hammered gold boss
      goldDiscParts.push({
        geometry: new THREE.CylinderGeometry(0.18, 0.21, 0.06, cfg.radialSegments),
        matrix: makeTransform(sx, sy, sz, RAMP_TILT_X_RAD, 0, Math.PI / 2),
      });
      // 12 radiating carved sun rays (total span ~0.9 m)
      for (let r = 0; r < 12; r++) {
        const angle = (r / 12) * Math.PI * 2;
        const rayDist = 0.31;
        const ryOffset = Math.sin(angle) * rayDist;
        const rzOffset = Math.cos(angle) * rayDist;
        const [rx, ry, rz] = rampSurfacePoint(
          side * (RAMP_BOUNDS.halfWidth - 0.035),
          sunZ + rzOffset,
          3.08 + ryOffset,
        );
        goldDiscParts.push({
          geometry: new THREE.BoxGeometry(0.04, 0.045, 0.24),
          matrix: makeTransform(rx, ry, rz, RAMP_TILT_X_RAD - angle, 0, 0),
        });
      }
    }
  }
  const friezeGeom = mergeGeometryParts(friezeParts);
  const goldDiscGeom = mergeGeometryParts(goldDiscParts);
  disposables.push(friezeGeom, goldDiscGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(friezeGeom, materials.friezeStone), 'ramp_hieroglyph_friezes', 'wall'),
    tagMesh(new THREE.Mesh(goldDiscGeom, materials.hammeredGold), 'ramp_gilded_sun_discs', 'prop'),
  );

  // 7. Raised floor stone (dart trap, moves: true, exact layout coordinates)
  const trapGeom = new THREE.BoxGeometry(
    RAMP_TRAP_STONE.size[0],
    RAMP_TRAP_STONE.size[1],
    RAMP_TRAP_STONE.size[2],
  );
  disposables.push(trapGeom);
  const trapStoneMesh = tagMesh(
    new THREE.Mesh(trapGeom, materials.trapStone),
    'ramp_trap_stone',
    'step',
    true,
  );
  trapStoneMesh.position.set(
    RAMP_TRAP_STONE.centre[0],
    RAMP_TRAP_STONE.centre[1],
    RAMP_TRAP_STONE.centre[2],
  );
  trapStoneMesh.rotation.order = 'YXZ';
  trapStoneMesh.rotation.x = RAMP_TILT_X_RAD;
  meshes.push(trapStoneMesh);

  // 8. Dart hole rows (7 dark circular apertures per wall, 0.12 m diameter, 1.4 m above sloped floor)
  const dartHoleParts: GeometryPart[] = [];
  const holeCount = RAMP_DART_HOLES.holeCountPerWall;
  const holeRadius = RAMP_DART_HOLES.holeDiameter * 0.5;
  for (const rowCentre of [RAMP_DART_HOLES.leftCentre, RAMP_DART_HOLES.rightCentre]) {
    for (let i = 0; i < holeCount; i++) {
      const frac = holeCount > 1 ? i / (holeCount - 1) - 0.5 : 0;
      const offsetAlongSlope = frac * (RAMP_DART_HOLES.rowLength - 0.36);
      const hz = rowCentre[2] + offsetAlongSlope * Math.cos(Math.abs(RAMP_TILT_X_RAD));
      const hy = rowCentre[1] + offsetAlongSlope * Math.sin(Math.abs(RAMP_TILT_X_RAD));
      dartHoleParts.push({
        geometry: new THREE.CylinderGeometry(holeRadius, holeRadius, 0.06, cfg.radialSegments),
        matrix: makeTransform(rowCentre[0], hy, hz, RAMP_TILT_X_RAD, 0, Math.PI / 2),
      });
    }
  }
  const dartHolesGeom = mergeGeometryParts(dartHoleParts);
  disposables.push(dartHolesGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(dartHolesGeom, materials.dartHoleVoid), 'ramp_dart_holes', 'prop'),
  );

  // 9. Bronze brazier on forged iron tripod + 3 iron wall torch sconces + 2 walker torch holders
  const bronzeParts: GeometryPart[] = [];
  const ironParts: GeometryPart[] = [];

  // Brazier on tripod at exact layout centre [1.85, -0.136, -5.324]
  const [bx, by, bz] = RAMP_BRAZIER.centre;
  // Flared hammered bronze bowl (0.5 m across at top)
  bronzeParts.push({
    geometry: new THREE.CylinderGeometry(0.25, 0.14, 0.22, cfg.radialSegments),
    matrix: makeTransform(bx, by + 0.36, bz, RAMP_TILT_X_RAD),
  });
  bronzeParts.push({
    geometry: new THREE.TorusGeometry(0.25, 0.022, 6, cfg.radialSegments),
    matrix: makeTransform(bx, by + 0.46, bz, Math.PI / 2 + RAMP_TILT_X_RAD),
  });
  // Three splayed forged-iron tripod legs + cross-brace ring
  for (let leg = 0; leg < 3; leg++) {
    const a = (leg / 3) * Math.PI * 2 + 0.35;
    const lx = bx + Math.cos(a) * 0.16;
    const lz = bz + Math.sin(a) * 0.16;
    ironParts.push({
      geometry: new THREE.CylinderGeometry(0.022, 0.028, 0.92, 6),
      matrix: makeTransform(lx, by - 0.08, lz, RAMP_TILT_X_RAD + Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14),
    });
  }
  ironParts.push({
    geometry: new THREE.TorusGeometry(0.17, 0.018, 6, cfg.radialSegments),
    matrix: makeTransform(bx, by - 0.12, bz, Math.PI / 2 + RAMP_TILT_X_RAD),
  });

  // Sculpted 3D mounded charcoal & ember bed nestled cleanly inside brazier bowl below the bronze lip
  const emberParts: GeometryPart[] = [
    {
      geometry: new THREE.CylinderGeometry(0.175, 0.145, 0.032, cfg.radialSegments),
      matrix: makeTransform(0, -0.014, 0),
    },
  ];
  for (let c = 0; c < 13; c++) {
    const ang = (c / 13) * Math.PI * 2 + (c % 3) * 0.41;
    const rad = c === 0 ? 0.0 : c < 5 ? 0.060 : 0.118;
    const hOff = c === 0 ? 0.018 : c < 5 ? 0.013 : 0.002;
    const sx = 0.042 + (c % 3) * 0.010;
    const sy = 0.019 + (c % 2) * 0.008;
    const sz = 0.036 + ((c + 1) % 3) * 0.010;
    emberParts.push({
      geometry: new THREE.DodecahedronGeometry(1, 0),
      matrix: makeTransform(
        Math.cos(ang) * rad,
        hOff,
        Math.sin(ang) * rad,
        c * 0.7,
        ang,
        c * 0.5,
        sx,
        sy,
        sz,
      ),
    });
  }
  const emberGeom = mergeGeometryParts(emberParts);
  for (const p of emberParts) p.geometry.dispose();
  disposables.push(emberGeom);
  const emberMesh = tagMesh(
    new THREE.Mesh(emberGeom, materials.emberBed),
    'ramp_brazier_embers',
    'prop',
  );
  emberMesh.position.set(
    RAMP_BRAZIER.firePoint[0],
    RAMP_BRAZIER.firePoint[1] - 0.105,
    RAMP_BRAZIER.firePoint[2],
  );
  emberMesh.rotation.order = 'YXZ';
  emberMesh.rotation.x = RAMP_TILT_X_RAD;
  meshes.push(emberMesh);

  // 3 wall torch sconces (bronze cone & bowl on wrought-iron wall bracket)
  for (const t of RAMP_WALL_TORCHES) {
    const inwardSign = t.side === 'left' ? 1 : -1;
    const [tx, ty, tz] = t.centre;
    // Wrought-iron wall backplate & bracket arm
    ironParts.push({
      geometry: new THREE.BoxGeometry(0.04, 0.28, 0.12),
      matrix: makeTransform(tx - inwardSign * 0.09, ty - 0.04, tz, RAMP_TILT_X_RAD),
    });
    ironParts.push({
      geometry: new THREE.BoxGeometry(0.18, 0.04, 0.04),
      matrix: makeTransform(tx - inwardSign * 0.02, ty + 0.02, tz, RAMP_TILT_X_RAD),
    });
    ironParts.push({
      geometry: new THREE.CylinderGeometry(0.068, 0.068, 0.035, 8),
      matrix: makeTransform(tx, ty + 0.02, tz, RAMP_TILT_X_RAD),
    });
    // Tapered bronze cone + flared fire bowl
    bronzeParts.push({
      geometry: new THREE.CylinderGeometry(0.062, 0.022, 0.46, 8),
      matrix: makeTransform(tx, ty - 0.04, tz, RAMP_TILT_X_RAD),
    });
    bronzeParts.push({
      geometry: new THREE.CylinderGeometry(0.105, 0.062, 0.14, 10),
      matrix: makeTransform(tx, ty + 0.22, tz, RAMP_TILT_X_RAD),
    });
  }

  // 2 forged iron wall holders for the walker's own torch
  for (const h of RAMP_WALKER_TORCH_HOLDERS) {
    const inwardSign = h.side === 'left' ? 1 : -1;
    const [hx, hy, hz] = h.position;
    ironParts.push({
      geometry: new THREE.BoxGeometry(0.035, 0.22, 0.09),
      matrix: makeTransform(hx - inwardSign * 0.04, hy, hz, RAMP_TILT_X_RAD),
    });
    ironParts.push({
      geometry: new THREE.TorusGeometry(0.055, 0.014, 6, 10),
      matrix: makeTransform(hx + inwardSign * 0.05, hy + 0.02, hz, Math.PI / 2 + RAMP_TILT_X_RAD),
    });
  }

  const bronzeGeom = mergeGeometryParts(bronzeParts);
  const ironGeom = mergeGeometryParts(ironParts);
  disposables.push(bronzeGeom, ironGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(bronzeGeom, materials.bronzeHardware), 'ramp_hardware_bronze', 'prop'),
    tagMesh(new THREE.Mesh(ironGeom, materials.ironHardware), 'ramp_hardware_iron', 'prop'),
  );

  // 10. Instanced flame cores & outer tongues for 4 fire points (1 brazier + 3 wall torches)
  const flameCount = 1 + RAMP_WALL_TORCHES.length;
  const coreGeom = createTorchPlumeGeometry(0.055, 0.26);
  const outerGeom = createTorchPlumeGeometry(0.095, 0.42);
  disposables.push(coreGeom, outerGeom);

  const flameCores = tagMesh(
    new THREE.InstancedMesh(coreGeom, materials.flameCore, flameCount),
    'ramp_flames_core',
    'prop',
  );
  const flameOuters = tagMesh(
    new THREE.InstancedMesh(outerGeom, materials.flameOuter, flameCount),
    'ramp_flames_outer',
    'prop',
  );
  meshes.push(flameCores, flameOuters);

  // 11. Broken clay jars & pottery sherds nestled along corridor edges (deterministic from seed)
  const propRng = rng.fresh('ramp.geom.jars');
  const jarParts: GeometryPart[] = [];
  const jarClusters: Array<{ side: -1 | 1; z: number }> = [
    { side: -1, z: -3.2 },
    { side: 1, z: -9.8 },
    { side: -1, z: -12.6 },
    { side: 1, z: -16.8 },
    { side: -1, z: -21.4 },
    { side: 1, z: -25.6 },
  ];
  for (const cluster of jarClusters) {
    const scale = propRng.range(0.75, 1.12);
    const broken = propRng.next() > 0.35;
    const x = cluster.side * (RAMP_BOUNDS.halfWidth - propRng.range(0.32, 0.56));
    const [jx, jy, jz] = rampSurfacePoint(x, cluster.z + propRng.range(-0.4, 0.4), 0.02);
    const tiltX = broken ? propRng.range(0.6, 1.25) : propRng.range(-0.14, 0.14);
    const tiltZ = cluster.side * propRng.range(0.08, 0.32);
    jarParts.push({
      geometry: createClayJarGeometry(cfg.radialSegments, broken, scale),
      matrix: makeTransform(
        jx,
        jy + (broken ? 0.08 * scale : 0),
        jz,
        RAMP_TILT_X_RAD + tiltX,
        propRng.range(0, Math.PI * 2),
        tiltZ,
      ),
    });
    // 2-3 broken terracotta sherds scattered nearby
    const sherdCount = 2 + propRng.int(2);
    for (let s = 0; s < sherdCount; s++) {
      const sx = x - cluster.side * propRng.range(0.08, 0.34);
      const sz = cluster.z + propRng.range(-0.55, 0.55);
      const [px, py, pz] = rampSurfacePoint(sx, sz, 0.03);
      jarParts.push({
        geometry: new THREE.BoxGeometry(
          propRng.range(0.09, 0.18),
          0.022,
          propRng.range(0.08, 0.16),
        ),
        matrix: makeTransform(
          px,
          py,
          pz,
          RAMP_TILT_X_RAD + propRng.range(-0.22, 0.22),
          propRng.range(0, Math.PI * 2),
          propRng.range(-0.22, 0.22),
        ),
      });
    }
  }
  const jarsGeom = mergeGeometryParts(jarParts);
  disposables.push(jarsGeom);
  meshes.push(tagMesh(new THREE.Mesh(jarsGeom, materials.terracottaClay), 'ramp_clay_jars', 'prop'));

  // 12. Limestone rubble stones scattered along corridor wall bases
  const rubbleRng = rng.fresh('ramp.geom.rubble');
  const rubbleParts: GeometryPart[] = [];
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -1.2 - rubbleRng.range(0, RAMP_BOUNDS.length - 2.4);
    const x = side * (RAMP_BOUNDS.halfWidth - rubbleRng.range(0.18, 0.65));
    const radius = rubbleRng.range(0.08, 0.22);
    const [rx, ry, rz] = rampSurfacePoint(x, z, radius * 0.45);
    rubbleParts.push({
      geometry: new THREE.DodecahedronGeometry(radius, 0),
      matrix: makeTransform(
        rx,
        ry,
        rz,
        rubbleRng.range(0, Math.PI),
        rubbleRng.range(0, Math.PI),
        rubbleRng.range(0, Math.PI),
        rubbleRng.range(0.8, 1.35),
        rubbleRng.range(0.55, 0.9),
        rubbleRng.range(0.8, 1.35),
      ),
    });
  }
  const rubbleGeom = mergeGeometryParts(rubbleParts);
  disposables.push(rubbleGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(rubbleGeom, materials.limestoneRubble), 'ramp_edge_rubble', 'prop'),
  );

  // 13. Delicate cobwebs tucked into upper ceiling corbel corners
  const cobwebParts: GeometryPart[] = [];
  const cobwebPositions: Array<{ side: -1 | 1; z: number; scale: number }> = [
    { side: -1, z: -4.2, scale: 0.72 },
    { side: 1, z: -8.8, scale: 0.58 },
    { side: -1, z: -13.4, scale: 0.65 },
    { side: 1, z: -18.6, scale: 0.62 },
    { side: -1, z: -23.2, scale: 0.7 },
  ];
  for (const w of cobwebPositions) {
    const [wx, wy, wz] = rampSurfacePoint(w.side * (RAMP_BOUNDS.halfWidth - 0.36), w.z, 3.68);
    cobwebParts.push({
      geometry: new THREE.PlaneGeometry(w.scale, w.scale * 0.7),
      matrix: makeTransform(wx, wy, wz, RAMP_TILT_X_RAD + 0.15, w.side * 0.45, w.side * 0.35),
    });
  }
  const cobwebGeom = mergeGeometryParts(cobwebParts);
  disposables.push(cobwebGeom);
  meshes.push(tagMesh(new THREE.Mesh(cobwebGeom, materials.cobweb), 'ramp_cobwebs', 'prop'));

  // 14. Volumetric doorway daylight shafts (openings group: z = 0 doorway down toward raised trap stone)
  const shaftParts: GeometryPart[] = [];
  const shaftConfigs = [
    { x: 0.08, y: 1.05, z: -3.6, w: 1.15, h: 8.4, rx: -1.16, ry: 0.08, rz: -0.06 },
    { x: 0.34, y: 0.72, z: -4.9, w: 0.92, h: 7.2, rx: -1.19, ry: 0.14, rz: -0.08 },
    { x: -0.18, y: 1.18, z: -2.9, w: 0.84, h: 6.4, rx: -1.13, ry: -0.06, rz: 0.05 },
  ];
  for (const s of shaftConfigs) {
    shaftParts.push({
      geometry: new THREE.PlaneGeometry(s.w, s.h),
      matrix: makeTransform(s.x, s.y, s.z, s.rx, s.ry, s.rz),
    });
  }
  const shaftGeom = mergeGeometryParts(shaftParts);
  disposables.push(shaftGeom);
  const daylightShaftMesh = tagMesh(
    new THREE.Mesh(shaftGeom, materials.daylightShaft),
    'ramp_daylight_shafts',
    'fx',
  );
  meshes.push(daylightShaftMesh);

  // 15. Instanced hanging dust motes in diagonal skylight sunbeam & firelight pools
  const moteRng = rng.fresh('ramp.geom.motes');
  const moteGeom = createSoftMoteGeometry(0.0085);
  disposables.push(moteGeom);
  const dustMotes = tagMesh(
    new THREE.InstancedMesh(moteGeom, materials.dustMote, cfg.dustMoteCount),
    'ramp_dust_motes',
    'fx',
  );
  const dustMoteSeeds: DustMoteSeed[] = [];
  const shaftCount = Math.floor(cfg.dustMoteCount * 0.45);
  const daylightCount = Math.floor(cfg.dustMoteCount * 0.65);
  for (let i = 0; i < cfg.dustMoteCount; i++) {
    let mx: number;
    let my: number;
    let mz: number;
    if (i < shaftCount) {
      // Fine sunlit dust motes suspended directly inside the diagonal sunbeam shaft volume
      const t = moteRng.range(0.12, 0.92);
      const spread = 0.28 + 0.52 * t;
      mx = 1.98 + (0.05 - 1.98) * t + moteRng.range(-spread, spread);
      my = 3.05 + (-1.02 - 3.05) * t + moteRng.range(-0.32, 0.32);
      mz = -6.75 + (-8.15 - -6.75) * t + moteRng.range(-spread * 0.85, spread * 0.85);
    } else {
      const inDaylightZone = i < daylightCount;
      const z = inDaylightZone
        ? moteRng.range(-9.5, -1.0)
        : moteRng.range(-26.5, -13.0);
      const x = moteRng.range(-1.85, 1.85);
      const hAboveFloor = moteRng.range(0.35, 3.25);
      [mx, my, mz] = rampSurfacePoint(x, z, hAboveFloor);
    }
    dustMoteSeeds.push({
      baseX: mx,
      baseY: my,
      baseZ: mz,
      phase: moteRng.range(0, Math.PI * 2),
      speed: moteRng.range(0.25, 0.65),
      scale: i < shaftCount ? moteRng.range(0.55, 1.15) : moteRng.range(0.55, 1.30),
    });
  }
  meshes.push(dustMotes);

  return {
    meshes,
    trapStoneMesh,
    emberMesh,
    flameCores,
    flameOuters,
    daylightShaftMesh,
    dustMotes,
    dustMoteSeeds,
    disposables,
  };
}
