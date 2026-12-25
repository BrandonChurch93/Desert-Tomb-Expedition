import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
// three.js's own list of what is drawn, with its own sort: the order the page really draws in
import { WebGLRenderList } from 'three/src/renderers/webgl/WebGLRenderLists.js';
import {
  UNLISTED_RANK_BASE,
  assertDrawnKeysRanked,
  fnv1a32,
  isListedKey,
  stableKeyRank,
  stableMaterialKey,
  stableOpaqueSort,
  unlistedKeys,
  type OpaqueDrawItem,
} from './stableOpaqueSort';
import { STABLE_OPAQUE_ORDER } from './stableOpaqueSortList';

/**
 * Order 495dw. The opaque draw order used to follow material ids and object ids, which are counters: they follow
 * the order in which rooms and pictures arrive, so a tie in depth could be won by a different surface on another
 * page load. The stable sort takes the order from a recorded list of material keys instead. These tests pin the
 * ladder, the list, the rule for a key that is not in the list, and the one line that hands the sort to the renderer.
 */

/** The part of three.js's draw list used here (its published types lag behind its source). */
interface DrawList {
  init(): void;
  push(
    object: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    groupOrder: number,
    z: number,
    group: null,
  ): void;
  sort(
    opaqueSort: ((a: OpaqueDrawItem, b: OpaqueDrawItem) => number) | null,
    transparentSort: null,
    reversedDepth: boolean,
  ): void;
  readonly opaque: readonly { readonly object: THREE.Object3D }[];
}

interface Drawn {
  readonly mesh: THREE.Mesh;
  readonly z?: number;
  readonly groupOrder?: number;
}

/** The names of the meshes in the order three.js would draw them, with its own sort (`stable` false) or ours. */
function drawnOrder(things: readonly Drawn[], stable: boolean): string[] {
  const list = new (WebGLRenderList as unknown as new () => DrawList)();
  list.init();
  for (const t of things) {
    list.push(t.mesh, t.mesh.geometry, t.mesh.material as THREE.Material, t.groupOrder ?? 0, t.z ?? 0, null);
  }
  list.sort(stable ? stableOpaqueSort : null, null, false);
  return list.opaque.map((item) => item.object.name);
}

const geometry = new THREE.BufferGeometry();
const standard = (name: string): THREE.MeshStandardMaterial => {
  const m = new THREE.MeshStandardMaterial();
  m.name = name;
  return m;
};
const mesh = (name: string, material: THREE.Material): THREE.Mesh => {
  const m = new THREE.Mesh(geometry, material);
  m.name = name;
  return m;
};
const keyOf = (name: string): string => `${name}|MeshStandardMaterial|||`;
/** The listed key of the material with this name (the first, when the name is listed with and without pictures). */
const listedKey = (name: string): string => STABLE_OPAQUE_ORDER.find((k) => k.startsWith(`${name}|`)) ?? '';
const placeOf = (name: string): number => STABLE_OPAQUE_ORDER.indexOf(listedKey(name));
const picture = (name: string): THREE.Texture | null => {
  if (!name) return null;
  const t = new THREE.Texture();
  t.name = name;
  return t;
};
/** A new material with exactly this key (a standard one, or a basic one for any other type name). */
function fromKey(key: string): THREE.Material {
  const [name, type, map, normalMap, emissiveMap] = key.split('|');
  const m = type === 'MeshStandardMaterial' ? new THREE.MeshStandardMaterial() : new THREE.MeshBasicMaterial();
  m.name = name;
  m.map = picture(map);
  if (m instanceof THREE.MeshStandardMaterial) {
    m.normalMap = picture(normalMap);
    m.emissiveMap = picture(emissiveMap);
  }
  return m;
}
const WALL = listedKey('arch_end_wall_mat');
const PORTALS = listedKey('corridors_portals_minor');

describe('the recorded list of the usual opaque order (Order 495dw)', () => {
  it('holds every key once', () => {
    expect(STABLE_OPAQUE_ORDER.length).toBe(269);
    expect(new Set(STABLE_OPAQUE_ORDER).size).toBe(STABLE_OPAQUE_ORDER.length);
    for (const key of STABLE_OPAQUE_ORDER) expect(key.split('|').length).toBe(5);
  });

  it('keeps the usual order of the pairs that tie in depth: end wall before portals, chests before mounds', () => {
    // Gallery end wall against the corridor portals (the 8 stops of the odd page load, Ruling 41)
    expect(WALL).toBe('arch_end_wall_mat|MeshStandardMaterial|||');
    expect(PORTALS.split('|').slice(0, 2)).toEqual(['corridors_portals_minor', 'MeshStandardMaterial']);
    expect(placeOf('arch_end_wall_mat')).toBeGreaterThanOrEqual(0);
    expect(placeOf('corridors_portals_minor')).toBeGreaterThan(placeOf('arch_end_wall_mat'));
    // Burial chests against the offering mounds (pixel (121,131), Order 495ds)
    expect(placeOf('burial_chest_wood')).toBeGreaterThanOrEqual(0);
    expect(placeOf('burial_treasure_piles_mat')).toBeGreaterThan(placeOf('burial_chest_wood'));
  });
});

