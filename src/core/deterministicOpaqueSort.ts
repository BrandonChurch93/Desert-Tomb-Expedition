import * as THREE from 'three';

/**
 * Minimal shape of Three.js's internal RenderItem passed to WebGLRenderer.setOpaqueSort.
 * Matches Three.js r185 `painterSortStable(a, b)` in WebGLRenderLists.js.
 */
export interface OpaqueRenderItem {
  readonly id: number;
  readonly object: THREE.Object3D;
  readonly geometry: THREE.BufferGeometry | null;
  readonly material: THREE.Material;
  readonly groupOrder: number;
  readonly renderOrder: number;
  readonly z: number;
  readonly materialVariant?: number;
}

const MAT_RANK_FIELD = 'deterministicMatRank';
const OBJ_RANK_FIELD = 'deterministicObjRank';
const ASYNC_RANK_OFFSET = 1_000_000;

function textureKey(tex: unknown): string {
  if (!tex || typeof tex !== 'object') return '';
  const t = tex as THREE.Texture & {
    image?: { currentSrc?: string; src?: string; width?: number; height?: number };
    source?: { data?: { currentSrc?: string; src?: string; width?: number; height?: number } };
  };
  if (t.name) return t.name;
  const img = t.image ?? t.source?.data;
  if (!img) return '';
  if (typeof img.currentSrc === 'string' && img.currentSrc.length > 0) return img.currentSrc;
  if (typeof img.src === 'string' && img.src.length > 0) return img.src;
  if (typeof img.width === 'number' && typeof img.height === 'number') {
    return `${img.width}x${img.height}`;
  }
  return '';
}

/**
 * Static material identity key derived strictly from creation-time properties:
 * material type, name, explicit userData.sortKey, static side/alphaTest, static texture keys,
 * and static vertexColors/flatShading flags. Never reads runtime-animated uniforms, emissive,
 * opacity, or arrival-order material.id.
 */
export function computeMaterialKey(m: THREE.Material): string {
  const anyM = m as unknown as Record<string, any>;
  const mapKey = textureKey(anyM.map);
  const normalKey = textureKey(anyM.normalMap);
  const roughKey = textureKey(anyM.roughnessMap);
  const lightKey = textureKey(anyM.lightMap);
  const aoKey = textureKey(anyM.aoMap);
  const userTag = typeof anyM.userData?.sortKey === 'string' ? anyM.userData.sortKey : '';
  const vc = anyM.vertexColors ? '1' : '0';
  const flat = anyM.flatShading ? '1' : '0';
  return `${m.type}|${m.name || ''}|${userTag}|${m.side}|${m.alphaTest}|${vc}|${flat}|${mapKey}|${normalKey}|${roughKey}|${lightKey}|${aoKey}`;
}

function nodeLabel(obj: THREE.Object3D): string {
  if (obj.name) return obj.name;
  const partId = obj.userData?.partId;
  if (typeof partId === 'string' && partId.length > 0) return partId;
  const part = obj.userData?.part;
  if (typeof part === 'string' && part.length > 0) return part;
  const unit = obj.userData?.unit;
  if (typeof unit === 'string' && unit.length > 0) return `${unit}:${obj.type}`;
  return obj.type;
}

function staticGeometryFingerprint(obj: THREE.Object3D): string {
  const geo = (obj as THREE.Mesh).geometry;
  if (!geo) return '';
  const pos = geo.attributes?.position;
  const vCount = pos?.count ?? 0;
  const iCount = geo.index?.count ?? 0;
  let vHash = '';
  if (pos && vCount > 0) {
    const x0 = Math.round(pos.getX(0) * 1e3);
    const y0 = Math.round(pos.getY(0) * 1e3);
    const z0 = Math.round(pos.getZ(0) * 1e3);
    const last = vCount - 1;
    const x1 = Math.round(pos.getX(last) * 1e3);
    const y1 = Math.round(pos.getY(last) * 1e3);
    const z1 = Math.round(pos.getZ(last) * 1e3);
    vHash = `@${x0},${y0},${z0}:${x1},${y1},${z1}`;
  }
  const gName = geo.name ? `(${geo.name})` : '';
  return `#${vCount}/${iCount}${gName}${vHash}`;
}

