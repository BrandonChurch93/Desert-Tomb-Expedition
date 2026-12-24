/**
 * Rough-tier distance-switched LOD manager for Gallery kings (Trial 149).
 *
 * - Film and preview tiers ALWAYS keep the full geometry (0 px impact).
 * - On rough tier, each registered king switches between its full BufferGeometry
 *   and decimated low BufferGeometry based on world-space camera distance with a
 *   hysteresis band [switchToFullM, switchToLowM] so it cannot flicker at the boundary.
 * - Swaps mesh.geometry in place on the existing Mesh/Material -> 0 extra draw calls
 *   and 0 extra shader programs.
 */
import * as THREE from 'three';

export interface KingLodEntry {
  readonly id: string;
  readonly mesh: THREE.Mesh;
  readonly fullGeom: THREE.BufferGeometry;
  readonly lowGeom: THREE.BufferGeometry;
  readonly worldCenter: THREE.Vector3;
  readonly switchToLowM: number;
  readonly switchToFullM: number;
  isLow: boolean;
  lastDistM: number;
}

export type KingLodMode = 'auto' | 'full' | 'low';

const STANDALONE_HEADSET_UA_RE = /\b(OculusBrowser|Quest|Meta Quest|Pico|Vive Focus|Wolvic|Mobile VR)\b/i;

/**
 * The tier the table starts from (Order 495bc): the page's own on a film or a preview page (`?tier=film`,
 * `?tier=preview`), where the full model is always kept. Every other page starts as rough, as it always did: no tier
 * named, rough, the light kings' `?tier=light`, a name not known, or no page at all. A view that names the tier
 * itself (`setKingLodTier`) still decides after that.
 */
export function kingLodTierFromPage(search?: string | null): string {
  let address = search;
  if (address === undefined) address = typeof window !== 'undefined' ? (window.location?.search ?? null) : null;
  if (address === null) return 'rough';
  try {
    const named = new URLSearchParams(address).get('tier');
    return named === 'film' || named === 'preview' ? named : 'rough';
  } catch {
    return 'rough';
  }
}

let activeTier = kingLodTierFromPage();
let lodMode: KingLodMode = 'auto';
let lightTierOverride: boolean | null = null;
const entries: KingLodEntry[] = [];
const _camPos = new THREE.Vector3();

/** Detect standalone VR headset browsers (Quest / Pico / Vive Focus / Wolvic). */
export function detectStandaloneHeadset(userAgent?: string): boolean {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  return STANDALONE_HEADSET_UA_RE.test(ua);
}

/**
 * Resolve whether the Gallery kings LIGHT tier (Ruling 513f) is active from URL parameters
 * (`?light=1`, `?kings=light`, `?tier=light`; `?light=0` or `?kings=full` forces off) and
 * standalone headset detection. Desktop film and desktop rough default to OFF (0 light files fetched).
 */
export function detectKingsLightFlag(
  search?: URLSearchParams | string,
  userAgent?: string,
): boolean {
  const params =
    search instanceof URLSearchParams
      ? search
      : new URLSearchParams(
          typeof search === 'string'
            ? search
            : typeof window !== 'undefined' && window.location
              ? window.location.search
              : '',
        );
  const lightParam = params.get('light');
  const kingsParam = params.get('kings');
  const tierParam = params.get('tier');
  if (lightParam === '0' || lightParam === 'false' || kingsParam === 'full') return false;
  if (lightParam === '1' || lightParam === 'true' || kingsParam === 'light' || tierParam === 'light') {
    return true;
  }
  return detectStandaloneHeadset(userAgent);
}

export function setKingsLightTier(enabled: boolean | null): void {
  lightTierOverride = enabled;
}

export function isKingsLightTierActive(): boolean {
  if (lightTierOverride !== null) return lightTierOverride;
  return detectKingsLightFlag();
}

/**
 * Bake KHR_mesh_quantization node translation/scale into the light king's BufferGeometry,
 * reset node TRS to identity, ensure smooth vertex normals, and alias uv -> uv1 when absent.
 */
