// King 1's baked light and the model it was baked on (round 39).
//
// The first bay asks for `sheets.json` at its own address first. A sheets file that is there, but was baked
// on a different model, lays its light on the wrong surface. These tests run the real loader with its
// network calls answered from made-up files held in memory; no picture is decoded and nothing is drawn.
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BAY1_BASE_URL, KING1_MULTI_SHEETS_BASE_URL, loadGalleryBay1 } from './loader';

const B = BAY1_BASE_URL;
const A = KING1_MULTI_SHEETS_BASE_URL;
const sha = (b: Uint8Array | string): string => createHash('sha256').update(b).digest('hex');

const MODEL = Buffer.from('the model this bay loads');
const OTHER_MODEL = Buffer.from('a different model');
const FIRES = ['left2', 'left3', 'left4', 'right2', 'right3'];
const sheetList = FIRES.map((n, i) => ({ file: `fires_${n}_king1.png`, fireId: n, torchIndex: [0, 1, 2, 8, 9][i]!, range: 1 + i }));
const NOTES = { group: 'fires', fireId: 'left_2', fireIndex: 0, target: 'king_left1', encoding: 'rgbm_pow4', power: 4, range: 8.5, lightColor: [1, 0.6, 0.27] };

/** The bay's own shape of sheets file: a path, and the sha256 of the model it was baked on. */
const bayPaper = (model: Buffer): object => ({ target: 'king_left1', model: 'public/assets/gallery/bay1/king_left1.glb', modelSha256: sha(model), lightColor: [1, 0.6, 0.27], sheets: sheetList });
/** The architecture folder's shape: the model named with a commit, its vertex count and its sha256. */
const architecturePaper = (model: Buffer, commit: string, digest = true): object => ({
  target: 'king_left1', model: `public/assets/gallery/bay1/king_left1.glb at ${commit}`, modelVertices: 34566,
  ...(digest ? { modelSha256: sha(model) } : {}), sheets: sheetList,
});

type File = { body: string | Buffer } | { status: number } | 'no answer';
let files: Map<string, File>;
let asked: string[];

function answer(url: string): { ok: boolean; status: number; body?: Buffer; fails?: boolean } {
  const f = files.get(url);
  if (f === 'no answer') return { ok: false, status: 0, fails: true };
  if (!f) return { ok: false, status: 404 };
  if ('status' in f) return { ok: false, status: f.status };
  return { ok: true, status: 200, body: Buffer.from(f.body) };
}

/** A site holding the bay's own files; `sheets.json` at either address is set by each test. */
function site(extra: Record<string, File>): void {
  files = new Map<string, File>([
    [`${B}/fires_left2_king1.json`, { body: JSON.stringify(NOTES) }],
    [`${B}/king_left1.glb`, { body: MODEL }],
    ...['albedo', 'normal', 'orm'].map((m): [string, File] => [`${B}/maps/king_left1_${m}.png`, { body: m }]),
    ...FIRES.flatMap((n): Array<[string, File]> => [
      [`${B}/fires_${n}_king1.png`, { body: `bay ${n}` }],
      [`${A}/fires_${n}_king1.png`, { body: `architecture ${n}` }],
    ]),
    ...Object.entries(extra),
  ]);
}

/** Runs the real loader and reads back which light maps it handed to the renderer. */
async function taken(): Promise<{ maps: string[]; summed: boolean; asked: string[] }> {
  asked = [];
  let flush: ((renderer: unknown) => void) | null = null;
  let gold: { uniforms: { uGalleryLight: { value: THREE.Texture } } } | null = null;
  const envCapture = {
    registerFlush: (f: (renderer: unknown) => void) => { flush = f; },
    registerGoldTarget: (t: typeof gold) => { gold = t; },
  };
  const loaded = await loadGalleryBay1({ seed: 1, envCapture: envCapture as never });
  loaded.setLitTorches(new Array(16).fill(true), 0);
  const layers: string[] = [];
  const renderer = {
    xr: { enabled: false }, shadowMap: { autoUpdate: true }, autoClear: true,
    getRenderTarget: () => null, getClearColor: () => undefined, getClearAlpha: () => 1,
    setRenderTarget: () => undefined, setClearColor: () => undefined, clear: () => undefined,
    render: (scene: THREE.Scene) => {
      for (const q of scene.children as THREE.Mesh[]) {
        layers.push(((q.material as THREE.ShaderMaterial).uniforms.tLayer!.value as THREE.Texture).userData.url as string);
      }
    },
  };
  if (flush) (flush as (renderer: unknown) => void)(renderer);
  const one = gold!.uniforms.uGalleryLight.value.userData?.url as string | undefined;
  loaded.dispose();
  return { maps: one ? [one] : layers, summed: !one, asked: asked.slice() };
}

