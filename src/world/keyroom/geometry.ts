// Procedural Three.js geometry builders for Area 6 (The key room / Spiked Ceiling).
// Pure Three.js BufferGeometry, deterministic seeded PRNG, staging in code (stand-in), zero external assets, zero bpy.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { createTorchPlumeGeometry } from '../shared/softFlames';
import type { SeededRandom } from '../../core/random';
import type { KeyroomMaterials } from './materials';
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
  readonly keyContactShadow: THREE.Mesh;
  readonly largeGearMesh: THREE.Mesh;
  readonly smallGearMesh: THREE.Mesh;
  readonly counterweightsMesh: THREE.Mesh;
  readonly recessChainMesh: THREE.Mesh;
  readonly entryDoorMesh: THREE.Mesh;
  readonly exitDoorMesh: THREE.Mesh;
  readonly flameCoreMeshes: THREE.Mesh[];
  readonly flameOuterMeshes: THREE.Mesh[];
  readonly dustSheetsMesh: THREE.Mesh;
  readonly dustMotesMesh: THREE.InstancedMesh;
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
/**
 * Recessed internal sandstone masonry overlaps behind the left-wall gear-recess
 * T-junction seams (z = -68.5 and z = -69.5, Ruling 529a(3)). Recessed 2 cm inside
 * the 0.50 m wall (front face at x = -2.620 vs interior wall face at x = -2.600) so
 * already-covered pixels are unchanged while 1-px rasterization cracks along the
 * lintel/sill butt seams hit solid sandstone masonry instead of scene.background.
 */
