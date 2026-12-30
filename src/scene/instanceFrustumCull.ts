import * as THREE from 'three';

const SCAN_EVERY_FRAMES = 30;
const FAR_TORCH_DETAIL_DIST_M = 13.0;
const FAR_TORCH_DETAIL_DIST_SQ = FAR_TORCH_DETAIL_DIST_M * FAR_TORCH_DETAIL_DIST_M;

/**
 * Secondary fine-detail torch flame layers that are sub-pixel beyond 13 m in Quest-class rough tier.
 * Primary flame layers (outer, mid, core, glow_ball) remain active at all distances.
 */
const SECONDARY_TORCH_DETAIL_NAMES = new Set<string>([
  'gallery_torch_flame_lick',
  'gallery_torch_flame_lick2',
  'gallery_torch_smoke',
  'gallery_torch_haze',
  'gallery_torch_soot_arc',
]);

const ESCAPE_TRACKED_NAMES = new Set<string>([
  'escape_falling_ceiling_chunks',
  'escape_falling_rubble_blocks',
]);

interface SavedAttr {
  readonly attr: THREE.InstancedBufferAttribute;
  readonly itemSize: number;
  saved: Float32Array;
}

interface TrackedInstanced {
  readonly mesh: THREE.InstancedMesh;
  readonly isSecondaryTorchDetail: boolean;
  readonly padM: number;
  savedMatrix: Float32Array;
  savedColor: Float32Array | null;
  savedCount: number;
  savedVisible: boolean;
  savedAttrs: SavedAttr[];
  compacted: boolean;
}

function areaIdOf(obj: THREE.Object3D): string | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const id = cur.userData?.areaId;
    if (typeof id === 'string' && id.length > 0) return id;
    cur = cur.parent;
  }
  return null;
}

function shouldTrackInstanced(mesh: THREE.InstancedMesh): boolean {
  if (ESCAPE_TRACKED_NAMES.has(mesh.name)) return true;
  if (mesh.name.startsWith('gallery_')) return true;
  return areaIdOf(mesh) === '7';
}

const _frustumPool: THREE.Frustum[] = [];
const _projScreen = new THREE.Matrix4();
const _instMat = new THREE.Matrix4();
const _worldMat = new THREE.Matrix4();
const _sphere = new THREE.Sphere();
const _camPos = new THREE.Vector3();

export interface InstanceFrustumCuller {
  scanIfNeeded(scene: THREE.Scene): void;
  cull(camera: THREE.Camera, roughDetailCull: boolean): void;
  settle(): void;
  dispose(): void;
}

/**
 * Per-frame per-instance frustum culler for large Gallery and Escape InstancedMeshes
 * (18 pillars, 16 nine-layer torch fires, tomb-wide falling rubble).
 * Compacts only in-frustum instances (plus all InstancedBufferAttributes such as aLmRect / aUvOff)
 * before render and restores canonical slot order unconditionally in `settle()`.
 */
