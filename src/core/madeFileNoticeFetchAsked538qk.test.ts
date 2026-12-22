import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { installImageFetchRetry, uninstallImageFetchRetry, type ImageFetchFailureRecord } from './imageFetchRetry';
import { askMadeFilesAgain, forgetRefusedMadeFiles, setSectionLoadRetry } from './sectionLoadRetry';

// Ruling 538qk item 2 (538qi item 3c): a made file asked for by `fetch` (a model, a manifest) that is refused in
// live play is asked again without end, as a picture is, but the page said nothing of it: the walker held at a
// door saw no notice. It now shows the same notice, from its first refused try until the file has come.

const MODEL_A = '/assets/gallery/torch_fan_cards.glb';
const MODEL_B = 'http://127.0.0.1:4173/assets/gallery/floor_dust_bank.glb';
const PICTURE = '/assets-playable/gallery/air/lit_air_dust.png';
const turns = async (n = 20): Promise<void> => {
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

describe('Ruling 538qk item 2 — the notice of a refused made file that is asked for by fetch', () => {
  const origImageLoad = THREE.ImageLoader.prototype.load;

  afterEach(() => {
    uninstallImageFetchRetry();
    THREE.ImageLoader.prototype.load = origImageLoad;
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
    vi.unstubAllGlobals();
  });

  /** A `fetch` that refuses every file (503) until `serve()`. */
  function refusingFetch() {
    const net = { calls: 0, served: false, serve: () => void (net.served = true) };
    const fetchFn = askMadeFilesAgain(async () => {
      net.calls += 1;
      return new Response(net.served ? 'made' : 'no', { status: net.served ? 200 : 503 });
    });
    return { net, fetchFn };
  }

  /** Every picture is refused until `serve()`. */
  function refusingPictures() {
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
    let going = true;
    setSectionLoadRetry({
      sleep: () =>
        new Promise<void>((r) => {
          sleepers.push(r);
        }),
      keepGoing: () => going,
    });
    return {
      wake: async () => {
        for (const r of sleepers.splice(0)) r();
        await turns();
      },
      end: () => void (going = false),
    };
  }

  it('in live play it says the model file is still being fetched from its first refused try, has no Reload button, and clears by itself once the file has come', async () => {
    const page = fakePage();
    vi.stubGlobal('document', page.document);
    installImageFetchRetry({ schedule: (fn) => fn() });
    const rule = liveRule();
    const { net, fetchFn } = refusingFetch();

    let heard = 0;
    void fetchFn(MODEL_A).then((r) => void (heard += r.ok ? 1 : 0));
    await turns();
    // One model file, refused once and now waiting for its next ask.
    expect(net.calls).toBe(1);
    let text = page.notice()!.textContent;
    expect(text).toContain('Still fetching');
    expect(text).toContain('"torch_fan_cards.glb"');
    expect(text).not.toMatch(/fail|reload|attempt/i);
    expect(page.buttons(page.notice())).toBe(0);
    expect(page.notice()!.attrs.role).toBe('status');

    // A second model file, and more refused tries of both: still no dead end, and they are not called pictures.
    void fetchFn(MODEL_B).then((r) => void (heard += r.ok ? 1 : 0));
    await turns();
    for (let i = 0; i < 6; i++) await rule.wake();
    text = page.notice()!.textContent;
    expect(text).toContain('Still fetching 2 files');
    expect(text).toContain('"floor_dust_bank.glb"');
    expect(text).not.toMatch(/picture|fail|reload|attempt/i);
    expect(page.buttons(page.notice())).toBe(0);
    expect(heard).toBe(0);

    // The files are served: on the next ask they come, and the notice goes by itself.
    net.serve();
    await rule.wake();
    expect(heard).toBe(2);
    expect(page.notice()).toBeNull();
  });

  it('tells the page of each fetch-asked file still asked for, with its count of refused tries, and of none once it has come', async () => {
    const seen: Array<readonly ImageFetchFailureRecord[]> = [];
    installImageFetchRetry({ schedule: (fn) => fn(), renderFailureBanner: (f) => seen.push(f) });
    const rule = liveRule();
    const { net, fetchFn } = refusingFetch();
    void fetchFn(MODEL_A);
    await turns();
    expect(seen[seen.length - 1]).toEqual([{ url: MODEL_A, attempts: 1, stillAsking: true }]);
    await rule.wake();
    expect(seen[seen.length - 1]).toEqual([{ url: MODEL_A, attempts: 2, stillAsking: true }]);
    net.serve();
    await rule.wake();
    expect(seen[seen.length - 1]).toEqual([]);
  });

  it('a picture and a model file refused together are counted in one notice, as files; pictures alone are still called pictures', async () => {
    const page = fakePage();
    vi.stubGlobal('document', page.document);
    const pictures = refusingPictures();
    installImageFetchRetry({ schedule: (fn) => fn() });
    const rule = liveRule();
    const { net, fetchFn } = refusingFetch();

    new THREE.TextureLoader().load(PICTURE);
    await turns();
    void fetchFn(MODEL_A);
    await turns();
    expect(page.notice()!.textContent).toContain('Still fetching 2 files (latest: "torch_fan_cards.glb")');

    // The model file comes first: the picture is left, and the notice names it alone.
    net.serve();
    await rule.wake();
    const text = page.notice()!.textContent;
    expect(text).toContain('Still fetching "lit_air_dust.png"');
    expect(text).not.toContain('torch_fan_cards.glb');

    pictures.serve();
    await rule.wake();
    expect(page.notice()).toBeNull();
  });

  it('a file that comes at its first asking shows no notice', async () => {
    const page = fakePage();
    vi.stubGlobal('document', page.document);
    const seen: number[] = [];
    installImageFetchRetry({ schedule: (fn) => fn() });
    liveRule();
    const { net, fetchFn } = refusingFetch();
    net.serve();
    const answer = await fetchFn(MODEL_A);
    seen.push(answer.status);
    expect(seen).toEqual([200]);
    expect(page.notice()).toBeNull();
  });

  it('where no rule is set (capture, the film, tests) a refused fetch is one try, handed on, and shows no notice', async () => {
    const page = fakePage();
    vi.stubGlobal('document', page.document);
    installImageFetchRetry({ schedule: (fn) => fn() });
    const { net, fetchFn } = refusingFetch();
    const answer = await fetchFn(MODEL_A);
    expect(answer.status).toBe(503);
    expect(net.calls).toBe(1);
    expect(page.notice()).toBeNull();
  });

  it('when the scene is gone the asking ends and the notice says so, as it does for a picture', async () => {
    const seen: Array<readonly ImageFetchFailureRecord[]> = [];
    installImageFetchRetry({ schedule: (fn) => fn(), renderFailureBanner: (f) => seen.push(f) });
    const rule = liveRule();
    const { net, fetchFn } = refusingFetch();
    let status = 0;
    void fetchFn(MODEL_A).then((r) => void (status = r.status));
    await turns();
    expect(seen[seen.length - 1]).toEqual([{ url: MODEL_A, attempts: 1, stillAsking: true }]);
    rule.end();
    await rule.wake();
    expect(status).toBe(503);
    expect(net.calls).toBe(1);
    expect(seen[seen.length - 1]).toEqual([{ url: MODEL_A, attempts: 1 }]);
  });
});
