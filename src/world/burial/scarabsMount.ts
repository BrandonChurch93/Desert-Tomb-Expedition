// Area 8 (The burial chamber) scarabs, mounted: reuses the Blender-authored tomb scarab
// (`treasury.scarabs` GLB + 3 PBR maps from `src/world/treasury/scarabsAsset.ts`) in one
// InstancedMesh (1 draw call, +0 B on disk). With no browser page (Node tests) nothing is
// loaded and no stand-in mesh is added.
import * as THREE from 'three';
import { sectionLoadRetry } from '../../core/sectionLoadRetry';
import { defaultBlenderAssetIo, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_SCARAB_ALBEDO,
  TREASURY_SCARAB_GLB,
  TREASURY_SCARAB_NORMAL,
  TREASURY_SCARAB_ORM,
} from '../treasury/scarabsAsset';
import { BURIAL_UNIT } from './spec';
import { BURIAL_SCARABS, burialScarabPose } from './scarabs';

export const BURIAL_SCARABS_PART_ID = 'treasury.scarabs' as const;
export const BURIAL_SCARABS_MESH_NAME = 'burial_scarabs' as const;

export interface BurialScarabsHandle {
  readonly mesh: THREE.InstancedMesh;
  /** Updates all 5 scarab instance transforms at walk time `t`; `scatterStartTime` is null while dark. */
  update(t: number, scatterStartTime: number | null): void;
  dispose(): void;
}

/** Loads the scarab GLB + PBR maps and mounts the 5 Burial scarabs into `group`. Null in Node without `io` or on load failure. */
export async function attachBurialScarabs(
  group: THREE.Group,
  io: BlenderAssetIo | null | undefined,
  isCurrent: () => boolean,
): Promise<BurialScarabsHandle | null> {
  const activeIo = io ?? defaultBlenderAssetIo();
  if (!activeIo) return null;

  const reads = await Promise.allSettled([
    activeIo.loadGlb(TREASURY_SCARAB_GLB),
    activeIo.loadTexture(TREASURY_SCARAB_ALBEDO),
    activeIo.loadTexture(TREASURY_SCARAB_NORMAL),
    activeIo.loadTexture(TREASURY_SCARAB_ORM),
  ]);
  const maps = reads.slice(1).flatMap((r) => (r.status === 'fulfilled' ? [r.value as THREE.Texture] : []));
  const proto = reads[0].status === 'fulfilled' ? reads[0].value : null;

  let geometry: THREE.BufferGeometry | null = null;
  const protoMaterials = new Set<THREE.Material>();
  proto?.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    if (!geometry && node.geometry instanceof THREE.BufferGeometry) geometry = node.geometry;
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) if (m) protoMaterials.add(m);
  });
  for (const m of protoMaterials) m.dispose();

  const failed = reads.find((r) => r.status === 'rejected');
  if (failed || !geometry || maps.length !== 3 || !isCurrent()) {
    for (const t of maps) t.dispose();
    (geometry as THREE.BufferGeometry | null)?.dispose();
    if (failed && sectionLoadRetry() !== null) {
      throw (failed as PromiseRejectedResult).reason;
    }
    if (failed) console.warn('[burial] Scarabs asset not loaded; none is drawn.', (failed as PromiseRejectedResult).reason);
    return null;
  }

  const geom = geometry as THREE.BufferGeometry;
  const [albedo, normal, orm] = maps;
  albedo.colorSpace = THREE.SRGBColorSpace;
  for (const t of maps) t.flipY = false;
  const uv = geom.getAttribute('uv');
  if (uv && !geom.getAttribute('uv2')) geom.setAttribute('uv2', uv);

  const material = new THREE.MeshStandardMaterial({
    name: 'burial_scarab_pbr',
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

  const mesh = new THREE.InstancedMesh(geom, material, BURIAL_SCARABS.length);
  mesh.name = BURIAL_SCARABS_MESH_NAME;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.unit = BURIAL_UNIT;
  mesh.userData.partId = BURIAL_SCARABS_PART_ID;
  mesh.userData.isStandIn = false;
  mesh.userData.standin = false;

  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const mat = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const update = (t: number, scatterStartTime: number | null): void => {
    for (let i = 0; i < BURIAL_SCARABS.length; i++) {
      const pose = burialScarabPose(i, t, scatterStartTime);
      pos.set(pose.x, pose.y, pose.z);
      quat.setFromAxisAngle(yAxis, pose.yaw);
      scale.setScalar(BURIAL_SCARABS[i].scale * pose.shown);
      mat.compose(pos, quat, scale);
      mesh.setMatrixAt(i, mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0, null);
  group.add(mesh);

  let disposed = false;
  return {
    mesh,
    update,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      group.remove(mesh);
      mesh.dispose();
      geom.dispose();
      material.dispose();
      for (const t of maps) t.dispose();
    },
  };
}