export function createInstanceFrustumCuller(): InstanceFrustumCuller {
  const tracked: TrackedInstanced[] = [];
  const seen = new Set<THREE.InstancedMesh>();
  const compactedThisFrame: TrackedInstanced[] = [];
  let framesSinceScan = SCAN_EVERY_FRAMES;
  let disposed = false;

  const ensureSavedCapacity = (entry: TrackedInstanced, count: number): void => {
    const matLen = count * 16;
    if (entry.savedMatrix.length < matLen) {
      entry.savedMatrix = new Float32Array(matLen);
    }
    if (entry.mesh.instanceColor) {
      const colLen = count * 3;
      if (!entry.savedColor || entry.savedColor.length < colLen) {
        entry.savedColor = new Float32Array(colLen);
      }
    }
    // Sync any InstancedBufferAttributes on the geometry (e.g. aLmRect, aUvOff)
    const attrs = entry.mesh.geometry?.attributes;
    if (attrs) {
      const found: SavedAttr[] = [];
      for (const key in attrs) {
        const a = attrs[key];
        if (a && (a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) {
          const iba = a as THREE.InstancedBufferAttribute;
          const prev = entry.savedAttrs.find((s) => s.attr === iba);
          const need = count * iba.itemSize;
          if (prev) {
            if (prev.saved.length < need) prev.saved = new Float32Array(need);
            found.push(prev);
          } else {
            found.push({ attr: iba, itemSize: iba.itemSize, saved: new Float32Array(need) });
          }
        }
      }
      entry.savedAttrs = found;
    }
  };

  const restoreEntry = (entry: TrackedInstanced): void => {
    if (!entry.compacted) return;
    const { mesh, savedCount, savedVisible } = entry;
    const matArr = mesh.instanceMatrix.array as Float32Array;
    matArr.set(entry.savedMatrix.subarray(0, savedCount * 16), 0);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor && entry.savedColor) {
      const colArr = mesh.instanceColor.array as Float32Array;
      colArr.set(entry.savedColor.subarray(0, savedCount * 3), 0);
      mesh.instanceColor.needsUpdate = true;
    }
    for (let k = 0; k < entry.savedAttrs.length; k += 1) {
      const sa = entry.savedAttrs[k]!;
      const arr = sa.attr.array as Float32Array;
      arr.set(sa.saved.subarray(0, savedCount * sa.itemSize), 0);
      sa.attr.needsUpdate = true;
    }
    mesh.count = savedCount;
    mesh.visible = savedVisible;
    entry.compacted = false;
  };

  const settle = (): void => {
    for (let i = 0; i < compactedThisFrame.length; i += 1) {
      restoreEntry(compactedThisFrame[i]!);
    }
    compactedThisFrame.length = 0;
  };

  const scanIfNeeded = (scene: THREE.Scene): void => {
    if (disposed) return;
    framesSinceScan += 1;
    if (framesSinceScan < SCAN_EVERY_FRAMES && tracked.length > 0) return;
    framesSinceScan = 0;
    scene.traverse((obj) => {
      if (!(obj instanceof THREE.InstancedMesh)) return;
      if (seen.has(obj)) return;
      if (!shouldTrackInstanced(obj)) return;
      seen.add(obj);
      const isSecondaryTorchDetail = SECONDARY_TORCH_DETAIL_NAMES.has(obj.name);
      const isTorchShape = obj.name.startsWith('gallery_torch_');
      tracked.push({
        mesh: obj,
        isSecondaryTorchDetail,
        padM: isTorchShape ? 1.0 : 0.65,
        savedMatrix: new Float32Array(0),
        savedColor: null,
        savedCount: 0,
        savedVisible: true,
        savedAttrs: [],
        compacted: false,
      });
    });
  };

  const isVisibleInTree = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  };

  const cull = (camera: THREE.Camera, roughDetailCull: boolean): void => {
    if (disposed) return;
    settle();
    camera.updateMatrixWorld();
    _camPos.setFromMatrixPosition(camera.matrixWorld);

    const arrCam = camera as THREE.ArrayCamera;
    const subCams: readonly THREE.Camera[] =
      arrCam.isArrayCamera && Array.isArray(arrCam.cameras) && arrCam.cameras.length > 0
        ? arrCam.cameras
        : [camera];

    while (_frustumPool.length < subCams.length) _frustumPool.push(new THREE.Frustum());
    for (let i = 0; i < subCams.length; i += 1) {
      const c = subCams[i]!;
      c.updateMatrixWorld();
      _projScreen.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
      _frustumPool[i]!.setFromProjectionMatrix(_projScreen);
    }

    for (let t = 0; t < tracked.length; t += 1) {
      const entry = tracked[t]!;
      const mesh = entry.mesh;
      const count = mesh.count;
      if (count <= 1 || !isVisibleInTree(mesh)) continue;
      const geom = mesh.geometry;
      if (!geom) continue;
      if (!geom.boundingSphere) geom.computeBoundingSphere();
      const baseSphere = geom.boundingSphere;
      if (!baseSphere || baseSphere.radius <= 0) continue;

      const matArr = mesh.instanceMatrix.array as Float32Array;
      const keepIndices: number[] = [];
      const checkFarDetail = roughDetailCull && entry.isSecondaryTorchDetail;

      for (let i = 0; i < count; i += 1) {
        const o = i * 16;
        // Skip zero-scale / disabled slots cleanly
        const sxSq = matArr[o]! * matArr[o]! + matArr[o + 1]! * matArr[o + 1]! + matArr[o + 2]! * matArr[o + 2]!;
        const sySq = matArr[o + 4]! * matArr[o + 4]! + matArr[o + 5]! * matArr[o + 5]! + matArr[o + 6]! * matArr[o + 6]!;
        const szSq = matArr[o + 8]! * matArr[o + 8]! + matArr[o + 9]! * matArr[o + 9]! + matArr[o + 10]! * matArr[o + 10]!;
        if (sxSq + sySq + szSq < 1e-10) continue;

        _instMat.fromArray(matArr, o);
        _worldMat.multiplyMatrices(mesh.matrixWorld, _instMat);
        _sphere.copy(baseSphere).applyMatrix4(_worldMat);
        _sphere.radius += entry.padM;

        if (checkFarDetail && _sphere.center.distanceToSquared(_camPos) > FAR_TORCH_DETAIL_DIST_SQ) {
          continue;
        }

        let inAnyEye = false;
        for (let f = 0; f < subCams.length; f += 1) {
          if (_frustumPool[f]!.intersectsSphere(_sphere)) {
            inAnyEye = true;
            break;
          }
        }
        if (inAnyEye) keepIndices.push(i);
      }

      if (keepIndices.length === count) continue;

      ensureSavedCapacity(entry, count);
      entry.savedCount = count;
      entry.savedVisible = mesh.visible;
      entry.savedMatrix.set(matArr.subarray(0, count * 16), 0);

      const colArr = mesh.instanceColor ? (mesh.instanceColor.array as Float32Array) : null;
      if (colArr && entry.savedColor) {
        entry.savedColor.set(colArr.subarray(0, count * 3), 0);
      }
      for (let k = 0; k < entry.savedAttrs.length; k += 1) {
        const sa = entry.savedAttrs[k]!;
        sa.saved.set((sa.attr.array as Float32Array).subarray(0, count * sa.itemSize), 0);
      }

      const newCount = keepIndices.length;
      if (newCount === 0) {
        mesh.count = 0;
        mesh.visible = false;
      } else {
        for (let dst = 0; dst < newCount; dst += 1) {
          const src = keepIndices[dst]!;
          if (src === dst) continue;
          const srcO = src * 16;
          const dstO = dst * 16;
          for (let j = 0; j < 16; j += 1) matArr[dstO + j] = entry.savedMatrix[srcO + j]!;
          if (colArr && entry.savedColor) {
            const sc = src * 3;
            const dc = dst * 3;
            colArr[dc] = entry.savedColor[sc]!;
            colArr[dc + 1] = entry.savedColor[sc + 1]!;
            colArr[dc + 2] = entry.savedColor[sc + 2]!;
          }
          for (let k = 0; k < entry.savedAttrs.length; k += 1) {
            const sa = entry.savedAttrs[k]!;
            const arr = sa.attr.array as Float32Array;
            const sz = sa.itemSize;
            const saSrc = src * sz;
            const saDst = dst * sz;
            for (let j = 0; j < sz; j += 1) arr[saDst + j] = sa.saved[saSrc + j]!;
          }
        }
        mesh.count = newCount;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        for (let k = 0; k < entry.savedAttrs.length; k += 1) {
          entry.savedAttrs[k]!.attr.needsUpdate = true;
        }
      }

      entry.compacted = true;
      compactedThisFrame.push(entry);
    }
  };

  const dispose = (): void => {
    settle();
    tracked.length = 0;
    seen.clear();
    disposed = true;
  };

  return { scanIfNeeded, cull, settle, dispose };
}
