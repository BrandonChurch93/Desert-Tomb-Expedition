// Procedural Three.js geometry builders for Area 6 (The key room / Spiked Ceiling).
// Pure Three.js BufferGeometry, deterministic seeded PRNG, staging in code (stand-in), zero external assets, zero bpy.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { createTorchPlumeGeometry } from '../shared/softFlames';
import type { SeededRandom } from '../../core/random';
import type { KeyroomMaterials } from './materials';
import { KEYROOM_LOOK, createDoorWallGeometry, createRoughHewnBoxGeometry, keyroomNoise3, strutMatrix } from './look';
import { KEYROOM_FORMS, createBlockWallGeometry, createCastGearParts, createHewnBlockGeometry, createKeyRayParts, createSocketSpikeParts, createWornSlabGeometry, threadMatrices, type BlockWallSpec } from './forms';
import {
  KEYROOM_AREA_ID,
  KEYROOM_BOUNDS,
  KEYROOM_DOORS,
  KEYROOM_GEAR_RECESS,
  KEYROOM_INNER_BACK_Z,
  KEYROOM_LINING,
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

/**
 * Bronze gone green, as vertex colours (the spikes' three colours: brown metal, verdigris crust, pale streaks
 * that run down): `freq` is noise cells per metre, `bare` the share of brown metal showing (0 to 1).
 */
function paintBronze(
  g: THREE.BufferGeometry,
  seed: number,
  freq: number,
  bare: number,
  lift: readonly [number, number, number] = [1, 1, 1],
  crustColours: readonly [readonly [number, number, number], readonly [number, number, number]] = [KEYROOM_LOOK.gearVerdigrisLinear, KEYROOM_LOOK.gearStreakLinear],
): THREE.BufferGeometry {
  const pos = g.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const [brown, green, pale] = [KEYROOM_LOOK.spikeBronzeLinear, crustColours[0], crustColours[1]];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const crust = Math.min(1, Math.max(0, 0.9 - bare + 0.6 * keyroomNoise3(x * freq, y * freq, z * freq, seed)));
    const streak = Math.max(0, keyroomNoise3(x * freq * 2.2 + 3.1, y * freq * 0.45, z * freq * 2.2, seed + 14) - 0.25) * 1.6;
    for (let c = 0; c < 3; c++) {
      const base = brown[c] + (green[c] - brown[c]) * crust;
      col[i * 3 + c] = (base + (pale[c] - base) * Math.min(1, streak) * crust) * lift[c];
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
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
  tubeSegments = 5,
): void {
  const span = Math.max(0.05, yTop - yBottom);
  const count = Math.max(2, Math.floor(span / linkPitch));
  for (let i = 0; i < count; i++) {
    const y = yTop - (i + 0.5) * (span / count);
    const rotY = (i % 2) * (Math.PI / 2);
    parts.push({
      geometry: new THREE.TorusGeometry(linkRadius, tubeRadius, tubeSegments, radialSegments),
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

  const openingBeamParts: GeometryPart[] = [];
  // 2b. The opening the slab hangs in (look round 3; S07): between the room's ceiling height (y -0.5, the slab's
  // underside at rest) and the fixed ceiling, four stone beams close the room around the slab. Two long beams lie
  // along the side walls from the near wall to the far one; two shorter ones lie between them, near and far.
  {
    const o = KEYROOM_FORMS.opening;
    const [sw, , sd] = KEYROOM_SPIKED_CEILING.slabSize;
    const cx = KEYROOM_SPIKED_CEILING.centerX;
    const cz = KEYROOM_SPIKED_CEILING.centerZ;
    const x0 = KEYROOM_BOUNDS.min[0];
    const x1 = KEYROOM_BOUNDS.max[0];
    const z0 = KEYROOM_BOUNDS.min[2];
    const z1 = KEYROOM_BOUNDS.max[2];
    const ox0 = cx - sw / 2 - o.clearM;
    const ox1 = cx + sw / 2 + o.clearM;
    const oz0 = cz - sd / 2 - o.clearM;
    const oz1 = cz + sd / 2 + o.clearM;
    const h = o.y1 - o.y0;
    const beam = (bx0: number, bx1: number, bz0: number, bz1: number, seed: number): GeometryPart => {
      const w = bx1 - bx0;
      const d = bz1 - bz0;
      return {
        geometry: createHewnBlockGeometry(w, h, d, {
          seed,
          segments: [Math.max(2, Math.round(w / 0.3)), 2, Math.max(2, Math.round(d / 0.3))],
          wanderM: 0.012,
          chipM: 0.11,
          chipBandM: 0.16,
          freq: 2.9,
          plainTop: true,
        }),
        matrix: makeTransform((bx0 + bx1) / 2, o.y0 + h / 2, (bz0 + bz1) / 2),
      };
    };
    // look round 11 (the lead's ruling: the draws stay at 35, static meshes of one stone are merged): the four beams
    // ride in the shelf's mesh (`keyroom_recess_shelf`, the same stone, which already holds the slab's seat)
    openingBeamParts.push(
      beam(x0, ox0, z0, z1, 6211),
      beam(ox1, x1, z0, z1, 6223),
      beam(ox0, ox1, oz1, z1, 6229),
      beam(ox0, ox1, z0, oz0, 6247),
    );
  }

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

  // 3b. The walls' facing (look round 2): large rough-hewn blocks with chipped edges and deep uneven joints,
  // laid before the four walls, with a dark sheet behind as the bottom of the joints. Openings: the gear recess
  // and the two doorways.
  const wallTop = KEYROOM_BOUNDS.fixedCeilingUnderside;
  const wallFoot = KEYROOM_BOUNDS.floorLevel;
  // the doorways as world/layout.json gives them: the way in 1.2 x 2.2, the far door 1.0 x 2.0
  const nearHalf = KEYROOM_DOORS.entry.width / 2;
  const nearTop = wallFoot + KEYROOM_DOORS.entry.height;
  const farHalf = KEYROOM_DOORS.exit.width / 2;
  const farTorchX = (KEYROOM_TORCHES.find((tq) => tq.wallNormal[2] > 0) ?? KEYROOM_TORCHES[0]).flamePos[0];
  const farTop = wallFoot + KEYROOM_DOORS.exit.height;
  const blockWalls: BlockWallSpec[] = [
    {
      origin: [KEYROOM_BOUNDS.min[0], 0, KEYROOM_BOUNDS.min[2]],
      along: [0, 0, 1],
      out: [1, 0, 0],
      lengthM: KEYROOM_BOUNDS.length,
      y0: wallFoot,
      y1: wallTop,
      holes: [
        {
          u0: KEYROOM_GEAR_RECESS.openingZMin - KEYROOM_BOUNDS.min[2],
          u1: KEYROOM_GEAR_RECESS.openingZMax - KEYROOM_BOUNDS.min[2],
          y0: KEYROOM_GEAR_RECESS.sillY,
          y1: KEYROOM_GEAR_RECESS.topY,
        },
      ],
      seed: 61,
    },
    {
      origin: [KEYROOM_BOUNDS.max[0], 0, KEYROOM_BOUNDS.max[2]],
      along: [0, 0, -1],
      out: [-1, 0, 0],
      lengthM: KEYROOM_BOUNDS.length,
      y0: wallFoot,
      y1: wallTop,
      holes: [],
      seed: 62,
      // look round 17 (the lead: fewer and finer joints; 6.77 % of the right wall's pixels darker than their surround against S07's 1.84): larger blocks, lying flatter, a narrower worn band
      // second pass (4.06 % at 0.66, 1.5, 0.45, 0.6)
      courseM: 0.8,
      blockShare: 1.7,
      relief: 0.22,
      bevel: 0.35,
    },
    {
      // look round 17 (the lining, a trial): the far wall's facing stands KEYROOM_LINING.backM before the layout's wall,
      // and its opening is S07's tall recess, lined the lining's depth: the far door stands at its end
      origin: [KEYROOM_BOUNDS.min[0], 0, KEYROOM_INNER_BACK_Z],
      along: [1, 0, 0],
      out: [0, 0, 1],
      lengthM: KEYROOM_BOUNDS.width,
      y0: wallFoot,
      y1: wallTop,
      holes: [
        { u0: -Math.max(farHalf, KEYROOM_LINING.recessHalfW) - KEYROOM_BOUNDS.min[0], u1: Math.max(farHalf, KEYROOM_LINING.recessHalfW) - KEYROOM_BOUNDS.min[0], y0: wallFoot, y1: Math.max(farTop, wallFoot + KEYROOM_LINING.recessHeightM), revealM: KEYROOM_LINING.backM + 0.02 },
        // the lead's note of 8:21 PM: the far torch's slot (its head and whole flame behind the lining's face)
        { u0: farTorchX - KEYROOM_LINING.torchSlotHalfW - KEYROOM_BOUNDS.min[0], u1: farTorchX + KEYROOM_LINING.torchSlotHalfW - KEYROOM_BOUNDS.min[0], y0: wallFoot, y1: wallFoot + KEYROOM_LINING.torchSlotHeightM, revealM: KEYROOM_LINING.backM + 0.02 },
      ],
      seed: 63,
    },
    {
      origin: [KEYROOM_BOUNDS.max[0], 0, KEYROOM_BOUNDS.max[2]],
      along: [-1, 0, 0],
      out: [0, 0, -1],
      lengthM: KEYROOM_BOUNDS.width,
      y0: wallFoot,
      y1: wallTop,
      holes: [{ u0: KEYROOM_BOUNDS.max[0] - nearHalf, u1: KEYROOM_BOUNDS.max[0] + nearHalf, y0: wallFoot, y1: nearTop, revealM: 0.3 }],
      seed: 64,
    },
  ];
  const blockWall = createBlockWallGeometry(blockWalls);
  // 3b'. The floor: flagstones (S07), laid as the walls are but nearly flat, a few millimetres over the shell's floor
  const floorFlags = createBlockWallGeometry([
    {
      origin: [KEYROOM_BOUNDS.min[0], KEYROOM_BOUNDS.floorLevel + 0.003, KEYROOM_BOUNDS.max[2]],
      along: [1, 0, 0],
      up: [0, 0, -1],
      out: [0, 1, 0],
      lengthM: KEYROOM_BOUNDS.width,
      y0: 0,
      y1: KEYROOM_BOUNDS.max[2] - KEYROOM_BOUNDS.min[2],
      holes: [],
      seed: 65,
      relief: KEYROOM_FORMS.floorRelief,
      courseM: KEYROOM_FORMS.floorCourseM,
      cellM: KEYROOM_FORMS.floorCellM,
      bevel: 0.5,
    },
  ]);
  registerMesh('keyroom_floor_flags', floorFlags.geometry, materials.sandstoneFloor, {
    solidName: 'Key room floor flagstones',
    kind: 'floor',
    blockCount: floorFlags.blocks,
  });
  const allJoints = mergeGeometryParts([
    { geometry: blockWall.joints, matrix: new THREE.Matrix4() },
    { geometry: floorFlags.joints, matrix: new THREE.Matrix4() },
  ]);
  // the walls' joints are dark and open; the floor's are full of pale dust (S07): one mesh, two colours
  {
    const wallCount = blockWall.joints.getAttribute('position').count;
    const total = allJoints.getAttribute('position').count;
    const dark = new THREE.Color(KEYROOM_LOOK.jointTint);
    const dust = new THREE.Color(KEYROOM_LOOK.floorDustTint);
    const col = new Float32Array(total * 3);
    for (let i = 0; i < total; i++) {
      const c = i < wallCount ? dark : dust;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    allJoints.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  registerMesh('keyroom_wall_joints', allJoints, materials.wallJoint, {
    solidName: 'Key room wall joints',
    kind: 'wall',
  });
  registerMesh('keyroom_wall_blocks', blockWall.geometry, materials.sandstoneWall, {
    solidName: 'Key room wall blocks',
    kind: 'wall',
    blockCount: blockWall.blocks,
  });

  // 3c. The stone shelf under the gear recess (S07): one long hewn block standing out of the wall, sooty
  const shelf = KEYROOM_FORMS.shelf;
  const shelfGeo = createHewnBlockGeometry(shelf.size[0], shelf.size[1], shelf.size[2], {
    seed: 6211,
    // look round 13: coarser (8, 4, 22 before; most of it stands in the wall): the triangles go to the spikes' lips
    segments: [4, 3, 18],
    wanderM: 0.012,
    chipM: 0.06,
    chipBandM: 0.07,
    freq: 3.8,
    flatTop: true,
  });
  shelfGeo.translate(shelf.center[0], shelf.center[1], shelf.center[2]);
  // Look round 8 (S07: the slab is set in a recessed frame): stone fills the ceiling round the slab's seat, from the
  // fixed ceiling down to the slab's rest underside, so the slab hangs out of a pocket of its own size. In this
  // mesh (the same stone as the shelf): no draw call is added.
  const seatParts: GeometryPart[] = [{ geometry: shelfGeo }, ...openingBeamParts];
  // look round 13 (S07: the recess is framed by stone posts and a lintel): three hewn blocks in this mesh, no draw added
  {
    const fr = KEYROOM_FORMS.recessFrame;
    const rc = KEYROOM_GEAR_RECESS;
    const xBack = rc.innerWallX - 0.02;
    const xFar = rc.innerWallX + fr.proudM;
    const xNear = rc.innerWallX + fr.nearProudM;
    const yFoot = shelf.center[1] + shelf.size[1] / 2 - 0.01;
    const block = (xFront: number, y0: number, y1: number, z0: number, z1: number, segments: [number, number, number], seed: number): void => {
      const g = createHewnBlockGeometry(xFront - xBack, y1 - y0, z1 - z0, {
        seed,
        segments,
        wanderM: 0.012,
        chipM: 0.05,
        chipBandM: 0.06,
        freq: 3.4,
      });
      g.translate((xBack + xFront) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      seatParts.push({ geometry: g });
    };
    // look round 16 (the near post drew as one flat pale panel; S07's post is three stacked blocks with dark joints):
    // three blocks of uneven height with a seam between them, in this mesh still
    {
      const span = rc.topY - yFoot;
      const cuts = [0, 0.4, 0.72, 1];
      for (let i = 0; i < 3; i += 1) {
        block(xNear - (i === 1 ? 0.012 : 0), yFoot + span * cuts[i]! + (i > 0 ? 0.009 : 0), yFoot + span * cuts[i + 1]! - (i < 2 ? 0.009 : 0), rc.openingZMax, rc.openingZMax + fr.postWidthM - (i === 1 ? 0.02 : 0), [1, 2, 2], 6301 + i);
      }
    }
    block(xFar, yFoot, rc.topY, rc.openingZMin - fr.postWidthM, rc.openingZMin, [1, 5, 2], 6311);
    // look round 16, the lead's note of 1:36 PM (S07: a stone sill with rubble): five broken stones lying on the sill
    {
      const top = shelf.center[1] + shelf.size[1] / 2;
      const xEdge = shelf.center[0] + shelf.size[0] / 2;
      const stones: ReadonlyArray<readonly [number, number, number, number, number]> = [
        // look round 17 (the lead: rubble with height; they lay as flat slabs): about twice as high (0.1, 0.07, 0.12, 0.06, 0.09 before)
        // second pass (the high ones stood before the wheels): the high ones lie on the sill's near end, before the post; low ones before the opening
        [0.1, -69.3, 0.2, 0.19, 0.16],
        [0.17, -69.05, 0.13, 0.08, 0.11],
        [0.2, -68.68, 0.11, 0.07, 0.13],
        [0.08, -68.1, 0.17, 0.25, 0.2],
        [0.15, -67.97, 0.15, 0.17, 0.14],
      ];
      stones.forEach(([inM, z, w, h, d], i) => {
        const g = createHewnBlockGeometry(w, h, d, { seed: 6331 + i * 7, segments: [1, 1, 1], wanderM: 0.01, chipM: 0.05, chipBandM: 0.06, freq: 7.0 });
        g.rotateY(0.5 + i * 1.1);
        g.translate(xEdge - inM - w / 2, top + h / 2 - 0.006, z);
        seatParts.push({ geometry: g });
      });
    }
    block(xFar, rc.topY, rc.topY + fr.lintelHeightM, rc.openingZMin - fr.postWidthM - 0.05, rc.openingZMax + fr.postWidthM + 0.05, [1, 2, 6], 6317);
  }
  {
    const [sw, , sd] = KEYROOM_SPIKED_CEILING.slabSize;
    const gap = 0.035;
    const x0 = KEYROOM_SPIKED_CEILING.centerX - sw / 2 - gap;
    const x1 = KEYROOM_SPIKED_CEILING.centerX + sw / 2 + gap;
    const z0 = KEYROOM_SPIKED_CEILING.centerZ - sd / 2 - gap;
    const z1 = KEYROOM_SPIKED_CEILING.centerZ + sd / 2 + gap;
    const yTop = KEYROOM_BOUNDS.fixedCeilingUnderside + 0.02;
    const yBot = KEYROOM_SPIKED_CEILING.restUndersideY;
    const [rx0, , rz0] = KEYROOM_BOUNDS.min;
    const [rx1, , rz1] = KEYROOM_BOUNDS.max;
    const beam = (ax0: number, ax1: number, az0: number, az1: number): void => {
      const beamGeo = new THREE.BoxGeometry(ax1 - ax0, yTop - yBot, az1 - az0);
      beamGeo.deleteAttribute('uv');
      seatParts.push({
        geometry: beamGeo,
        matrix: makeTransform((ax0 + ax1) / 2, (yTop + yBot) / 2, (az0 + az1) / 2),
      });
    };
    beam(rx0, x0, rz0, rz1);
    beam(x1, rx1, rz0, rz1);
    beam(x0, x1, rz0, z0);
    beam(x0, x1, z1, rz1);
  }
  registerMesh('keyroom_recess_shelf', mergeGeometryParts(seatParts), materials.sandstonePedestal, {
    solidName: 'Stone shelf under the gear recess',
    kind: 'prop',
  });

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

  // S07 shows one rough-hewn block with broken edges and a flat top, no mouldings: 0.8 x 1.0 x 0.8 (world/layout.json)
  const pedStoneParts: GeometryPart[] = [
    {
      geometry: createHewnBlockGeometry(KEYROOM_FORMS.pedestalDrawnM[0], 1.0, KEYROOM_FORMS.pedestalDrawnM[1], {
        seed: 6071,
        // look round 3: a weathered block, its edges worn round and its faces uneven (S07); no sharp chips
        // look round 5: rough-hewn, in flat chisel facets, its corners broken away (S07)
        // look round 12 (the lead: a smooth pale block with one chipped edge; S07: rough-hewn, pitted): every face
        // wanders deeper in smaller facets and every edge is broken
        segments: [14, 12, 14],
        // look round 16 (the lead: a smooth box; S07: a rough block with chipped corners): 0.06, 0.14, 0.2, 4.4 before
        // (0.07, 0.2, 0.24, 5.6 tried: the top's edge broke into black teeth)
        // the lead's note of 1:36 PM (a soft rounded pillow; S07: hard chipped edges, flat broken faces): flat faces in
        // facets, the chips in a narrower band (wander 0.06, chips 0.15 in 0.2, freq 4.4, soft, before)
        wanderM: 0.018,
        chipM: 0.16,
        chipBandM: 0.12,
        freq: 3.4,
        soft: false,
        flatTop: true,
        flatBottom: true,
      }),
      matrix: makeTransform(KEYROOM_FORMS.pedestalDrawnOffsetM[0], 0.5, KEYROOM_FORMS.pedestalDrawnOffsetM[1]),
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
  // S07 shows the key lying flat on the bare stone: no plate; two bronze studs let into the top mark its place
  // look round 7 (the lead: two dots on the block's top): the studs lie under the top's face and are not drawn
  const mechParts: GeometryPart[] = [
    {
      geometry: new THREE.CylinderGeometry(0.012, 0.012, 0.006, 6),
      matrix: makeTransform(-0.03, 0.95, 0.0),
    },
  ];
  const pedMechMesh = registerMesh(
    'keyroom_pedestal_mechanism',
    mergeGeometryParts(mechParts),
    materials.verdigrisBronze,
    { solidName: 'Pedestal bronze key mechanism', kind: 'prop' },
  );
  pedMechMesh.visible = false;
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
    geometry: new THREE.BoxGeometry(0.02, 0.016, 0.034),
    matrix: makeTransform(0.118, 0.014, 0.06),
  });
  keyParts.push({
    geometry: new THREE.BoxGeometry(0.02, 0.016, 0.034),
    matrix: makeTransform(0.156, 0.014, 0.06),
  });

  const keyMesh = registerMesh(
    'keyroom_bronze_key',
    mergeGeometryParts(keyParts),
    materials.keyBronze,
    { solidName: 'Key on the pedestal', kind: 'prop', moves: true },
  );
  // The key's ring of rays with depth (look round 3): a round ring and pointed rays over the model's flat plate
  const keyRaysMesh = registerMesh(
    'keyroom_key_rays',
    // look round 12 (the lead: the key small and green; S07: a bronze key): bare bronze, the crust in patches (0.3 bare before)
    paintBronze(mergeGeometryParts(createKeyRayParts()), 131, 38, 0.45, KEYROOM_LOOK.gearCrustLift), // look round 13 (the lead: pale gold; S07: verdigris green): more of the crust (0.86 bare before)
    materials.spikeBronze,
    { solidName: 'Key on the pedestal', kind: 'prop', moves: true },
  );
  keyMesh.add(keyRaysMesh);
  // Look round 3: the key stands on the tips of its rays and on its bit, leaning back a little, as S07 shows it
  // (round 2 laid it flat on the lead's word; the lead's round 3 note names flat as the fault). keyLeanRad 0 lays it flat.
  keyMesh.rotation.x = KEYROOM_LOOK.keyLeanRad;
  keyMesh.position.set(
    0,
    1.0 +
      KEYROOM_LOOK.keyScale *
        (0.006 + KEYROOM_FORMS.keyRays.tipM * Math.sin(KEYROOM_LOOK.keyLeanRad) - 0.018 * (1 - Math.cos(KEYROOM_LOOK.keyLeanRad))),
    0,
  );
  keyMesh.scale.setScalar(KEYROOM_LOOK.keyScale);
  keyPedestal.add(keyMesh);

  // ---------------------------------------------------------------------------
  // 5. Heavy Spiked Ceiling Slab + Bronze Spikes in rows (spikedCeiling group)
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
    // look round 8 (S07: one massive level rectangular slab with worn rounded edges): plain and heavy
    // look round 9 (the lead: a thin board; S07: a massive rough block): drawn thicker upward, the underside where it was
    // look round 16, the lead's note of 1:36 PM (a soft rounded pillow; S07: rough hewn blocks with hard chipped edges
    // and flat broken faces, the slab built of big blocks with joints): three blocks side by side in this mesh, each
    // with flat faces in facets, its corners and the front's lower edge broken; the underside stays in its plane
    // (one block of 22 x 8 x 10 with wander 0.042, chips 0.18 in a band of 0.2, soft, before)
    // the lead's note of 2:06 PM (three blocks read as crumpled facets; S07: one thick rough beam with a clear front
    // face and corner): one block again, its faces nearly plane and smooth-shaded, its edges hard with small breaks
    {
      geometry: createHewnBlockGeometry(slabW, slabH + KEYROOM_FORMS.slabGrowUpM, slabD, {
        seed: 6113,
        segments: [22, 6, 10],
        wanderM: 0.012,
        // look round 17 (the lead: one thick rough beam): the edges broken deeper, the faces as they were (0.06 in a band of 0.1 before)
        chipM: 0.09,
        chipBandM: 0.14,
        freq: 2.4,
        soft: true,
        flatTop: true,
        flatBottom: true,
        brokenFront: true,
      }),
      matrix: makeTransform(0, (slabH + KEYROOM_FORMS.slabGrowUpM) * 0.5, 0),
    },
    // Stepped upper counterweight collar cap
    {
      geometry: new THREE.BoxGeometry(slabW - 0.14, 0.06, slabD - 0.14),
      matrix: makeTransform(0, slabH + KEYROOM_FORMS.slabGrowUpM + 0.03, 0),
    },
  ];
  const slabMesh = registerMesh(
    'keyroom_spiked_slab',
    mergeGeometryParts(slabParts),
    materials.sandstoneSlab,
    { solidName: 'Spiked ceiling slab', kind: 'ceiling', moves: true },
  );
  spikedCeiling.add(slabMesh);

  // Verdigris-patinated bronze spikes, 9 x 5 (InstancedMesh = 1 draw call)
  const spikeStream = rng.stream('keyroom.spikes');
  // Long thin spikes in rows as S07 shows them: a short plain socket, a long shank and a drawn point
  const spikeUnitParts: GeometryPart[] = createSocketSpikeParts(KEYROOM_FORMS.spikeSides);
  const spikeGeo = mergeGeometryParts(spikeUnitParts);
  // cast, not turned: the round wanders a little (the same casting, turned differently on each spike)
  {
    const sp = spikeGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const z = sp.getZ(i);
      const y = sp.getY(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.07 * keyroomNoise3(Math.cos(a) * 1.7, y * 4.3, Math.sin(a) * 1.7, 55);
      sp.setXYZ(i, x * k, y, z * k);
    }
    // the spike keeps its own smooth normals (look round 5): it reads round, not as blades
  }
  // bronze gone green: brown metal at the socket and where the crust is worn, verdigris down the shank, pale streaks
  {
    const sp = spikeGeo.getAttribute('position');
    const col = new Float32Array(sp.count * 3);
    const [brown, green, pale] = [KEYROOM_LOOK.spikeBronzeLinear, KEYROOM_LOOK.spikeVerdigrisLinear, KEYROOM_LOOK.spikeStreakLinear];
    for (let i = 0; i < sp.count; i++) {
      const y = sp.getY(i);
      const a = Math.atan2(sp.getZ(i), sp.getX(i));
      // look round 9 (S07: dark bronze with verdigris): more of the bare metal shows
      const crust = Math.min(1, Math.max(0, 0.62 + 0.5 * keyroomNoise3(Math.cos(a) * 1.3, y * 3.1, Math.sin(a) * 1.3, 77)));
      const streak = Math.max(0, keyroomNoise3(Math.cos(a) * 2.6 + 3.1, y * 1.2, Math.sin(a) * 2.6, 91) - 0.25) * 1.6;
      for (let c = 0; c < 3; c++) {
        const base = brown[c] + (green[c] - brown[c]) * crust;
        // look round 5 (S07): darker toward the tip; the ring collar a shade under the shank
        const fall = 1 - KEYROOM_LOOK.spikeTipDark * Math.min(1, Math.max(0, -y));
        // look round 13 (S07: rusty streaks, pale sharp tips): rust where the second streak runs, the point itself pale
        const rust = Math.min(0.7, Math.max(0, keyroomNoise3(Math.cos(a) * 2.1 - 5.2, y * 1.6, Math.sin(a) * 2.1, 133) - 0.35) * 1.6);
        const body = (base + (pale[c] - base) * Math.min(1, streak) * crust) * (1 - rust) + KEYROOM_LOOK.spikeRustLinear[c] * rust;
        col[i * 3 + c] = y < -0.99 ? KEYROOM_LOOK.spikeTipLinear[c] : body * fall * (y > -KEYROOM_FORMS.spikeCollarM - 0.001 ? 0.55 : 1);
      }
    }
    spikeGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const totalSpikes = KEYROOM_SPIKED_CEILING.spikeGridCols * KEYROOM_SPIKED_CEILING.spikeGridRows;
  const spikesInstanced = new THREE.InstancedMesh(
    spikeGeo,
    materials.spikeBronze,
    totalSpikes,
  );
  spikesInstanced.name = 'keyroom_bronze_spikes';
  tagObject(spikesInstanced, {
    solidName: 'Bronze spikes under the slab (about 45)', // the solid's name in world/layout.json; 45 are drawn
    kind: 'prop',
    moves: true,
    spikeCount: totalSpikes,
  });

  const [fieldW, fieldD] = KEYROOM_SPIKED_CEILING.spikeFieldSize;
  const [fieldOffX, fieldOffZ] = KEYROOM_SPIKED_CEILING.spikeFieldOffset;
  const cols = KEYROOM_SPIKED_CEILING.spikeGridCols;
  const rows = KEYROOM_SPIKED_CEILING.spikeGridRows;
  let spikeIdx = 0;
  for (let r = 0; r < rows; r++) {
    const vz = rows > 1 ? r / (rows - 1) - 0.5 : 0;
    for (let c = 0; c < cols; c++) {
      // every other row stands half a spacing aside, so from the front no gap runs through the bank
      // look round 5: ordered rows, as S07 has them (no row stands aside)
      const vx = cols > 1 ? c / (cols - 1) - 0.5 : 0;
      // uneven, not a lattice: each stands up to spikeJitterM off its place (those at the field's edge only inward,
      // so every root stays under the slab) and leans up to spikeTiltRad from plumb
      const jit = KEYROOM_FORMS.spikeJitterM / Math.SQRT2;
      let jx = spikeStream.range(-jit, jit);
      let jz = spikeStream.range(-jit, jit);
      if (c === 0) jx = Math.abs(jx);
      if (c === cols - 1) jx = -Math.abs(jx);
      if (r === 0) jz = Math.abs(jz);
      if (r === rows - 1) jz = -Math.abs(jz);
      const lean = KEYROOM_FORMS.spikeTiltRad / Math.SQRT2;
      const tiltX = spikeStream.range(-lean, lean);
      const tiltZ = spikeStream.range(-lean, lean);
      const len = spikeStream.range(
        KEYROOM_SPIKED_CEILING.spikeMinLength,
        KEYROOM_SPIKED_CEILING.spikeMaxLength,
      );
      const yaw = spikeStream.range(0, Math.PI * 2);
      // look round 6: alternate rows stand a quarter of a spacing to either side (rows half a spacing apart, as
      // spikes are set), so lanes run through the field on the slant: the kit's line of sight from the way in
      // to the far wall's torch runs down one of them (keyroom.test.ts holds it)
      const aside = KEYROOM_FORMS.spikeRowsAsideM[r] ?? (r % 2 === 0 ? -1 : 1) * KEYROOM_FORMS.spikeRowAsideM;
      // look round 13 (a dense block): the rows stand close, and the one lane the kit's line of sight needs (from
      // its keyroom.test camera to the far wall's flame; keyroom.test.ts holds it) is opened by drawing the
      // spikes on either side of that line apart, most at the line, fading with distance: no spike is left out
      let px = vx * fieldW + aside + jx;
      const pz = vz * fieldD + jz;
      {
        const lane = KEYROOM_FORMS.spikeLane;
        const wz = KEYROOM_SPIKED_CEILING.centerZ + fieldOffZ + pz;
        const t = (wz - lane.from[1]) / (lane.to[1] - lane.from[1]);
        const lineX = lane.from[0] + (lane.to[0] - lane.from[0]) * t - KEYROOM_SPIKED_CEILING.centerX - fieldOffX;
        const d = px - lineX;
        px += (d >= 0 ? 1 : -1) * lane.halfM * Math.exp(-Math.abs(d) / lane.fadeM);
        px = Math.min(fieldW / 2 + 0.06, Math.max(-fieldW / 2 - 0.06, px));
      }
      const m = makeTransform(px + fieldOffX, 0, pz + fieldOffZ, tiltX, yaw, tiltZ, 1, len, 1);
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
  // heavy castings (look round 3): thick rims, deep square teeth, a hub with a boss
  const largeGearGeo = paintBronze(
    mergeGeometryParts(
      createCastGearParts(KEYROOM_FORMS.gear.acrossM[0], KEYROOM_FORMS.gear.thickM[0], tierCfg.gearTeethLarge, KEYROOM_FORMS.gear.windows[0]),
    ),
    141,
    7,
    KEYROOM_LOOK.wheelBare,
    KEYROOM_LOOK.wheelCrustLift,
    [KEYROOM_LOOK.wheelVerdigrisLinear, KEYROOM_LOOK.wheelStreakLinear], // look round 19: the wheels' own crust
  );
  const largeGearMesh = registerMesh(
    'keyroom_gear_large',
    largeGearGeo,
    materials.spikeBronze,
    { solidName: 'Large gear in the recess', kind: 'prop', moves: true },
  );
  largeGearMesh.position.set(KEYROOM_FORMS.gear.largeCenter[0], KEYROOM_FORMS.gear.largeCenter[1], KEYROOM_FORMS.gear.largeCenter[2]);
  // turned toward the way in about its upright first, then about its own axle (index.ts sets rotation.x)
  largeGearMesh.rotation.order = 'YXZ';
  largeGearMesh.rotation.y = -KEYROOM_FORMS.gear.yawRad;

  const smallGearGeo = paintBronze(
    mergeGeometryParts(
      createCastGearParts(KEYROOM_FORMS.gear.acrossM[1], KEYROOM_FORMS.gear.thickM[1], tierCfg.gearTeethSmall, KEYROOM_FORMS.gear.windows[1]),
    ),
    151,
    7,
    KEYROOM_LOOK.wheelBare,
    KEYROOM_LOOK.wheelCrustLift,
    [KEYROOM_LOOK.wheelVerdigrisLinear, KEYROOM_LOOK.wheelStreakLinear], // look round 19: the wheels' own crust
  );
  const smallGearMesh = registerMesh(
    'keyroom_gear_small',
    smallGearGeo,
    materials.spikeBronze,
    { solidName: 'Small gear in the recess', kind: 'prop', moves: true },
  );
  smallGearMesh.position.set(KEYROOM_FORMS.gear.smallCenter[0], KEYROOM_FORMS.gear.smallCenter[1], KEYROOM_FORMS.gear.smallCenter[2]);
  smallGearMesh.rotation.order = 'YXZ';
  smallGearMesh.rotation.y = -KEYROOM_FORMS.gear.yawRad;

  // ---------------------------------------------------------------------------
  // 7. Iron Chains, Pulleys, and Movable Counterweights
  // ---------------------------------------------------------------------------
  const chainParts: GeometryPart[] = [];
  // Hanging chain inside the gear recess (0.75 m visible from recess top down to gear teeth)
  appendChainParts(
    chainParts,
    KEYROOM_FORMS.gear.chainX,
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
      // these four hang inside the opening over the slab, out of every view: few sides
      // look round 13: fewer still (a link of 24 triangles), the triangles go to the spikes and the slab's front
      4,
      3,
    );
  }
  // (No guide rods: S07 shows none. The counterweights hang on the mechanism layer's chain.)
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
  // Soot and old grease lying on the shelf's top (S07): two thin dark patches, no drips
  const shelfTopY = KEYROOM_FORMS.shelf.center[1] + KEYROOM_FORMS.shelf.size[1] / 2;
  // an uneven stain of several thin patches lying over one another, and a smaller one beside it
  const greaseParts: GeometryPart[] = (
    [
      [-2.62, -69.02, 0.17, 1.7, 0.2],
      [-2.56, -68.86, 0.12, 1.4, 1.1],
      [-2.7, -69.2, 0.1, 2.1, 0.5],
      [-2.5, -69.3, 0.07, 1.6, 2.0],
      [-2.6, -68.7, 0.06, 2.4, 1.3],
      [-2.48, -68.52, 0.08, 1.5, 0.7],
      [-2.66, -68.4, 0.05, 1.9, 2.4],
    ] as const
  ).map(([x, z, r, stretch, turn], n) => ({
    // look round 5: the patches are the stain's dark heart only; its soft edge is in the stone's shader (ledgeSoot)
    geometry: new THREE.CylinderGeometry(r * 0.55, r * 0.6, 0.004, 9),
    matrix: makeTransform(x, shelfTopY + 0.003 + n * 0.0004, z, 0, turn, 0, 1, 1, stretch),
  }));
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

  // 9b. The gilded entry (look round 11, the lead's ruling): seen from the bridge, the way in is a doorway of warm,
  // aged, gilded bronze with recessed panels. The doorway's passage through the 1 m wall before the room (x -0.6..0.6,
  // y up to -1.3, z -65.0..-66.0) is lined in gilded bronze, and the drop slab carries two gilded leaves with a seam
  // down the middle on its face toward the bridge; its face toward the room stays plain stone (S07).
  {
    const en = KEYROOM_DOORS.entry;
    const g = KEYROOM_FORMS.entryGilt;
    const hw = en.width / 2;
    const yFloor = KEYROOM_BOUNDS.floorLevel;
    const yTop = yFloor + en.height;
    const zFront = en.z + en.depth / 2 + g.passageM; // the wall's face toward the bridge
    const zSlab = en.z + en.depth / 2; // the slab's face toward the bridge
    const zBack = en.z - en.depth / 2 + 0.005;
    const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): GeometryPart => ({
      geometry: new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)),
      matrix: makeTransform((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
    });
    const lining: GeometryPart[] = [];
    // (the corridors kit lines this doorway in stone a little inside the opening: the gilding stands inside that)
    const hwIn = hw - g.kitSideM;
    const yTopIn = yTop - g.kitTopM;
    const zLip = zFront + g.lipProudM;
    for (const side of [-1, 1]) {
      const xa = side * hwIn;
      const xb = side * (hwIn - g.plateM);
      const xc = side * (hwIn - g.plateM - g.proudM);
      // the plate from the slab's slot to the wall's face toward the bridge; stiles and rails stand proud of it
      const z0 = zSlab + 0.012;
      const z1 = zFront - 0.012;
      lining.push(box(xa, xb, yFloor, yTopIn, z0, zLip));
      lining.push(box(xb, xc, yFloor, yTopIn, z0, z0 + g.railM));
      lining.push(box(xb, xc, yFloor, yTopIn, z1 - g.railM, z1));
      for (let i = 0; i <= g.panels; i++) {
        const y = yFloor + ((yTopIn - yFloor - g.railM) * i) / g.panels;
        lining.push(box(xb, xc, y, y + g.railM, z0 + g.railM, z1 - g.railM));
      }
      // the lip at the wall's face toward the bridge: a gilded band round the opening, over the kit's stone lip
      lining.push(box(side * hw, xb, yFloor, yTop, zFront - 0.004, zLip));
    }
    lining.push(box(-hw, hw, yTopIn - g.plateM, yTop, zFront - 0.004, zLip));
    // the soffit before the slab's slot
    lining.push(box(-hwIn, hwIn, yTopIn - g.plateM, yTopIn, zSlab + 0.012, zLip));
    for (const z of [zSlab + 0.012, zFront - 0.012 - g.railM]) {
      lining.push(box(-hwIn + g.plateM, hwIn - g.plateM, yTopIn - g.plateM - g.proudM, yTopIn - g.plateM, z, z + g.railM));
    }
    registerMesh('keyroom_entry_gilt_lining', mergeGeometryParts(lining), materials.entryGilt, {
      solidName: 'Gilded bronze lining of the way in, toward the bridge',
      kind: 'prop',
    });

    // The slab's face toward the bridge (the slab's own frame: its middle at 0, 0, 0). Look round 17, the lead's note
    // of 8:21 PM: the gold relief of S06's far doorway, to be read from the bridge's fitted distance: a gold edge
    // all round, a lintel field carrying the sun disc with its rays over a cornice, and under it the two plain
    // leaves with a seam down the middle, set in a darker recess. Recesses draw darker by a vertex shade that
    // follows the relief's depth (staging in code: no light is traced into a 2 cm recess).
    const leaves: GeometryPart[] = [];
    const r = KEYROOM_FORMS.entryRelief;
    const zf = en.depth / 2;
    const hh = en.height / 2 - 0.03;
    const xe = hw - g.kitSideM - g.plateM - g.proudM - 0.004; // inside the passage's gilded lining
    // (the lining's soffit hangs before the slab's top: the relief's top stays under it)
    const yT = en.height / 2 - g.kitTopM - g.plateM - g.proudM - 0.012;
    const yB = -hh;
    const zp = zf + g.plateM; // the recess's ground
    leaves.push(box(-xe, xe, -hh, hh, zf, zp));
    // the gold edge
    for (const side of [-1, 1]) leaves.push(box(side * (xe - r.edgeM), side * xe, yB, yT, zp, zp + r.edgeProudM));
    leaves.push(box(-xe + r.edgeM, xe - r.edgeM, yT - r.edgeM, yT, zp, zp + r.edgeProudM));
    leaves.push(box(-xe + r.edgeM, xe - r.edgeM, yB, yB + r.edgeM, zp, zp + r.edgeProudM));
    // the lintel field, the cornice under it
    const xi = xe - r.edgeM;
    const yL0 = yT - r.edgeM - r.lintelM;
    leaves.push(box(-xi, xi, yL0, yT - r.edgeM, zp, zp + r.fieldProudM));
    leaves.push(box(-xi, xi, yL0 - r.corniceM, yL0, zp, zp + r.corniceProudM));
    leaves.push(box(-xi, xi, yL0 - r.corniceM * 0.45, yL0 + r.corniceM * 0.35, zp, zp + r.corniceProudM * 1.5));
    // the sun disc and its rays, long and short by turns
    const sunY = yL0 + r.lintelM * 0.53;
    const zs = zp + r.fieldProudM;
    leaves.push({
      geometry: new THREE.CylinderGeometry(r.discR, r.discR * 1.12, r.discProudM, 20, 1),
      matrix: makeTransform(0, sunY, zs + r.discProudM / 2, Math.PI / 2, 0, 0),
    });
    for (let i = 0; i < r.rays; i++) {
      const a = (i / r.rays) * Math.PI * 2;
      const len = i % 2 === 0 ? r.rayLongM : r.rayShortM;
      const mid = r.discR * 1.16 + len / 2;
      // a flat four-sided point: its length along the ray, its ridge standing proud
      leaves.push({
        geometry: new THREE.ConeGeometry(r.rayHalfW * Math.SQRT2, len, 4, 1, false, Math.PI / 4),
        matrix: new THREE.Matrix4()
          .makeTranslation(-Math.sin(a) * mid, sunY + Math.cos(a) * mid, zs)
          .multiply(new THREE.Matrix4().makeRotationZ(a))
          .multiply(new THREE.Matrix4().makeScale(1, 1, r.rayProudM / r.rayHalfW)),
      });
    }
    // the two plain leaves in their darker recess: a dark band over them, a dark line round them, the seam
    const yLeafTop = yL0 - r.corniceM - r.recessTopM;
    const yLeafBot = yB + r.edgeM + r.recessLineM;
    for (const side of [-1, 1]) {
      leaves.push(box(side * (g.seamM / 2), side * (xi - r.recessLineM), yLeafBot, yLeafTop, zp, zp + r.leafProudM));
    }
    const leavesGeo = mergeGeometryParts(leaves);
    {
      const pos = leavesGeo.getAttribute('position');
      const col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const d = THREE.MathUtils.clamp((pos.getZ(i) - zp) / r.shadeDepthM, 0, 1);
        const c = r.recessShade + (1 - r.recessShade) * d;
        col[i * 3] = c;
        col[i * 3 + 1] = c * (0.9 + 0.1 * d);
        col[i * 3 + 2] = c * (0.78 + 0.22 * d);
      }
      leavesGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    const leavesMesh = registerMesh('keyroom_door_entry_gilt_leaves', leavesGeo, materials.entryGiltRelief, {
      solidName: 'Gilded leaves on the entry slab, toward the bridge',
      kind: 'prop',
      moves: true,
    });
    entryDoorMesh.add(leavesMesh);
  }

  // Look round 20 (the lead's ruling: a dark aged face, no stamped bright outline): the far slab's knocked-back
  // edges left a gap of up to 35 mm between its face and the doorway, and the pale wall behind drew through it as a
  // bright line round the door. Its rim now stands on the box's own sides and front (the layout's 1.0 x 2.0 x 0.3,
  // unchanged); the worn edge is in the face's shade (look.ts, createFarDoorReliefTexture).
  const exitDoorGeo = buildDoorGeo(KEYROOM_DOORS.exit.width, KEYROOM_DOORS.exit.height, KEYROOM_DOORS.exit.depth, 6113);
  {
    const p = exitDoorGeo.getAttribute('position') as THREE.BufferAttribute;
    const hw = KEYROOM_DOORS.exit.width / 2;
    const hh = KEYROOM_DOORS.exit.height / 2;
    const rim = KEYROOM_LOOK.farDoor.rimSnapM;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const onRim = hw - Math.abs(x) < rim || hh - Math.abs(y) < rim;
      if (hw - Math.abs(x) < rim) p.setX(i, Math.sign(x) * hw);
      if (hh - Math.abs(y) < rim) p.setY(i, Math.sign(y) * hh);
      // the room's side of the rim stands in the wall's plane: no wedge for the pale wall behind to show in
      if (onRim && p.getZ(i) > 0) p.setZ(i, KEYROOM_DOORS.exit.depth / 2);
    }
    p.needsUpdate = true;
    exitDoorGeo.computeVertexNormals();
  }
  const exitDoorMesh = registerMesh(
    'keyroom_door_exit',
    exitDoorGeo,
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
  const clothParts: GeometryPart[] = [];
  const flameCoreMeshes: THREE.Mesh[] = [];
  const flameOuterMeshes: THREE.Mesh[] = [];

  for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
    const t = KEYROOM_TORCHES[i];
    const [bx, by, bz] = t.bracketPos;
    const [nx, , nz] = t.wallNormal;

    // Look round 7 (S07; kit: a bronze cone with a bowl top on an arm): a tapering shaft leaning out from the wall,
    // a bowl at its head holding the cloth-bound brand, held by two bands on flat arms from a wall plate.
    const s = KEYROOM_FORMS.torch.sizeShare[i] ?? 1;
    const fs = KEYROOM_FORMS.torch.flameShare[i] ?? 1;
    const wallX = bx - nx * 0.1;
    const wallZ = bz - nz * 0.1;
    // along the wall (level): the plate's width runs this way
    const tx = Math.abs(nz) > 0.5 ? 1 : 0;
    const tz = Math.abs(nx) > 0.5 ? 1 : 0;
    const head: [number, number, number] = [t.flamePos[0], t.flamePos[1] - 0.03, t.flamePos[2]];
    const foot: [number, number, number] = [wallX + nx * 0.035, t.flamePos[1] - 0.03 - 0.6 * s, wallZ + nz * 0.035];
    const along = (k: number): [number, number, number] => [
      foot[0] + (head[0] - foot[0]) * k,
      foot[1] + (head[1] - foot[1]) * k,
      foot[2] + (head[2] - foot[2]) * k,
    ];
    // look round 8 (S07: a cone in a bracket; the lead: the far one read as a black stick with a crossbar): a plain
    // bronze cone, wide at the head and drawn to a point, in two rings on arms from a narrow wall bar
    // look round 10 (the lead: a thick bracket; S07: a slim torch on a thin iron bracket)
    // look round 11 (the lead: a pale cross-shaped peg; S07: an iron bracket holding a tall wrapped torch): a stouter wooden
    // shaft, a cloth-bound head, a bracket of flat iron heavy enough to read as a bracket
    // (the lead's note of 6:12: larger than S07's: thinner)
    const shaftR = (k: number): number => (0.011 + 0.017 * k) * s;
    const barY = (along(0.2)[1] + along(0.62)[1]) / 2;
    const bar = new THREE.BoxGeometry(tx * 0.036 * s + (1 - tx) * 0.012, (along(0.62)[1] - along(0.2)[1]) + 0.12 * s, tz * 0.036 * s + (1 - tz) * 0.012);
    bracketParts.push({ geometry: bar, matrix: makeTransform(wallX + nx * 0.006, barY, wallZ + nz * 0.006) });
    for (const k of [0.2, 0.62]) {
      const c = along(k);
      const r = shaftR(k) + 0.006 * s;
      const band = strutMatrix(along(k - 0.026), along(k + 0.026));
      bracketParts.push({ geometry: new THREE.CylinderGeometry(r + 0.002, r, band.length, 10, 1), matrix: band.matrix });
      const arm = strutMatrix([wallX + nx * 0.008, c[1], wallZ + nz * 0.008], [c[0] - nx * r, c[1], c[2] - nz * r]);
      bracketParts.push({ geometry: new THREE.BoxGeometry(0.022 * s, arm.length, 0.012 * s), matrix: arm.matrix });
    }
    // look round 9 (S07: a bracket with a cup): a cup round the cone's mouth
    {
      const cup = strutMatrix(along(0.9), along(1.03));
      bracketParts.push({ geometry: new THREE.CylinderGeometry(shaftR(1.0) * 1.45, shaftR(1.0) * 1.05, cup.length, 12, 1, true), matrix: cup.matrix });
    }
    // the cone itself, bronze; the cloth-bound brand stands out of its mouth
    const cone = strutMatrix(foot, along(1.0));
    shaftParts.push({ geometry: new THREE.CylinderGeometry(shaftR(1.0), shaftR(0), cone.length, 12), matrix: cone.matrix });
    const brand = strutMatrix(along(0.9), [head[0], head[1] + 0.09 * s, head[2]]);
    clothParts.push({ geometry: new THREE.CylinderGeometry(0.029 * s, 0.036 * s, brand.length, 9), matrix: brand.matrix });

    // Dual-layer animated flame cones
    const coreGeo = createTorchPlumeGeometry(KEYROOM_LOOK.flameCore[0] * KEYROOM_LOOK.flameScale * fs, KEYROOM_LOOK.flameCore[1] * KEYROOM_LOOK.flameScale * fs);
    const coreMesh = registerMesh(
      `keyroom_torch_flame_core_${i}`,
      coreGeo,
      materials.flameCore,
      { solidName: `${t.label} flame core`, kind: 'fire' },
    );
    coreMesh.position.set(t.flamePos[0], t.flamePos[1] + 0.04 * s, t.flamePos[2]);
    flameCoreMeshes.push(coreMesh);

    const outerGeo = createTorchPlumeGeometry(KEYROOM_LOOK.flameOuter[0] * KEYROOM_LOOK.flameScale * fs, KEYROOM_LOOK.flameOuter[1] * KEYROOM_LOOK.flameScale * fs);
    const outerMesh = registerMesh(
      `keyroom_torch_flame_outer_${i}`,
      outerGeo,
      materials.flameOuter,
      { solidName: `${t.label} flame outer`, kind: 'fire' },
    );
    outerMesh.position.set(t.flamePos[0], t.flamePos[1] + 0.08 * s, t.flamePos[2]);
    flameOuterMeshes.push(outerMesh);
  }

  // look round 11 (the lead's ruling: the draws stay at 35; S07: bracket and torch in dark iron): the wooden shafts
  // and their bound heads ride in the brackets' mesh, one material; the wood's and the iron's colours are in the vertices
  {
    const ironGeo = mergeGeometryParts(bracketParts);
    const woodGeo = mergeGeometryParts(shaftParts);
    const clothGeo = mergeGeometryParts(clothParts);
    const ironCount = ironGeo.getAttribute('position').count;
    const woodCount = woodGeo.getAttribute('position').count;
    const torchGeo = mergeGeometryParts([{ geometry: ironGeo }, { geometry: woodGeo }, { geometry: clothGeo }]);
    const total = torchGeo.getAttribute('position').count;
    const col = new Float32Array(total * 3);
    for (let i = 0; i < total; i++) {
      const c = i < ironCount ? KEYROOM_LOOK.torchIronLinear : i < ironCount + woodCount ? KEYROOM_LOOK.torchWoodLinear : KEYROOM_LOOK.torchClothLinear;
      col[i * 3] = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];
    }
    torchGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    registerMesh('keyroom_torch_brackets_iron', torchGeo, materials.bracketBronze, {
      solidName: 'Wall torch iron brackets with their wooden shafts',
      kind: 'prop',
    });
  }

  // ---------------------------------------------------------------------------
  // 11. Floor Dust, Sand Drifts, and Sandstone Rubble Chips
  // ---------------------------------------------------------------------------
  const rubbleStream = rng.stream('keyroom.rubble');
  const rubbleParts: GeometryPart[] = [];

  // Drifted sand as S07 shows it: low uneven heaps against the wall feet and in the corners, thin round the
  // pedestal; the two doorways (x -0.6..0.6 at z -66 and -70) are left clear.
  const fl = KEYROOM_BOUNDS.floorLevel;
  // (Look round 2: no smooth heaps of sand. S07's floor is flagstones under dust; the dust is the floor's surface.)
  // (Look round 3: the four fallen pieces of facing stone are taken out; beside S07 they read as stray pale cubes.)

  // look round 17 (the lead: rubble with height; this mesh held no vertex, every one of the 28 chips fell to the
  // rule that kept them off the open floor): broken stone in five heaps at the walls' feet, each heap a few
  // broken blocks, one lying on another, the largest 0.3 m across and 0.22 m high; none on the walker's way, none
  // before a door, none nearer the pedestal than the wall's foot. Staging in code; no collider (a lump is lower than a step).
  const heaps: ReadonlyArray<readonly [number, number, number, number, number]> = [
    // x, z, the heap's reach along the wall (m), lumps, 0 along z / 1 along x
    [KEYROOM_BOUNDS.max[0] - 0.13, -67.95, 0.6, 5, 0], // the right wall's foot
    [KEYROOM_BOUNDS.max[0] - 0.16, KEYROOM_INNER_BACK_Z + 0.24, 0.3, 7, 0], // the far right corner
    [-2.2, KEYROOM_INNER_BACK_Z + 0.13, 0.4, 6, 1], // the lining's foot, in the far left corner (left of the torch's slot)
    [KEYROOM_BOUNDS.min[0] + 0.13, -68.45, 0.8, 6, 0], // the left wall's foot, under the sill
    [KEYROOM_BOUNDS.min[0] + 0.13, -67.25, 0.4, 4, 0], // the left wall's foot, nearer the way in
  ];
  heaps.forEach(([hx, hz, reach, count, alongX], hi) => {
    let first: readonly [number, number, number] | null = null;
    for (let i = 0; i < count; i++) {
      const big = i < 3;
      const w = big ? rubbleStream.range(0.18, 0.3) : rubbleStream.range(0.08, 0.15);
      const h = big ? rubbleStream.range(0.13, 0.22) : rubbleStream.range(0.05, 0.1);
      const d = big ? rubbleStream.range(0.16, 0.26) : rubbleStream.range(0.07, 0.13);
      // the large lumps lie against the wall, close together; the small ones have rolled a little way out
      const off = big ? rubbleStream.range(0, 0.07) : rubbleStream.range(0.1, 0.3);
      const along = (rubbleStream.range(0, 1) - 0.5) * reach * (big ? 0.55 : 1);
      let rx = alongX ? hx + along : hx - Math.sign(hx) * off;
      let rz = alongX ? hz + off : hz + along;
      let ry = fl + h * 0.42;
      // the last lump of a heap lies on its first
      if (i === count - 1 && first) {
        rx = first[0] + 0.03;
        rz = first[2] - 0.02;
        ry = first[1] + h * 0.35;
      }
      const g = createHewnBlockGeometry(w, h, d, { seed: 6400 + hi * 31 + i * 7, segments: [1, 1, 1], wanderM: 0.008, chipM: 0.03, chipBandM: 0.05, freq: 7.0 });
      g.rotateZ(rubbleStream.range(-0.3, 0.3));
      g.rotateX(rubbleStream.range(-0.25, 0.25));
      g.rotateY(rubbleStream.range(0, Math.PI));
      g.translate(rx, ry, rz);
      rubbleParts.push({ geometry: g });
      if (i === 0) first = [rx, fl + h * 0.84, rz];
    }
  });
  registerMesh(
    'keyroom_rubble_and_sand',
    mergeGeometryParts(rubbleParts),
    materials.rubbleAndSand,
    { solidName: 'Floor sand drifts and sandstone rubble', kind: 'prop' },
  );

  // ---------------------------------------------------------------------------
  // 12. Cobwebs (upper-right corner, gear recess, lower-right wall)
  // ---------------------------------------------------------------------------
  // S07's webs are a few thin grey threads in the corners, no flat discs (look round 2)
  const webParts: GeometryPart[] = [];
  const thread = (from: readonly [number, number, number], to: readonly [number, number, number], sag: number): void => {
    for (const m of threadMatrices(from, to, sag)) {
      webParts.push({ geometry: new THREE.CylinderGeometry(KEYROOM_FORMS.threadRadiusM, KEYROOM_FORMS.threadRadiusM, 1, 4, 1, true), matrix: m });
    }
  };
  // far right corner, under the fixed ceiling and down the corner
  thread([1.34, -0.6, -68.7], [0.75, -0.62, -69.34], 0.05);
  thread([1.34, -0.95, -68.85], [0.95, -0.7, -69.34], 0.04);
  thread([1.34, -1.35, -69.0], [1.1, -0.75, -69.34], 0.03);
  thread([1.34, -0.8, -68.78], [0.85, -1.2, -69.34], 0.06);
  // near right corner, low on the wall
  thread([1.34, -2.75, -66.5], [0.9, -3.05, -66.06], 0.04);
  thread([1.34, -3.1, -66.62], [1.05, -2.8, -66.06], 0.03);
  // gear recess: upper corners and across the opening's top
  thread([-2.62, -1.34, -69.48], [-3.05, -1.62, -69.3], 0.03);
  thread([-2.62, -1.34, -68.52], [-3.05, -1.7, -68.7], 0.03);
  thread([-2.64, -1.36, -69.44], [-2.66, -1.75, -69.49], 0.02);
  thread([-2.64, -1.36, -68.56], [-2.68, -1.9, -68.51], 0.02);
  thread([-2.7, -1.34, -69.2], [-2.9, -1.34, -68.75], 0.07);
  // look round 3: webs in the corners as S07 shows them (threads spanning a corner, a few across them)
  let webCount = 0;
  const webJig = (): number => {
    webCount++;
    const v = Math.sin(webCount * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const fan = (c: [number, number, number], a: [number, number, number], b: [number, number, number], n: number, r0: number, r1: number): void => {
    for (let i = 0; i < n; i++) {
      const r = r0 + ((r1 - r0) * i) / Math.max(1, n - 1);
      // look round 5 (S07: ragged webs): each thread ends where it will, none evenly spaced, some slack
      const ra = r * (0.72 + 0.6 * webJig());
      const rb = r * (0.72 + 0.6 * webJig());
      const pa: [number, number, number] = [c[0] + a[0] * ra, c[1] + a[1] * ra, c[2] + a[2] * ra];
      const pb: [number, number, number] = [c[0] + b[0] * rb, c[1] + b[1] * rb, c[2] + b[2] * rb];
      const sag = 0.02 + 0.1 * webJig() * webJig();
      thread(pa, pb, sag);
      // look round 6 (S07: torn webs): a tatter hangs from more than half of the threads, of unequal length, thinning downward
      if (webJig() < KEYROOM_FORMS.webTatterShare) {
        const t = 0.25 + 0.5 * webJig();
        const h: [number, number, number] = [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t - sag * 4 * t * (1 - t), pa[2] + (pb[2] - pa[2]) * t];
        const len = KEYROOM_FORMS.webTatterM[0] + (KEYROOM_FORMS.webTatterM[1] - KEYROOM_FORMS.webTatterM[0]) * webJig();
        const end: [number, number, number] = [h[0] + 0.05 * (webJig() - 0.5), h[1] - len, h[2] + 0.05 * (webJig() - 0.5)];
        for (const m of threadMatrices(h, end, -0.012, 2)) {
          webParts.push({ geometry: new THREE.CylinderGeometry(KEYROOM_FORMS.threadRadiusM, KEYROOM_FORMS.threadRadiusM * 0.5, 1, 4, 1, true), matrix: m });
        }
      }
    }
    const m: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    thread([c[0] + m[0] * r0 * 0.3, c[1] + m[1] * r0 * 0.3, c[2] + m[2] * r0 * 0.3], [c[0] + m[0] * r1, c[1] + m[1] * r1, c[2] + m[2] * r1], 0.02);
  };
  // right wall and floor, by the way in and under the right torch
  fan([1.34, -3.46, -66.9], [0, 1, 0.15], [-1, 0, 0.2], 5, 0.16, 0.62);
  // far right corner at the floor
  fan([1.34, -3.44, -69.34], [0, 1, 0], [-0.7, 0.05, 0.7], 5, 0.14, 0.58);
  // far left corner under the slab
  fan([-2.54, -1.3, -69.34], [0.9, -0.15, 0], [0, -0.2, 0.9], 4, 0.14, 0.5);
  // the gears: from the large gear's rim to the recess's side and sill, and across to the shelf
  fan([-2.84, -2.62, -68.52], [0, 1, -0.25], [0.25, 0, -1], 5, 0.12, 0.5);
  fan([-2.62, -2.66, -69.46], [0, 1, 0.2], [-0.1, 0.05, 1], 4, 0.12, 0.42);
  // look round 5 (S07): the right wall's top corner by the way in, and the far left corner at the floor
  fan([1.34, -0.56, -66.7], [0, -1, -0.25], [-1, 0, -0.35], 5, 0.16, 0.7);
  fan([-2.54, -3.44, -69.34], [0, 1, 0], [0.75, 0.05, 0.6], 4, 0.14, 0.5);
  registerMesh(
    'keyroom_cobwebs',
    mergeGeometryParts(webParts),
    materials.webThread,
    { solidName: 'Cobwebs', kind: 'effect' },
  );

  // Look round 7 (S07: webs as soft grey sheets in the corners): a sheet hung across a corner from the corner out,
  // sagging between the two faces it hangs from; its threads and its torn rim are drawn by the material.
  const sheetPos: number[] = [];
  const sheetUv: number[] = [];
  const webSheet = (c: readonly [number, number, number], a: readonly [number, number, number], b: readonly [number, number, number], r: number, sagM: number): void => {
    const n = 7;
    const la = Math.hypot(a[0], a[1], a[2]);
    const lb = Math.hypot(b[0], b[1], b[2]);
    const rim: Array<[number, number, number, number, number]> = [];
    for (let i = 0; i <= n; i++) {
      const t = ((i / n) * Math.PI) / 2;
      const rr = r * (0.82 + 0.36 * webJig());
      const ca = (Math.cos(t) * rr) / la;
      const cb = (Math.sin(t) * rr) / lb;
      const hang = sagM * Math.sin(2 * t);
      rim.push([c[0] + a[0] * ca + b[0] * cb, c[1] + a[1] * ca + b[1] * cb - hang, c[2] + a[2] * ca + b[2] * cb, 0.5 + 0.49 * Math.cos(t), 0.5 + 0.49 * Math.sin(t)]);
    }
    for (let i = 0; i < n; i++) {
      const p = rim[i];
      const q = rim[i + 1];
      sheetPos.push(c[0], c[1], c[2], p[0], p[1], p[2], q[0], q[1], q[2]);
      sheetUv.push(0.5, 0.5, p[3], p[4], q[3], q[4]);
    }
  };
  // the far right corner under the ceiling, hung between the right wall and the far wall
  webSheet([1.37, -0.56, -69.37], [0, -0.35, 1], [-1, -0.35, 0], 0.85, 0.1);
  // the right wall's top corner by the way in
  webSheet([1.37, -0.56, -66.03], [0, -0.4, -1], [-1, -0.4, 0], 0.7, 0.08);
  // the far right corner at the floor
  webSheet([1.37, -3.47, -69.37], [0, 1, 0.12], [-0.75, 0.1, 0.66], 0.62, 0.05);
  // the right wall at the floor by the way in
  webSheet([1.37, -3.47, -66.9], [0, 1, 0.2], [-1, 0.06, 0.25], 0.6, 0.05);
  // the recess: its upper near corner, and from the large gear's rim down to the sill
  webSheet([-2.63, -1.32, -68.52], [0, -1, 0], [-0.15, 0, -1], 0.32, 0.0);
  webSheet([-2.72, -2.68, -68.53], [0, 1, -0.2], [-0.1, 0.04, -1], 0.3, 0.03);
  // the far left corner under the slab's opening
  webSheet([-2.57, -1.25, -69.37], [1, -0.3, 0], [0, -0.3, 1], 0.55, 0.06);
  {
    const sheetGeo = new THREE.BufferGeometry();
    sheetGeo.setAttribute('position', new THREE.Float32BufferAttribute(sheetPos, 3));
    sheetGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sheetUv, 2));
    sheetGeo.computeVertexNormals();
    registerMesh('keyroom_web_sheets', sheetGeo, materials.cobweb, { solidName: 'Cobweb sheets', kind: 'effect' });
  }

  // ---------------------------------------------------------------------------
  // 13. Falling Dust Sheets (left/right slab edges) & Far-Door Dust Haze
  // ---------------------------------------------------------------------------
  // Pale shafts where the right wall torch's light crosses the hanging dust (S07): thin soft ribbons that start
  // a little off the fire and widen away from it, each as two crossed sheets; drawn only while the torch burns.
  {
    const rightTorch = KEYROOM_TORCHES.find((tq) => tq.wallNormal[0] < 0) ?? KEYROOM_TORCHES[0];
    const fire = new THREE.Vector3(rightTorch.flamePos[0], rightTorch.flamePos[1], rightTorch.flamePos[2]);
    const pos: number[] = [];
    const col: number[] = [];
    // look round 3: one soft dusty shaft (S07), not five hard ribbons: sheets turned about the shaft's own
    // line, each faint and fading to nothing at its edges, so the shaft has no edge the eye can find
    const alongProfile = [0, 0.55, 0.9, 1, 0.7, 0.3, 0];
    const acrossProfile = [0, 0.18, 0.62, 1, 0.62, 0.18, 0];
    const view = new THREE.Vector3(-0.26, -0.06, -0.96);
    for (const [tx, ty, tz, w] of KEYROOM_LOOK.shaftTargets) {
      const end = new THREE.Vector3(tx, ty, tz);
      const dir = end.clone().sub(fire).normalize();
      const start = fire.clone().addScaledVector(dir, 0.3);
      const w1 = new THREE.Vector3().crossVectors(dir, view).normalize();
      const w2 = new THREE.Vector3().crossVectors(dir, w1).normalize();
      const turns = KEYROOM_LOOK.shaftSheets;
      for (let ti = 0; ti < turns; ti++) {
        const ang = (ti / turns) * Math.PI;
        const wAxis = w1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(w2, Math.sin(ang));
        const grid: THREE.Vector3[][] = [];
        for (let a = 0; a < alongProfile.length; a++) {
          const tt = a / (alongProfile.length - 1);
          const centre = start.clone().lerp(end, tt);
          const half = (KEYROOM_LOOK.shaftStartM + (w - KEYROOM_LOOK.shaftStartM) * tt) / 2;
          grid.push(acrossProfile.map((_, b) => centre.clone().addScaledVector(wAxis, half * ((b / (acrossProfile.length - 1)) * 2 - 1))));
        }
        for (let a = 0; a + 1 < alongProfile.length; a++) {
          for (let b = 0; b + 1 < acrossProfile.length; b++) {
            for (const [qa, qb] of [[a, b], [a + 1, b], [a, b + 1], [a + 1, b], [a + 1, b + 1], [a, b + 1]]) {
              const v = grid[qa][qb];
              const c = KEYROOM_LOOK.shaftGain * alongProfile[qa] * acrossProfile[qb];
              pos.push(v.x, v.y, v.z);
              col.push(c, c, c);
            }
          }
        }
      }
    }
    // look round 9 (S07: haze over the floor): level sheets of the same lit dust low over the flags, uneven, fading
    // to nothing at the walls (in this mesh: out with the fires)
    {
      const n = 6;
      const [x0, x1, z0, z1] = [KEYROOM_BOUNDS.min[0] + 0.05, KEYROOM_BOUNDS.max[0] - 0.05, KEYROOM_INNER_BACK_Z + 0.05, KEYROOM_BOUNDS.max[2] - 0.05];
      KEYROOM_LOOK.floorHazeM.forEach((hy, hi) => {
        const at = (i: number, j: number): { v: [number, number, number]; c: number } => {
          const edge = Math.min(1, Math.min(i, n - i) / 1.5) * Math.min(1, Math.min(j, n - j) / 1.5);
          const puff = 0.35 + 0.65 * (0.5 + 0.5 * keyroomNoise3(i * 0.9 + hi * 3.3, hi * 1.7, j * 0.9, 5521));
          return {
            v: [x0 + ((x1 - x0) * i) / n, KEYROOM_BOUNDS.floorLevel + hy + 0.03 * keyroomNoise3(i * 1.3, hi * 2.1, j * 1.3, 5533), z0 + ((z1 - z0) * j) / n],
            c: KEYROOM_LOOK.floorHazeGain * edge * puff,
          };
        };
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            for (const [qi, qj] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) {
              const p = at(qi, qj);
              pos.push(p.v[0], p.v[1], p.v[2]);
              col.push(p.c, p.c, p.c);
            }
          }
        }
      });
    }
    // look round 5 (S07): sand trickling from both ends of the slab, in the fires' light: thin streams from the
    // slab's underside to the floor, wider and fuller toward the floor, broken along their fall. They lie in this
    // mesh (light added only where sand hangs, out with the fires): the model's loader takes the dust sheets out.
    {
      const top = KEYROOM_SPIKED_CEILING.s07UndersideY;
      const steps = 8;
      // look round 15 (the lead: no falling sand; S07: a soft veil at each end of the slab): three strands a stream, side by side along the slab's end
      const strands = KEYROOM_LOOK.sandStreams.flatMap(([sx, sz, sw]) => [
        [sx, sz, sw],
        [sx + 0.03, sz - 0.2, sw * 0.7],
        [sx - 0.02, sz + 0.17, sw * 0.8],
      ]);
      for (let si = 0; si < strands.length; si++) {
        const [sx, sz, sw] = strands[si];
        for (const [ax, az] of [
          [1, 0],
          [0, 1],
        ] as const) {
          const row = (a: number): { y: number; half: number; c: number } => {
            const tt = a / steps;
            const broken = 0.2 + 0.8 * keyroomNoise3(si * 3.7 + 1.1, tt * 9.0, ax * 2.3, 4421);
            return {
              y: top + (KEYROOM_BOUNDS.floorLevel - top) * tt,
              half: (sw * (0.7 + 2.0 * tt * tt)) / 2,
              // look round 13: the stream thins out to dust before it reaches the floor (no ruled line from slab to floor)
              // look round 15: fullest under the slab's edge, thinner as it falls (0.75 + 0.6 tt before)
              c: KEYROOM_LOOK.sandStreamGain * Math.min(1, tt * 8) * broken * (1.2 - 0.8 * tt) * Math.max(0, 1 - Math.max(0, tt - 0.45) / 0.55),
            };
          };
          for (let a = 0; a < steps; a++) {
            const r0 = row(a);
            const r1 = row(a + 1);
            // across a stream: nothing at the edges, full in the middle
            for (const sgn of [-1, 1]) {
              const quad: Array<[number, number, number, number]> = [
                [sx, r0.y, sz, r0.c],
                [sx + sgn * ax * r0.half, r0.y, sz + sgn * az * r0.half, 0],
                [sx, r1.y, sz, r1.c],
                [sx + sgn * ax * r0.half, r0.y, sz + sgn * az * r0.half, 0],
                [sx + sgn * ax * r1.half, r1.y, sz + sgn * az * r1.half, 0],
                [sx, r1.y, sz, r1.c],
              ];
              for (const [qx, qy, qz, qc] of quad) {
                pos.push(qx, qy, qz);
                col.push(qc, qc, qc);
              }
            }
          }
        }
      }
    }
    const shaftGeo = new THREE.BufferGeometry();
    shaftGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    shaftGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    shaftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    shaftGeo.computeVertexNormals();
    registerMesh('keyroom_light_shafts', shaftGeo, materials.lightShaft, {
      solidName: 'Torchlight through hanging dust',
      kind: 'effect',
    });
  }

  // look round 5: the four wide sheets at the slab's ends are gone (seen from the way in they lay as one pale veil
  // over both side walls and took the fire's colour out of the stone); the sand falls in thin streams instead
  const dustSheetParts: GeometryPart[] = [
    // Soft dust haze hanging in front of far exit doorway
    {
      // look round 17 (the lining, a trial): it hangs low in the tall recess now, so the recess stays dark above it (1.5 x 2.1 at [0, -2.45, -69.62] before)
      geometry: new THREE.PlaneGeometry(1.3, 1.3),
      matrix: makeTransform(0.0, -2.85, -69.6),
    },
  ];
  // look round 5 (S07): sand trickling from both ends of the slab: thin streams from the slab's underside to the
  // floor, each two crossed strips with a finer one inside, so a stream reads from the way in and from the side
  for (const [sx, sz, sw] of KEYROOM_LOOK.sandStreams) {
    const top = KEYROOM_SPIKED_CEILING.s07UndersideY;
    const h = top - KEYROOM_BOUNDS.floorLevel;
    for (const [w, turn] of [
      [sw, 0],
      [sw, Math.PI / 2],
      [sw * 0.45, Math.PI / 4],
      [sw * 0.45, -Math.PI / 4],
    ] as const) {
      dustSheetParts.push({ geometry: new THREE.PlaneGeometry(w, h), matrix: makeTransform(sx, top - h / 2, sz, 0, turn, 0) });
    }
  }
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
      ? side + moteStream.range(-0.02, 0.02)
      : moteStream.range(KEYROOM_BOUNDS.min[0] + 0.25, KEYROOM_BOUNDS.max[0] - 0.25);
    const baseY = moteStream.range(KEYROOM_BOUNDS.floorLevel + 0.15, KEYROOM_BOUNDS.restCeilingLevel - 0.1);
    const baseZ = isFallingSheet
      ? // look round 4: thin streams from the slab's two ends (two on each side), not a curtain along them
        KEYROOM_SPIKED_CEILING.centerZ + (i % 4 < 2 ? 0.86 : -0.22) + moteStream.range(-0.02, 0.02)
      : moteStream.range(KEYROOM_INNER_BACK_Z + 0.25, KEYROOM_BOUNDS.max[2] - 0.25);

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
    const hx = hazeStream.range(-0.6, 0.9); // look round 17 (the lining, a trial): in and before the tall recess (-0.45 to 1.2 before)
    // look round 7 (S07: low haze in the doorway): from the floor to knee height, thinning upward
    const hy = KEYROOM_BOUNDS.floorLevel + 0.2 + low * low * 1.1;
    const hz = hazeStream.range(-69.9, -69.0);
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
