import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
// three.js's own list of what is drawn, with its own sort: the order the page really draws in
import { WebGLRenderList } from 'three/src/renderers/webgl/WebGLRenderLists.js';
import { mountBurialProp } from './mummyLoader';

/**
 * Order 495ds. The offering mounds (treasure_piles) and the chests' wood tie in depth at a single pixel. three.js
 * draws opaque meshes in the order of their material ids, so which of the two is seen there hung on which
 * material happened to be made first. The mounds now have a draw order of their own: after the chests, whichever
 * id is lower. That is the picture the page has shown so far (the mounds' material has been the later one).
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
  sort(opaqueSort: null, transparentSort: null, reversedDepth: boolean): void;
  readonly opaque: readonly { readonly object: THREE.Object3D }[];
}

/** The order three.js draws these opaque meshes in, all at one depth (a tie), with its own sort. */
function drawnOrder(meshes: readonly THREE.Mesh[]): THREE.Object3D[] {
  const list = new (WebGLRenderList as unknown as new () => DrawList)();
  list.init();
  for (const m of meshes) list.push(m, m.geometry, m.material as THREE.Material, 0, 0, null);
  list.sort(null, null, false);
  return list.opaque.map((item) => item.object);
}

const idOf = (m: THREE.Material): number => (m as unknown as { id: number }).id;

/** One part mounted the way the page mounts it. */
function mounted(id: 'mummy' | 'treasure_piles', material: THREE.Material): THREE.Mesh {
  const model = new THREE.Group();
  const part = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial());
  model.add(part);
  const meshes = mountBurialProp(id, new THREE.Group(), model, material);
  expect(meshes).toEqual([part]);
  return part;
}

describe('Order 495ds: the offering mounds are drawn after the chests', () => {
  it('the mounds get draw order 1, the wrapped body stays at 0, and three.js draws the mounds last whichever material id is lower', () => {
    const madeBefore = new THREE.MeshStandardMaterial({ name: 'burial_chest_wood' });
    const pilesMaterial = new THREE.MeshStandardMaterial({ name: 'burial_treasure_piles_mat' });
    const madeAfter = new THREE.MeshStandardMaterial({ name: 'burial_chest_wood' });
    expect(idOf(madeBefore)).toBeLessThan(idOf(pilesMaterial));
    expect(idOf(pilesMaterial)).toBeLessThan(idOf(madeAfter));

    const piles = mounted('treasure_piles', pilesMaterial);
    const body = mounted('mummy', new THREE.MeshStandardMaterial());
    expect(piles.renderOrder).toBe(1);
    expect(body.renderOrder).toBe(0);

    for (const chestMaterial of [madeBefore, madeAfter]) {
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), chestMaterial);
      expect(chest.renderOrder).toBe(0);
      expect(drawnOrder([piles, chest]).at(-1)).toBe(piles);
      expect(drawnOrder([chest, piles]).at(-1)).toBe(piles);
    }
  });
});
