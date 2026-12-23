// Pure Three.js procedural geometry builders for Area 3 (The entry ramp / entry corridor).
// Deterministic from SeededRandom, low-draw-call merged & instanced staging meshes (stand-in), zero bpy.
// The ramp itself is the made ramp (src/world/ramp/loader.ts); only the few meshes below are still made in code.

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { createTorchPlumeGeometry } from '../shared/softFlames';
import { SeededRandom } from '../../core/random';
import type { RampMaterials } from './materials';
import {
  getRampTierConfig,
  RAMP_AREA_ID,
  RAMP_BOUNDS,
  RAMP_FOOT_WALL_SOLIDS,
  RAMP_TILT_X_RAD,
  RAMP_UNIT,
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

  // Ruling 538rp (494rz): the floor, the sand, the ceiling, the side walls, the friezes, the raised stone, the dart
  // holes, the brazier with its embers, the iron and the rubble were built here in code and sat hidden behind the
  // made ramp (src/world/ramp/loader.ts). In play they could never be drawn, so they are no longer built. What is
  // left is listed in src/world/ramp/fallbackRows538rp.test.ts, which fails if one comes back.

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

  // 6. Two sculpted gilded rayed sun discs per wall above the standing figures (world/inventory.json)
  const goldDiscParts: GeometryPart[] = [];
  for (const side of [-1, 1] as const) {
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
  const goldDiscGeom = mergeGeometryParts(goldDiscParts);
  disposables.push(goldDiscGeom);
  meshes.push(
    tagMesh(new THREE.Mesh(goldDiscGeom, materials.hammeredGold), 'ramp_gilded_sun_discs', 'prop'),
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
  const moteGeom = createSoftMoteGeometry(0.0058);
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
      scale: i < shaftCount ? moteRng.range(0.42, 0.88) : moteRng.range(0.45, 0.96),
    });
  }
  meshes.push(dustMotes);

  return {
    meshes,
    flameCores,
    flameOuters,
    daylightShaftMesh,
    dustMotes,
    dustMoteSeeds,
    disposables,
  };
}
