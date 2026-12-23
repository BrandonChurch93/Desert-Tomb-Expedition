// Pure Three.js procedural geometry builders for Area 3 (The entry ramp / entry corridor).
// Deterministic from SeededRandom, low-draw-call merged & instanced staging meshes (stand-in), zero bpy.
// The ramp itself is the made ramp (src/world/ramp/loader.ts); only the dust below is still made in code (the made
// dust card adopts it, src/world/ramp/dustMoteCard.ts).

import * as THREE from 'three';
import { createSoftMoteGeometry } from '../shared/softMotes';
import { SeededRandom } from '../../core/random';
import type { RampMaterials } from './materials';
import { getRampTierConfig, RAMP_AREA_ID, RAMP_UNIT, rampSurfacePoint, type RampTier } from './spec';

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
  readonly dustMotes: THREE.InstancedMesh;
  readonly dustMoteSeeds: readonly DustMoteSeed[];
  readonly disposables: Array<{ dispose(): void }>;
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
  // made ramp (src/world/ramp/loader.ts). In play they could never be drawn, so they are no longer built. The wall
  // at the ramp's foot, the two cone-flame meshes and the webs went the same way by Ruling 538rz: the corridors, the
  // sculpted flames (./flame.ts, ./wallTorchLoader.ts) and the made webs (./loader.ts) are what is drawn. None of
  // the fifteen is built; src/world/ramp/fallbackRows538rp.test.ts fails if one comes back.
  // The sun discs, the clay jars and the daylight shafts made in code (the three of Ruling 538ro part B item 3) are
  // not built either: the made ramp brings its own, and they left the scene the moment it was in.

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
    dustMotes,
    dustMoteSeeds,
    disposables,
  };
}