export function prepareLightKingGeometry(gltf: { scene: THREE.Object3D }): THREE.BufferGeometry | null {
  gltf.scene.updateMatrixWorld(true);
  let found: THREE.Mesh | null = null;
  gltf.scene.traverse((obj) => {
    if (!found && obj instanceof THREE.Mesh && obj.geometry) {
      found = obj;
    }
  });
  if (!found) return null;
  const mesh = found as THREE.Mesh;
  const geom = mesh.geometry;
  const posAttr = geom.getAttribute('position');
  if (posAttr) {
    const mat = mesh.matrixWorld;
    const out = new Float32Array(posAttr.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(mat);
      out[i * 3] = v.x;
      out[i * 3 + 1] = v.y;
      out[i * 3 + 2] = v.z;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(out, 3));
    mesh.position.set(0, 0, 0);
    mesh.quaternion.identity();
    mesh.scale.set(1, 1, 1);
    mesh.updateMatrixWorld(true);
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
  }
  if (!geom.attributes.normal) {
    // Compute smooth area-weighted normals welded across UV seams by 3D position
    // so KHR_mesh_quantization light GLBs shade smoothly without storing a NORMAL buffer.
    const pos = geom.getAttribute('position');
    const idx = geom.getIndex();
    if (pos && idx) {
      const normals = new Float32Array(pos.count * 3);
      const accum = new Map<string, [number, number, number]>();
      const keys = new Array<string>(pos.count);
      for (let i = 0; i < pos.count; i++) {
        const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
        keys[i] = k;
        if (!accum.has(k)) accum.set(k, [0, 0, 0]);
      }
      const pA = new THREE.Vector3();
      const pB = new THREE.Vector3();
      const pC = new THREE.Vector3();
      const cb = new THREE.Vector3();
      const ab = new THREE.Vector3();
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i);
        const b = idx.getX(i + 1);
        const c = idx.getX(i + 2);
        pA.fromBufferAttribute(pos, a);
        pB.fromBufferAttribute(pos, b);
        pC.fromBufferAttribute(pos, c);
        cb.subVectors(pC, pB);
        ab.subVectors(pA, pB);
        cb.cross(ab);
        const nA = accum.get(keys[a])!;
        nA[0] += cb.x; nA[1] += cb.y; nA[2] += cb.z;
        const nB = accum.get(keys[b])!;
        nB[0] += cb.x; nB[1] += cb.y; nB[2] += cb.z;
        const nC = accum.get(keys[c])!;
        nC[0] += cb.x; nC[1] += cb.y; nC[2] += cb.z;
      }
      for (let i = 0; i < pos.count; i++) {
        const n = accum.get(keys[i])!;
        const len = Math.hypot(n[0], n[1], n[2]) || 1;
        normals[i * 3] = n[0] / len;
        normals[i * 3 + 1] = n[1] / len;
        normals[i * 3 + 2] = n[2] / len;
      }
      geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    } else {
      geom.computeVertexNormals();
    }
  }
  if (!geom.attributes.uv1 && geom.attributes.uv) {
    geom.setAttribute('uv1', geom.attributes.uv);
  }
  return geom;
}

function applyGeom(entry: KingLodEntry, useLow: boolean): void {
  if (entry.isLow === useLow) return;
  entry.isLow = useLow;
  entry.mesh.geometry = useLow ? entry.lowGeom : entry.fullGeom;
}

export function registerKingLod(opts: {
  id: string;
  mesh: THREE.Mesh;
  fullGeom: THREE.BufferGeometry;
  lowGeom: THREE.BufferGeometry;
  worldCenter: readonly [number, number, number];
  switchToLowM: number;
  switchToFullM: number;
  /** True when mesh.geometry is already lowGeom at registration time (in-place upgrade). */
  initialIsLow?: boolean;
}): () => void {
  const entry: KingLodEntry = {
    id: opts.id,
    mesh: opts.mesh,
    fullGeom: opts.fullGeom,
    lowGeom: opts.lowGeom,
    worldCenter: new THREE.Vector3(opts.worldCenter[0], opts.worldCenter[1], opts.worldCenter[2]),
    switchToLowM: opts.switchToLowM,
    switchToFullM: opts.switchToFullM,
    isLow: opts.initialIsLow ?? false,
    lastDistM: 0,
  };
  entries.push(entry);
  return () => {
    const idx = entries.indexOf(entry);
    if (idx >= 0) entries.splice(idx, 1);
  };
}

export function setKingLodTier(tier: string): void {
  activeTier = tier;
  if (activeTier !== 'rough') {
    for (const entry of entries) applyGeom(entry, false);
  }
}

export function setKingLodMode(mode: KingLodMode): void {
  lodMode = mode;
  if (mode === 'full') {
    for (const entry of entries) applyGeom(entry, false);
  } else if (mode === 'low' && activeTier === 'rough') {
    for (const entry of entries) applyGeom(entry, true);
  }
}

export function updateKingLods(camera: THREE.Camera): void {
  if (entries.length === 0) return;

  if (activeTier !== 'rough' || lodMode === 'full') {
    for (const entry of entries) applyGeom(entry, false);
    return;
  }

  camera.getWorldPosition(_camPos);

  if (lodMode === 'low') {
    for (const entry of entries) {
      entry.lastDistM = _camPos.distanceTo(entry.worldCenter);
      applyGeom(entry, true);
    }
    return;
  }

  for (const entry of entries) {
    const dist = _camPos.distanceTo(entry.worldCenter);
    entry.lastDistM = dist;
    if (!entry.isLow && dist >= entry.switchToLowM) {
      applyGeom(entry, true);
    } else if (entry.isLow && dist <= entry.switchToFullM) {
      applyGeom(entry, false);
    }
  }
}

export function getKingLodSnapshot(): Array<{
  id: string;
  tier: string;
  mode: KingLodMode;
  isLow: boolean;
  distM: number;
  switchToLowM: number;
  switchToFullM: number;
}> {
  return entries.map((e) => ({
    id: e.id,
    tier: activeTier,
    mode: lodMode,
    isLow: e.isLow,
    distM: Number(e.lastDistM.toFixed(3)),
    switchToLowM: e.switchToLowM,
    switchToFullM: e.switchToFullM,
  }));
}

if (typeof window !== 'undefined') {
  const w = window as unknown as Record<string, unknown>;
  w.__DTE_KING_LOD_STATE__ = getKingLodSnapshot;
  w.__DTE_KING_LOD_SET_MODE__ = setKingLodMode;
}
