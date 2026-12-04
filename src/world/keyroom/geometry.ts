// Procedural Three.js geometry builders for Area 6 (The key room / Spiked Ceiling).
// Pure Three.js BufferGeometry, deterministic seeded PRNG, staging in code (stand-in), zero external assets, zero bpy.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { createTorchPlumeGeometry } from '../shared/softFlames';
import type { SeededRandom } from '../../core/random';
import type { KeyroomMaterials } from './materials';
import { KEYROOM_LOOK, createDoorWallGeometry, createRoughHewnBoxGeometry, createSandHeapGeometry, createSlimSpikeParts, strutMatrix } from './look';
import {
  KEYROOM_AREA_ID,
  KEYROOM_BOUNDS,
  KEYROOM_DOORS,
  KEYROOM_GEAR_RECESS,
  KEYROOM_PEDESTAL,
  KEYROOM_SPIKED_CEILING,
  KEYROOM_TIER_CONFIG,
  KEYROOM_TORCHES,
  KEYROOM_UNIT,
  type KeyroomTier,
} from './spec';

export interface GeometryPart {
  geometry: THREE.BufferGeometry;
  matrix?: THREE.Matrix4;
}

export interface DustMoteSeed {
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly fallSpeed: number;
  readonly driftPhase: number;
  readonly size: number;
  readonly isFallingSheet: boolean;
}

export interface BuiltKeyroomGeometry {
  readonly meshes: THREE.Mesh[];
  readonly spikedCeiling: THREE.Group;
  readonly keyPedestal: THREE.Group;
  readonly keyMesh: THREE.Mesh;
  readonly largeGearMesh: THREE.Mesh;
  readonly smallGearMesh: THREE.Mesh;
  readonly counterweightsMesh: THREE.Mesh;
  readonly entryDoorMesh: THREE.Mesh;
  readonly exitDoorMesh: THREE.Mesh;
  readonly flameCoreMeshes: THREE.Mesh[];
  readonly flameOuterMeshes: THREE.Mesh[];
  readonly dustSheetsMesh: THREE.Mesh;
  readonly dustMotesMesh: THREE.InstancedMesh;
  readonly doorHazeMesh: THREE.InstancedMesh;
  readonly dustMoteSeeds: DustMoteSeed[];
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

/** Convenience helper to build a TRS matrix cleanly. */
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

function tagObject(obj: THREE.Object3D, extra: Record<string, unknown> = {}): void {
  obj.userData = {
    isStandIn: true,
    standin: true,
    unit: KEYROOM_UNIT,
    areaId: KEYROOM_AREA_ID,
    ...extra,
  };
}

/** Builds a toothed cast-bronze gear wheel lying in the YZ plane (rotation axis = X). */
function buildToothedGearGeometry(
  diameter: number,
  thickness: number,
  teethCount: number,
  spokeCount: number,
): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const outerR = diameter * 0.5;
  const rimInnerR = outerR * 0.72;
  const hubR = outerR * 0.24;

  // Outer rim built from radial box segments so it has crisp chamfered cast faces
  const rimSegs = teethCount;
  const rimMidR = (outerR * 0.92 + rimInnerR) * 0.5;
  const rimRadialW = outerR * 0.92 - rimInnerR;
  const segArcLen = (2 * Math.PI * rimMidR) / rimSegs + 0.008;

  for (let i = 0; i < rimSegs; i++) {
    const a = (i / rimSegs) * Math.PI * 2;
    const cy = Math.cos(a) * rimMidR;
    const cz = Math.sin(a) * rimMidR;
    parts.push({
      geometry: new THREE.BoxGeometry(thickness, rimRadialW, segArcLen),
      matrix: makeTransform(0, cy, cz, a, 0, 0),
    });

    // Gear tooth projecting radially outward
    const toothR = outerR * 0.955;
    const toothH = outerR * 0.13;
    const toothW = (2 * Math.PI * outerR) / (teethCount * 2.15);
    parts.push({
      geometry: new THREE.BoxGeometry(thickness * 0.86, toothH, toothW),
      matrix: makeTransform(0, Math.cos(a) * toothR, Math.sin(a) * toothR, a, 0, 0),
    });
  }

  // Central hub & axle boss (aligned along X axis)
  parts.push({
    geometry: new THREE.CylinderGeometry(hubR, hubR, thickness * 1.45, 14),
    matrix: makeTransform(0, 0, 0, 0, 0, Math.PI / 2),
  });
  parts.push({
    geometry: new THREE.CylinderGeometry(hubR * 0.45, hubR * 0.45, thickness * 2.1, 10),
    matrix: makeTransform(0, 0, 0, 0, 0, Math.PI / 2),
  });

  // Spokes connecting hub to inner rim
  const spokeLen = rimInnerR - hubR * 0.8;
  const spokeMidR = hubR * 0.8 + spokeLen * 0.5;
  for (let s = 0; s < spokeCount; s++) {
    const a = (s / spokeCount) * Math.PI * 2;
    parts.push({
      geometry: new THREE.BoxGeometry(thickness * 0.65, spokeLen, outerR * 0.11),
      matrix: makeTransform(0, Math.cos(a) * spokeMidR, Math.sin(a) * spokeMidR, a, 0, 0),
    });
  }

  return mergeGeometryParts(parts);
}

/** Builds a vertical chain of alternating oval iron links from yTop down to yBottom. */
function appendChainParts(
  parts: GeometryPart[],
  x: number,
  z: number,
  yTop: number,
  yBottom: number,
  linkPitch: number,
  linkRadius: number,
  tubeRadius: number,
  radialSegments: number,
): void {
  const span = Math.max(0.05, yTop - yBottom);
  const count = Math.max(2, Math.floor(span / linkPitch));
  for (let i = 0; i < count; i++) {
    const y = yTop - (i + 0.5) * (span / count);
    const rotY = (i % 2) * (Math.PI / 2);
    parts.push({
      geometry: new THREE.TorusGeometry(linkRadius, tubeRadius, 5, radialSegments),
      matrix: makeTransform(x, y, z, 0, rotY, 0, 0.72, 1.18, 0.72),
    });
  }
}