const bayFive = FIRES.map((n) => `${B}/fires_${n}_king1.png`);
const architectureFive = FIRES.map((n) => `${A}/fires_${n}_king1.png`);
const bayOne = [`${B}/fires_left2_king1.png`];
/** How often each of the four further sheets was asked for at an address (the first is always asked, as the one-sheet light). */
const furtherAsked = (r: { asked: string[] }, base: string): number =>
  r.asked.filter((u) => FIRES.slice(1).some((n) => u === `${base}/fires_${n}_king1.png`)).length;

describe('Gallery Bay Left 1: King 1\'s light sheets and the model they were baked on', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', async (input: unknown) => {
      const url = String(input);
      asked.push(url);
      const a = answer(url);
      if (a.fails) throw new TypeError('fetch failed');
      return new Response(a.body ? new Uint8Array(a.body) : '', { status: a.status });
    });
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (url: string, onLoad?: (t: THREE.Texture) => void, _p?: unknown, onError?: (e: unknown) => void) {
      asked.push(url);
      const a = answer(url);
      const t = new THREE.Texture();
      t.userData = { url };
      void Promise.resolve().then(() => (a.ok ? onLoad?.(t) : onError?.(new Error(`HTTP ${a.status}`))));
      return t;
    } as never);
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(async (url: string) => {
      asked.push(url);
      const scene = new THREE.Group();
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
      scene.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial()));
      return { scene } as never;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // ---- the regression -------------------------------------------------------------------------------------
  it('refuses the maps of a sheets file at the bay\'s own address that was baked on a different model', async () => {
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(architecturePaper(OTHER_MODEL, '9dd1e3a')) } });
    const r = await taken();
    expect(r.summed).toBe(false);
    expect(r.maps).toEqual(bayOne);
    expect(furtherAsked(r, B)).toBe(0);
  });

  // ---- what must stay as it was ---------------------------------------------------------------------------
  it('takes the bay\'s five sheets when its sheets file names the model the bay loads', async () => {
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(bayPaper(MODEL)) } });
    const r = await taken();
    expect(r.summed).toBe(true);
    expect(r.maps).toEqual(bayFive);
    expect(r.asked).not.toContain(`${A}/sheets.json`);
  });

  it('takes a sheets file that states no model digest, as before', async () => {
    const { modelSha256: _none, ...older } = bayPaper(MODEL) as { modelSha256: string };
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(older) } });
    expect((await taken()).maps).toEqual(bayFive);
  });

  it('takes the sheets file as before when the model\'s digest cannot be told', async () => {
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(bayPaper(OTHER_MODEL)) } });
    vi.stubGlobal('crypto', {});
    expect((await taken()).maps).toEqual(bayFive);
  });

  it('with no sheets file of its own, refuses the architecture folder\'s file for another commit and lights from one sheet', async () => {
    site({ [`${A}/sheets.json`]: { body: JSON.stringify(architecturePaper(OTHER_MODEL, '9dd1e3a')) } });
    const r = await taken();
    expect(r.asked).toContain(`${A}/sheets.json`);
    expect(r.maps).toEqual(bayOne);
    expect(furtherAsked(r, A)).toBe(0);
  });

  it('with no sheets file of its own, takes the architecture folder\'s sheets for the commit the loader names', async () => {
    site({ [`${A}/sheets.json`]: { body: JSON.stringify(architecturePaper(MODEL, 'e3f9fe8')) } });
    expect((await taken()).maps).toEqual(architectureFive);
    site({ [`${A}/sheets.json`]: { body: JSON.stringify(architecturePaper(MODEL, 'e3f9fe8', false)) } });
    expect((await taken()).maps).toEqual(architectureFive);
  });

  it('lights from one sheet when the bay\'s sheets file is missing, unanswered, not JSON, or one of its pictures is missing', async () => {
    for (const broken of [{ status: 404 }, 'no answer', { body: '<!doctype html><html></html>' }] as File[]) {
      site({ [`${B}/sheets.json`]: broken });
      expect((await taken()).maps).toEqual(bayOne);
    }
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(bayPaper(MODEL)) }, [`${B}/fires_left3_king1.png`]: { status: 404 } });
    expect((await taken()).maps).toEqual(bayOne);
  });
});
