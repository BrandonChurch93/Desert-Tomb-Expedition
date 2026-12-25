import type * as THREE from 'three';
import { STABLE_OPAQUE_ORDER } from './stableOpaqueSortList';

/**
 * Order 495dw: an opaque draw order that is the same on every page load.
 *
 * three.js draws opaque things in this order: group order, draw order (`renderOrder`), material id, material
 * variant, depth, object id. The two ids are counters: they follow the order in which rooms and pictures happen
 * to arrive, so where two surfaces tie in depth the winner could change from one page load to the next (Orders
 * 495dm and 495dr: single pixels at the sarcophagus, the plinth, the chests and the Gallery's end wall).
 *
 * This sort keeps three.js's ladder and replaces the two counters with values read from the thing itself:
 *  - material id  -> the place of the material's KEY in a recorded list of the usual order
 *                    (`stableOpaqueSortList.ts`). The key is `name|type|map name|normalMap name|emissiveMap name`.
 *  - object id    -> the object's chain of names up to the scene, then its place in the world, then (last) the id.
 *
 * RULE FOR A KEY THAT IS NOT IN THE LIST: it is drawn after every listed key, at rank
 * `UNLISTED_RANK_BASE + fnv1a32(key)`. So unlisted keys are ordered among themselves by a number worked out from
 * the key alone: still the same on every page load, but not a recorded order. Add the key to the list.
 *
 * Materials that share a key (unnamed ones, clones) share a rank; they are then ordered by depth, by the object's
 * chain of names and by its place. The transparent list is not touched.
 */

/** What three.js hands to an opaque sort for each thing it is about to draw. */
export interface OpaqueDrawItem {
  readonly id: number;
  readonly object: THREE.Object3D;
  readonly material: THREE.Material;
  readonly groupOrder: number;
  readonly renderOrder: number;
  readonly z: number;
  readonly materialVariant?: number;
}

/** Every unlisted key ranks from here up: after the whole list. */
export const UNLISTED_RANK_BASE = 10_000_000;

/** FNV-1a, 32 bit, over the UTF-16 units of the text: a number from the text alone. */
export function fnv1a32(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

const pictureName = (t: unknown): string => {
  const p = t as { isTexture?: boolean; name?: string } | null | undefined;
  return p && p.isTexture ? p.name || '' : '';
};

/** The key of a material: its own name, its type and the names of its pictures. No id, no uuid, no time. */
export function stableMaterialKey(material: THREE.Material): string {
  const m = material as THREE.Material & { map?: unknown; normalMap?: unknown; emissiveMap?: unknown };
  return `${m.name || ''}|${m.type || ''}|${pictureName(m.map)}|${pictureName(m.normalMap)}|${pictureName(m.emissiveMap)}`;
}

const LISTED: ReadonlyMap<string, number> = new Map(STABLE_OPAQUE_ORDER.map((key, place) => [key, place]));

/** True when the key has a place in the recorded list. */
export function isListedKey(key: string): boolean {
  return LISTED.has(key);
}

/** The rank of a key: its place in the list, or (unlisted) `UNLISTED_RANK_BASE + fnv1a32(key)`. */
export function stableKeyRank(key: string): number {
  const place = LISTED.get(key);
  return place === undefined ? UNLISTED_RANK_BASE + fnv1a32(key) : place;
}

/** The keys among `keys` that have no place in the list, each once, in the order met. */
export function unlistedKeys(keys: Iterable<string>): string[] {
  const out: string[] = [];
  for (const key of keys) if (!LISTED.has(key) && !out.includes(key)) out.push(key);
  return out;
}

/** Fails, naming them, when any drawn key has no place in the list. */
export function assertDrawnKeysRanked(keys: Iterable<string>): void {
  const missing = unlistedKeys(keys);
  if (missing.length > 0) {
    throw new Error(
      `stableOpaqueSort: ${missing.length} drawn material key(s) have no place in the recorded list: ${missing.join(' ; ')}`,
    );
  }
}

// A material's rank is kept with what it was worked out from (its name and its three pictures) and worked out again
// when any of those has changed, so a picture that arrives after the first draw does not leave an old key behind.
interface KeptRank {
  name: string;
  map: unknown;
  normalMap: unknown;
  emissiveMap: unknown;
  rank: number;
}
const materialRanks = new WeakMap<THREE.Material, KeptRank>();
function materialRank(material: THREE.Material): number {
  const m = material as THREE.Material & { map?: unknown; normalMap?: unknown; emissiveMap?: unknown };
  const kept = materialRanks.get(material);
  if (
    kept !== undefined &&
    kept.name === m.name &&
    kept.map === m.map &&
    kept.normalMap === m.normalMap &&
    kept.emissiveMap === m.emissiveMap
  ) {
    return kept.rank;
  }
  const rank = stableKeyRank(stableMaterialKey(material));
  materialRanks.set(material, { name: m.name, map: m.map, normalMap: m.normalMap, emissiveMap: m.emissiveMap, rank });
  return rank;
}

const objectRanks = new WeakMap<THREE.Object3D, number>();
function objectRank(object: THREE.Object3D): number {
  let rank = objectRanks.get(object);
  if (rank === undefined) {
    let chain = '';
    for (let p: THREE.Object3D | null = object; p; p = p.parent) chain = `${p.name || p.type}/${chain}`;
    rank = fnv1a32(chain);
    objectRanks.set(object, rank);
  }
  return rank;
}

/** The opaque sort handed to the renderer (`renderer.setOpaqueSort`). */
export function stableOpaqueSort(a: OpaqueDrawItem, b: OpaqueDrawItem): number {
  if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
  if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
  if (a.material !== b.material) {
    const ra = materialRank(a.material);
    const rb = materialRank(b.material);
    if (ra !== rb) return ra - rb;
  }
  const va = a.materialVariant ?? 0;
  const vb = b.materialVariant ?? 0;
  if (va !== vb) return va - vb;
  if (a.z !== b.z) return a.z - b.z;
  if (a.object !== b.object) {
    const oa = objectRank(a.object);
    const ob = objectRank(b.object);
    if (oa !== ob) return oa - ob;
    const ea = a.object.matrixWorld.elements;
    const eb = b.object.matrixWorld.elements;
    for (let i = 12; i < 15; i++) if (ea[i] !== eb[i]) return ea[i] - eb[i];
  }
  return a.id - b.id;
}