/**
 * Builds all procedural geometry for Area 6 (The key room / Spiked Ceiling).
 */
export function buildKeyroomGeometry(
  materials: KeyroomMaterials,
  rng: SeededRandom,
  tier: KeyroomTier,
): BuiltKeyroomGeometry {
  const tierCfg = KEYROOM_TIER_CONFIG[tier];
  const meshes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose(): void }> = [];

  const registerMesh = (
    name: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    extraUserData: Record<string, unknown> = {},
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    tagObject(mesh, extraUserData);
    meshes.push(mesh);
    disposables.push(geometry);
    return mesh;
  };

  // ---------------------------------------------------------------------------
  // 1. Floor slab (world/layout.json: centre [-0.6, -3.65, -68], size [4, 0.3, 4])
  // ---------------------------------------------------------------------------
  const floorGeo = new THREE.BoxGeometry(4.0, 0.3, 4.0);
  floorGeo.translate(-0.6, -3.65, -68.0);
  registerMesh('keyroom_floor_sandstone', floorGeo, materials.sandstoneFloor, {
    solidName: 'Key room floor',
    kind: 'floor',
  });

  // ---------------------------------------------------------------------------
  // 2. Fixed ceiling above spiked slab (centre [-0.6, 0.1, -68], size [4, 0.3, 4])
  // ---------------------------------------------------------------------------
  const ceilParts: GeometryPart[] = [
    {
      geometry: new THREE.BoxGeometry(4.0, 0.3, 4.0),
      matrix: makeTransform(-0.6, 0.1, -68.0),
    },
    // Transverse stone guide lintels tucked just under fixed ceiling (-0.05)
    {
      geometry: new THREE.BoxGeometry(3.96, 0.12, 0.24),
      matrix: makeTransform(-0.6, -0.11, -66.55),
    },
    {
      geometry: new THREE.BoxGeometry(3.96, 0.12, 0.24),
      matrix: makeTransform(-0.6, -0.11, -69.45),
    },
  ];
  registerMesh(
    'keyroom_fixed_ceiling',
    mergeGeometryParts(ceilParts),
    materials.fixedCeiling,
    { solidName: 'Key room fixed ceiling', kind: 'ceiling' },
  );

  // ---------------------------------------------------------------------------
  // 3. Carved sandstone chamber walls + gear recess frame + carved exit doorway
  // ---------------------------------------------------------------------------
  const wallParts: GeometryPart[] = [
    // Right wall: [1.65, -1.625, -68], size [0.5, 3.75, 4]
    {
      geometry: new THREE.BoxGeometry(0.5, 3.75, 4.0),
      matrix: makeTransform(1.65, -1.625, -68.0),
    },
    // Left wall segments framing the gear recess (z in [-69.5, -68.5], y in [-2.7, -1.3])
    {
      geometry: new THREE.BoxGeometry(0.5, 3.75, 2.5),
      matrix: makeTransform(-2.85, -1.625, -67.25),
    },
    {
      geometry: new THREE.BoxGeometry(0.5, 1.55, 1.0),
      matrix: makeTransform(-2.85, -0.525, -69.0),
    },
    {
      geometry: new THREE.BoxGeometry(0.5, 3.75, 0.5),
      matrix: makeTransform(-2.85, -1.625, -69.75),
    },
    // Sill under gear recess
    {
      geometry: new THREE.BoxGeometry(0.5, 0.8, 1.0),
      matrix: makeTransform(-2.85, -3.1, -69.0),
    },
    // Back of gear recess
    {
      geometry: new THREE.BoxGeometry(0.4, 1.4, 1.0),
      matrix: makeTransform(-3.3, -2.0, -69.0),
    },
    // Dressed sandstone frame around the gear recess (projecting lintel, jambs, sill)
    {
      geometry: new THREE.BoxGeometry(0.14, 0.2, 1.32),
      matrix: makeTransform(-2.57, -1.22, -69.0),
    },
    {
      geometry: new THREE.BoxGeometry(0.18, 0.14, 1.32),
      matrix: makeTransform(-2.56, -2.75, -69.0),
    },
    {
      geometry: new THREE.BoxGeometry(0.12, 1.46, 0.16),
      matrix: makeTransform(-2.57, -2.0, -68.42),
    },
    {
      geometry: new THREE.BoxGeometry(0.12, 1.46, 0.16),
      matrix: makeTransform(-2.57, -2.0, -69.58),
    },

    // Near wall (entry from Area 5, z = -65.995)
    {
      geometry: new THREE.BoxGeometry(2.0, 3.75, 0.01),
      matrix: makeTransform(-1.6, -1.625, -65.995),
    },
    {
      geometry: new THREE.BoxGeometry(1.2, 1.55, 0.01),
      matrix: makeTransform(0.0, -0.525, -65.995),
    },
    {
      geometry: new THREE.BoxGeometry(0.8, 3.75, 0.01),
      matrix: makeTransform(1.0, -1.625, -65.995),
    },

    // Far wall (carved exit doorway to Area 7 gallery, z = -70.1)
    {
      geometry: new THREE.BoxGeometry(3.9, 6.5, 0.2),
      matrix: makeTransform(-2.45, -0.25, -70.1),
    },
    {
      geometry: new THREE.BoxGeometry(1.0, 4.5, 0.2),
      matrix: makeTransform(0.0, 0.75, -70.1),
    },
    {
      geometry: new THREE.BoxGeometry(3.9, 6.5, 0.2),
      matrix: makeTransform(2.45, -0.25, -70.1),
    },
    // Carved exit doorway surround on Key Room interior face (z = -69.96)
    {
      geometry: new THREE.BoxGeometry(0.16, 2.04, 0.08),
      matrix: makeTransform(-0.58, -2.48, -69.96),
    },
    {
      geometry: new THREE.BoxGeometry(0.16, 2.04, 0.08),
      matrix: makeTransform(0.58, -2.48, -69.96),
    },
    {
      geometry: new THREE.BoxGeometry(1.38, 0.22, 0.1),
      matrix: makeTransform(0.0, -1.39, -69.95),
    },
    {
      geometry: new THREE.BoxGeometry(1.48, 0.09, 0.12),
      matrix: makeTransform(0.0, -1.25, -69.94),
    },
  ];
  registerMesh(
    'keyroom_walls_sandstone',
    mergeGeometryParts(wallParts),
    materials.sandstoneWall,
    { solidName: 'Key room carved sandstone walls', kind: 'wall' },
  );

  // ---------------------------------------------------------------------------
  // 4. Central Pedestal & Stone/Bronze Key Mechanism (keyPedestal group)
  // ---------------------------------------------------------------------------
  const keyPedestal = new THREE.Group();
  keyPedestal.name = 'keyroom_key_pedestal';
  keyPedestal.position.set(
    KEYROOM_PEDESTAL.center[0],
    KEYROOM_BOUNDS.floorLevel,
    KEYROOM_PEDESTAL.center[2],
  );
  tagObject(keyPedestal, { solidName: 'Pedestal and key mechanism', kind: 'plinth' });

  // S07 shows one rough-hewn block with knocked-off corners and no mouldings: 0.8 x 1.0 x 0.8 (world/layout.json)
  const pedStoneParts: GeometryPart[] = [
    {
      geometry: createRoughHewnBoxGeometry(0.8, 1.0, 0.8, {
        seed: 6071,
        segments: [14, 16, 14],
        amp: 0.024,
        chip: 0.1,
        chipBand: 0.17,
        freq: 7.5,
        flatBottom: true,
      }),
      matrix: makeTransform(0, 0.5, 0),
    },
  ];
  const pedStoneMesh = registerMesh(
    'keyroom_pedestal_stone',
    mergeGeometryParts(pedStoneParts),
    materials.sandstonePedestal,
    { solidName: 'Pedestal', kind: 'plinth' },
  );
  keyPedestal.add(pedStoneMesh);

  // Recessed bronze pressure-plate mechanism on pedestal top (local y = 1.0)
  // S07 shows the key lying on the bare stone: no plate, only two low bronze rests under the shank
  const mechParts: GeometryPart[] = [
    {
      geometry: new THREE.BoxGeometry(0.022, 0.12, 0.026),
      matrix: makeTransform(-0.03, 1.058, -0.088, -0.18, 0, 0),
    },
    {
      geometry: new THREE.BoxGeometry(0.022, 0.12, 0.026),
      matrix: makeTransform(0.09, 1.058, -0.088, -0.18, 0, 0),
    },
  ];
  const pedMechMesh = registerMesh(
    'keyroom_pedestal_mechanism',
    mergeGeometryParts(mechParts),
    materials.verdigrisBronze,
    { solidName: 'Pedestal bronze key mechanism', kind: 'prop' },
  );
  keyPedestal.add(pedMechMesh);

  // Ornate green-patinated bronze key (rayed sun-ring bow, shaft, stepped bit)
  const keyParts: GeometryPart[] = [];
  // Sun-ring bow at left end (-x = -0.115)
  keyParts.push({
    geometry: new THREE.TorusGeometry(0.048, 0.013, 6, 14),
    matrix: makeTransform(-0.115, 0.014, 0, Math.PI / 2, 0, 0),
  });
  // 10 radial sun rays around the bow (matches S07 reference)
  const rayCount = 10;
  for (let r = 0; r < rayCount; r++) {
    const angle = (r / rayCount) * Math.PI * 2;
    const rx = -0.115 + Math.cos(angle) * 0.072;
    const rz = Math.sin(angle) * 0.072;
    keyParts.push({
      geometry: new THREE.ConeGeometry(0.011, 0.036, 4),
      matrix: makeTransform(rx, 0.014, rz, 0, -angle, -Math.PI / 2),
    });
  }
  // Collar ring & main cylindrical shaft
  keyParts.push({
    geometry: new THREE.CylinderGeometry(0.018, 0.018, 0.022, 8),
    matrix: makeTransform(-0.055, 0.014, 0, 0, 0, Math.PI / 2),
  });
  keyParts.push({
    geometry: new THREE.CylinderGeometry(0.011, 0.011, 0.225, 8),
    matrix: makeTransform(0.058, 0.014, 0, 0, 0, Math.PI / 2),
  });
  // Stepped square key bit at right end (+x = 0.135)
  keyParts.push({
    geometry: new THREE.BoxGeometry(0.058, 0.014, 0.048),
    matrix: makeTransform(0.138, 0.014, 0.028),
  });
  keyParts.push({
    geometry: new THREE.BoxGeometry(0.016, 0.016, 0.024),
    matrix: makeTransform(0.118, 0.014, 0.056),
  });
  keyParts.push({
    geometry: new THREE.BoxGeometry(0.016, 0.016, 0.024),
    matrix: makeTransform(0.156, 0.014, 0.056),
  });

  const keyMesh = registerMesh(
    'keyroom_bronze_key',
    mergeGeometryParts(keyParts),
    materials.keyBronze,
    { solidName: 'Key on the pedestal', kind: 'prop', moves: true },
  );
  // S07: the key leans on its rests, its face turned to the way in (+z), not flat on the stone
  keyMesh.rotation.x = KEYROOM_LOOK.keyLeanRad;
  keyMesh.position.set(0, 1.03 + 0.078 * Math.sin(KEYROOM_LOOK.keyLeanRad), -0.03);
  keyPedestal.add(keyMesh);

  // ---------------------------------------------------------------------------
  // 5. Heavy Spiked Ceiling Slab + 45 Bronze Spikes (spikedCeiling group)
  // ---------------------------------------------------------------------------
  const spikedCeiling = new THREE.Group();
  spikedCeiling.name = 'keyroom_spiked_ceiling';
  spikedCeiling.position.set(
    KEYROOM_SPIKED_CEILING.centerX,
    KEYROOM_SPIKED_CEILING.restUndersideY,
    KEYROOM_SPIKED_CEILING.centerZ,
  );
  tagObject(spikedCeiling, {
    solidName: 'Spiked ceiling slab',
    kind: 'ceiling',
    moves: true,
    overhead: true,
  });

  const [slabW, slabH, slabD] = KEYROOM_SPIKED_CEILING.slabSize;
  const slabParts: GeometryPart[] = [
    // Primary stone slab: local y in [0, 0.45] so local y=0 is underside
    {
      geometry: new THREE.BoxGeometry(slabW, slabH, slabD),
      matrix: makeTransform(0, slabH * 0.5, 0),
    },
    // Stepped upper counterweight collar cap
    {
      geometry: new THREE.BoxGeometry(slabW - 0.14, 0.06, slabD - 0.14),
      matrix: makeTransform(0, slabH + 0.03, 0),
    },
  ];
  const slabMesh = registerMesh(
    'keyroom_spiked_slab',
    mergeGeometryParts(slabParts),
    materials.sandstoneSlab,
    { solidName: 'Spiked ceiling slab', kind: 'ceiling', moves: true },
  );
  spikedCeiling.add(slabMesh);

  // 45 verdigris-patinated bronze spikes (InstancedMesh = 1 draw call)
  const spikeStream = rng.stream('keyroom.spikes');
  // Slender spikes as S07 shows them: a seating collar, a band, a long shank and a drawn point
  const spikeUnitParts: GeometryPart[] = createSlimSpikeParts(tierCfg.spikeRadialSegments);
  const spikeGeo = mergeGeometryParts(spikeUnitParts);
  const totalSpikes = KEYROOM_SPIKED_CEILING.spikeGridCols * KEYROOM_SPIKED_CEILING.spikeGridRows;
  const spikesInstanced = new THREE.InstancedMesh(
    spikeGeo,
    materials.verdigrisBronze,
    totalSpikes,
  );
  spikesInstanced.name = 'keyroom_bronze_spikes';
  tagObject(spikesInstanced, {
    solidName: 'Bronze spikes under the slab (about 45)',
    kind: 'prop',
    moves: true,
    spikeCount: totalSpikes,
  });

  const [fieldW, fieldD] = KEYROOM_SPIKED_CEILING.spikeFieldSize;
  const cols = KEYROOM_SPIKED_CEILING.spikeGridCols;
  const rows = KEYROOM_SPIKED_CEILING.spikeGridRows;
  let spikeIdx = 0;
  for (let r = 0; r < rows; r++) {
    const vz = rows > 1 ? r / (rows - 1) - 0.5 : 0;
    for (let c = 0; c < cols; c++) {
      const vx = cols > 1 ? c / (cols - 1) - 0.5 : 0;
      const jx = spikeStream.range(-0.025, 0.025);
      const jz = spikeStream.range(-0.025, 0.025);
      const len = spikeStream.range(
        KEYROOM_SPIKED_CEILING.spikeMinLength,
        KEYROOM_SPIKED_CEILING.spikeMaxLength,
      );
      const yaw = spikeStream.range(0, Math.PI * 2);
      const m = makeTransform(vx * fieldW + jx, 0, vz * fieldD + jz, 0, yaw, 0, 1, len, 1);
      spikesInstanced.setMatrixAt(spikeIdx++, m);
    }
  }
  spikesInstanced.instanceMatrix.needsUpdate = true;
  meshes.push(spikesInstanced);
  disposables.push(spikeGeo);
  spikedCeiling.add(spikesInstanced);

  // ---------------------------------------------------------------------------
  // 6. Interlocking Bronze Gears in Left-Wall Recess
  // ---------------------------------------------------------------------------
  const largeGearGeo = buildToothedGearGeometry(
    KEYROOM_GEAR_RECESS.largeGearDiameter,
    0.075,
    tierCfg.gearTeethLarge,
    6,
  );
  const largeGearMesh = registerMesh(
    'keyroom_gear_large',
    largeGearGeo,
    materials.verdigrisBronze,
    { solidName: 'Large gear in the recess', kind: 'prop', moves: true },
  );
  largeGearMesh.position.set(
    KEYROOM_GEAR_RECESS.largeGearCenter[0],
    KEYROOM_GEAR_RECESS.largeGearCenter[1],
    KEYROOM_GEAR_RECESS.largeGearCenter[2],
  );

  const smallGearGeo = buildToothedGearGeometry(
    KEYROOM_GEAR_RECESS.smallGearDiameter,
    0.065,
    tierCfg.gearTeethSmall,
    5,
  );
  const smallGearMesh = registerMesh(
    'keyroom_gear_small',
    smallGearGeo,
    materials.verdigrisBronze,
    { solidName: 'Small gear in the recess', kind: 'prop', moves: true },
  );
  smallGearMesh.position.set(
    KEYROOM_GEAR_RECESS.smallGearCenter[0],
    KEYROOM_GEAR_RECESS.smallGearCenter[1],
    KEYROOM_GEAR_RECESS.smallGearCenter[2],
  );

  // ---------------------------------------------------------------------------
  // 7. Iron Chains, Pulleys, and Movable Counterweights
  // ---------------------------------------------------------------------------
  const chainParts: GeometryPart[] = [];
  // Hanging chain inside the gear recess (0.75 m visible from recess top down to gear teeth)
  appendChainParts(
    chainParts,
    KEYROOM_GEAR_RECESS.chainX,
    KEYROOM_GEAR_RECESS.chainZ,
    KEYROOM_GEAR_RECESS.topY - 0.02,
    KEYROOM_GEAR_RECESS.topY - 0.78,
    0.055,
    0.028,
    0.008,
    tierCfg.chainLinkSegments,
  );

  // Four corner iron suspension chains & ceiling pulleys anchoring the spiked slab
  const cornerAnchors: Array<[number, number]> = [
    [-1.92, -66.9],
    [0.72, -66.9],
    [-1.92, -69.1],
    [0.72, -69.1],
  ];
  for (const [cx, cz] of cornerAnchors) {
    // Pulley housing & sheave wheel bolted to fixed ceiling
    chainParts.push({
      geometry: new THREE.BoxGeometry(0.14, 0.1, 0.14),
      matrix: makeTransform(cx, -0.09, cz),
    });
    chainParts.push({
      geometry: new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10),
      matrix: makeTransform(cx, -0.14, cz, 0, 0, Math.PI / 2),
    });
    // Vertical chain links descending from fixed ceiling pulley
    appendChainParts(
      chainParts,
      cx,
      cz,
      -0.14,
      -1.2,
      0.075,
      0.032,
      0.009,
      tierCfg.chainLinkSegments,
    );
  }
  // Vertical iron guide rods for the two side counterweights
  for (const wz of [-66.55, -69.68]) {
    chainParts.push({
      geometry: new THREE.CylinderGeometry(0.018, 0.018, 3.35, 6),
      matrix: makeTransform(-2.44, -1.8, wz),
    });
  }
  registerMesh(
    'keyroom_chains_iron',
    mergeGeometryParts(chainParts),
    materials.forgedIron,
    { solidName: 'Iron chains and ceiling pulleys', kind: 'prop' },
  );

  // Movable iron counterweights (rise inversely as the spiked ceiling descends)
  const cwParts: GeometryPart[] = [];
  for (const wz of [-66.55, -69.68]) {
    cwParts.push({
      geometry: new THREE.BoxGeometry(0.22, 0.56, 0.22),
      matrix: makeTransform(-2.44, 0, wz),
    });
    cwParts.push({
      geometry: new THREE.TorusGeometry(0.055, 0.014, 5, 8),
      matrix: makeTransform(-2.44, 0.31, wz),
    });
  }
  const counterweightsMesh = registerMesh(
    'keyroom_counterweights_iron',
    mergeGeometryParts(cwParts),
    materials.forgedIron,
    { solidName: 'Iron counterweights', kind: 'prop', moves: true },
  );
  counterweightsMesh.position.set(0, -2.9, 0);

  // ---------------------------------------------------------------------------
  // 8. Black Grease Spill on Gear Recess Sill
  // ---------------------------------------------------------------------------
  const greaseParts: GeometryPart[] = [
    {
      geometry: new THREE.BoxGeometry(0.46, 0.012, 0.88),
      matrix: makeTransform(-2.82, KEYROOM_GEAR_RECESS.sillY + 0.006, -69.0),
    },
    {
      geometry: new THREE.CylinderGeometry(0.14, 0.16, 0.01, 10),
      matrix: makeTransform(-2.6, KEYROOM_GEAR_RECESS.sillY + 0.008, -68.85),
    },
    // Grease drips running down front face of sill
    {
      geometry: new THREE.BoxGeometry(0.015, 0.14, 0.06),
      matrix: makeTransform(-2.48, KEYROOM_GEAR_RECESS.sillY - 0.07, -68.92),
    },
    {
      geometry: new THREE.BoxGeometry(0.015, 0.09, 0.04),
      matrix: makeTransform(-2.48, KEYROOM_GEAR_RECESS.sillY - 0.045, -69.18),
    },
  ];
  registerMesh(
    'keyroom_recess_grease',
    mergeGeometryParts(greaseParts),
    materials.blackGrease,
    { solidName: 'Black grease on gear recess sill', kind: 'prop' },
  );

  // ---------------------------------------------------------------------------
  // 9. Movable Drop Door Slabs (Entry from Area 5 & Exit to Area 7 gallery)
  // ---------------------------------------------------------------------------
  // Plain stone slabs (S07; parts/PARTS.json: "plain stone slab doors of the key room"): no bands, no metal
  const buildDoorGeo = (w: number, h: number, d: number, seed: number): THREE.BufferGeometry => {
    const parts: GeometryPart[] = [
      {
        geometry: createRoughHewnBoxGeometry(w, h, d, {
          seed,
          segments: [8, 14, 2],
          amp: 0.006,
          chip: 0.035,
          chipBand: 0.09,
          freq: 5.0,
        }),
      },
    ];
    return mergeGeometryParts(parts);
  };

  const entryDoorMesh = registerMesh(
    'keyroom_door_entry',
    buildDoorGeo(KEYROOM_DOORS.entry.width, KEYROOM_DOORS.entry.height, KEYROOM_DOORS.entry.depth, 6101),
    materials.dropDoor,
    { solidName: 'Entry door slab (way in)', kind: 'wall', moves: true },
  );
  entryDoorMesh.position.set(
    KEYROOM_DOORS.entry.x,
    KEYROOM_DOORS.entry.openCenterY,
    KEYROOM_DOORS.entry.z,
  );

  const exitDoorMesh = registerMesh(
    'keyroom_door_exit',
    buildDoorGeo(KEYROOM_DOORS.exit.width, KEYROOM_DOORS.exit.height, KEYROOM_DOORS.exit.depth, 6113),
    materials.dropDoor,
    { solidName: 'Far door slab (way on)', kind: 'wall', moves: true },
  );
  exitDoorMesh.position.set(
    KEYROOM_DOORS.exit.x,
    KEYROOM_DOORS.exit.openCenterY,
    KEYROOM_DOORS.exit.z,
  );

  // ---------------------------------------------------------------------------
  // 10. Two Wall Torches (iron brackets, wooden shafts, dual-layer flames)
  // ---------------------------------------------------------------------------
  const bracketParts: GeometryPart[] = [];
  const shaftParts: GeometryPart[] = [];
  const flameCoreMeshes: THREE.Mesh[] = [];
  const flameOuterMeshes: THREE.Mesh[] = [];

  for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
    const t = KEYROOM_TORCHES[i];
    const [bx, by, bz] = t.bracketPos;
    const [nx, , nz] = t.wallNormal;

    // The torch of S07: a long tapered shaft leaning out from the wall, its head bound in cloth, held by two
    // iron rings on short arms from a wall strap, with a drip cup under the head.
    const wallX = bx - nx * 0.1;
    const wallZ = bz - nz * 0.1;
    const head: [number, number, number] = [t.flamePos[0], t.flamePos[1] - 0.03, t.flamePos[2]];
    const foot: [number, number, number] = [wallX + nx * 0.035, t.flamePos[1] - 0.74, wallZ + nz * 0.035];
    const along = (k: number): [number, number, number] => [
      foot[0] + (head[0] - foot[0]) * k,
      foot[1] + (head[1] - foot[1]) * k,
      foot[2] + (head[2] - foot[2]) * k,
    ];
    // wall strap (thin, tall), set flat on the wall
    const strap = new THREE.BoxGeometry(Math.abs(nx) > 0.5 ? 0.012 : 0.05, 0.46, Math.abs(nx) > 0.5 ? 0.05 : 0.012);
    bracketParts.push({ geometry: strap, matrix: makeTransform(wallX + nx * 0.006, t.flamePos[1] - 0.5, wallZ + nz * 0.006) });
    for (const k of [0.3, 0.68]) {
      const c = along(k);
      // ring round the shaft
      const ring = strutMatrix([c[0], c[1] - 0.011, c[2]], [c[0], c[1] + 0.011, c[2]]);
      bracketParts.push({ geometry: new THREE.CylinderGeometry(0.038, 0.038, ring.length, 10, 1, true), matrix: ring.matrix });
      // arm from the strap to the ring
      const arm = strutMatrix([wallX + nx * 0.006, c[1] - 0.03, wallZ + nz * 0.006], [c[0] - nx * 0.03, c[1], c[2] - nz * 0.03]);
      bracketParts.push({ geometry: new THREE.CylinderGeometry(0.009, 0.011, arm.length, 6), matrix: arm.matrix });
    }
    // drip cup under the head
    const cup = strutMatrix(along(0.82), along(0.9));
    bracketParts.push({ geometry: new THREE.CylinderGeometry(0.066, 0.04, cup.length, 10, 1), matrix: cup.matrix });

    // tapered wooden shaft and the cloth-bound head
    const shaft = strutMatrix(foot, along(0.86));
    shaftParts.push({ geometry: new THREE.CylinderGeometry(0.03, 0.017, shaft.length, 8), matrix: shaft.matrix });
    const wrap = strutMatrix(along(0.84), head);
    shaftParts.push({ geometry: new THREE.CylinderGeometry(0.05, 0.04, wrap.length, 9), matrix: wrap.matrix });
    const wrapBand = strutMatrix(along(0.9), along(0.93));
    shaftParts.push({ geometry: new THREE.CylinderGeometry(0.055, 0.055, wrapBand.length, 9), matrix: wrapBand.matrix });

    // Dual-layer animated flame cones
    const coreGeo = createTorchPlumeGeometry(0.038 * KEYROOM_LOOK.flameScale, 0.16 * KEYROOM_LOOK.flameScale);
    const coreMesh = registerMesh(
      `keyroom_torch_flame_core_${i}`,
      coreGeo,
      materials.flameCore,
      { solidName: `${t.label} flame core`, kind: 'fire' },
    );
    coreMesh.position.set(t.flamePos[0], t.flamePos[1] + 0.04, t.flamePos[2]);
    flameCoreMeshes.push(coreMesh);

    const outerGeo = createTorchPlumeGeometry(0.068 * KEYROOM_LOOK.flameScale, 0.28 * KEYROOM_LOOK.flameScale);
    const outerMesh = registerMesh(
      `keyroom_torch_flame_outer_${i}`,
      outerGeo,
      materials.flameOuter,
      { solidName: `${t.label} flame outer`, kind: 'fire' },
    );
    outerMesh.position.set(t.flamePos[0], t.flamePos[1] + 0.08, t.flamePos[2]);
    flameOuterMeshes.push(outerMesh);
  }

  registerMesh(
    'keyroom_torch_brackets_iron',
    mergeGeometryParts(bracketParts),
    materials.forgedIron,
    { solidName: 'Wall torch iron brackets', kind: 'prop' },
  );
  registerMesh(
    'keyroom_torch_shafts_wood',
    mergeGeometryParts(shaftParts),
    materials.torchWood,
    { solidName: 'Wall torch wooden shafts', kind: 'prop' },
  );

  // ---------------------------------------------------------------------------
  // 11. Floor Dust, Sand Drifts, and Sandstone Rubble Chips
  // ---------------------------------------------------------------------------
  const rubbleStream = rng.stream('keyroom.rubble');
  const rubbleParts: GeometryPart[] = [];

  // Drifted sand as S07 shows it: low uneven heaps against the wall feet and in the corners, thin round the
  // pedestal; the two doorways (x -0.6..0.6 at z -66 and -70) are left clear.
  const fl = KEYROOM_BOUNDS.floorLevel;
  const heaps: Array<[number, number, number, number, number]> = [
    // x, z, rx, rz, height
    [-2.42, -66.5, 0.36, 0.7, 0.07],
    [-2.44, -67.6, 0.3, 0.8, 0.055],
    [-2.34, -69.78, 0.46, 0.3, 0.07],
    [1.22, -66.45, 0.34, 0.62, 0.065],
    [1.26, -67.9, 0.26, 0.9, 0.05],
    [1.12, -69.62, 0.56, 0.46, 0.1],
    [0.86, -69.88, 0.34, 0.18, 0.05],
    [-1.2, -69.84, 0.8, 0.22, 0.04],
    [-0.95, -68.55, 0.5, 0.32, 0.02],
    [-0.2, -67.7, 0.36, 0.44, 0.018],
  ];
  heaps.forEach(([hx, hz, rx, rz, hh], i) => {
    rubbleParts.push({
      geometry: createSandHeapGeometry(rx, hh, rz, 3 + i * 1.37),
      matrix: makeTransform(hx, fl, hz),
    });
  });
  // a few broken pieces of facing stone, fallen at the wall feet
  const fallen: Array<[number, number, number, number]> = [
    [1.12, -68.7, 0.2, 0.4],
    [-2.3, -67.05, 0.17, 1.1],
    [0.95, -66.6, 0.14, 2.2],
    [-1.75, -69.72, 0.15, 0.7],
  ];
  fallen.forEach(([fx, fz, size, turn], i) => {
    rubbleParts.push({
      geometry: createRoughHewnBoxGeometry(size * 1.5, size * 0.7, size, {
        seed: 6200 + i,
        segments: [3, 2, 3],
        amp: size * 0.08,
        chip: size * 0.3,
        chipBand: size * 0.45,
        freq: 9,
      }),
      matrix: makeTransform(fx, fl + size * 0.3, fz, 0.12 * (i - 1), turn, 0.1 * (i % 2 ? 1 : -1)),
    });
  });

  // 28 deterministic sandstone rubble chunks & chips scattered around floor perimeter
  for (let i = 0; i < 28; i++) {
    const rx = rubbleStream.range(KEYROOM_BOUNDS.min[0] + 0.18, KEYROOM_BOUNDS.max[0] - 0.18);
    const rz = rubbleStream.range(KEYROOM_BOUNDS.min[2] + 0.18, KEYROOM_BOUNDS.max[2] - 0.18);
    // Keep clear of pedestal core
    if (Math.abs(rx - KEYROOM_PEDESTAL.center[0]) < 0.5 && Math.abs(rz - KEYROOM_PEDESTAL.center[2]) < 0.5) {
      continue;
    }
    const sx = rubbleStream.range(0.05, 0.16);
    const sy = rubbleStream.range(0.03, 0.09);
    const sz = rubbleStream.range(0.05, 0.15);
    rubbleParts.push({
      geometry: new THREE.DodecahedronGeometry(0.5, 0),
      matrix: makeTransform(
        rx,
        KEYROOM_BOUNDS.floorLevel + sy * 0.42,
        rz,
        rubbleStream.range(0, Math.PI),
        rubbleStream.range(0, Math.PI),
        rubbleStream.range(0, Math.PI),
        sx,
        sy,
        sz,
      ),
    });
  }
  registerMesh(
    'keyroom_rubble_and_sand',
    mergeGeometryParts(rubbleParts),
    materials.rubbleAndSand,
    { solidName: 'Floor sand drifts and sandstone rubble', kind: 'prop' },
  );

  // ---------------------------------------------------------------------------
  // 12. Cobwebs (upper-right corner, gear recess, lower-right wall)
  // ---------------------------------------------------------------------------
  const webParts: GeometryPart[] = [
    // Upper-right corner cobweb
    {
      geometry: new THREE.PlaneGeometry(0.85, 0.72),
      matrix: makeTransform(1.06, -0.78, -66.38, 0.25, -Math.PI * 0.25, 0.1),
    },
    // Lower-right wall cobweb
    {
      geometry: new THREE.PlaneGeometry(0.75, 0.65),
      matrix: makeTransform(1.12, -3.18, -66.48, -0.18, -Math.PI * 0.28, 0),
    },
    // Gear recess upper-left & lower-right cobwebs
    {
      geometry: new THREE.PlaneGeometry(0.45, 0.42),
      matrix: makeTransform(-2.68, -1.48, -69.32, 0.1, Math.PI * 0.35, 0),
    },
    {
      geometry: new THREE.PlaneGeometry(0.42, 0.36),
      matrix: makeTransform(-2.68, -2.54, -68.68, -0.15, Math.PI * 0.42, 0),
    },
  ];
  registerMesh(
    'keyroom_cobwebs',
    mergeGeometryParts(webParts),
    materials.cobweb,
    { solidName: 'Cobwebs', kind: 'effect' },
  );

  // ---------------------------------------------------------------------------
  // 13. Falling Dust Sheets (left/right slab edges) & Far-Door Dust Haze
  // ---------------------------------------------------------------------------
  const dustSheetParts: GeometryPart[] = [
    // Left slab-edge falling dust curtain
    {
      geometry: new THREE.PlaneGeometry(2.35, 2.8),
      matrix: makeTransform(-2.08, -2.05, -68.0, 0, Math.PI / 2, 0),
    },
    // Right slab-edge falling dust curtain
    {
      geometry: new THREE.PlaneGeometry(2.35, 2.8),
      matrix: makeTransform(0.88, -2.05, -68.0, 0, Math.PI / 2, 0),
    },
    // Soft dust haze hanging in front of far exit doorway
    {
      geometry: new THREE.PlaneGeometry(1.5, 2.1),
      matrix: makeTransform(0.0, -2.45, -69.62),
    },
  ];
  const dustSheetsMesh = registerMesh(
    'keyroom_dust_sheets',
    mergeGeometryParts(dustSheetParts),
    materials.dustSheet,
    { solidName: 'Falling dust sheets and far-door haze', kind: 'effect' },
  );

  // ---------------------------------------------------------------------------
  // 14. Instanced Falling Sand Grains & Drifting Air Motes (animated in update)
  // ---------------------------------------------------------------------------
  const moteStream = rng.stream('keyroom.dust_motes');
  const moteCount = tierCfg.dustMoteCount;
  const moteGeo = createSoftMoteGeometry(1);
  const dustMotesMesh = new THREE.InstancedMesh(moteGeo, materials.dustMote, moteCount);
  dustMotesMesh.name = 'keyroom_dust_motes';
  tagObject(dustMotesMesh, { solidName: 'Falling sand and floating dust motes', kind: 'effect' });

  const dustMoteSeeds: DustMoteSeed[] = [];
  for (let i = 0; i < moteCount; i++) {
    const isFallingSheet = i < Math.floor(moteCount * 0.65);
    const side = i % 2 === 0 ? -2.08 : 0.88;
    const baseX = isFallingSheet
      ? side + moteStream.range(-0.12, 0.12)
      : moteStream.range(KEYROOM_BOUNDS.min[0] + 0.25, KEYROOM_BOUNDS.max[0] - 0.25);
    const baseY = moteStream.range(KEYROOM_BOUNDS.floorLevel + 0.15, KEYROOM_BOUNDS.restCeilingLevel - 0.1);
    const baseZ = isFallingSheet
      ? KEYROOM_SPIKED_CEILING.centerZ + moteStream.range(-1.18, 1.18)
      : moteStream.range(KEYROOM_BOUNDS.min[2] + 0.25, KEYROOM_BOUNDS.max[2] - 0.25);

    dustMoteSeeds.push({
      baseX,
      baseY,
      baseZ,
      fallSpeed: isFallingSheet ? moteStream.range(0.55, 1.15) : moteStream.range(0.05, 0.16),
      driftPhase: moteStream.range(0, Math.PI * 2),
      size: moteStream.range(KEYROOM_LOOK.moteRadiusM[0], KEYROOM_LOOK.moteRadiusM[1]),
      isFallingSheet,
    });
  }
  meshes.push(dustMotesMesh);
  disposables.push(moteGeo);

  // ---------------------------------------------------------------------------
  // 14b. The far wall's face toward the gallery, with the housing the raised far door stands in
  //      (wider and taller than the gallery's cross-section at its key room end, x -4.4..4.4, y -3.5..3.0,
  //      so no edge of it shows from the aisle; kit/sheets/keyroom.md: "drawn wide and tall ... to close the near end of Area 7")
  // ---------------------------------------------------------------------------
  if (KEYROOM_LOOK.galleryFaceWall) {
    const ex = KEYROOM_DOORS.exit;
    registerMesh(
      'keyroom_far_wall_gallery_face',
      createDoorWallGeometry({
        x0: -5.2, x1: 5.2, y0: KEYROOM_BOUNDS.floorLevel - 0.4, y1: 3.5, z0: -70.2, z1: -70.02,
        doorX: ex.x, doorW: ex.width, doorTopY: KEYROOM_BOUNDS.floorLevel + ex.height, tileM: 4.0,
        pocket: { halfW: ex.width / 2 + 0.1, y0: KEYROOM_BOUNDS.floorLevel + ex.height + 0.4, y1: ex.openCenterY + ex.height / 2 + 0.12, z: ex.z - ex.depth / 2 - 0.06 },
      }),
      materials.sandstoneWall,
      { solidName: 'Far wall, the face toward the gallery', kind: 'prop' },
    );
  }

  // ---------------------------------------------------------------------------
  // 15. Hanging dust before the far door, in the right wall torch's light (S07): soft puffs, drawn only
  //     while the torches burn (no light without a thing)
  // ---------------------------------------------------------------------------
  const hazeStream = rng.stream('keyroom.door_haze');
  const hazeCount = KEYROOM_LOOK.doorHazePuffs;
  const doorHazeMesh = new THREE.InstancedMesh(moteGeo, materials.doorHaze, hazeCount);
  doorHazeMesh.name = 'keyroom_door_haze';
  tagObject(doorHazeMesh, { solidName: 'Hanging dust before the far door', kind: 'effect' });
  for (let i = 0; i < hazeCount; i++) {
    const low = hazeStream.range(0, 1);
    const hx = hazeStream.range(-0.45, 1.2);
    const hy = KEYROOM_BOUNDS.floorLevel + 0.55 + low * 1.6;
    const hz = hazeStream.range(-69.85, -69.2);
    const hr = hazeStream.range(0.24, 0.5) * (1.15 - 0.4 * low);
    doorHazeMesh.setMatrixAt(i, makeTransform(hx, hy, hz, 0, 0, 0, hr, hr, hr));
  }
  doorHazeMesh.instanceMatrix.needsUpdate = true;
  meshes.push(doorHazeMesh);

  return {
    meshes,
    spikedCeiling,
    keyPedestal,
    keyMesh,
    largeGearMesh,
    smallGearMesh,
    counterweightsMesh,
    entryDoorMesh,
    exitDoorMesh,
    flameCoreMeshes,
    flameOuterMeshes,
    dustSheetsMesh,
    dustMotesMesh,
    doorHazeMesh,
    dustMoteSeeds,
    disposables,
  };
}
