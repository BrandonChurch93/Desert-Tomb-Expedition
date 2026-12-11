import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import {
  computeMaterialKey,
  computeObjectKey,
  createDeterministicOpaqueSort,
  type OpaqueRenderItem,
} from './deterministicOpaqueSort';

function makeItem(
  mesh: THREE.Mesh,
  mat: THREE.Material,
  z = 5,
  renderOrder = 0,
  groupOrder = 0,
): OpaqueRenderItem {
  return {
    id: mesh.id,
    object: mesh,
    geometry: mesh.geometry,
    material: mat,
    groupOrder,
    renderOrder,
    z,
    materialVariant: 0,
  };
}

function collectOpaqueItems(root: THREE.Object3D): OpaqueRenderItem[] {
  const items: OpaqueRenderItem[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || mat.transparent) continue;
      items.push(makeItem(mesh, mat, 10, mesh.renderOrder, 0));
    }
  });
  return items;
}

describe('createDeterministicOpaqueSort', () => {
  it('produces identical opaque draw order regardless of async material and mesh arrival order', () => {
    const buildRun = (reverseArrival: boolean): string[] => {
      const root = new THREE.Group();
      root.name = 'world';
      const geo = new THREE.BoxGeometry(1, 1, 1);

      const specs = [
        { name: 'gallery_floor', matName: 'gallery_floor_mat', mapName: 'floor_albedo.png' },
        { name: 'king_left1', matName: 'king1_mat', mapName: 'king_left1_albedo.png' },
        { name: 'burial_mask', matName: 'burial_mask_mat', mapName: 'mask_albedo.png' },
      ];
      const ordered = reverseArrival ? [...specs].reverse() : specs;

      const items: OpaqueRenderItem[] = [];
      for (const spec of ordered) {
        const tex = new THREE.Texture();
        tex.name = spec.mapName;
        const mat = new THREE.MeshStandardMaterial({ name: spec.matName, map: tex });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = spec.name;
        root.add(mesh);
        items.push(makeItem(mesh, mat, 5));
      }

      const sortFn = createDeterministicOpaqueSort();
      items.sort(sortFn);
      geo.dispose();
      return items.map((it) => `${it.object.name}:${it.material.name}`);
    };

    const orderA = buildRun(false);
    const orderB = buildRun(true);
    expect(orderA).toEqual(orderB);
    expect(orderA).toEqual([
      'burial_mask:burial_mask_mat',
      'gallery_floor:gallery_floor_mat',
      'king_left1:king1_mat',
    ]);
  });

  it('preserves groupOrder, renderOrder, material grouping, materialVariant, and z order', () => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const matA = new THREE.MeshStandardMaterial({ name: 'alpha_mat' });
    const matB = new THREE.MeshStandardMaterial({ name: 'beta_mat' });
    const m1 = new THREE.Mesh(geo, matA); m1.name = 'm1';
    const m2 = new THREE.Mesh(geo, matA); m2.name = 'm2';
    const m3 = new THREE.Mesh(geo, matB); m3.name = 'm3';
    const m4 = new THREE.Mesh(geo, matB); m4.name = 'm4';

    const items: OpaqueRenderItem[] = [
      makeItem(m4, matB, 2, 0, 1),
      makeItem(m3, matB, 1, 1, 0),
      makeItem(m2, matA, 8, 0, 0),
      makeItem(m1, matA, 3, 0, 0),
    ];
    items.sort(createDeterministicOpaqueSort());
    expect(items.map((it) => it.object.name)).toEqual(['m1', 'm2', 'm3', 'm4']);
    geo.dispose();
  });

  it('fails loudly on duplicate async objectKey collisions', () => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const root = new THREE.Group();
    root.name = 'collision_root';
    const matOk = new THREE.MeshStandardMaterial({ name: 'ok_mat' });
    const dup1 = new THREE.Mesh(geo, matOk); dup1.name = 'same_mesh';
    const dup2 = new THREE.Mesh(geo, matOk); dup2.name = 'same_mesh';
    // Put both in the same scene root with identical computed key via a shared parent-less wrapper?
    // Even simpler: attach each under an identically-named child group with identical static geometry.
    const g1 = new THREE.Group(); g1.name = 'g'; g1.add(dup1);
    const g2 = new THREE.Group(); g2.name = 'g'; g2.add(dup2);
    root.add(g1, g2);
    // With sibling ordinals [0] vs [1], g1/g2 are distinct; force an actual collision by testing two
    // distinct meshes in the same root whose computeObjectKey matches (e.g. a detached clone on same root).
    const sameRoot = new THREE.Scene();
    const mA = new THREE.Mesh(geo, matOk); mA.name = 'dup';
    const mB = new THREE.Mesh(geo, matOk); mB.name = 'dup';
    // Adding only mA, registering it, then swapping mA out and adding mB under the same root produces the same key
    sameRoot.add(mA);
    const sortFn = createDeterministicOpaqueSort({ strictCollisions: true });
    const other = new THREE.Mesh(geo, matOk); other.name = 'other';
    sameRoot.add(other);
    [makeItem(mA, matOk, 5), makeItem(other, matOk, 5)].sort(sortFn);
    sameRoot.remove(mA);
    sameRoot.add(mB);
    expect(() => [makeItem(mB, matOk, 5), makeItem(other, matOk, 5)].sort(sortFn)).toThrow(/objectKey collision/);
    geo.dispose();
  });

  it('warns once per colliding pair and never throws in default runtime mode', () => {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const matOk = new THREE.MeshStandardMaterial({ name: 'ok_mat' });
    const sameRoot = new THREE.Scene();
    const mA = new THREE.Mesh(geo, matOk); mA.name = 'dup';
    const mB = new THREE.Mesh(geo, matOk); mB.name = 'dup';
    const other = new THREE.Mesh(geo, matOk); other.name = 'other';
    const warned: string[] = [];
    const origWarn = console.warn;
    console.warn = (msg?: unknown) => { warned.push(String(msg)); };
    try {
      const sortFn = createDeterministicOpaqueSort();
      sameRoot.add(mA, other);
      [makeItem(mA, matOk, 5), makeItem(other, matOk, 5)].sort(sortFn);
      sameRoot.remove(mA);
      sameRoot.add(mB);
      expect(() => [makeItem(mB, matOk, 5), makeItem(other, matOk, 5)].sort(sortFn)).not.toThrow();
      expect(() => [makeItem(mB, matOk, 5), makeItem(other, matOk, 5)].sort(sortFn)).not.toThrow();
      expect(warned.length).toBe(1);
      expect(warned[0]).toMatch(/objectKey collision/);
    } finally {
      console.warn = origWarn;
      geo.dispose();
    }
  });

  it('produces identical opaque order on BlockoutScene across three game states and two async arrival orders with zero collisions', () => {
    const runWorldOrder = (
      gameState: 'camp' | 'mid-tomb' | 'escape',
      reverseAsyncArrival: boolean,
    ): string[] => {
      const scene = new BlockoutScene(1, 'rough');
      const sim = new WalkSimulation(1);
      const sortFn = createDeterministicOpaqueSort({ strictCollisions: true });
      sortFn.freezeSyncScene(scene.root);

      // Simulate two distinct async asset arrival orders (e.g. king1/burial/bridge meshes & materials)
      const asyncSpecs = [
        { meshName: 'async_king_left1', matName: 'async_king1_mat', texName: 'king_left1_albedo.png' },
        { meshName: 'async_burial_mask', matName: 'async_burial_mask_mat', texName: 'mask_albedo.png' },
        { meshName: 'async_bridge_arch', matName: 'async_bridge_arch_mat', texName: 'blocks_albedo.png' },
      ];
      const arrivalOrder = reverseAsyncArrival ? [...asyncSpecs].reverse() : asyncSpecs;
      const asyncGroup = new THREE.Group();
      asyncGroup.name = 'async_test_mounts';
      const asyncGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
      for (const spec of arrivalOrder) {
        const tex = new THREE.Texture();
        tex.name = spec.texName;
        const mat = new THREE.MeshStandardMaterial({ name: spec.matName, map: tex });
        const mesh = new THREE.Mesh(asyncGeo, mat);
        mesh.name = spec.meshName;
        asyncGroup.add(mesh);
      }
      scene.root.add(asyncGroup);

      // Mutate game state (transforms, visibility, uniforms, fire state, escape collapse)
      if (gameState === 'mid-tomb') {
        sim.state.areaId = '6';
        sim.state.mechanisms.pillarsOilLit = true;
        sim.state.mechanisms.bridgeOilBasinLit = true;
        sim.state.mechanisms.keyRoomWallTorchesLit = [true, true];
        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.syncTools(sim.state.tools);
        scene.step(2550);
      } else if (gameState === 'escape') {
        sim.state.areaId = '7';
        sim.state.mechanisms.maskLifted = true;
        sim.state.mechanisms.escapeActive = true;
        scene.escapeUnit.setActive(true);
        scene.escapeUnit.setEscapeProgress(0.65);
        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.syncTools(sim.state.tools);
        scene.step(7680);
      } else {
        scene.syncFromMechanisms(sim.state.mechanisms);
        scene.syncTools(sim.state.tools);
        scene.step(0);
      }

      const items = collectOpaqueItems(scene.root);
      // Verify 0 collisions explicitly before sorting
      const seenObj = new Map<string, THREE.Object3D>();
      const seenMat = new Map<string, THREE.Material>();
      for (const it of items) {
        const ok = computeObjectKey(it.object);
        const prevO = seenObj.get(ok);
        expect(prevO === undefined || prevO === it.object, `objectKey collision: ${ok}`).toBe(true);
        seenObj.set(ok, it.object);

        const mk = computeMaterialKey(it.material);
        const prevM = seenMat.get(mk);
        expect(prevM === undefined || prevM === it.material, `materialKey collision: ${mk}`).toBe(true);
        seenMat.set(mk, it.material);
      }

      items.sort(sortFn);
      const result = items.map((it) => `${computeObjectKey(it.object)}|${computeMaterialKey(it.material)}`);
      asyncGeo.dispose();
      scene.dispose();
      return result;
    };

    const campA = runWorldOrder('camp', false);
    const campB = runWorldOrder('camp', true);
    const midTombA = runWorldOrder('mid-tomb', false);
    const midTombB = runWorldOrder('mid-tomb', true);
    const escapeA = runWorldOrder('escape', false);
    const escapeB = runWorldOrder('escape', true);

    expect(campA.length).toBeGreaterThan(100);
    expect(campB).toEqual(campA);
    expect(midTombA).toEqual(campA);
    expect(midTombB).toEqual(campA);
    expect(escapeA).toEqual(campA);
    expect(escapeB).toEqual(campA);
  });
});
