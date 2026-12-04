// Deterministic instanced limestone rubble chunks tucked tightly around the bases of the
// Gallery's 16 king plinths. Uses the plinths' own limestone material and baked-light
// rectangles (aLmRect) so every chip matches the hall's torchlight with zero extra draw calls.

import * as THREE from 'three';
import type { ArchPlacement } from './loader';

/** Half-extents of plinth.glb on X and Z (measured from public/assets/gallery/architecture/plinth.glb). */
export const PLINTH_HALF_X = 0.8;
export const PLINTH_HALF_Z = 0.6;
/** Gallery floor surface height in world coordinates (world/layout.json Area 7). */
export const GALLERY_FLOOR_Y = -3.5;

export interface RubbleChunkPlacement {
  readonly position: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
  readonly lightmapRect: readonly [number, number, number, number];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Compute deterministic rubble chunk transforms tucked along the aisle-facing and front/back
 * base edges of every plinth and broken plinth in the hall.
 */
export function computePlinthRubblePlacements(
  placements: readonly ArchPlacement[],
  seed = 7071,
): RubbleChunkPlacement[] {
  const rng = mulberry32(seed);
  const plinths = placements.filter((p) => p.part === 'plinth' || p.part === 'plinth_broken');
  const out: RubbleChunkPlacement[] = [];

  for (const p of plinths) {
    const [px, , pz] = p.position;
    // Left plinths sit at x < 0 (aisle is +X); right plinths sit at x > 0 (aisle is -X).
    const aisleDir = px < 0 ? 1 : -1;
    const isBroken = p.part === 'plinth_broken';
    const chunkCount = isBroken ? 9 : 6;

    for (let i = 0; i < chunkCount; i++) {
      // Cluster most rubble along the aisle-facing edge and front/back corners where LOOK shows them.
      let lx: number;
      let lz: number;
      if (i < 3) {
        // Along aisle-facing edge
        lx = aisleDir * (PLINTH_HALF_X + 0.04 + rng() * 0.24);
        lz = (rng() * 2 - 1) * (PLINTH_HALF_Z + 0.14);
      } else if (i < 5) {
        // Front (+Z) corner near aisle
        lx = aisleDir * (PLINTH_HALF_X - 0.35 + rng() * 0.58);
        lz = PLINTH_HALF_Z + 0.04 + rng() * 0.22;
      } else {
        // Back (-Z) corner or outer scatter (extra chunks on broken plinth)
        lx = aisleDir * (PLINTH_HALF_X - 0.3 + rng() * 0.55);
        lz = -(PLINTH_HALF_Z + 0.04 + rng() * 0.22);
      }

      const sx = 0.72 + rng() * 1.15;
      const sy = 0.48 + rng() * 0.62;
      const sz = 0.72 + rng() * 1.1;
      const baseRadius = 0.055;
      // Sand drifts rise ~0.10-0.12 m around plinth bases; nestle chunks cleanly on top of the sand.
      const sandLift = 0.105 + rng() * 0.025;
      const y = GALLERY_FLOOR_Y + sandLift + baseRadius * sy * 0.45;

      out.push({
        position: [px + lx, y, pz + lz],
        rotation: [rng() * Math.PI, rng() * Math.PI * 2, rng() * Math.PI],
        scale: [sx, sy, sz],
        lightmapRect: p.lightmapRect,
      });
    }
  }

  return out;
}

/**
 * Create a chiseled, faceted limestone rubble geometry with uv + uv1 attributes matching
 * the Gallery architecture shader (aLmRect + aUvOff).
 */
export function createLimestoneRubbleGeometry(): THREE.BufferGeometry {
  const geom = new THREE.DodecahedronGeometry(0.055, 0);
  const pos = geom.getAttribute('position');
  const rng = mulberry32(9137);
  // Deterministic vertex-position hash so coincident vertices stay welded
  const jitterByKey = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let factor = jitterByKey.get(key);
    if (factor === undefined) {
      factor = 0.78 + rng() * 0.44;
      jitterByKey.set(key, factor);
    }
    pos.setXYZ(i, x * factor, y * factor * 0.75, z * factor);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();

  // Ensure UV0 maps onto the clean limestone side region of plinth_albedo.png (u in [0.05..0.45], v in [0.55..0.92])
  const uv = geom.getAttribute('uv');
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, 0.05 + uv.getX(i) * 0.4, 0.55 + uv.getY(i) * 0.37);
    }
    uv.needsUpdate = true;
  }

  // Sample the aisle-facing lit face of each host plinth's baked lightmap rect (measured mean UV1 [0.779, 0.472] on plinth.glb +X)
  const uv1 = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv1[i * 2] = 0.78;
    uv1[i * 2 + 1] = 0.47;
  }
  geom.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
  return geom;
}

/**
 * Build the instanced rubble mesh tucked along all plinth bases.
 */
export function buildPlinthRubbleMesh(
  placements: readonly ArchPlacement[],
  plinthMaterial: THREE.Material,
): THREE.InstancedMesh | null {
  const chunks = computePlinthRubblePlacements(placements);
  if (chunks.length === 0) return null;

  const geom = createLimestoneRubbleGeometry();
  const mesh = new THREE.InstancedMesh(geom, plinthMaterial, chunks.length);
  mesh.name = 'arch_plinth_rubble';

  const rects = new Float32Array(chunks.length * 4);
  const offs = new Float32Array(chunks.length * 2);
  const dummy = new THREE.Object3D();

  chunks.forEach((c, i) => {
    dummy.position.set(c.position[0], c.position[1], c.position[2]);
    dummy.rotation.set(c.rotation[0], c.rotation[1], c.rotation[2]);
    dummy.scale.set(c.scale[0], c.scale[1], c.scale[2]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    rects.set(c.lightmapRect, i * 4);
    offs.set([0, 0], i * 2);
  });

  geom.setAttribute('aLmRect', new THREE.InstancedBufferAttribute(rects, 4));
  geom.setAttribute('aUvOff', new THREE.InstancedBufferAttribute(offs, 2));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData = {
    standin: false,
    builtBy: 'blender',
    areaId: '7',
    unit: 'gallery',
    part: 'plinth_rubble',
    partId: 'gallery.plinths-under-the-kings',
  };
  return mesh;
}
