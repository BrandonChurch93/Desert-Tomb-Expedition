import * as THREE from 'three';

/**
 * Gallery-only rough-tier per-instance frustum culling for distributed architecture InstancedMeshes
 * (`arch_pillar`, `arch_torch`, `arch_cobweb`).
 *
 * Why this exists:
 * - Those InstancedMeshes set `frustumCulled = false` so the whole hall stays drawn regardless of
 *   the base geometry's local origin, which leaves all 18 pillars (54,720 tris), 16 torches
 *   (9,344 tris), and 10 cobwebs (960 tris) rendered even when most or all instances lie behind
 *   the camera (for example while turning toward or walking back to the doorway).
 * - In `rough` tier, packing only frustum-intersecting instances (with a conservative world-space
 *   padding margin) drops behind-camera and off-frustum triangles with zero visual change and zero
 *   extra draw calls (and saves 1-2 draw calls when an entire part is behind the camera).
 * - In `film` tier (and whenever the 360-degree room env-capture refreshes), all instances are
 *   restored bit-for-bit from immutable snapshots.
 */

export const ROUGH_FRUSTUM_ARCH_PARTS: ReadonlySet<string> = new Set([
  'pillar',
  'torch',
  'cobweb',
]);

/** Conservative world-space expansion (metres) around each instance's bounding box. */
export const ROUGH_FRUSTUM_PADDING_M = 0.65;

export interface RoughFrustumEntry {
  readonly partName: string;
  readonly mesh: THREE.InstancedMesh;
  readonly totalCount: number;
  readonly origMatrices: Float32Array;
  readonly origLmRects: Float32Array | null;
  readonly origUvOffs: Float32Array | null;
  readonly worldBoxes: readonly THREE.Box3[];
  lastKey: string;
}

export interface GalleryRoughFrustumController {
  readonly entries: readonly RoughFrustumEntry[];
  readonly update: (camera: THREE.Camera, tier: string) => void;
  readonly restoreAll: () => void;
}

function buildEntry(partName: string, mesh: THREE.InstancedMesh): RoughFrustumEntry | null {
  const totalCount = mesh.count;
  if (totalCount <= 1) return null;

  const geom = mesh.geometry;
  if (!geom.boundingBox) geom.computeBoundingBox();
  const localBox = geom.boundingBox;
  if (!localBox || localBox.isEmpty()) return null;

  const origMatrices = new Float32Array(mesh.instanceMatrix.array as Float32Array);
  const lmAttr = geom.getAttribute('aLmRect') as THREE.InstancedBufferAttribute | undefined;
  const uvAttr = geom.getAttribute('aUvOff') as THREE.InstancedBufferAttribute | undefined;
  const origLmRects = lmAttr ? new Float32Array(lmAttr.array as Float32Array) : null;
  const origUvOffs = uvAttr ? new Float32Array(uvAttr.array as Float32Array) : null;

  const mat = new THREE.Matrix4();
  const worldBoxes: THREE.Box3[] = [];
  for (let i = 0; i < totalCount; i++) {
    mat.fromArray(origMatrices, i * 16);
    const wb = localBox.clone().applyMatrix4(mat);
    wb.expandByScalar(ROUGH_FRUSTUM_PADDING_M);
    worldBoxes.push(wb);
  }

  return {
    partName,
    mesh,
    totalCount,
    origMatrices,
    origLmRects,
    origUvOffs,
    worldBoxes,
    lastKey: 'ALL',
  };
}

function applyAllInstances(entry: RoughFrustumEntry): void {
  if (entry.lastKey === 'ALL' && entry.mesh.count === entry.totalCount && entry.mesh.visible) return;
  (entry.mesh.instanceMatrix.array as Float32Array).set(entry.origMatrices);
  entry.mesh.instanceMatrix.needsUpdate = true;

  const lmAttr = entry.mesh.geometry.getAttribute('aLmRect') as THREE.InstancedBufferAttribute | undefined;
  if (lmAttr && entry.origLmRects) {
    (lmAttr.array as Float32Array).set(entry.origLmRects);
    lmAttr.needsUpdate = true;
  }
  const uvAttr = entry.mesh.geometry.getAttribute('aUvOff') as THREE.InstancedBufferAttribute | undefined;
  if (uvAttr && entry.origUvOffs) {
    (uvAttr.array as Float32Array).set(entry.origUvOffs);
    uvAttr.needsUpdate = true;
  }

  entry.mesh.count = entry.totalCount;
  entry.mesh.visible = true;
  entry.lastKey = 'ALL';
}

export function createGalleryRoughFrustumController(
  meshes: readonly THREE.InstancedMesh[],
): GalleryRoughFrustumController {
  const entries: RoughFrustumEntry[] = [];
  for (const mesh of meshes) {
    const partName = typeof mesh.userData?.part === 'string'
      ? mesh.userData.part
      : mesh.name.replace(/^arch_/, '');
    if (!ROUGH_FRUSTUM_ARCH_PARTS.has(partName)) continue;
    const entry = buildEntry(partName, mesh);
    if (entry) entries.push(entry);
  }

  const projScreenMatrix = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const visibleIndices: number[] = [];

  const restoreAll = (): void => {
    for (const entry of entries) applyAllInstances(entry);
  };

  const update = (camera: THREE.Camera, tier: string): void => {
    if (entries.length === 0) return;
    if (tier !== 'rough') {
      restoreAll();
      return;
    }

    camera.updateMatrixWorld();
    projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projScreenMatrix);

    for (const entry of entries) {
      visibleIndices.length = 0;
      for (let i = 0; i < entry.totalCount; i++) {
        if (frustum.intersectsBox(entry.worldBoxes[i]!)) {
          visibleIndices.push(i);
        }
      }

      if (visibleIndices.length === entry.totalCount) {
        applyAllInstances(entry);
        continue;
      }

      const key = visibleIndices.join(',');
      if (key === entry.lastKey) continue;

      const matDst = entry.mesh.instanceMatrix.array as Float32Array;
      const lmAttr = entry.mesh.geometry.getAttribute('aLmRect') as THREE.InstancedBufferAttribute | undefined;
      const uvAttr = entry.mesh.geometry.getAttribute('aUvOff') as THREE.InstancedBufferAttribute | undefined;
      const lmDst = lmAttr ? (lmAttr.array as Float32Array) : null;
      const uvDst = uvAttr ? (uvAttr.array as Float32Array) : null;

      for (let slot = 0; slot < visibleIndices.length; slot++) {
        const src = visibleIndices[slot]!;
        matDst.set(entry.origMatrices.subarray(src * 16, src * 16 + 16), slot * 16);
        if (lmDst && entry.origLmRects) {
          lmDst.set(entry.origLmRects.subarray(src * 4, src * 4 + 4), slot * 4);
        }
        if (uvDst && entry.origUvOffs) {
          uvDst.set(entry.origUvOffs.subarray(src * 2, src * 2 + 2), slot * 2);
        }
      }

      entry.mesh.instanceMatrix.needsUpdate = true;
      if (lmAttr && entry.origLmRects) lmAttr.needsUpdate = true;
      if (uvAttr && entry.origUvOffs) uvAttr.needsUpdate = true;
      entry.mesh.count = visibleIndices.length;
      entry.mesh.visible = visibleIndices.length > 0;
      entry.lastKey = key;
    }
  };

  return { entries, update, restoreAll };
}