describe('stableOpaqueSort: the same draw order whatever order the materials were made in (Order 495dw)', () => {
  it('draws two tied surfaces in the order of the list, where three.js follows the material ids', () => {
    for (const wallFirst of [true, false]) {
      // the order of these two lines is the order in which a page load happens to make the materials
      const first = fromKey(wallFirst ? WALL : PORTALS);
      const second = fromKey(wallFirst ? PORTALS : WALL);
      expect(stableMaterialKey(first)).toBe(wallFirst ? WALL : PORTALS);
      expect((first as unknown as { id: number }).id).toBeLessThan((second as unknown as { id: number }).id);
      const things = [{ mesh: mesh(second.name, second) }, { mesh: mesh(first.name, first) }];
      expect(drawnOrder(things, false)).toEqual([first.name, second.name]); // three.js: by id, so it flips
      expect(drawnOrder(things, true)).toEqual(['arch_end_wall_mat', 'corridors_portals_minor']); // ours: never
    }
  });

  it('keeps the ladder above the list: group order first, then draw order', () => {
    const wall = fromKey(WALL);
    const portals = fromKey(PORTALS);
    const late = mesh('wall_drawn_late', wall);
    late.renderOrder = 1;
    expect(drawnOrder([{ mesh: late }, { mesh: mesh('portals', portals) }], true)).toEqual(['portals', 'wall_drawn_late']);
    const things = [{ mesh: mesh('wall_group_1', wall), groupOrder: 1 }, { mesh: late }, { mesh: mesh('portals', portals) }];
    expect(drawnOrder(things, true)).toEqual(['portals', 'wall_drawn_late', 'wall_group_1']);
  });

  it('orders materials that share a key by depth, then by the name of the object, never by an id', () => {
    for (const reversed of [false, true]) {
      const made = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()]; // unnamed: one key for both
      const [m1, m2] = reversed ? [made[1], made[0]] : made;
      expect(stableMaterialKey(m1)).toBe(stableMaterialKey(m2));
      // depth decides first (nearer first, as in three.js)
      expect(drawnOrder([{ mesh: mesh('far', m1), z: 5 }, { mesh: mesh('near', m2), z: 2 }], true)).toEqual(['near', 'far']);
      // at the same depth the objects' own names decide, the same way round whichever material or mesh was made first
      const a = mesh('twin_a', m1);
      const b = mesh('twin_b', m2);
      const byName = fnv1a32('twin_a/') < fnv1a32('twin_b/') ? ['twin_a', 'twin_b'] : ['twin_b', 'twin_a'];
      expect(drawnOrder([{ mesh: a, z: 3 }, { mesh: b, z: 3 }], true)).toEqual(byName);
      expect(drawnOrder([{ mesh: b, z: 3 }, { mesh: a, z: 3 }], true)).toEqual(byName);
    }
  });

  it('orders clones with the same name by their place in the world', () => {
    const m = fromKey(WALL);
    const left = mesh('clone', m.clone());
    const right = mesh('clone', m.clone());
    left.position.set(-2, 0, 0);
    right.position.set(3, 0, 0);
    left.updateMatrixWorld();
    right.updateMatrixWorld();
    const order = (things: readonly Drawn[]): number[] => {
      const list = new (WebGLRenderList as unknown as new () => DrawList)();
      list.init();
      for (const t of things) list.push(t.mesh, t.mesh.geometry, t.mesh.material as THREE.Material, 0, 0, null);
      list.sort(stableOpaqueSort, null, false);
      return list.opaque.map((item) => item.object.position.x);
    };
    expect(order([{ mesh: right }, { mesh: left }])).toEqual([-2, 3]);
    expect(order([{ mesh: left }, { mesh: right }])).toEqual([-2, 3]);
  });

  it('follows a picture that is set on a material after it was first drawn', () => {
    // the portals as a page may first meet them: named, their pictures not yet set (that bare key is not in the list)
    const [name, , map, normalMap] = PORTALS.split('|');
    expect(map).not.toBe('');
    const portals = standard(name);
    expect(isListedKey(stableMaterialKey(portals))).toBe(false);
    // the last standard material of the list (the test's helper makes standard and basic materials only)
    const lastKey = [...STABLE_OPAQUE_ORDER].reverse().find((k) => k.split('|')[1] === 'MeshStandardMaterial') as string;
    expect(lastKey).not.toBe(PORTALS);
    expect(stableKeyRank(lastKey)).toBeGreaterThan(stableKeyRank(PORTALS));
    const last = fromKey(lastKey);
    expect(stableMaterialKey(last)).toBe(lastKey);
    const things = [{ mesh: mesh('last_listed', last) }, { mesh: mesh('portals', portals) }];
    expect(drawnOrder(things, true)).toEqual(['last_listed', 'portals']); // unlisted: after the whole list
    portals.map = picture(map);
    portals.normalMap = picture(normalMap);
    expect(stableMaterialKey(portals)).toBe(PORTALS);
    expect(drawnOrder(things, true)).toEqual(['portals', 'last_listed']); // listed now: at its recorded place
  });
});

