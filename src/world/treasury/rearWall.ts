// Real 3D weathered rough-hewn rear limestone wall face for Area 4a (Side Treasury).
// Replaces the misplaced bright scorpion-panel tiling on the east back wall with a subtly
// displaced dark rough-hewn limestone rock face using the room's existing roughRockCeiling
// PBR maps (zero extra textures, zero shader-painted darkening, zero light/exposure/Hall impact).
import * as THREE from 'three';
import type { SeededRandom } from '../../core/random';
import { TREASURY_AREA_ID, TREASURY_BOUNDS, TREASURY_UNIT } from './spec';
import type { PbrTextureSet } from './textures';

export interface TreasuryRearWallResult {
  readonly mesh: THREE.Mesh;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshStandardMaterial;
  readonly triangles: number;
  readonly dispose: () => void;
}

/**
 * Builds a single continuous weathered rough-hewn limestone rear wall along the east back face
 * (x ~ 11.57, safely behind the back chest max x = 11.55) with subtle organic stone relief
 * displacement and dark hewn limestone PBR maps matching the room's rough rock ceiling.
 */
export function buildTreasuryRearWall(
  rng: SeededRandom,
  rockPbr: PbrTextureSet,
): TreasuryRearWallResult {
  const stream = rng.stream('treasury.rear_wall_v2');
  const xMax = TREASURY_BOUNDS.max[0]; // 11.6
  const yFloor = TREASURY_BOUNDS.floorLevel; // -3.5
  const yCeil = TREASURY_BOUNDS.ceilingLevel; // -0.9
  const zNorth = TREASURY_BOUNDS.min[2]; // -42.25
  const zSouth = TREASURY_BOUNDS.max[2]; // -37.25
  const roomW = zSouth - zNorth; // 5.0
  const roomH = yCeil - yFloor; // 2.6

  // Plane facing -x (into the treasury room), subdivided for real organic rock-face relief
  const segsZ = 24;
  const segsY = 14;
  const geo = new THREE.PlaneGeometry(roomW - 0.02, roomH - 0.01, segsZ, segsY);
  // Rotate from +Z normal to -X normal (facing west into Area 4a)
  geo.rotateY(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const localY = pos.getY(i);
    const localZ = pos.getZ(i);
    const u = (localZ + roomW * 0.5) / roomW; // 0 at north, 1 at south
    const v = (localY + roomH * 0.5) / roomH; // 0 at floor, 1 at ceiling

    // Subtle organic hewn-stone relief (0 at edges so wall meets floor/ceiling/side walls cleanly)
    const edgeMask = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * Math.sin(Math.max(0, Math.min(1, v)) * Math.PI);
    const courseWave = Math.sin(v * Math.PI * 10) * 0.008;
    const rockNoise = (stream.next() - 0.5) * 0.018;
    const dx = (courseWave + rockNoise) * edgeMask;

    // Place face at x = 11.572 + dx (strictly clear of back chest max x = 11.55)
    pos.setX(i, xMax - 0.028 + dx);
    pos.setY(i, (yFloor + yCeil) * 0.5 + localY);
    pos.setZ(i, (zNorth + zSouth) * 0.5 + localZ);

    // Subtle dusty-stone variation at full texture value (avoid double-darkening roughRockCeiling.map)
    const shade = 0.92 + 0.14 * (1 - v) + (stream.next() - 0.5) * 0.06;
    colors[i * 3] = Math.min(1, shade * 1.05);
    colors[i * 3 + 1] = Math.min(1, shade * 0.98);
    colors[i * 3 + 2] = Math.min(1, shade * 0.90);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({
    name: 'treasury_rear_rock_wall_mat',
    color: 0xffffff,
    vertexColors: true,
    map: rockPbr.map,
    roughnessMap: rockPbr.roughnessMap,
    bumpMap: rockPbr.bumpMap,
    bumpScale: 0.06,
    roughness: 0.94,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'treasury_rear_ashlar_wall';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData = {
    isStandIn: true,
    standin: true,
    areaId: TREASURY_AREA_ID,
    unit: TREASURY_UNIT,
  };

  const triangles = geo.index
    ? Math.floor(geo.index.count / 3)
    : Math.floor((geo.attributes.position?.count ?? 0) / 3);

  return {
    mesh,
    geometry: geo,
    material,
    triangles,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}
