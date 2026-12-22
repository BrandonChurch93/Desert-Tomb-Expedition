/**
 * Instanced small scorpions for Area 7 (Gallery of Kings), reusing Treasury's
 * Blender small-scorpion asset (`assets/treasury/small_scorpion.glb` + 3 PBR maps)
 * and Treasury's deterministic light-scatter pose math (1 InstancedMesh, 1 draw call,
 * zero extra asset bytes).
 */
import * as THREE from 'three';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from '../treasury/smallScorpionsAsset';
import { GALLERY_BOUNDS, GALLERY_UNIT } from './spec';
import { loadSection } from '../../core/sectionLoadRetry';
import { GALLERY_HALL_SECTION } from './sections';
import { loudInOneTry, readMadeFile } from './oneTry';

export interface GallerySmallScorpionSpec {
  readonly id: string;
  readonly homePos: readonly [number, number, number];
  readonly hidePos: readonly [number, number, number];
  readonly headingRad: number;
  readonly scale: number;
  readonly scatterDelayS: number;
  readonly scatterDurationS: number;
}

export interface GallerySmallScorpionPose {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

/**
 * Five small scorpions in the near-to-mid Gallery of Kings hall (Bays 1–3, north of
 * the giant scorpion fight at z = -96). Each starts well clear of the walker's central
 * path (|x| >= 0.85 m) and scatters outward into dark plinth/pillar-base shadows away
 * from Door 4 and the walker's torch, never crossing or touching the walker. Every hide spot
 * stays at least 0.30 m clear of every plinth box of the hall in `world/layout.json`
 * (checked in smallScorpions.test.ts).
 */
export const GALLERY_SMALL_SCORPIONS: readonly GallerySmallScorpionSpec[] = [
  {
    id: 'gallery_small_scorpion_1',
    homePos: [-0.85, GALLERY_BOUNDS.floorLevel, -72.8],
    hidePos: [-3.25, GALLERY_BOUNDS.floorLevel, -73.7],
    headingRad: 0.75,
    scale: 1.0,
    scatterDelayS: 0.06,
    scatterDurationS: 1.15,
  },
  {
    id: 'gallery_small_scorpion_2',
    homePos: [0.95, GALLERY_BOUNDS.floorLevel, -74.1],
    // South of 'Plinth, right 1' (0.50 m clear of its box in world/layout.json), the mirror of scorpion 3's spot.
    hidePos: [2.62, GALLERY_BOUNDS.floorLevel, -76.5],
    headingRad: -1.35,
    scale: 0.94,
    scatterDelayS: 0.14,
    scatterDurationS: 1.25,
  },
  {
    id: 'gallery_small_scorpion_3',
    homePos: [-1.15, GALLERY_BOUNDS.floorLevel, -75.8],
    hidePos: [-2.62, GALLERY_BOUNDS.floorLevel, -76.5],
    headingRad: 2.1,
    scale: 1.05,
    scatterDelayS: 0.22,
    scatterDurationS: 1.3,
  },
  {
    id: 'gallery_small_scorpion_4',
    homePos: [1.1, GALLERY_BOUNDS.floorLevel, -77.6],
    // In the gap north of 'Plinth, right 2' (0.40 m clear of its box in world/layout.json), not inside it.
    hidePos: [3.25, GALLERY_BOUNDS.floorLevel, -77.9],
    headingRad: -0.65,
    scale: 0.9,
    scatterDelayS: 0.1,
    scatterDurationS: 1.1,
  },
  {
    id: 'gallery_small_scorpion_5',
    homePos: [-0.9, GALLERY_BOUNDS.floorLevel, -79.4],
    hidePos: [-2.62, GALLERY_BOUNDS.floorLevel, -80.4],
    headingRad: 1.5,
    scale: 0.98,
    scatterDelayS: 0.18,
    scatterDurationS: 1.2,
  },
];

/**
 * Deterministic pose for a Gallery small scorpion, matching Treasury's scatter logic:
 * - Before light scatter (`scatterStartTime === null`): subtle in-place idle twitch at `homePos`.
 * - Once scattered (`scatterStartTime !== null`): staggered cubic ease-out scurry toward `hidePos`
 *   with smooth heading turn and decaying leg-scurry wiggle.
 */
export function computeGallerySmallScorpionPose(
  spec: GallerySmallScorpionSpec,
  index: number,
  t: number,
  scatterStartTime: number | null,
): GallerySmallScorpionPose {
  const floorY = GALLERY_BOUNDS.floorLevel;

  if (scatterStartTime === null) {
    const twitch = Math.sin(t * (1.8 + index * 0.4) + index * 2.1) * 0.04;
    const yaw = spec.headingRad + Math.sin(t * 0.9 + index * 1.7) * 0.14;
    return {
      x: spec.homePos[0] + twitch * 0.4,
      y: floorY,
      z: spec.homePos[2] + twitch * 0.3,
      yaw,
    };
  }

  const elapsed = Math.max(0, t - scatterStartTime - spec.scatterDelayS);
  const u = Math.min(1, elapsed / spec.scatterDurationS);
  const ease = 1 - Math.pow(1 - u, 3);
  const x = spec.homePos[0] + (spec.hidePos[0] - spec.homePos[0]) * ease;
  const z = spec.homePos[2] + (spec.hidePos[2] - spec.homePos[2]) * ease;

  const travelYaw = Math.atan2(spec.hidePos[2] - spec.homePos[2], spec.hidePos[0] - spec.homePos[0]);
  const turnBlend = Math.min(1, u / 0.2);
  let deltaYaw = travelYaw - spec.headingRad;
  while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
  while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
  const wiggle = u > 0 && u < 1 ? Math.sin(t * 18 + index * 2.3) * 0.16 * (1 - u) : 0;
  const yaw = spec.headingRad + deltaYaw * turnBlend + wiggle;

  return { x, y: floorY, z, yaw };
}

export interface GallerySmallScorpionsHandle {
  readonly object: THREE.Group;
  update(t: number, scatterStartTime?: number | null): void;
  dispose(): void;
}

export async function attachGallerySmallScorpions(
  group: THREE.Group,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<GallerySmallScorpionsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  let proto: THREE.Object3D | null = null;
  let albedo: THREE.Texture | null = null;
  let normal: THREE.Texture | null = null;
  let orm: THREE.Texture | null = null;

  try {
    // Ruling 538pa: in live play a refused file is asked for again without end, and the hall waits for it; where no
    // rule is set (capture, the film, tests) it is one try and the hall goes without them, as before.
    [proto, albedo, normal, orm] = await Promise.all([
      // Ruling 538ql: in one try in a page the model, refused or unreadable, fails the hall's load with its name
      loadSection(GALLERY_HALL_SECTION, () =>
        readMadeFile(TREASURY_SMALL_SCORPION_GLB, activeIo.loadGlb(TREASURY_SMALL_SCORPION_GLB)),
      ),
      loadSection(GALLERY_HALL_SECTION, () => activeIo.loadTexture(TREASURY_SMALL_SCORPION_ALBEDO)),
      loadSection(GALLERY_HALL_SECTION, () => activeIo.loadTexture(TREASURY_SMALL_SCORPION_NORMAL)),
      loadSection(GALLERY_HALL_SECTION, () => activeIo.loadTexture(TREASURY_SMALL_SCORPION_ORM)),
    ]);
  } catch (err) {
    console.warn('[gallery] Small scorpions asset not loaded:', err);
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    loudInOneTry(err);
    return null;
  }

  if (!isCurrent() || !proto || !albedo || !normal || !orm) {
    albedo?.dispose();
    normal?.dispose();
    orm?.dispose();
    return null;
  }

  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.flipY = false;
  normal.flipY = false;
  orm.flipY = false;

  const mat = new THREE.MeshStandardMaterial({
    name: 'gallery_small_scorpion_pbr',
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    aoMap: orm,
    aoMapIntensity: 0.9,
    roughnessMap: orm,
    roughness: 1.0,
    metalnessMap: orm,
    metalness: 1.0,
  });

  let sourceGeom: THREE.BufferGeometry | null = null;
  const origMaterials = new Set<THREE.Material>();
  proto.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      if (!sourceGeom && node.geometry instanceof THREE.BufferGeometry) {
        sourceGeom = node.geometry;
      }
      for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
        if (m) origMaterials.add(m);
      }
    }
  });
  for (const m of origMaterials) m.dispose();

  if (!sourceGeom) {
    mat.dispose();
    albedo.dispose();
    normal.dispose();
    orm.dispose();
    return null;
  }

  const geom = sourceGeom as THREE.BufferGeometry;
  const uv = geom.getAttribute('uv');
  if (uv && !geom.getAttribute('uv2')) {
    geom.setAttribute('uv2', uv);
  }

  const instanced = new THREE.InstancedMesh(geom, mat, GALLERY_SMALL_SCORPIONS.length);
  instanced.name = 'gallery_small_scorpions_instanced';
  instanced.castShadow = false;
  instanced.receiveShadow = true;
  instanced.frustumCulled = false;
  instanced.userData.unit = GALLERY_UNIT;
  instanced.userData.partId = 'gallery.small-scorpions';
  instanced.userData.isStandIn = false;

  const container = new THREE.Group();
  container.name = 'gallery_small_scorpions_blender';
  container.userData.unit = GALLERY_UNIT;
  container.userData.partId = 'gallery.small-scorpions';
  container.userData.isStandIn = false;
  container.add(instanced);

  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const update = (t: number, scatterStartTime: number | null = null): void => {
    for (let i = 0; i < GALLERY_SMALL_SCORPIONS.length; i++) {
      const s = GALLERY_SMALL_SCORPIONS[i]!;
      const pose = computeGallerySmallScorpionPose(s, i, t, scatterStartTime);
      tmpPos.set(pose.x, pose.y, pose.z);
      tmpQuat.setFromAxisAngle(yAxis, pose.yaw);
      tmpScale.setScalar(s.scale);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      instanced.setMatrixAt(i, tmpMat);
    }
    instanced.instanceMatrix.needsUpdate = true;
  };
  update(0, null);

  group.add(container);

  let disposed = false;
  return {
    object: container,
    update,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      group.remove(container);
      instanced.dispose();
      geom.dispose();
      mat.dispose();
      albedo?.dispose();
      normal?.dispose();
      orm?.dispose();
    },
  };
}