/**
 * Static scene-path object identity key derived strictly from creation-time hierarchy names,
 * userData tags, and static local-space geometry fingerprints. Never reads animated transforms
 * (position/rotation/scale), visibility, uniforms, or arrival-order object.id.
 */
export function computeObjectKey(obj: THREE.Object3D): string {
  const segments: string[] = [];
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    let seg = nodeLabel(cur);
    const parent: THREE.Object3D | null = cur.parent;
    if (parent && parent.children.length > 1) {
      let sameCount = 0;
      let myOrd = 0;
      for (let i = 0; i < parent.children.length; i++) {
        const sib = parent.children[i];
        if (nodeLabel(sib) === seg) {
          if (sib === cur) myOrd = sameCount;
          sameCount++;
        }
      }
      if (sameCount > 1) {
        const fp = staticGeometryFingerprint(cur);
        seg = fp ? `${seg}${fp}[${myOrd}]` : `${seg}[${myOrd}]`;
      }
    }
    segments.push(seg);
    cur = parent;
  }
  segments.reverse();
  return segments.join('/');
}

export interface DeterministicOpaqueSortOptions {
  /**
   * When true, throws immediately if two distinct async objects share an identical objectKey.
   * Defaults to false so runtime render loops warn once per colliding pair and never throw;
   * tests may opt into strictCollisions: true.
   */
  readonly strictCollisions?: boolean;
}

export interface DeterministicOpaqueSorter {
  (a: OpaqueRenderItem, b: OpaqueRenderItem): number;
  /**
   * Snapshots every material and object currently in `root` (synchronous construction order)
   * with contiguous integer ranks `0..N-1` matching their exact creation order. Any material
   * or object arriving asynchronously afterward is ranked canonically at `1_000_000 + idx`
   * strictly from its static key, completely independent of async arrival order.
   */
  freezeSyncScene(root: THREE.Object3D): void;
}

/**
 * Deterministic opaque render-list comparator for Three.js WebGLRenderer.setOpaqueSort.
 *
 * Preserves Three.js r185's exact `painterSortStable` grouping keys:
 *   1. groupOrder
 *   2. renderOrder
 *   3. material (explicit integer rank: sync creation order for sync materials, canonical
 *      static-key order for async-arriving materials)
 *   4. materialVariant
 *   5. z (camera-space depth)
 *   6. object (explicit integer rank: sync creation order for sync objects, canonical
 *      static-scene-path order for async-arriving objects)
 *
 * Ranks are cached as plain integers on `userData` and re-ranked ONLY when an unseen async
 * material or object arrives. Steady-state sorting compares only integers.
 */