describe('a key that is not in the list (Order 495dw, item 4)', () => {
  it('fnv1a32 is the published FNV-1a', () => {
    expect(fnv1a32('')).toBe(2166136261);
    expect(fnv1a32('a')).toBe(0xe40c292c);
    expect(fnv1a32('foobar')).toBe(0xbf9cf968);
  });

  it('ranks after every listed key, at UNLISTED_RANK_BASE + fnv1a32(key), whatever order it was made in', () => {
    const key = keyOf('no_such_material_495dw');
    expect(isListedKey(key)).toBe(false);
    expect(stableKeyRank(key)).toBe(UNLISTED_RANK_BASE + fnv1a32(key));
    expect(UNLISTED_RANK_BASE).toBeGreaterThan(STABLE_OPAQUE_ORDER.length);
    STABLE_OPAQUE_ORDER.forEach((listed, place) => expect(stableKeyRank(listed)).toBe(place));
    for (const strangerFirst of [true, false]) {
      const first = strangerFirst ? standard('no_such_material_495dw') : fromKey(PORTALS);
      const second = strangerFirst ? fromKey(PORTALS) : standard('no_such_material_495dw');
      const things = [{ mesh: mesh(second.name, second) }, { mesh: mesh(first.name, first) }];
      expect(drawnOrder(things, true)).toEqual(['corridors_portals_minor', 'no_such_material_495dw']);
    }
    const one = keyOf('no_such_material_495dw_b');
    const byHash = stableKeyRank(key) < stableKeyRank(one) ? ['no_such_material_495dw', 'no_such_material_495dw_b'] : ['no_such_material_495dw_b', 'no_such_material_495dw'];
    const a = standard('no_such_material_495dw_b');
    const b = standard('no_such_material_495dw');
    expect(drawnOrder([{ mesh: mesh(a.name, a) }, { mesh: mesh(b.name, b) }], true)).toEqual(byHash);
    expect(drawnOrder([{ mesh: mesh(b.name, b) }, { mesh: mesh(a.name, a) }], true)).toEqual(byHash);
  });

  it('a drawn key with no rank fails: assertDrawnKeysRanked throws and names the key', () => {
    const stranger = stableMaterialKey(standard('no_such_material_495dw'));
    const drawn = [stableMaterialKey(fromKey(WALL)), stranger, stableMaterialKey(fromKey(PORTALS))];
    expect(unlistedKeys(drawn)).toEqual([stranger]);
    expect(() => assertDrawnKeysRanked(drawn)).toThrow(stranger);
    expect(() => assertDrawnKeysRanked(STABLE_OPAQUE_ORDER)).not.toThrow();
    expect(unlistedKeys(STABLE_OPAQUE_ORDER)).toEqual([]);
  });
});

describe('the renderer is given the stable sort (Order 495dw, the one guarded line)', () => {
  it('engine.ts hands stableOpaqueSort to the renderer once, right after it takes the renderer', () => {
    const lines = readFileSync(new URL('./engine.ts', import.meta.url), 'utf8').split('\n');
    const at = lines.findIndex((l) => l.includes('setOpaqueSort('));
    expect(at).toBeGreaterThan(0);
    expect(lines.filter((l) => l.includes('setOpaqueSort(')).length).toBe(1);
    expect(lines[at]).toContain("r.setOpaqueSort((await import('./stableOpaqueSort')).stableOpaqueSort);");
    expect(lines[at - 1]).toContain('const r: THREE.WebGLRenderer = this.world.renderer;');
  });
});