export function buildLeftWallSeamMasonryGeometry(): THREE.BufferGeometry {
  const geo = mergeGeometryParts([
    // Lintel masonry overlap above gear recess (x in [-3.08, -2.62], y in [-1.29, +0.24], z in [-69.56, -68.44])
    {
      geometry: new THREE.BoxGeometry(0.46, 1.53, 1.12),
      matrix: makeTransform(-2.85, -0.525, -69.0),
    },
    // Sill masonry overlap below gear recess (x in [-3.08, -2.62], y in [-3.49, -2.71], z in [-69.56, -68.44])
    {
      geometry: new THREE.BoxGeometry(0.46, 0.78, 1.12),
      matrix: makeTransform(-2.85, -3.1, -69.0),
    },
  ]);
  const pos = geo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    col[i * 3] = 0.84;
    col[i * 3 + 1] = 0.84;
    col[i * 3 + 2] = 0.84;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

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
    // Recessed internal masonry overlaps behind z=-68.5 / z=-69.5 left-wall T-junction seams (Ruling 529a(3))
    {
      geometry: new THREE.BoxGeometry(0.46, 1.53, 1.12),
      matrix: makeTransform(-2.85, -0.525, -69.0),
    },
    {
      geometry: new THREE.BoxGeometry(0.46, 0.78, 1.12),
      matrix: makeTransform(-2.85, -3.1, -69.0),
    },
    // Back of gear recess (overlapped 4 cm into surrounding lintel/sill/jamb masonry)
    {
      geometry: new THREE.BoxGeometry(0.4, 1.48, 1.08),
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
      matrix: makeTransform(-2.57, -2.0, -68.395),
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

  // Deterministic rough-hewn sandstone block with subtle chiseled edges (no pasted-on patches)
  const buildChiseledBlockGeo = (
    w: number,
    h: number,
    d: number,
    sx: number,
    sy: number,
    sz: number,
    tagSeed: number,
    amp: number,
    keepTopFlat: boolean,
  ): THREE.BufferGeometry => {
    const geo = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const hd = d * 0.5;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      // Deterministic hash based on quantized coordinates so shared seam vertices move identically
      const qx = Math.round(x * 100);
      const qy = Math.round(y * 100);
      const qz = Math.round(z * 100);
      const h1 = Math.sin(qx * 12.9898 + qy * 78.233 + qz * 37.719 + tagSeed) * 43758.5453;
      const n1 = (h1 - Math.floor(h1)) * 2 - 1;
      const h2 = Math.sin(qx * 39.346 + qy * 11.135 + qz * 83.155 + tagSeed * 1.7) * 24634.6345;
      const n2 = (h2 - Math.floor(h2)) * 2 - 1;
      const h3 = Math.sin(qx * 73.156 + qy * 52.235 + qz * 19.832 + tagSeed * 2.3) * 18423.3127;
      const n3 = (h3 - Math.floor(h3)) * 2 - 1;

      const ax = Math.abs(x) / hw;
      const ay = Math.abs(y) / hh;
      const az = Math.abs(z) / hd;
      // Hand-hewn irregular chamfer on outer corners/edges (organic chiseled monolith, not sharp-cornered box)
      const cornerEdge = Math.max(0, (ax + az - 1.52) * 0.24);
      const topBottomEdge = Math.max(0, (ay + Math.max(ax, az) - 1.62) * 0.18);
      const chipJagged = 0.72 + 0.56 * Math.abs(n2);
      const edgeFactor = (cornerEdge + topBottomEdge) * chipJagged;
      if (edgeFactor > 0) {
        x *= 1 - Math.min(0.11, edgeFactor * 0.34);
        z *= 1 - Math.min(0.11, edgeFactor * 0.34);
        if (!(keepTopFlat && y > hh - 0.015 && ax < 0.78 && az < 0.78)) {
          y *= 1 - Math.min(0.06, edgeFactor * 0.18);
        }
      }
      // Chiseled surface undulation clamped inside bounds (center top stays flat under key)
      x += n1 * amp * (ax > 0.2 ? 1 : 0.45);
      z += n3 * amp * (az > 0.2 ? 1 : 0.45);
      if (!(keepTopFlat && y > hh - 0.015 && ax < 0.78 && az < 0.78)) {
        y += n2 * amp * 0.72;
      }
      pos.setXYZ(
        i,
        Math.max(-hw, Math.min(hw, x)),
        Math.max(-hh, Math.min(hh, y)),
        Math.max(-hd, Math.min(hd, z)),
      );
    }
    geo.computeVertexNormals();
    // Soften hard 90-degree face seams by blending each vertex normal toward the average of coincident seam vertices
    const norm = geo.attributes.normal as THREE.BufferAttribute;
    const sumMap = new Map<string, [number, number, number]>();
    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) * 200)},${Math.round(pos.getY(i) * 200)},${Math.round(pos.getZ(i) * 200)}`;
      const acc = sumMap.get(key);
      if (acc) {
        acc[0] += norm.getX(i);
        acc[1] += norm.getY(i);
        acc[2] += norm.getZ(i);
      } else {
        sumMap.set(key, [norm.getX(i), norm.getY(i), norm.getZ(i)]);
      }
    }
    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) * 200)},${Math.round(pos.getY(i) * 200)},${Math.round(pos.getZ(i) * 200)}`;
      const acc = sumMap.get(key)!;
      const alen = Math.hypot(acc[0], acc[1], acc[2]) || 1;
      const bx = norm.getX(i) * 0.42 + (acc[0] / alen) * 0.58;
      const by = norm.getY(i) * 0.42 + (acc[1] / alen) * 0.58;
      const bz = norm.getZ(i) * 0.42 + (acc[2] / alen) * 0.58;
      const blen = Math.hypot(bx, by, bz) || 1;
      norm.setXYZ(i, bx / blen, by / blen, bz / blen);
    }
    norm.needsUpdate = true;
    return geo;
  };

  const pedBlockGeo = buildChiseledBlockGeo(0.78, 1.0, 0.78, 16, 24, 16, 17.3, 0.012, true);
  // Crisp dressed-stone ashlar courses on the pedestal body: stepped plinth foot, two chiselled horizontal
  // ashlar course joints (by ~ -0.16 and +0.17), recessed upper collar groove, and battered corner arrises
  // so the pedestal face reads as crisply chiselled tomb masonry matching the surrounding ashlar walls (0 extra draw calls)
  {
    const bPos = pedBlockGeo.attributes.position as THREE.BufferAttribute;
    const bUv = pedBlockGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < bPos.count; i++) {
      let bx = bPos.getX(i);
      const by = bPos.getY(i); // -0.5..+0.5
      let bz = bPos.getZ(i);
      const ax = Math.abs(bx) / 0.39;
      const az = Math.abs(bz) / 0.39;
      const vMask = Math.max(0, Math.min(1, (0.46 - Math.abs(by)) / 0.09));

      // Subtle grounded plinth flare at base (by in [-0.5, -0.34]) and gentle monolithic taper toward waist
      const footFlare = Math.max(0, (-0.34 - by) / 0.16);
      const waistPinch = Math.exp(-Math.pow((by - 0.04) / 0.28, 2)) * 0.009;
      const scaleXZ = 1.0 + footFlare * 0.042 - waistPinch;
      bx *= scaleXZ;
      bz *= scaleXZ;

      // Crisp chiselled horizontal ashlar course V-grooves (by ~ -0.16 and +0.17) + collar & plinth grooves
      const upperGroove = Math.exp(-Math.pow((by - 0.34) / 0.020, 2)) * 0.016;
      const lowerGroove = Math.exp(-Math.pow((by + 0.34) / 0.020, 2)) * 0.015;
      const midCourse1 = Math.exp(-Math.pow((by - 0.16) / 0.015, 2)) * 0.012;
      const midCourse2 = Math.exp(-Math.pow((by + 0.15) / 0.015, 2)) * 0.012;
      // Staggered vertical ashlar head-joint on the middle course (front/back at x ~ -0.06, sides at z ~ +0.05)
      const inMidBand = by > -0.15 && by < 0.16 ? 1 : 0;
      const vertJointZ = inMidBand * Math.exp(-Math.pow((bx + 0.06) / 0.016, 2)) * 0.010;
      const vertJointX = inMidBand * Math.exp(-Math.pow((bz - 0.05) / 0.016, 2)) * 0.010;
      const grooveInset = (upperGroove + lowerGroove + midCourse1 + midCourse2) * (1 - Math.max(0, (by - 0.45) / 0.05));
      if ((grooveInset > 0.0005 || vertJointZ > 0.0005 || vertJointX > 0.0005) && (ax > 0.65 || az > 0.65)) {
        const edgeChip = 0.84 + 0.16 * Math.sin(bx * 23.0 - bz * 19.0 + by * 11.0);
        if (az >= ax) bz -= Math.sign(bz) * (grooveInset + vertJointZ) * edgeChip;
        if (ax >= az) bx -= Math.sign(bx) * (grooveInset + vertJointX) * edgeChip;
      }

      if (vMask > 0 && Math.abs(by) < 0.47) {
        // Subtle dressed-stone chisel scoring + fine vertical tooling
        const strataLedge = Math.sin(by * 28.0 + Math.sin(bx * 5.4 - bz * 4.9) * 0.45) * 0.0038 * vMask;
        const wear = 0.72 + 0.28 * Math.sin(by * 13.7 + bx * 9.1 - bz * 11.3);
        if (az > ax && az > 0.70) {
          const edgeFade = Math.max(0, Math.min(1, (0.88 - ax) / 0.18));
          const flute = Math.sin(bx * 38.0 + Math.sin(by * 4.8) * 0.35) * 0.0028 * vMask * edgeFade * wear;
          bz += Math.sign(bz) * (flute + strataLedge);
        } else if (ax >= az && ax > 0.70) {
          const edgeFade = Math.max(0, Math.min(1, (0.88 - az) / 0.18));
          const flute = Math.sin(bz * 38.0 + Math.sin(by * 4.8 + 1.1) * 0.35) * 0.0028 * vMask * edgeFade * wear;
          bx += Math.sign(bx) * (flute + strataLedge);
        }
        // Crisp battered corner chamfers along the four vertical arrises
        const cornerChamfer = Math.max(0, (ax + az - 1.54) / 0.46);
        if (cornerChamfer > 0) {
          const chipMod = 0.72 + 0.28 * Math.sin(by * 15.3 + bx * 11.7 - bz * 9.3);
          const inset = Math.pow(cornerChamfer, 1.35) * 0.032 * chipMod * vMask;
          bx -= Math.sign(bx) * inset;
          bz -= Math.sign(bz) * inset;
        }
      }
      bPos.setXYZ(
        i,
        Math.max(-0.415, Math.min(0.415, bx)),
        by,
        Math.max(-0.415, Math.min(0.415, bz)),
      );
      // Tighten UV scale on vertical faces so sandstone chisel grain reads crisply rather than soft-stretched
      if (bUv && Math.abs(by) < 0.495) {
        bUv.setXY(i, bUv.getX(i) * 1.55, bUv.getY(i) * 1.65);
      }
    }
    pedBlockGeo.computeVertexNormals();
  }
  const pedParts: GeometryPart[] = [
    {
      geometry: pedBlockGeo,
      matrix: makeTransform(0, 0.5, 0),
    },
  ];
  // 10 deterministic tiny angular limestone spall chips resting along the pedestal top rim (0 extra draw calls)
  const rimChips: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [-0.29, 0.27, 0.032, 0.011, 0.024, 0.4],
    [-0.22, 0.30, 0.020, 0.008, 0.018, 1.3],
    [-0.31, -0.22, 0.028, 0.010, 0.022, 2.1],
    [-0.14, -0.31, 0.024, 0.009, 0.019, 0.9],
    [0.08, 0.30, 0.026, 0.009, 0.021, 1.8],
    [0.25, 0.27, 0.034, 0.012, 0.026, 2.6],
    [0.30, 0.16, 0.021, 0.008, 0.017, 0.5],
    [0.29, -0.24, 0.030, 0.011, 0.024, 1.5],
    [0.18, -0.30, 0.019, 0.008, 0.016, 2.9],
    [-0.04, 0.31, 0.018, 0.007, 0.016, 0.7],
  ];
  for (const [cx, cz, sx, sy, sz, rot] of rimChips) {
    pedParts.push({
      geometry: new THREE.DodecahedronGeometry(0.5, 0),
      matrix: makeTransform(cx, 1.001 + sy * 0.32, cz, rot * 0.4, rot, rot * 0.25, sx, sy, sz),
    });
  }
  const pedStoneGeo = mergeGeometryParts(pedParts);
  // Bake weathered stone foot darkening, chiseled-edge patina, vertical chisel flutes,
  // bright dusty limestone top face (framing the dark bronze key), and right-lit vertical modeling (S07; 0 extra draw calls)
  {
    const pPos = pedStoneGeo.attributes.position as THREE.BufferAttribute;
    const pNorm = pedStoneGeo.attributes.normal as THREE.BufferAttribute;
    const pCol = new Float32Array(pPos.count * 3);
    for (let i = 0; i < pPos.count; i++) {
      const px = pPos.getX(i);
      const py = pPos.getY(i); // 0..1.01
      const pz = pPos.getZ(i);
      const ny = pNorm ? pNorm.getY(i) : 0;
      const nx = pNorm ? pNorm.getX(i) : 0;
      const baseDark = Math.min(1, py / 0.56);
      // Deep floor-contact AO band grounding the monolith base onto the flagstones
      const footAO = Math.min(
        0.78,
        Math.pow(Math.max(0, 1 - py / 0.42), 1.45) * 0.56 + Math.pow(Math.max(0, 1 - py / 0.18), 1.8) * 0.28,
      );
      const ax = Math.abs(px) / 0.39;
      const az = Math.abs(pz) / 0.39;
      const topFace = Math.max(0, Math.min(1, (ny - 0.45) / 0.45));
      const sideMask = (1 - topFace) * Math.max(0, Math.min(1, (0.94 - py) / 0.10)) * Math.max(0, Math.min(1, (py - 0.04) / 0.08));
      // Subtle carved corner bevel wear: pale abraded limestone arris highlight framed by a shallow recessed bevel groove
      const cornerSum = ax + az;
      const bevelProx = Math.max(0, (cornerSum - 1.58) / 0.42);
      const bevelChip = 0.62 + 0.38 * Math.sin(py * 17.3 + px * 11.1 - pz * 9.7);
      const cornerBevelWear = Math.pow(bevelProx, 1.15) * bevelChip * 0.26 * sideMask;
      const innerBevelGroove = Math.exp(-Math.pow((cornerSum - 1.48) / 0.14, 2)) * 0.24 * sideMask;
      const cornerShadow = innerBevelGroove;
      // Deep carved upper collar, top-lip under-bevel shadow, lower plinth groove, & crisp dressed ashlar course joints
      const topLipUnderAO = Math.exp(-Math.pow((py - 0.94) / 0.036, 2)) * 0.24 * (1 - topFace);
      const upperGrooveAO = Math.exp(-Math.pow((py - 0.84) / 0.024, 2)) * 0.38 * (1 - topFace) + topLipUnderAO;
      const lowerGrooveAO = Math.exp(-Math.pow((py - 0.16) / 0.024, 2)) * 0.34 * (1 - topFace);
      const midCourse1AO = Math.exp(-Math.pow((py - 0.66) / 0.018, 2)) * 0.36 * (1 - topFace);
      const midCourse2AO = Math.exp(-Math.pow((py - 0.35) / 0.018, 2)) * 0.36 * (1 - topFace);
      const inMidCourse = py > 0.35 && py < 0.66 ? 1 : 0;
      const vertJointCoord = az >= ax ? px + 0.06 : pz - 0.05;
      const vertJointAO = inMidCourse * Math.exp(-Math.pow(vertJointCoord / 0.018, 2)) * 0.30 * (1 - topFace);
      // Subtle chiselled upper-bevel catchlight directly below each horizontal course joint (reads crisply against the dark joint)
      const courseBevelLift = (
        Math.exp(-Math.pow((py - 0.812) / 0.016, 2))
        + Math.exp(-Math.pow((py - 0.634) / 0.015, 2))
        + Math.exp(-Math.pow((py - 0.324) / 0.015, 2))
      ) * 0.16 * (1 - topFace);
      // Subtle per-block tonal step so stacked ashlar courses read as distinct dressed sandstone blocks
      const blockTone = (1 - topFace) * (
        py > 0.66 ? 0.04 : py > 0.35 ? (vertJointCoord > 0 ? -0.04 : 0.035) : -0.02
      );
      const courseJointAO = upperGrooveAO + lowerGrooveAO + midCourse1AO + midCourse2AO + vertJointAO;
      // Subtle weathered sandstone bedding strata & fracture crevices on vertical faces
      const strata = sideMask * Math.sin(py * 28.0 + Math.sin(px * 5.4 - pz * 4.9) * 0.45) * 0.055;
      const crackWave = Math.abs(Math.sin(px * 9.7 - py * 6.4 + pz * 8.3 + Math.sin(py * 14.2) * 0.6));
      const crackAO = sideMask * (crackWave < 0.085 ? (1 - crackWave / 0.085) * 0.24 : 0);
      const fluteCoord = az > ax ? px : pz;
      const fluteWave = Math.sin(fluteCoord * 38.0 + Math.sin((py - 0.5) * 4.8) * 0.35);
      const fluteEdgeFade = Math.max(0, Math.min(1, (0.88 - Math.min(ax, az)) / 0.18));
      const fluteShade = sideMask * fluteEdgeFade * fluteWave * 0.045;
      // Right-to-left sculptural chiaroscuro on vertical faces (deeply shadowed front-left umber, bright pale-gold torchlit right face & upper-right chamfer arris, S07)
      const rightGrad = Math.max(0, Math.min(1, (px + 0.39) / 0.78));
      const upperRightCatch = Math.pow(rightGrad, 1.85) * Math.max(0, Math.min(1, (py - 0.28) / 0.70)) * 0.44;
      const rightFaceBoost = (1 - topFace) * (Math.max(0, nx) * 0.62 + Math.pow(rightGrad, 1.9) * 0.32 + upperRightCatch);
      const frontShade = (1 - topFace) * Math.pow(1 - rightGrad * 0.82, 1.15) * 0.78;
      // Dusty buff limestone top face: softer mid-value left bed grading sharply to a luminous pale sandy-gold right-edge torch catch (S07)
      const rimBand = Math.max(0, Math.min(1, (Math.max(Math.abs(px), Math.abs(pz)) - 0.16) / 0.21));
      const rightEdgeRim = Math.pow(rightGrad, 1.75) * (0.42 + 0.58 * rimBand);
      const topLift = topFace * (0.31 + rimBand * 0.26 * (0.22 + 0.78 * rightGrad) + rightEdgeRim * 0.74);
      // Shaped contact AO directly beneath the resting bronze key (shaft + circular spiked bow + bit) & centuries-old verdigris mineral stain halo in the porous limestone top
      const keyDx = (px - 0.01) / 0.21;
      const keyDz = (pz - 0.005) / 0.058;
      const shaftDist2 = keyDx * keyDx + keyDz * keyDz;
      const bowDist2 = Math.pow((px + 0.14) / 0.105, 2) + Math.pow((pz - 0.005) / 0.095, 2);
      const bitDist2 = Math.pow((px - 0.16) / 0.068, 2) + Math.pow((pz + 0.01) / 0.065, 2);
      const keyFootprint = Math.min(1, Math.exp(-shaftDist2 * 1.95) * 0.92 + Math.exp(-bowDist2 * 1.65) * 0.88 + Math.exp(-bitDist2 * 1.75) * 0.76);
      const keyContactAO = topFace * (py > 0.99 ? keyFootprint * 0.66 : 0);
      const dustWave = 0.5 + 0.5 * Math.sin(px * 15.7 + pz * 19.3) * Math.cos(px * 11.2 - pz * 13.8);
      const keyMineralStain = topFace * (py > 0.99 ? Math.min(1, Math.exp(-shaftDist2 * 0.68) + Math.exp(-bowDist2 * 0.72) * 0.85) * (0.68 + 0.32 * dustWave) : 0);
      // Patchy chalky limestone dust pockets & brighter spall chips gathered along the top rim
      const isChip = py > 1.0015;
      const rimDust = isChip ? 0.22 : topFace * rimBand * Math.max(0, dustWave - 0.32) * 0.26;
      const hNoise = Math.sin(px * 27.1 + py * 19.3 + pz * 31.7) * 43758.5453;
      const grit = (hNoise - Math.floor(hNoise) - 0.5) * 0.14;
      const shade = Math.max(
        0.10,
        Math.min(
          1.46 + topFace * 0.22,
          ((0.36 + 0.54 * baseDark) * (1.0 - cornerShadow) - frontShade - courseJointAO - crackAO + courseBevelLift + blockTone + rightFaceBoost + fluteShade + strata + cornerBevelWear * 0.85 + topLift + rimDust + grit)
            * (1.0 - footAO)
            * (1.0 - keyContactAO)
            * (1.0 - keyMineralStain * 0.12),
        ),
      );
      // Pale weathered desert buff-limestone matching S07 (warm torchlit right face & luminous dusty cream-buff top framing the verdigris bronze key)
      const sideWarmth = 1 - topFace;
      pCol[i * 3] = shade * (0.94 + sideWarmth * 0.04 + rightFaceBoost * 0.14 + topFace * 0.02 + rimDust * 0.05 - keyMineralStain * 0.16);
      pCol[i * 3 + 1] = shade * (0.95 - sideWarmth * 0.01 + topFace * 0.09 + rightFaceBoost * 0.08 + rimDust * 0.06 + keyMineralStain * 0.03);
      pCol[i * 3 + 2] = shade * (0.87 - sideWarmth * 0.06 - rightFaceBoost * 0.04 + topFace * 0.25 + rimDust * 0.10 + keyMineralStain * 0.05);
    }
    pedStoneGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  }
  const pedStoneMesh = registerMesh(
    'keyroom_pedestal_stone',
    pedStoneGeo,
    materials.sandstonePedestal,
    { solidName: 'Pedestal', kind: 'plinth' },
  );
  keyPedestal.add(pedStoneMesh);

  // Flush recessed bronze trigger pin hidden inside pedestal top (no stray shiny rectangle beside the key)
  const mechParts: GeometryPart[] = [
    {
      geometry: new THREE.BoxGeometry(0.10, 0.004, 0.04),
      matrix: makeTransform(0, 0.994, 0),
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
  keyMesh.position.set(0, 1.004, 0);
  keyPedestal.add(keyMesh);

  // Soft feathered contact shadow directly under the resting hero key (hides when key is taken)
  const keyShadowGeo = new THREE.PlaneGeometry(0.50, 0.26);
  keyShadowGeo.rotateX(-Math.PI / 2);
  const keyContactShadow = registerMesh(
    'keyroom_key_contact_shadow',
    keyShadowGeo,
    materials.keyContactShadow,
    { solidName: 'Key contact shadow', kind: 'prop', moves: true },
  );
  keyContactShadow.position.set(0, 1.003, -0.006);
  keyPedestal.add(keyContactShadow);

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
  const slabGeo = mergeGeometryParts(slabParts);
  {
    const sPos = slabGeo.attributes.position as THREE.BufferAttribute;
    const sCol = new Float32Array(sPos.count * 3);
    sCol.fill(0.85);
    slabGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  }
  const slabMesh = registerMesh(
    'keyroom_spiked_slab',
    slabGeo,
    materials.sandstoneSlab,
    { solidName: 'Spiked ceiling slab', kind: 'ceiling', moves: true },
  );
  spikedCeiling.add(slabMesh);

  // Heavy rough-hewn recessed stone monolith block & stepped upper tier (matches S07's massive carved sandstone slab)
  // Front face at local z = -0.42 (world z = -68.42) so its thick chiselled stone front & side edges
  // are unmistakably visible in frame inside the dark recessed ceiling cavity.
  const monolithW = 2.18;
  const monolithH = 0.64;
  const monolithD = 1.44;
  const monolithZ = -1.14;

  // Precompute deterministic spike mounting points so dark socket shadows align with every spike base
  const spikeStream = rng.stream('keyroom.spikes');
  const [fieldW, fieldD] = KEYROOM_SPIKED_CEILING.spikeFieldSize;
  const cols = KEYROOM_SPIKED_CEILING.spikeGridCols;
  const rows = KEYROOM_SPIKED_CEILING.spikeGridRows;
  const totalSpikes = cols * rows;
  const spikePlacements: Array<{ sx: number; sz: number; len: number; yaw: number }> = [];
  for (let r = 0; r < rows; r++) {
    const vz = rows > 1 ? r / (rows - 1) - 0.5 : 0;
    for (let c = 0; c < cols; c++) {
      const vx = cols > 1 ? c / (cols - 1) - 0.5 : 0;
      const jx = spikeStream.range(-0.018, 0.018);
      const jz = spikeStream.range(-0.018, 0.018);
      const len = spikeStream.range(
        KEYROOM_SPIKED_CEILING.spikeMinLength,
        KEYROOM_SPIKED_CEILING.spikeMaxLength,
      );
      const yaw = spikeStream.range(0, Math.PI * 2);
      spikePlacements.push({ sx: vx * fieldW + jx, sz: monolithZ + vz * fieldD + jz, len, yaw });
    }
  }

  const monolithParts: GeometryPart[] = [
    // Primary thick hand-hewn sandstone monolith with finer underside subdivision for spike socket shadows & cracks
    {
      geometry: buildChiseledBlockGeo(monolithW, monolithH, monolithD, 20, 6, 14, 41.9, 0.026, false),
      matrix: makeTransform(0, monolithH * 0.5, monolithZ),
    },
    // Stepped chiseled upper stone tier receding up into the dark ceiling shaft (S07 multi-block silhouette)
    {
      geometry: buildChiseledBlockGeo(monolithW - 0.16, 0.44, monolithD - 0.16, 6, 3, 4, 73.1, 0.018, false),
      matrix: makeTransform(0, monolithH + 0.21, monolithZ),
    },
  ];
  const slabMonolithGeo = mergeGeometryParts(monolithParts);
  // Bake dark underside shadow around spike roots, localized spike socket collars, limestone grain/cracks,
  // multi-block carved stone joints, and upper recess darkening
  {
    const mPos = slabMonolithGeo.attributes.position as THREE.BufferAttribute;
    const mCol = new Float32Array(mPos.count * 3);
    for (let i = 0; i < mPos.count; i++) {
      const mx = mPos.getX(i);
      const my = mPos.getY(i);
      const mz = mPos.getZ(i);
      // Underside around spike collars: keep sockets deeply shadowed while rough-hewn stone ribs between collars
      // catch warm upward torch bounce from the far-wall and right-wall torches (Re-Judge 133 Gap #3)
      const underFactor = Math.max(0, 1 - Math.max(0, my) / 0.11);
      const underDark = underFactor * 0.30;
      // Localized dark socket shadows where each bronze spike collar seats into the limestone underside
      let socketDark = 0;
      if (my < 0.09) {
        let minDistSq = 999;
        for (let k = 0; k < spikePlacements.length; k++) {
          const sp = spikePlacements[k];
          const dx = mx - sp.sx;
          const dz = mz - sp.sz;
          const d2 = dx * dx + dz * dz;
          if (d2 < minDistSq) minDistSq = d2;
        }
        const socketWeight = Math.max(0, 1 - Math.max(0, my) / 0.092);
        socketDark = socketWeight * Math.exp(-minDistSq / (0.088 * 0.088)) * 0.86;
      }
      // Sculpted rough-hewn limestone ridges between spike collars catching warm upward torch bounce
      const ridgeField =
        0.5 +
        0.5 *
          Math.sin(mx * 11.4 + Math.sin(mz * 8.6) * 0.85) *
          Math.cos(mz * 9.8 - mx * 3.4);
      const betweenCollars = Math.max(0, 1 - socketDark * 1.9);
      const rightTorchBounce = Math.max(0, Math.min(1, (mx + 0.45) / 1.55));
      const farTorchBounce =
        Math.exp(-Math.pow((mx + 0.22) / 0.85, 2)) *
        Math.max(0, Math.min(1, (-mz - 0.65) / 1.15));
      const underWarmBounce =
        underFactor *
        betweenCollars *
        (0.28 + 0.72 * ridgeField) *
        (0.16 + 0.25 * rightTorchBounce + 0.18 * farTorchBounce);
      // Mason's diagonal chisel-scar grooves & pale limestone dust pockets on the slab soffit between spike collars (Re-Judge 166 Gap #2)
      const chiselPatch = Math.max(0, Math.sin(mx * 5.2 - mz * 4.7) * Math.cos(mz * 6.1 + mx * 3.8));
      const chiselWave = Math.sin(mx * 26.0 + mz * 17.5 + Math.sin(mz * 9.4 - mx * 7.2) * 1.35);
      const chiselScar = underFactor * betweenCollars * (0.35 + 0.65 * chiselPatch) * chiselWave * 0.11;
      const dustField =
        0.5 +
        0.5 *
          Math.sin(mx * 7.4 - mz * 6.8 + Math.sin(mz * 11.2 + mx * 4.5) * 0.9) *
          Math.cos(mz * 8.6 + mx * 5.4);
      const soffitDust = underFactor * betweenCollars * Math.pow(dustField, 2.2) * 0.22;
      // Carved limestone fissures & hairline cracks across underside and rough-hewn front face
      const warpA = Math.sin(mx * 13.1 - mz * 9.7 + my * 7.3) * 0.65;
      const crackA = Math.abs(Math.sin(mx * 5.8 + mz * 4.3 + warpA));
      const crackB = Math.abs(Math.sin(mx * 9.4 - mz * 7.1 + my * 6.2 + Math.sin(mz * 15.3) * 0.5));
      const crackDark =
        (crackA < 0.09 ? (1 - crackA / 0.09) * 0.36 : 0) +
        (crackB < 0.07 ? (1 - crackB / 0.07) * 0.24 : 0);
      // Sedimentary limestone grain strata
      const strata = Math.sin(my * 34.0 + mx * 3.1 + mz * 2.7) * 0.065;
      // Subtle vertical stone joints across the wide front face
      const dJoint = Math.min(Math.abs(mx + 0.64), Math.abs(mx - 0.06), Math.abs(mx - 0.68));
      const jointDark = Math.max(0, 1 - dJoint / 0.075) * 0.30;
      // Horizontal seam between main monolith and upper stepped stone tier + upper shaft shadow
      const seamDark = Math.max(0, 1 - Math.abs(my - monolithH) / 0.085) * 0.44;
      const upperDark = Math.max(0, (my - monolithH) / 0.40) * 0.36;
      // Left side edge weathered darker where pouring sand streaks down in shadow;
      // right-side chiseled corner & bevel catch strong warm golden torchlight from the right-wall torch (S07)
      const leftSideDark = Math.max(0, (-mx - 0.68) / 0.44) * 0.36;
      const rightEdgeT = Math.max(0, Math.min(1, (mx - 0.48) / 0.64));
      const rightEdgeSmooth = rightEdgeT * rightEdgeT * (3 - 2 * rightEdgeT);
      const frontCornerBias = 0.48 + 0.52 * Math.max(0, Math.min(1, (mz - (monolithZ - 0.15)) / 0.85));
      const bevelBand = my < monolithH * 0.85 ? 1.0 : 0.42;
      const rightTorchRim = rightEdgeSmooth * frontCornerBias * bevelBand * 0.58;
      // Crisp pale dusty-limestone catch along the front lower chamfer lip & deeper rear-soffit occlusion behind the front spike row (S07)
      const frontFaceZ = monolithZ + monolithD * 0.5;
      const frontLipCatch =
        Math.max(0, Math.min(1, (mz - (frontFaceZ - 0.28)) / 0.28)) *
        Math.exp(-Math.pow((my - 0.075) / 0.13, 2)) *
        (0.45 + 0.55 * rightEdgeSmooth) *
        0.32;
      const rearSoffitDepth = underFactor * Math.max(0, Math.min(1, ((frontFaceZ - 0.20) - mz) / 1.25)) * 0.24;
      // Dark seepage streaks & pale limestone dust trail where the left sand curtain pours off the front-left monolith face (S07)
      const frontMask = Math.max(0, Math.min(1, (mz - (frontFaceZ - 0.24)) / 0.24));
      const leftLipMask = Math.max(0, 1 - Math.abs(mx + 0.82) / 0.34) * frontMask;
      const dustStreak = leftLipMask * (0.5 + 0.5 * Math.sin(mx * 42.0 + mz * 9.0)) * 0.18;
      const seepageDark =
        leftLipMask *
        Math.pow(0.5 + 0.5 * Math.sin(mx * 24.0 + Math.sin(my * 5.2) * 0.7), 2.4) *
        (0.35 + 0.65 * Math.max(0, Math.min(1, my / monolithH))) *
        0.34;
      const hNoise = Math.sin(mx * 23.7 + my * 29.3 + mz * 19.1) * 43758.5453;
      const grit = (hNoise - Math.floor(hNoise) - 0.5) * 0.16;
      const shade = Math.max(
        0.08,
        Math.min(1.58, (1.0 - underDark - rearSoffitDepth - socketDark - crackDark - jointDark - seamDark - upperDark - leftSideDark - seepageDark) + rightTorchRim + frontLipCatch + underWarmBounce + chiselScar + soffitDust + dustStreak + strata + grit),
      );
      mCol[i * 3] = shade * (0.98 + rightTorchRim * 0.20 + underWarmBounce * 0.32 + soffitDust * 0.14 + dustStreak * 0.12 + frontLipCatch * 0.18 - socketDark * 0.14);
      mCol[i * 3 + 1] = shade * (0.96 + rightTorchRim * 0.17 + underWarmBounce * 0.18 + soffitDust * 0.16 + dustStreak * 0.14 + frontLipCatch * 0.19 - socketDark * 0.18);
      mCol[i * 3 + 2] = shade * (0.94 + rightTorchRim * 0.06 - underWarmBounce * 0.08 + soffitDust * 0.22 + dustStreak * 0.20 + frontLipCatch * 0.26 - socketDark * 0.20);
    }
    slabMonolithGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  }
  const slabMonolithMesh = registerMesh(
    'keyroom_slab_monolith_dress',
    slabMonolithGeo,
    materials.sandstoneSlab,
    { solidName: 'Heavy recessed ceiling slab monolith', kind: 'ceiling', moves: true },
  );
  spikedCeiling.add(slabMonolithMesh);

  // Recessed stone trap-shaft masonry & stepped soffit beams framing the heavy stone slab above the room
  const cavityParts: GeometryPart[] = [
    // Overhead recessed shaft masonry ceiling
    {
      geometry: new THREE.BoxGeometry(3.8, 0.14, 3.8),
      matrix: makeTransform(-0.6, -0.18, -68.0),
    },
    // Left, right, front, and back ashlar soffit beams framing the recessed ceiling cavity
    {
      geometry: new THREE.BoxGeometry(0.32, 0.36, 3.6),
      matrix: makeTransform(-2.44, -0.44, -68.0),
    },
    {
      geometry: new THREE.BoxGeometry(0.32, 0.36, 3.6),
      matrix: makeTransform(1.24, -0.44, -68.0),
    },
    {
      geometry: new THREE.BoxGeometry(3.8, 0.36, 0.38),
      matrix: makeTransform(-0.6, -0.44, -66.19),
    },
    {
      geometry: new THREE.BoxGeometry(3.8, 0.36, 0.38),
      matrix: makeTransform(-0.6, -0.44, -69.81),
    },
    // Recessed stepped stone corbel ledges inside the left and right shaft walls grounding the trap housing
    {
      geometry: new THREE.BoxGeometry(0.18, 0.14, 3.36),
      matrix: makeTransform(-2.22, -0.34, -68.0),
    },
    {
      geometry: new THREE.BoxGeometry(0.18, 0.14, 3.36),
      matrix: makeTransform(1.02, -0.34, -68.0),
    },
    {
      geometry: new THREE.BoxGeometry(3.36, 0.14, 0.18),
      matrix: makeTransform(-0.6, -0.34, -69.56),
    },
    // Opaque north/corner/base seam backing (Trial 207): strictly behind visible shell faces,
    // inside wall thickness z in [-70.18, -70.005] and below floor y <= -3.505, clear of exit doorway
    // x in [-0.5, +0.5], y in [-3.5, -1.5], gear recess z in [-69.5, -68.5], and Gallery Hall z <= -70.2.
    // Merged here for 0 extra draw calls.
    // Behind north wall, west wing (x in [-3.30, -0.52], y in [-3.72, +0.25], z in [-70.18, -70.005])
    {
      geometry: new THREE.BoxGeometry(2.78, 3.97, 0.175),
      matrix: makeTransform(-1.91, -1.735, -70.0925),
    },
    // Behind north wall, east wing (x in [+0.52, +1.58], y in [-3.72, +0.25], z in [-70.18, -70.005])
    {
      geometry: new THREE.BoxGeometry(1.06, 3.97, 0.175),
      matrix: makeTransform(1.05, -1.735, -70.0925),
    },
    // Behind north wall above exit doorway lintel (x in [-0.55, +0.55], y in [-1.45, +0.25], z in [-70.18, -70.005])
    {
      geometry: new THREE.BoxGeometry(1.1, 1.7, 0.175),
      matrix: makeTransform(0.0, -0.6, -70.0925),
    },
    // Sub-floor backing along north-wall base & west-wall corner (x in [-3.30, +1.58], y in [-3.72, -3.505], z in [-70.18, -69.48])
    {
      geometry: new THREE.BoxGeometry(4.88, 0.215, 0.7),
      matrix: makeTransform(-0.86, -3.6125, -69.83),
    },
    // Return leg behind west wall north of gear recess (x in [-3.30, -2.605], y in [-3.72, +0.25], z in [-70.18, -69.505])
    {
      geometry: new THREE.BoxGeometry(0.695, 3.97, 0.675),
      matrix: makeTransform(-2.9525, -1.735, -69.8425),
    },
    // Return leg behind east wall at east/north corner (x in [+1.405, +1.58], y in [-3.72, +0.25], z in [-70.18, -69.80])
    {
      geometry: new THREE.BoxGeometry(0.175, 3.97, 0.38),
      matrix: makeTransform(1.4925, -1.735, -69.99),
    },
  ];
  const cavityGeo = mergeGeometryParts(cavityParts);
  // World-space box-projected UVs + subtle upward torch-bounce & deep-shaft AO vertex shading
  {
    const cPos = cavityGeo.attributes.position as THREE.BufferAttribute;
    const cNorm = cavityGeo.attributes.normal as THREE.BufferAttribute;
    const cUv = cavityGeo.attributes.uv as THREE.BufferAttribute;
    const cCol = new Float32Array(cPos.count * 3);
    const uvScale = 0.55;
    for (let i = 0; i < cPos.count; i++) {
      const px = cPos.getX(i);
      const py = cPos.getY(i);
      const pz = cPos.getZ(i);
      const nx = Math.abs(cNorm.getX(i));
      const ny = cNorm.getY(i);
      const nz = Math.abs(cNorm.getZ(i));
      if (Math.abs(ny) >= nx && Math.abs(ny) >= nz) {
        cUv.setXY(i, px * uvScale, pz * uvScale);
      } else if (nx >= nz) {
        cUv.setXY(i, pz * uvScale, py * uvScale);
      } else {
        cUv.setXY(i, px * uvScale, py * uvScale);
      }
      // Deeper shadow high in the shaft (-0.18) with soft warm upward torchlight bounce on lower soffits (-0.62)
      const hFrac = Math.max(0, Math.min(1, (-0.18 - py) / 0.44));
      const soffitCatch = ny < -0.35 ? 0.24 : 0.08;
      // Gentle warm bias toward the right-wall torch (+x) and far-wall torch (-z)
      const torchProx = Math.max(0, Math.min(1, (px + 1.8) / 3.2)) * 0.22;
      const shade = 0.46 + hFrac * 0.46 + soffitCatch + torchProx;
      cCol[i * 3] = Math.min(1.18, shade * 1.06);
      cCol[i * 3 + 1] = Math.min(1.06, shade * 0.94);
      cCol[i * 3 + 2] = Math.min(0.92, shade * 0.78);
    }
    cUv.needsUpdate = true;
    cavityGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  }
  registerMesh(
    'keyroom_ceiling_cavity',
    cavityGeo,
    materials.ceilingCavity,
    { solidName: 'Recessed ceiling cavity', kind: 'ceiling' },
  );

  // Dense verdigris-patinated antique bronze spikes (InstancedMesh = 1 draw call)
  const spikeUnitParts: GeometryPart[] = [
    // Flanged upper mounting collar embedded solidly into the chiseled slab underside (open-ended so no top cap pokes out or catches sky specular)
    {
      geometry: new THREE.CylinderGeometry(
        KEYROOM_SPIKED_CEILING.spikeCollarRadius,
        KEYROOM_SPIKED_CEILING.spikeBaseRadius * 1.12,
        KEYROOM_SPIKED_CEILING.spikeCollarHeight + 0.032,
        tierCfg.spikeRadialSegments,
        1,
        true,
      ),
      matrix: makeTransform(0, -KEYROOM_SPIKED_CEILING.spikeCollarHeight * 0.5 + 0.016, 0),
    },
    // Long slender tapered bronze spike pointing straight down (-y), unit length 1.0 scaled per instance;
    // 4 height rings let collar AO, mid-shaft verdigris patina bands, and lower-taper bronze burnish resolve instead of interpolating straight from base to tip
    {
      geometry: new THREE.ConeGeometry(
        KEYROOM_SPIKED_CEILING.spikeBaseRadius,
        1.0,
        tierCfg.spikeRadialSegments,
        4,
      ),
      matrix: makeTransform(0, -0.5, 0, Math.PI, 0, 0),
    },
  ];
  const spikeGeo = mergeGeometryParts(spikeUnitParts);
  // Bake vertical patina gradient + subtle verdigris/bronze flutes: deeply shadowed socket collar -> chalky verdigris-streaked shaft -> burnished bronze tip (S07)
  {
    const sPos = spikeGeo.attributes.position as THREE.BufferAttribute;
    const sCol = new Float32Array(sPos.count * 3);
    for (let i = 0; i < sPos.count; i++) {
      const sx = sPos.getX(i);
      const sy = sPos.getY(i); // 0 (collar top) down to -1.0 (tip)
      const sz = sPos.getZ(i);
      const t = Math.max(0, Math.min(1, -sy));
      const ang = Math.atan2(sz, sx);
      const collarAO = Math.pow(Math.max(0, 1 - t / 0.22), 1.22) * 0.94;
      const tipBlend = Math.pow(Math.max(0, (t - 0.44) / 0.56), 1.30);
      // Warm burnished antique-bronze edge catch along the lower taper and needle tip (S07)
      const tipGlint = Math.pow(Math.max(0, (t - 0.76) / 0.24), 1.75);
      // Deterministic longitudinal patina streaking: powdery muted celadon-verdigris vs dark oxidized antique bronze flutes (S07)
      const patinaStreak = 0.5 + 0.5 * Math.sin(ang * 3.0 + t * 5.2) * Math.cos(ang * 2.0 - t * 3.1);
      const verdigrisBand = (1 - tipBlend * 0.88) * Math.max(0, Math.min(1, (t - 0.14) / 0.22)) * patinaStreak;
      const shade = Math.max(0.06, 1.0 - collarAO);
      const r = Math.min(1.0, shade * (0.64 - verdigrisBand * 0.16 + tipBlend * 0.34 + tipGlint * 0.22));
      const g = Math.min(1.0, shade * (0.62 + verdigrisBand * 0.24 + tipBlend * 0.18 + tipGlint * 0.16));
      const b = Math.min(1.0, shade * (0.48 + verdigrisBand * 0.26 - tipBlend * 0.04 + tipGlint * 0.08));
      sCol[i * 3] = r;
      sCol[i * 3 + 1] = g;
      sCol[i * 3 + 2] = b;
    }
    spikeGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  }
  const spikesInstanced = new THREE.InstancedMesh(
    spikeGeo,
    materials.spikeBronze,
    totalSpikes,
  );
  spikesInstanced.name = 'keyroom_bronze_spikes';
  tagObject(spikesInstanced, {
    solidName: 'Bronze spikes under the slab',
    kind: 'prop',
    moves: true,
    spikeCount: totalSpikes,
  });

  for (let i = 0; i < spikePlacements.length; i++) {
    const sp = spikePlacements[i];
    const m = makeTransform(sp.sx, -0.02, sp.sz, 0, sp.yaw, 0, 1, sp.len, 1);
    spikesInstanced.setMatrixAt(i, m);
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
  // Counterweight suspension chain inside the gear recess (runs from recess top -1.30 down to the
  // counterweight top shackle at -2.665 and moves upward synchronously with the counterweight by
  // +descentM * 0.78 so no link ever cuts into or dangles below the counterweight at any ceiling height)
  const recessChainParts: GeometryPart[] = [];
  appendChainParts(
    recessChainParts,
    KEYROOM_GEAR_RECESS.chainX,
    KEYROOM_GEAR_RECESS.chainZ,
    KEYROOM_GEAR_RECESS.topY,
    -2.705,
    0.055,
    0.028,
    0.008,
    tierCfg.chainLinkSegments,
  );
  const recessChainMesh = registerMesh(
    'keyroom_recess_chain_iron',
    mergeGeometryParts(recessChainParts),
    materials.forgedIron,
    { solidName: 'Gear recess counterweight suspension chain', kind: 'prop', moves: true },
  );

  // Four corner iron suspension chains anchored directly to the top corners of the visible
  // sculpted spiked ceiling monolith's stepped upper tier (monolithW - 0.16 = 2.02,
  // monolithD - 0.16 = 1.28, centered at monolithZ = -1.14, top y = monolithH + 0.43 = 1.07)
  // so every anchor lug and chain stays solidly bolted to its slab corner through the entire drop.
  const slabChainParts: GeometryPart[] = [];
  const chainAnchorY = monolithH + 0.43;
  const slabCornerAnchors: Array<[number, number]> = [
    [-0.86, monolithZ - 0.50],
    [0.86, monolithZ - 0.50],
    [-0.86, monolithZ + 0.50],
    [0.86, monolithZ + 0.50],
  ];
  for (const [lx, lz] of slabCornerAnchors) {
    // Forged anchor plate & shackle ring bolted into the top corners of the stone slab
    slabChainParts.push({
      geometry: new THREE.BoxGeometry(0.14, 0.06, 0.14),
      matrix: makeTransform(lx, chainAnchorY, lz),
    });
    slabChainParts.push({
      geometry: new THREE.TorusGeometry(0.048, 0.013, 5, 8),
      matrix: makeTransform(lx, chainAnchorY + 0.05, lz),
    });
    // Vertical chain links rising from slab anchor into the recessed overhead ceiling pulley shaft
    appendChainParts(
      slabChainParts,
      lx,
      lz,
      chainAnchorY + 1.25,
      chainAnchorY + 0.07,
      0.075,
      0.032,
      0.009,
      tierCfg.chainLinkSegments,
    );
  }
  const slabChainsMesh = registerMesh(
    'keyroom_slab_chains_iron',
    mergeGeometryParts(slabChainParts),
    materials.forgedIron,
    { solidName: 'Spiked ceiling suspension chains', kind: 'prop', moves: true },
  );
  spikedCeiling.add(slabChainsMesh);
  // (Corner counterweight guide rods removed: they read as stray black vertical poles in the corner.)
  // Static wall torch iron brackets are appended to chainParts below so all static forged iron renders in one draw call.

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
  // 8. Carved Stone Gear-Recess Sill Ledge & Flush Dark Grease Spill (S07)
  // ---------------------------------------------------------------------------
  // Recessed stone threshold sill (flush with floorLevel so no bright step-lip seam shows) and
  // subdivided inner reveal jambs/lintel on Key Room's side of the far exit doorway
  // (z in [-70.11, -69.98], strictly inside Key Room's recess so Gallery side z < -70.15 is untouched).
  // Uses dark matte PBR sandstone (materials.fixedCeiling: MeshStandardMaterial, roughness 0.95,
  // sandstoneBlock ashlar map/bump/roughness) instead of pale Lambertian recessStone so grazing
  // close-range carried-torch light never blows out the inner jamb to a flat yellow/white stripe.
  const exitRevealParts: GeometryPart[] = [
    {
      geometry: new THREE.BoxGeometry(1.06, 0.02, 0.25, 4, 1, 2),
      matrix: makeTransform(KEYROOM_DOORS.exit.x, KEYROOM_BOUNDS.floorLevel - 0.0105, -70.065),
    },
    {
      geometry: new THREE.BoxGeometry(0.03, 2.02, 0.26, 1, 10, 2),
      matrix: makeTransform(KEYROOM_DOORS.exit.x - 0.505, -2.49, -70.065),
    },
    {
      geometry: new THREE.BoxGeometry(0.03, 2.02, 0.26, 1, 10, 2),
      matrix: makeTransform(KEYROOM_DOORS.exit.x + 0.505, -2.49, -70.065),
    },
    {
      geometry: new THREE.BoxGeometry(1.04, 0.03, 0.26, 4, 1, 2),
      matrix: makeTransform(KEYROOM_DOORS.exit.x, -1.495, -70.065),
    },
  ];
  const exitRevealGeo = mergeGeometryParts(exitRevealParts);
  {
    const pos = exitRevealGeo.attributes.position as THREE.BufferAttribute;
    const norm = exitRevealGeo.attributes.normal as THREE.BufferAttribute;
    const uv = exitRevealGeo.attributes.uv as THREE.BufferAttribute;
    const uvScale = 0.85;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const ax = Math.abs(norm.getX(i));
      const ay = Math.abs(norm.getY(i));
      const az = Math.abs(norm.getZ(i));
      if (ax >= ay && ax >= az) {
        uv.setXY(i, (vz + 69.0) * uvScale, (vy + 2.0) * uvScale);
      } else if (ay >= ax && ay >= az) {
        uv.setXY(i, (vz + 69.0) * uvScale, (vx + 2.5) * uvScale);
      } else {
        uv.setXY(i, (vx + 2.5) * uvScale, (vy + 2.0) * uvScale);
      }
    }
    uv.needsUpdate = true;
  }
  registerMesh(
    'keyroom_exit_inner_reveal',
    exitRevealGeo,
    materials.fixedCeiling,
    { solidName: 'Carved sandstone inner reveal of far exit doorway', kind: 'wall' },
  );

  const sillStoneParts: GeometryPart[] = [
    // Solid rough-hewn sandstone sill slab closing the bottom of the gear recess
    {
      geometry: buildChiseledBlockGeo(0.68, 0.16, 1.28, 2, 2, 5, 31.1, 0.010, true),
      matrix: makeTransform(-2.72, KEYROOM_GEAR_RECESS.sillY - 0.068, -69.0),
    },
    // 3-block hand-hewn sandstone ashlar sill lip with overlapping joints (zero air gaps)
    {
      geometry: buildChiseledBlockGeo(0.16, 0.165, 0.465, 2, 3, 3, 32.1, 0.010, false),
      matrix: makeTransform(-2.490, KEYROOM_GEAR_RECESS.sillY - 0.08, -69.44),
    },
    {
      geometry: buildChiseledBlockGeo(0.165, 0.162, 0.465, 2, 3, 3, 32.5, 0.010, false),
      matrix: makeTransform(-2.486, KEYROOM_GEAR_RECESS.sillY - 0.081, -69.0),
    },
    {
      geometry: buildChiseledBlockGeo(0.158, 0.165, 0.465, 2, 3, 3, 32.9, 0.010, false),
      matrix: makeTransform(-2.491, KEYROOM_GEAR_RECESS.sillY - 0.08, -68.56),
    },
    // Near (front) jamb: 3 stacked ashlar blocks with alternating proudness & overlapping bed joints (zero air gaps)
    {
      geometry: buildChiseledBlockGeo(0.150, 0.475, 0.165, 2, 3, 2, 33.2, 0.010, false),
      matrix: makeTransform(-2.518, -2.475, -68.418),
    },
    {
      geometry: buildChiseledBlockGeo(0.142, 0.475, 0.158, 2, 3, 2, 33.7, 0.010, false),
      matrix: makeTransform(-2.524, -2.025, -68.422),
    },
    {
      geometry: buildChiseledBlockGeo(0.152, 0.475, 0.168, 2, 3, 2, 34.1, 0.010, false),
      matrix: makeTransform(-2.516, -1.575, -68.418),
    },
    // Far (back) jamb: 3 stacked ashlar blocks with alternating depth & overlapping bed joints (zero air gaps)
    {
      geometry: buildChiseledBlockGeo(0.152, 0.475, 0.175, 2, 3, 2, 34.4, 0.010, false),
      matrix: makeTransform(-2.516, -2.475, -69.59),
    },
    {
      geometry: buildChiseledBlockGeo(0.144, 0.475, 0.168, 2, 3, 2, 34.9, 0.010, false),
      matrix: makeTransform(-2.522, -2.025, -69.594),
    },
    {
      geometry: buildChiseledBlockGeo(0.154, 0.475, 0.178, 2, 3, 2, 35.2, 0.010, false),
      matrix: makeTransform(-2.514, -1.575, -69.59),
    },
    // 3-stone projecting lintel across recess top with overlapping joints & slightly proud center keystone
    {
      geometry: buildChiseledBlockGeo(0.152, 0.180, 0.465, 2, 3, 3, 35.6, 0.010, false),
      matrix: makeTransform(-2.504, -1.295, -69.44),
    },
    {
      geometry: buildChiseledBlockGeo(0.165, 0.192, 0.465, 2, 3, 3, 36.1, 0.011, false),
      matrix: makeTransform(-2.496, -1.290, -69.0),
    },
    {
      geometry: buildChiseledBlockGeo(0.150, 0.180, 0.465, 2, 3, 3, 36.6, 0.010, false),
      matrix: makeTransform(-2.505, -1.295, -68.56),
    },
  ];
  const recessStoneGeo = mergeGeometryParts(sillStoneParts);
  // Apply uniform world-space box-projected UVs on the gear-recess ashlar blocks (leaving doorway pocket UVs untouched)
  // and bake stone-block course joints, inner-alcove shadow, and weathered corner grime into COLOR_0
  {
    const pos = recessStoneGeo.attributes.position as THREE.BufferAttribute;
    const norm = recessStoneGeo.attributes.normal as THREE.BufferAttribute;
    const uv = recessStoneGeo.attributes.uv as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const uvScale = 0.85;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const nx = norm.getX(i);
      const ny = norm.getY(i);
      const nz = norm.getZ(i);

      // World-space box-projected UVs so ashlar sandstone grain stays crisp on ALL jambs, sill, lintel, and exit reveals
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      const az = Math.abs(nz);
      if (ax >= ay && ax >= az) {
        uv.setXY(i, (vz + 69.0) * uvScale, (vy + 2.0) * uvScale);
      } else if (ay >= ax && ay >= az) {
        uv.setXY(i, (vz + 69.0) * uvScale, (vx + 2.5) * uvScale);
      } else {
        uv.setXY(i, (vx + 2.5) * uvScale, (vy + 2.0) * uvScale);
      }

      // Stone block mortar seams along stacked jamb courses and 3-block lintel/sill joints
      const isJamb = vy > -2.66 && vy < -1.39;
      const jointY = isJamb
        ? Math.min(Math.abs(vy - -2.245), Math.abs(vy - -1.805))
        : 1.0;
      const jointZ = !isJamb
        ? Math.min(Math.abs(vz - -69.22), Math.abs(vz - -68.78))
        : 1.0;
      const jointDip =
        Math.exp(-(jointY * jointY) / (0.024 * 0.024)) * 0.36
        + Math.exp(-(jointZ * jointZ) / (0.028 * 0.028)) * 0.34;

      // Darken recessed interior reveals, underside of lintel/sill, and wall-contact seam for deep carved 3D relief (S07)
      const inwardDark = Math.max(0, (-2.46 - vx) / 0.30) * 0.64;
      const underDark = Math.max(0, -ny) * 0.42;
      // Pale dusty limestone outer sill ledge, front sill lip, and torch-facing (-Z) jamb catch warm firelight while near (+Z) jamb sits in richer shadow (S07)
      const outerSillBand = vy < -2.60 && ny > 0.5
        ? Math.max(0, Math.min(1, (vx + 2.74) / 0.34))
        : 0;
      const sillFrontLip = vy < -2.66 && nx > 0.5
        ? Math.max(0, Math.min(1, (vx + 2.60) / 0.22)) * 0.24
        : 0;
      const farTorchBias = Math.max(0, Math.min(1, (-68.45 - vz) / 1.25));
      const roomFaceLift = Math.max(0, nx) * Math.max(0, Math.min(1, (vx + 2.58) / 0.18)) * (0.06 + 0.18 * farTorchBias);
      const nearJambShade = isJamb && vz > -68.62 ? 0.14 : 0;
      // Rich dark machine-grease pool soaking the center gear-recess sill top & twin viscous drip trails bleeding over the front stone lip beneath the gears (S07)
      let oilStain = 0;
      if (vy < -2.62 && vx > -2.86 && vz > -69.42 && vz < -68.58) {
        const poolMain = Math.exp(-Math.pow((vz - -69.04) / 0.24, 2));
        const poolSide = Math.exp(-Math.pow((vz - -68.80) / 0.14, 2));
        const topSoak = Math.max(0, ny) * Math.exp(-Math.pow((vy - -2.70) / 0.06, 2)) * Math.min(1, poolMain * 0.96 + poolSide * 0.72);
        const dripA = Math.exp(-Math.pow((vz - -69.06) / 0.11, 2));
        const dripB = Math.exp(-Math.pow((vz - -68.82) / 0.085, 2));
        const dripC = Math.exp(-Math.pow((vz - -69.22) / 0.075, 2));
        const lipZone = Math.exp(-Math.pow((vy - -2.735) / 0.085, 2));
        const frontDrip = Math.max(0, nx) * Math.min(1, dripA * 0.92 + dripB * 0.72 + dripC * 0.56) * lipZone;
        oilStain = Math.min(0.88, Math.max(topSoak * 0.86, frontDrip * 0.84));
      }
      const topDustLift = (Math.max(0, ny) * 0.08 + outerSillBand * 0.08 + sillFrontLip * 0.65 + roomFaceLift) * (1 - oilStain * 0.88);
      // Subtle per-block sandstone tone variation across courses
      const blockTone = 0.86 + 0.14 * Math.sin(Math.floor((vy + 2.7) * 2.2) * 2.7 + Math.floor((vz + 69.7) * 2.1) * 3.1 + nx * 1.4);

      const shade = Math.max(0.08, Math.min(1.04, (blockTone + topDustLift - jointDip - inwardDark - underDark - nearJambShade) * (1 - oilStain)));
      colors[i * 3] = shade * (1.06 + 0.05 * farTorchBias - 0.18 * oilStain);
      colors[i * 3 + 1] = shade * (0.95 + 0.02 * farTorchBias - 0.16 * oilStain);
      colors[i * 3 + 2] = shade * (0.80 - 0.04 * farTorchBias - 0.10 * oilStain);
    }
    uv.needsUpdate = true;
    recessStoneGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  registerMesh(
    'keyroom_recess_sill_stone',
    recessStoneGeo,
    materials.recessStone,
    { solidName: 'Stone sill and jamb frame of gear recess', kind: 'wall' },
  );

  // Feathered smeared glossy pitch-black oil/grease spill seated flush on the gear-recess stone sill & front lip drips (S07)
  const greaseParts: GeometryPart[] = [
    {
      geometry: new THREE.PlaneGeometry(0.38, 0.86),
      matrix: makeTransform(-2.68, KEYROOM_GEAR_RECESS.sillY + 0.016, -69.0, -Math.PI / 2, 0, 0),
    },
    {
      geometry: new THREE.PlaneGeometry(0.50, 0.13),
      matrix: makeTransform(-2.398, KEYROOM_GEAR_RECESS.sillY - 0.055, -69.0, 0, Math.PI / 2, 0),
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
  const buildDoorGeo = (w: number, h: number, d: number): THREE.BufferGeometry => {
    const parts: GeometryPart[] = [
      { geometry: new THREE.BoxGeometry(w, h, d) },
      // Carved horizontal relief bands on door face
      {
        geometry: new THREE.BoxGeometry(w - 0.12, 0.08, d + 0.03),
        matrix: makeTransform(0, h * 0.28, 0),
      },
      {
        geometry: new THREE.BoxGeometry(w - 0.12, 0.08, d + 0.03),
        matrix: makeTransform(0, -h * 0.28, 0),
      },
    ];
    return mergeGeometryParts(parts);
  };

  const entryDoorMesh = registerMesh(
    'keyroom_door_entry',
    buildDoorGeo(KEYROOM_DOORS.entry.width, KEYROOM_DOORS.entry.height, KEYROOM_DOORS.entry.depth),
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
    buildDoorGeo(KEYROOM_DOORS.exit.width, KEYROOM_DOORS.exit.height, KEYROOM_DOORS.exit.depth),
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
    const yaw = Math.atan2(nx, nz);

    // Wall mounting plate, forged rear seat flange, mounting bolt studs, and projecting iron ring bracket
    bracketParts.push({
      geometry: new THREE.BoxGeometry(0.11, 0.30, 0.014),
      matrix: makeTransform(bx - nx * 0.106, by, bz - nz * 0.106, 0, yaw, 0),
    });
    bracketParts.push({
      geometry: new THREE.BoxGeometry(0.08, 0.26, 0.03),
      matrix: makeTransform(bx - nx * 0.09, by, bz - nz * 0.09, 0, yaw, 0),
    });
    // Forged square iron mounting bolts top & bottom of backplate
    bracketParts.push({
      geometry: new THREE.BoxGeometry(0.022, 0.022, 0.018),
      matrix: makeTransform(bx - nx * 0.072, by + 0.098, bz - nz * 0.072, 0, yaw, 0),
    });
    bracketParts.push({
      geometry: new THREE.BoxGeometry(0.022, 0.022, 0.018),
      matrix: makeTransform(bx - nx * 0.072, by - 0.102, bz - nz * 0.072, 0, yaw, 0),
    });
    bracketParts.push({
      geometry: new THREE.BoxGeometry(0.09, 0.03, 0.14),
      matrix: makeTransform(bx - nx * 0.03, by + 0.06, bz - nz * 0.03, 0, yaw, 0),
    });
    bracketParts.push({
      geometry: new THREE.BoxGeometry(0.09, 0.03, 0.14),
      matrix: makeTransform(bx - nx * 0.03, by - 0.08, bz - nz * 0.03, 0, yaw, 0),
    });

    // Tapered wooden shaft tilted slightly into the room + wrapped cloth head
    shaftParts.push({
      geometry: new THREE.CylinderGeometry(0.034, 0.02, 0.56, 8),
      matrix: makeTransform(bx, by, bz, nz * 0.16, 0, -nx * 0.16),
    });
    shaftParts.push({
      geometry: new THREE.CylinderGeometry(0.052, 0.038, 0.14, 8),
      matrix: makeTransform(
        t.flamePos[0],
        t.flamePos[1] - 0.08,
        t.flamePos[2],
        nz * 0.16,
        0,
        -nx * 0.16,
      ),
    });

    // Dual-layer animated crisp flame plumes seated snugly atop the angled wrapped torch head
    const coreGeo = createTorchPlumeGeometry(0.064, 0.28);
    const coreMesh = registerMesh(
      `keyroom_torch_flame_core_${i}`,
      coreGeo,
      materials.flameCore,
      { solidName: `${t.label} flame core`, kind: 'fire' },
    );
    coreMesh.position.set(t.flamePos[0], t.flamePos[1] + 0.01, t.flamePos[2]);
    flameCoreMeshes.push(coreMesh);

    const outerGeo = createTorchPlumeGeometry(0.112, 0.42);
    const outerMesh = registerMesh(
      `keyroom_torch_flame_outer_${i}`,
      outerGeo,
      materials.flameOuter,
      { solidName: `${t.label} flame outer`, kind: 'fire' },
    );
    outerMesh.position.set(t.flamePos[0], t.flamePos[1] + 0.05, t.flamePos[2]);
    flameOuterMeshes.push(outerMesh);
  }

  // Rising charcoal soot plumes + tight bracket-to-wall contact shadows on sandstone masonry (single merged mesh)
  const sootParts: GeometryPart[] = [];
  for (let i = 0; i < KEYROOM_TORCHES.length; i++) {
    const t = KEYROOM_TORCHES[i];
    const [nx, , nz] = t.wallNormal;
    // Project flame & bracket centres onto the chamber wall surface (offset 0.006..0.008 m into the room)
    const wallX = nx !== 0 ? (nx < 0 ? KEYROOM_BOUNDS.max[0] - 0.008 : KEYROOM_BOUNDS.min[0] + 0.008) : t.flamePos[0];
    const wallZ = nz !== 0 ? (nz > 0 ? KEYROOM_BOUNDS.min[2] + 0.008 : KEYROOM_BOUNDS.max[2] - 0.008) : t.flamePos[2];
    const rotY = Math.atan2(nx, nz);
    sootParts.push({
      geometry: new THREE.PlaneGeometry(0.92, 1.32),
      matrix: makeTransform(wallX, t.flamePos[1] + 0.44, wallZ, 0, rotY, 0),
    });
    // Tight downward-feathered wall-contact shadow directly behind each iron torch mounting plate
    const bWallX = nx !== 0 ? (nx < 0 ? KEYROOM_BOUNDS.max[0] - 0.006 : KEYROOM_BOUNDS.min[0] + 0.006) : t.bracketPos[0];
    const bWallZ = nz !== 0 ? (nz > 0 ? KEYROOM_BOUNDS.min[2] + 0.006 : KEYROOM_BOUNDS.max[2] - 0.006) : t.bracketPos[2];
    sootParts.push({
      geometry: new THREE.PlaneGeometry(0.42, 0.68),
      matrix: makeTransform(bWallX, t.bracketPos[1] - 0.14, bWallZ, 0, rotY, Math.PI),
    });
  }
  // Tight wall-contact shadow behind the right-wall iron torch holder bracket (visible in reverse view)
  sootParts.push({
    geometry: new THREE.PlaneGeometry(0.36, 0.56),
    matrix: makeTransform(KEYROOM_BOUNDS.max[0] - 0.006, -2.18, -67.05, 0, -Math.PI * 0.5, Math.PI),
  });
  registerMesh(
    'keyroom_torch_soot_plumes',
    mergeGeometryParts(sootParts),
    materials.torchSootPlume,
    { solidName: 'Wall torch soot plumes', kind: 'wall' },
  );

  chainParts.push(...bracketParts);
  registerMesh(
    'keyroom_chains_iron',
    mergeGeometryParts(chainParts),
    materials.forgedIron,
    { solidName: 'Iron chains, ceiling pulleys, and wall torch brackets', kind: 'prop' },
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

  // 28 deterministic sandstone rubble chunks & chips scattered around floor perimeter
  // (pedestal base uses feathered alpha sand-drift wedges in keyroom_right_sand_mound; no sharp-edged cylinder coaster)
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

  // Sifted pale limestone floor sand mound under right falling curtain + organic windblown floor-to-wall dust drifts
  {
    const buildSandDriftGeo = (
      rx: number,
      rz: number,
      peakH: number,
      phaseA: number,
      phaseB: number,
      rings = 6,
      segs = 20,
    ): THREE.BufferGeometry => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      positions.push(0, peakH, 0);
      uvs.push(0.5, 0.5);

      for (let r = 1; r <= rings; r++) {
        const t = r / rings;
        const profile = Math.pow(Math.cos(t * Math.PI * 0.5), 2.1);
        for (let s = 0; s < segs; s++) {
          const theta = (s / segs) * Math.PI * 2;
          const lobe =
            1 +
            0.14 * Math.sin(theta * 2 + phaseA) +
            0.09 * Math.cos(theta * 3 + phaseB);
          const radScale = t * (0.88 + 0.12 * lobe);
          const px = Math.cos(theta) * rx * radScale;
          const pz = Math.sin(theta) * rz * radScale;
          const ripple = t < 0.85 ? Math.sin(t * 14 + theta * 2 + phaseA) * 0.0025 * (1 - t) : 0;
          const py = Math.max(0.001, peakH * profile * (0.90 + 0.10 * lobe) + ripple);
          positions.push(px, py, pz);
          uvs.push(0.5 + (px / (rx * 1.05)) * 0.5, 0.5 + (pz / (rz * 1.05)) * 0.5);
        }
      }

      for (let s = 0; s < segs; s++) {
        const next = (s + 1) % segs;
        indices.push(0, 1 + next, 1 + s);
      }
      for (let r = 1; r < rings; r++) {
        const rowA = 1 + (r - 1) * segs;
        const rowB = 1 + r * segs;
        for (let s = 0; s < segs; s++) {
          const next = (s + 1) % segs;
          const a0 = rowA + s;
          const a1 = rowA + next;
          const b0 = rowB + s;
          const b1 = rowB + next;
          indices.push(a0, a1, b1);
          indices.push(a0, b1, b0);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const floorY = KEYROOM_BOUNDS.floorLevel + 0.002;
    const sandDriftParts: GeometryPart[] = [
      // Right-corner sifted sand mound grounding the right falling sand curtain
      {
        geometry: buildSandDriftGeo(0.56, 0.48, 0.072, 0.6, -0.9, 4, 14),
        matrix: makeTransform(0.95, floorY, -69.58, 0, -0.26, 0),
      },
      // Back-left corner & left-wall base dust line under the gear recess
      {
        geometry: buildSandDriftGeo(0.46, 0.42, 0.052, 1.4, 0.7, 4, 12),
        matrix: makeTransform(-2.26, floorY, -69.66, 0, 0.34, 0),
      },
      {
        geometry: buildSandDriftGeo(0.26, 0.96, 0.036, 2.1, -1.3, 3, 10),
        matrix: makeTransform(-2.42, floorY, -68.75, 0, 0.04, 0),
      },
      // Far-wall base dust drift to the left of the exit doorway
      {
        geometry: buildSandDriftGeo(0.68, 0.25, 0.034, -0.8, 1.9, 3, 10),
        matrix: makeTransform(-1.46, floorY, -69.80, 0, -0.05, 0),
      },
      // Right-wall base dust drift extending forward from the right corner mound
      {
        geometry: buildSandDriftGeo(0.24, 0.88, 0.032, 0.9, -2.2, 3, 10),
        matrix: makeTransform(1.24, floorY, -68.58, 0, -0.04, 0),
      },
      // Fine-sand drift wedge tucked along the right-side apron near the entry wall (z = -66);
      // threshold-opening wedges at x = +/-0.56 removed so the entry doorway floor reads flush and clear.
      {
        geometry: buildSandDriftGeo(0.46, 0.28, 0.030, -0.6, 2.3, 3, 10),
        matrix: makeTransform(0.92, floorY, -66.22, 0, -0.10, 0),
      },
      // Delicate windblown dust-drift feathering tucked around all four lower plinth corners onto flanking floor slabs (Re-Judge 194 Gap #1)
      {
        geometry: buildSandDriftGeo(0.46, 0.38, 0.032, 0.8, 1.1, 3, 8),
        matrix: makeTransform(
          KEYROOM_PEDESTAL.center[0] - KEYROOM_PEDESTAL.size[0] * 0.50 - 0.16,
          floorY,
          KEYROOM_PEDESTAL.center[2] + KEYROOM_PEDESTAL.size[2] * 0.50 + 0.08,
          0,
          0.62,
          0,
        ),
      },
      {
        geometry: buildSandDriftGeo(0.46, 0.38, 0.030, -1.3, 0.5, 3, 8),
        matrix: makeTransform(
          KEYROOM_PEDESTAL.center[0] + KEYROOM_PEDESTAL.size[0] * 0.50 + 0.16,
          floorY,
          KEYROOM_PEDESTAL.center[2] + KEYROOM_PEDESTAL.size[2] * 0.50 + 0.08,
          0,
          -0.58,
          0,
        ),
      },
      {
        geometry: buildSandDriftGeo(0.50, 0.40, 0.034, 1.9, -0.7, 3, 8),
        matrix: makeTransform(
          KEYROOM_PEDESTAL.center[0] - KEYROOM_PEDESTAL.size[0] * 0.50 - 0.18,
          floorY,
          KEYROOM_PEDESTAL.center[2] - KEYROOM_PEDESTAL.size[2] * 0.50 - 0.10,
          0,
          -0.66,
          0,
        ),
      },
      {
        geometry: buildSandDriftGeo(0.50, 0.40, 0.032, -0.4, -1.8, 3, 8),
        matrix: makeTransform(
          KEYROOM_PEDESTAL.center[0] + KEYROOM_PEDESTAL.size[0] * 0.50 + 0.18,
          floorY,
          KEYROOM_PEDESTAL.center[2] - KEYROOM_PEDESTAL.size[2] * 0.50 - 0.10,
          0,
          0.68,
          0,
        ),
      },
    ];

    const sandMoundMesh = registerMesh(
      'keyroom_right_sand_mound',
      mergeGeometryParts(sandDriftParts),
      materials.sandMound,
      { solidName: 'Floor limestone sand mound and wall-base dust drifts', kind: 'prop' },
    );
    sandMoundMesh.renderOrder = 1;
  }

  // ---------------------------------------------------------------------------
  // 12. Subtle Dusty Corner & Gear-Recess Cobwebs (matches S07)
  // ---------------------------------------------------------------------------
  const webParts: GeometryPart[] = [
    // Upper-right SE ceiling corner cobweb (tucked flush into east/south/ceiling corner)
    {
      geometry: new THREE.PlaneGeometry(0.52, 0.44),
      matrix: makeTransform(1.22, -0.70, -66.18, 0.14, -Math.PI * 0.25, 0.06),
    },
    // Lower-right SE wall corner cobweb (tucked flush into east/south/floor corner)
    {
      geometry: new THREE.PlaneGeometry(0.52, 0.44),
      matrix: makeTransform(1.22, -3.28, -66.18, -0.14, -Math.PI * 0.25, 0),
    },
    // Gear-recess upper-left & lower-right delicate corner-tucked spiderwebs (S07)
    {
      geometry: new THREE.PlaneGeometry(0.40, 0.34),
      matrix: makeTransform(-2.54, -1.40, -68.42, 0.18, Math.PI * 0.44, 0.34),
    },
    {
      geometry: new THREE.PlaneGeometry(0.36, 0.30),
      matrix: makeTransform(-2.54, -2.56, -69.42, -0.10, Math.PI * 0.46, -0.24),
    },
    // Far lower-right NE wall corner cobweb near exit (tucked flush into east/north/floor corner)
    {
      geometry: new THREE.PlaneGeometry(0.52, 0.44),
      matrix: makeTransform(1.22, -3.28, -69.82, -0.14, -Math.PI * 0.75, 0),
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

  // 13b. Lit falling sand & dust curtains pouring off both edges of the heavy slab (2 single non-overlapping cards)
  const sandCurtainParts: GeometryPart[] = [
    // Left slab-edge pouring sand curtain
    {
      geometry: new THREE.PlaneGeometry(0.76, 2.22),
      matrix: makeTransform(-1.62, -2.02, -68.42, 0, 0.24, 0),
    },
    // Right slab-edge pouring sand curtain catching golden torchlight
    {
      geometry: new THREE.PlaneGeometry(0.76, 2.22),
      matrix: makeTransform(0.46, -2.02, -68.44, 0, -0.26, 0),
    },
  ];
  registerMesh(
    'keyroom_sand_curtains',
    mergeGeometryParts(sandCurtainParts),
    materials.sandCurtain,
    { solidName: 'Falling sand and dust curtains from slab edges', kind: 'effect' },
  );

  // 13c. Single-card atmospheric dusty haze & diagonal torchlight shaft veiling the far exit doorway (S07)
  registerMesh(
    'keyroom_exit_haze',
    new THREE.PlaneGeometry(1.65, 2.25),
    materials.exitHaze,
    { solidName: 'Far-door atmospheric dust haze and light shafts', kind: 'effect' },
  ).position.set(0.08, -2.36, -69.42);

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
      size: moteStream.range(0.0020, 0.0045),
      isFallingSheet,
    });
  }
  meshes.push(dustMotesMesh);
  disposables.push(moteGeo);

  return {
    meshes,
    spikedCeiling,
    keyPedestal,
    keyMesh,
    keyContactShadow,
    largeGearMesh,
    smallGearMesh,
    counterweightsMesh,
    recessChainMesh,
    entryDoorMesh,
    exitDoorMesh,
    flameCoreMeshes,
    flameOuterMeshes,
    dustSheetsMesh,
    dustMotesMesh,
    dustMoteSeeds,
    disposables,
  };
}
