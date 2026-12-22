import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { installImageFetchRetry, uninstallImageFetchRetry, type ImageFetchFailureRecord } from './imageFetchRetry';
import { forgetRefusedMadeFiles, setSectionLoadRetry } from './sectionLoadRetry';

const URL_A = '/assets-playable/gallery/air/lit_air_dust.png';
const URL_B = '/assets-playable/keyroom/keyroom_wall_albedo.webp';
const turns = async (n = 10): Promise<void> => {
  for (let i = 0; i < n; i++) await Promise.resolve();
};

interface FakeEl {
  id: string;
  tag: string;
  style: Record<string, string>;
  attrs: Record<string, string>;
  children: FakeEl[];
  parentNode: FakeEl | null;
  text: string;
  textContent: string;
  type?: string;
  setAttribute(name: string, value: string): void;
  appendChild(child: FakeEl): FakeEl;
  removeChild(child: FakeEl): void;
  addEventListener(): void;
}

/** The little of a page the notice needs: a body, elements, a look-up by id. */
function fakePage() {
  const make = (tag: string): FakeEl => {
    const el: FakeEl = {
      id: '',
      tag,
      style: {},
      attrs: {},
      children: [],
      parentNode: null,
      text: '',
      get textContent() {
        return el.text + el.children.map((c) => c.textContent).join('');
      },
      set textContent(v: string) {
        el.text = v;
        el.children = [];
      },
      setAttribute(name, value) {
        el.attrs[name] = value;
      },
      appendChild(child) {
        child.parentNode = el;
        el.children.push(child);
        return child;
      },
      removeChild(child) {
        el.children = el.children.filter((c) => c !== child);
        child.parentNode = null;
      },
      addEventListener() {},
    };
    return el;
  };
  const body = make('body');
  const find = (el: FakeEl, id: string): FakeEl | null => {
    for (const c of el.children) {
      if (c.id === id) return c;
      const deep = find(c, id);
      if (deep) return deep;
    }
    return null;
  };
  const document = { body, createElement: make, getElementById: (id: string) => find(body, id) };
  const notice = () => document.getElementById('dte-image-load-error');
  const buttons = (el: FakeEl | null): number =>
    el ? el.children.reduce((n, c) => n + (c.tag === 'button' ? 1 : 0) + buttons(c), 0) : 0;
  return { document, notice, buttons };
}

describe('Ruling 538pk item 1 — the notice of a refused picture', () => {
  const origImageLoad = THREE.ImageLoader.prototype.load;

  afterEach(() => {
    uninstallImageFetchRetry();
    THREE.ImageLoader.prototype.load = origImageLoad;
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
    vi.unstubAllGlobals();
  });

  /** Every picture is refused until `serve()`. */
  function refusing() {
    const fakeImage = { width: 8, height: 8 } as HTMLImageElement;
    const net = { calls: 0, served: false, serve: () => void (net.served = true) };
    THREE.ImageLoader.prototype.load = function fakeLoad(_url, onLoad, _onProgress, onError) {
      net.calls += 1;
      if (net.served) onLoad?.(fakeImage);
      else onError?.(new Error(`refused #${net.calls}`));
      return fakeImage;
    };
    return net;
  }

  /** The live rule with a sleep the test lets go by hand. */
  function liveRule() {
    const sleepers: Array<() => void> = [];
    setSectionLoadRetry({
      sleep: () =>
        new Promise<void>((r) => {
          sleepers.push(r);
        }),
      keepGoing: () => true,
    });
    return {
      wake: async () => {
        for (const r of sleepers.splice(0)) r();
        await turns();
      },
    };
  }

  it('in live play it says the picture is still being fetched, has no Reload button, and clears by itself once the picture has come', async () => {
    const page = fakePage();
    vi.stubGlobal('document', page.document);
    const net = refusing();
    installImageFetchRetry({ schedule: (fn) => fn() });
    const rule = liveRule();

    let loaded = 0;
    let errors = 0;
    const load = (url: string) => new THREE.TextureLoader().load(url, () => (loaded += 1), undefined, () => (errors += 1));
    load(URL_A);
    await turns();
    // One picture, refused on its 3 quick tries and now waiting for its next ask.
    let text = page.notice()!.textContent;
    expect(text).toContain('Still fetching');
    expect(text).toContain('lit_air_dust.png');
    expect(text).not.toMatch(/fail|reload|attempt/i);
    expect(page.buttons(page.notice())).toBe(0);
    expect(page.notice()!.attrs.role).toBe('status');

    // A second picture, and more refused tries of both: still no dead end.
    load(URL_B);
    await turns();
    for (let i = 0; i < 6; i++) await rule.wake();
    text = page.notice()!.textContent;
    expect(text).toContain('Still fetching 2 pictures');
    expect(text).not.toMatch(/fail|reload|attempt/i);
    expect(page.buttons(page.notice())).toBe(0);
    expect(errors).toBe(0);

    // The pictures are served: on the next ask they come, and the notice goes by itself.
    net.serve();
    await rule.wake();
    expect(loaded).toBe(2);
    expect(errors).toBe(0);
    expect(page.notice()).toBeNull();
  });

  it('tells the page of each picture still asked for, and of none once all have come', async () => {
    const net = refusing();
    const seen: Array<readonly ImageFetchFailureRecord[]> = [];
    installImageFetchRetry({ schedule: (fn) => fn(), renderFailureBanner: (f) => seen.push(f) });
    const rule = liveRule();
    new THREE.TextureLoader().load(URL_A);
    await turns();
    expect(seen[seen.length - 1]).toEqual([{ url: URL_A, attempts: 3, stillAsking: true }]);
    await rule.wake();
    expect(seen[seen.length - 1]).toEqual([{ url: URL_A, attempts: 4, stillAsking: true }]);
    net.serve();
    await rule.wake();
    expect(seen[seen.length - 1]).toEqual([]);
  });

  it('where no rule is set (capture, the film, tests) the box stays as it was: failed after 3 attempts, with Reload', async () => {
    const page = fakePage();
    vi.stubGlobal('document', page.document);
    const net = refusing();
    installImageFetchRetry({ schedule: (fn) => fn() });
    let errors = 0;
    new THREE.TextureLoader().load(URL_A, undefined, undefined, () => (errors += 1));
    await turns();
    expect(net.calls).toBe(3);
    expect(errors).toBe(1);
    const text = page.notice()!.textContent;
    expect(text).toContain('failed to load after 3 attempts');
    expect(page.buttons(page.notice())).toBe(1);
    expect(page.notice()!.attrs.role).toBe('alert');
  });
});
