import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
// three.js's own list of what is drawn, with its own sort: the order the page really draws in
import { WebGLRenderList } from 'three/src/renderers/webgl/WebGLRenderLists.js';
import { loadBurialChamber } from './loader';

/**
 * Order 495dr. The gold and the granite of the sarcophagus (base and lid) tie in depth at single pixels. three.js
 * draws opaque meshes in the order of their material ids, and the Burial materials get their ids in the order
 * their pictures arrive, so the winner of the tie changed from one page load to the next (Order 495dm). The
 * loader now gives the sarcophagus's gold a draw order of its own: after the granite, whichever id is lower.
 */
afterEach(() => {
  THREE.DefaultLoadingManager.setURLModifier(undefined);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** As in a page: pictures decode (to a small blank one) and every model and list is read from `public/`. */
let pages = 0;
function asInAPage(): void {
  vi.stubGlobal('window', { location: { search: '' } });
  vi.stubGlobal('Image', class {});
  vi.stubGlobal('ProgressEvent', class {});
  pages += 1;
  const host = `http://tomb-draw-order-burial${pages}.test`;
  THREE.DefaultLoadingManager.setURLModifier((url) => (url.startsWith('/') ? `${host}${url}` : url));
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation(function (
    this: THREE.ImageLoader,
    _url: string,
    onLoad?: (image: HTMLImageElement) => void,
  ) {
    const picture = { width: 8, height: 8 } as unknown as HTMLImageElement;
    queueMicrotask(() => onLoad?.(picture));
    return picture;
  });
  vi.stubGlobal('fetch', async (input: RequestInfo | URL): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(url, host).pathname;
    try {
      return new Response(new Uint8Array(readFileSync(`public${path}`)), { status: 200 });
    } catch {
      return new Response('', { status: 404 });
    }
  });
}

function meshesOf(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh);
  });
  return out;
}

const materialName = (m: THREE.Mesh): string => (m.material as THREE.Material).name;

/** The order three.js draws these opaque meshes in, all at one depth (a tie), with its own sort. */
function drawnOrder(meshes: readonly THREE.Mesh[]): THREE.Object3D[] {
  const list = new (WebGLRenderList as unknown as new () => DrawList)();
  list.init();
  for (const m of meshes) list.push(m, m.geometry, m.material as THREE.Material, 0, 0, null);
  list.sort(null, null, false);
  return list.opaque.map((item) => item.object);
}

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

const idOf = (m: THREE.Material): number => (m as unknown as { id: number }).id;

describe('Burial sarcophagus: gold is drawn after granite on every page load (Order 495dr)', () => {
  it('the sarcophagus gold has a later draw order than its granite, in the base and in the lid', async () => {
    asInAPage();
    const chamber = await loadBurialChamber();
    for (const [root, part] of [
      [chamber.group, 'burial_sarcophagus_base'],
      [chamber.lid, 'burial_sarcophagus_lid'],
    ] as const) {
      const ofPart = meshesOf(root).filter((m) => m.userData.part === part);
      const gold = ofPart.filter((m) => materialName(m) === 'burial_gold');
      const granite = ofPart.filter((m) => materialName(m) === 'burial_granite');
      expect(gold.length, `${part} gold`).toBeGreaterThan(0);
      expect(granite.length, `${part} granite`).toBeGreaterThan(0);
      for (const g of gold) expect(g.renderOrder, `${part} gold`).toBe(1);
      for (const g of granite) expect(g.renderOrder, `${part} granite`).toBe(0);
    }
    chamber.dispose();
  }, 120000);

  it('three.js draws the gold last whichever of the two materials has the lower id', async () => {
    asInAPage();
    const chamber = await loadBurialChamber();
    const all = [...meshesOf(chamber.group), ...meshesOf(chamber.lid)];
    for (const part of ['burial_sarcophagus_base', 'burial_sarcophagus_lid']) {
      const gold = all.find((m) => m.userData.part === part && materialName(m) === 'burial_gold')!;
      const granite = all.find((m) => m.userData.part === part && materialName(m) === 'burial_granite')!;
      // the page's own two materials, as their ids came out in this load
      expect(drawnOrder([gold, granite]).at(-1), part).toBe(gold);
      expect(drawnOrder([granite, gold]).at(-1), part).toBe(gold);
      // and with the ids the other way round: stand-ins made in the other order, the meshes otherwise as loaded
      const first = new THREE.MeshStandardMaterial({ name: 'made first' });
      const second = new THREE.MeshStandardMaterial({ name: 'made second' });
      expect(idOf(first)).toBeLessThan(idOf(second));
      for (const [goldMat, graniteMat] of [
        [first, second],
        [second, first],
      ] as const) {
        const g = new THREE.Mesh(gold.geometry, goldMat);
        g.renderOrder = gold.renderOrder;
        const s = new THREE.Mesh(granite.geometry, graniteMat);
        s.renderOrder = granite.renderOrder;
        expect(drawnOrder([g, s]).at(-1), `${part} ${goldMat.name}`).toBe(g);
        expect(drawnOrder([s, g]).at(-1), `${part} ${goldMat.name}`).toBe(g);
      }
      first.dispose();
      second.dispose();
    }
    chamber.dispose();
  }, 120000);

  it('the hall itself keeps its draw order: only the sarcophagus gold is moved', async () => {
    asInAPage();
    const chamber = await loadBurialChamber();
    const moved = [...meshesOf(chamber.group), ...meshesOf(chamber.lid)].filter((m) => m.renderOrder !== 0);
    expect(moved.length).toBeGreaterThan(0);
    for (const m of moved) {
      expect(materialName(m)).toBe('burial_gold');
      expect(String(m.userData.part).startsWith('burial_sarcophagus')).toBe(true);
      expect(m.renderOrder).toBe(1);
    }
    chamber.dispose();
  }, 120000);
});