export function createDeterministicOpaqueSort(
  options: DeterministicOpaqueSortOptions = {},
): DeterministicOpaqueSorter {
  const strict = options.strictCollisions === true;
  const asyncMaterials: Array<{ mat: THREE.Material; key: string }> = [];
  const asyncObjects: Array<{ obj: THREE.Object3D; key: string }> = [];
  const asyncObjKeysByRoot = new WeakMap<THREE.Object3D, Map<string, THREE.Object3D>>();
  const warnedCollisionPairs = new Set<string>();
  const matRegistered = new WeakSet<THREE.Material>();
  const objRegistered = new WeakSet<THREE.Object3D>();

  const rootOf = (o: THREE.Object3D): THREE.Object3D => {
    let cur = o;
    while (cur.parent) cur = cur.parent;
    return cur;
  };

  const registerAsyncMaterial = (m: THREE.Material, owner?: THREE.Object3D): number => {
    let key = computeMaterialKey(m);
    // If an async material has no name and no textures, disambiguate deterministically via its owner's static objectKey
    if (!m.name && owner) {
      key = `${key}|owner:${computeObjectKey(owner)}`;
    }
    matRegistered.add(m);
    asyncMaterials.push({ mat: m, key });
    asyncMaterials.sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
    for (let i = 0; i < asyncMaterials.length; i++) {
      asyncMaterials[i].mat.userData[MAT_RANK_FIELD] = ASYNC_RANK_OFFSET + i;
    }
    return m.userData[MAT_RANK_FIELD] as number;
  };

  const registerAsyncObject = (o: THREE.Object3D): number => {
    const key = computeObjectKey(o);
    const root = rootOf(o);
    // Track key uniqueness per root scene so temporary offscreen scenes (e.g. PMREMGenerator quads)
    // never collide with each other or with the main scene while still failing loudly on any real
    // collision inside the same scene graph.
    let keyMap = asyncObjKeysByRoot.get(root);
    if (!keyMap) {
      keyMap = new Map<string, THREE.Object3D>();
      asyncObjKeysByRoot.set(root, keyMap);
    }
    const existing = keyMap.get(key);
    if (existing && existing !== o) {
      const msg = `[deterministicOpaqueSort] objectKey collision for "${key}" (objects id=${existing.id} and id=${o.id}). Give each distinct opaque mesh a unique name or path.`;
      if (strict) {
        throw new Error(msg);
      }
      const pairKey = `${Math.min(existing.id, o.id)}:${Math.max(existing.id, o.id)}`;
      if (!warnedCollisionPairs.has(pairKey)) {
        warnedCollisionPairs.add(pairKey);
        console.warn(msg);
      }
    }
    objRegistered.add(o);
    if (!existing) keyMap.set(key, o);
    asyncObjects.push({ obj: o, key });
    asyncObjects.sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
    for (let i = 0; i < asyncObjects.length; i++) {
      asyncObjects[i].obj.userData[OBJ_RANK_FIELD] = ASYNC_RANK_OFFSET + i;
    }
    return o.userData[OBJ_RANK_FIELD] as number;
  };

  const compare = ((a: OpaqueRenderItem, b: OpaqueRenderItem): number => {
    if (a.groupOrder !== b.groupOrder) {
      return a.groupOrder - b.groupOrder;
    }
    if (a.renderOrder !== b.renderOrder) {
      return a.renderOrder - b.renderOrder;
    }
    if (a.material !== b.material) {
      let ra = a.material.userData[MAT_RANK_FIELD] as number | undefined;
      if (ra === undefined || !matRegistered.has(a.material)) {
        ra = registerAsyncMaterial(a.material, a.object);
      }
      let rb = b.material.userData[MAT_RANK_FIELD] as number | undefined;
      if (rb === undefined || !matRegistered.has(b.material)) {
        rb = registerAsyncMaterial(b.material, b.object);
      }
      if (ra !== rb) {
        return ra - rb;
      }
    }
    const va = a.materialVariant ?? 0;
    const vb = b.materialVariant ?? 0;
    if (va !== vb) {
      return va - vb;
    }
    if (a.z !== b.z) {
      return a.z - b.z;
    }
    if (a.object !== b.object) {
      let oa = a.object.userData[OBJ_RANK_FIELD] as number | undefined;
      if (oa === undefined || !objRegistered.has(a.object)) {
        oa = registerAsyncObject(a.object);
      }
      let ob = b.object.userData[OBJ_RANK_FIELD] as number | undefined;
      if (ob === undefined || !objRegistered.has(b.object)) {
        ob = registerAsyncObject(b.object);
      }
      if (oa !== ob) {
        return oa - ob;
      }
    }
    return 0;
  }) as DeterministicOpaqueSorter;

  compare.freezeSyncScene = (root: THREE.Object3D): void => {
    const syncMats: THREE.Material[] = [];
    const seenMats = new Set<THREE.Material>();
    const syncObjs: THREE.Object3D[] = [];
    root.traverse((obj) => {
      syncObjs.push(obj);
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m && !seenMats.has(m)) {
          seenMats.add(m);
          syncMats.push(m);
        }
      }
    });
    // Preserve exact synchronous creation order (`id` order at end of sync construction)
    syncMats.sort((x, y) => ((x as unknown as { id: number }).id) - ((y as unknown as { id: number }).id));
    for (let i = 0; i < syncMats.length; i++) {
      syncMats[i].userData[MAT_RANK_FIELD] = i;
      matRegistered.add(syncMats[i]);
    }
    syncObjs.sort((x, y) => x.id - y.id);
    for (let i = 0; i < syncObjs.length; i++) {
      syncObjs[i].userData[OBJ_RANK_FIELD] = i;
      objRegistered.add(syncObjs[i]);
    }
  };

  return compare;
}
