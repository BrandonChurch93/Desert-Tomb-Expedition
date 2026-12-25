import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
// three.js's own list of what is drawn, with its own sort: the order the page really draws in
import { WebGLRenderList } from 'three/src/renderers/webgl/WebGLRenderLists.js';
import { loadGalleryArchitecture } from './loader';

/**
 * Order 495dr. A king's foot and the plinth he stands on tie in depth at single pixels. three.js draws opaque
 * meshes in the order of their material ids, and the kings and the hall load side by side, so the winner of the
 * tie changed from one page load to the next (Order 495dm). The hall's loader now gives the plinths a draw order
 * of their own: after the kings, whichever material id is lower.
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
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  pages += 1;
  const host = `http://tomb-draw-order-gallery${pages}.test`;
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

describe('Gallery plinths: drawn after the kings on every page load (Order 495dr)', () => {
  it('the plinths have a later draw order than a king; the other parts of the hall keep theirs', async () => {
    asInAPage();
    const hall = await loadGalleryArchitecture({ lit: [] });
    const plinth = hall.meshes.find((m) => m.name === 'arch_plinth');
    expect(plinth).toBeDefined();
    expect(plinth!.renderOrder).toBe(1);
    // the kings stand at draw orders -2, -1 and 0 (kings/loader.ts); the sand is drawn at 2, see-through parts at 5
    const sand = hall.meshes.find((m) => m.name === 'arch_sand');
    expect(sand).toBeDefined();
    expect(plinth!.renderOrder).toBeLessThan(sand!.renderOrder);
    const others = hall.meshes.filter((m) => m.name !== 'arch_plinth');
    expect(others.length).toBeGreaterThan(0);
    for (const m of others) {
      const part = m.name.replace(/^arch_/, '');
      const def = hall.placement.parts[part];
      expect(m.renderOrder, m.name).toBe(def?.alpha ? 5 : part === 'sand' ? 2 : 0);
    }
    hall.dispose();
  }, 120000);

  it('three.js draws the plinths after a king whichever of the two materials has the lower id', async () => {
    asInAPage();
    const hall = await loadGalleryArchitecture({ lit: [] });
    const plinth = hall.meshes.find((m) => m.name === 'arch_plinth')!;
    // a king as the kings' loader makes him: an opaque mesh at the usual draw order (0), his material made
    // before the plinths' in one load and after it in the next
    for (const kingMadeFirst of [true, false]) {
      const before = new THREE.MeshStandardMaterial({ name: 'made first' });
      const after = new THREE.MeshStandardMaterial({ name: 'made second' });
      expect(idOf(before)).toBeLessThan(idOf(after));
      const king = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), kingMadeFirst ? before : after);
      king.name = 'king5';
      const plinthAsLoaded = new THREE.Mesh(plinth.geometry, kingMadeFirst ? after : before);
      plinthAsLoaded.renderOrder = plinth.renderOrder;
      expect(drawnOrder([king, plinthAsLoaded]).at(-1), `king made first: ${kingMadeFirst}`).toBe(plinthAsLoaded);
      expect(drawnOrder([plinthAsLoaded, king]).at(-1), `king made first: ${kingMadeFirst}`).toBe(plinthAsLoaded);
      king.geometry.dispose();
      before.dispose();
      after.dispose();
    }
    hall.dispose();
  }, 120000);
});
