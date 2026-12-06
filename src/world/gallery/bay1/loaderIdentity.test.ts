// King 1's baked light and the model it was baked on (rounds 39 and 40).
//
// The first bay asks for `sheets.json` at its own address first. A sheets file that is there, but was baked
// on a different model, lays its light on the wrong surface. These tests run the real loader, and the real
// GLTFLoader with its own file request, with every network call answered from made-up files held in memory;
// no picture is decoded and nothing is drawn. Round 40: the model is asked for once, and the bytes its
// parser is handed are the ones that tell which sheets belong to it.
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BAY1_BASE_URL, KING1_MULTI_SHEETS_BASE_URL, loadGalleryBay1 } from './loader';

const B = BAY1_BASE_URL;
const A = KING1_MULTI_SHEETS_BASE_URL;
const sha = (b: Uint8Array | string): string => createHash('sha256').update(b).digest('hex');

/** A whole, small binary glTF file: one triangle whose second corner lies at `x`. */
function glb(x: number): Buffer {
  const bin = Buffer.from(new Float32Array([0, 0, 0, x, 0, 0, 0, 1, 0]).buffer);
  const doc = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [x, 1, 0] }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: bin.length }], buffers: [{ byteLength: bin.length }],
  };
  let json = JSON.stringify(doc);
  json += ' '.repeat((4 - (json.length % 4)) % 4);
  const head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + bin.length, 8);
  head.writeUInt32LE(json.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const binHead = Buffer.alloc(8);
  binHead.writeUInt32LE(bin.length, 0); binHead.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, Buffer.from(json), binHead, bin]);
}
const MODEL = glb(1);
const OTHER_MODEL = glb(2);
const MODEL_URL = `${BAY1_BASE_URL}/king_left1.glb`;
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
async function taken(lit: readonly number[] | null = null): Promise<{ maps: string[]; summed: boolean; asked: string[]; range: number; triangleX: number; lights: Array<{ map: string; light: number }> }> {
  asked = [];
  let flush: ((renderer: unknown) => void) | null = null;
  let gold: { uniforms: { uGalleryLight: { value: THREE.Texture }; uGalleryRange: { value: number }; uGalleryIntensity: { value: number } } } | null = null;
  const envCapture = {
    registerFlush: (f: (renderer: unknown) => void) => { flush = f; },
    registerGoldTarget: (t: typeof gold) => { gold = t; },
  };
  const loaded = await loadGalleryBay1({ seed: 1, envCapture: envCapture as never });
  // Whatever the road, a run of the loader that ends well has asked for the model once and no more.
  expect(asked.filter((u) => u === MODEL_URL).length).toBe(1);
  // Round 42: `lit` names the torches that burn (their places in the sixteen); none named, all sixteen burn.
  loaded.setLitTorches(new Array(16).fill(false).map((_, i) => (lit ? lit.includes(i) : true)), 0);
  const layers: string[] = [];
  // The maps that give light with these torches burning, each with its scale: range times flicker.
  const lights: Array<{ map: string; light: number }> = [];
  const renderer = {
    xr: { enabled: false }, shadowMap: { autoUpdate: true }, autoClear: true,
    getRenderTarget: () => null, getClearColor: () => undefined, getClearAlpha: () => 1,
    setRenderTarget: () => undefined, setClearColor: () => undefined, clear: () => undefined,
    render: (scene: THREE.Scene) => {
      for (const q of scene.children as THREE.Mesh[]) {
        const m = q.material as THREE.ShaderMaterial;
        layers.push((m.uniforms.tLayer!.value as THREE.Texture).userData.url as string);
        if (m.visible) lights.push({ map: layers[layers.length - 1]!, light: (m.uniforms.uScale!.value as number) * gold!.uniforms.uGalleryRange.value * gold!.uniforms.uGalleryIntensity.value });
      }
    },
  };
  if (flush) (flush as (renderer: unknown) => void)(renderer);
  const one = gold!.uniforms.uGalleryLight.value.userData?.url as string | undefined;
  const range = gold!.uniforms.uGalleryRange.value;
  const triangleX = loaded.meshes[0]!.geometry.getAttribute('position').getX(1);
  if (one && gold!.uniforms.uGalleryIntensity.value > 0) lights.push({ map: one, light: range * gold!.uniforms.uGalleryIntensity.value });
  loaded.dispose();
  return { maps: one ? [one] : layers, summed: !one, asked: asked.slice(), range, triangleX, lights };
}
/** How often the model was asked for, by any road. */
const modelAsked = (list: string[] = asked): number => list.filter((u) => u === MODEL_URL).length;

const bayFive = FIRES.map((n) => `${B}/fires_${n}_king1.png`);
const architectureFive = FIRES.map((n) => `${A}/fires_${n}_king1.png`);
const bayOne = [`${B}/fires_left2_king1.png`];
/** How often each of the four further sheets was asked for at an address (the first is always asked, as the one-sheet light). */
const furtherAsked = (r: { asked: string[] }, base: string): number =>
  r.asked.filter((u) => FIRES.slice(1).some((n) => u === `${base}/fires_${n}_king1.png`)).length;

describe('Gallery Bay Left 1: King 1\'s light sheets and the model they were baked on', () => {
  beforeEach(() => {
    // three's FileLoader wraps its address in a Request; node refuses one without a host, so a plain holder stands in.
    vi.stubGlobal('Request', class { constructor(readonly url: string) {} });
    vi.stubGlobal('ProgressEvent', class { constructor(readonly type: string) {} });
    vi.stubGlobal('fetch', async (input: unknown) => {
      const url = typeof input === 'string' ? input : (input as { url: string }).url;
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
    expect(modelAsked(r.asked)).toBe(1);
    expect(r.triangleX).toBe(1);
  });

  // ---- round 40: one request for the model, and what happens when it fails ---------------------------------
  it('asks for the model once when the sheets match it, and takes the five from the bytes its parser was handed', async () => {
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(bayPaper(MODEL)) } });
    const r = await taken();
    expect(r.maps).toEqual(bayFive);
    expect(modelAsked(r.asked)).toBe(1);
    expect(r.triangleX).toBe(1);
  });

  it('throws, as before, when the model does not arrive: one request, and nothing is handed on', async () => {
    for (const broken of [{ status: 404 }, 'no answer'] as File[]) {
      site({ [`${B}/sheets.json`]: { body: JSON.stringify(bayPaper(MODEL)) }, [MODEL_URL]: broken });
      await expect(taken()).rejects.toBeDefined();
      expect(modelAsked()).toBe(1);
    }
  });

  it('keeps the first one-light fallback: no sheets file anywhere, one sheet, its range from the notes file', async () => {
    site({});
    const r = await taken();
    expect(r.summed).toBe(false);
    expect(r.maps).toEqual(bayOne);
    expect(r.range).toBe(NOTES.range);
    expect(r.asked).toContain(`${A}/sheets.json`);
    expect(modelAsked(r.asked)).toBe(1);
  });

  it('asks for nothing more when the notes file is missing: it throws before the model is asked for', async () => {
    site({ [`${B}/fires_left2_king1.json`]: { status: 404 } });
    await expect(taken()).rejects.toThrow(/lightmap metadata/);
    expect(asked).toEqual([`${B}/fires_left2_king1.json`]);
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

  it('lights from one sheet when the bay\'s sheets file is missing, unanswered or not JSON', async () => {
    for (const broken of [{ status: 404 }, 'no answer', { body: '<!doctype html><html></html>' }] as File[]) {
      site({ [`${B}/sheets.json`]: broken });
      expect((await taken()).maps).toEqual(bayOne);
    }
  });

  // ---- round 42 (trial branch): selection of the sheets that exist ------------------------------------------
  // The package's own ranges; left 2's is set to the notes file's, so the two roads can be told apart by map alone.
  const RANGES = [NOTES.range, 0.4156, 0.0326, 0.2093, 0.0813];
  const packagePaper = (): object => ({ ...bayPaper(MODEL), sheets: sheetList.map((s, i) => ({ ...s, range: RANGES[i]! })) });
  const LEFT_2 = 0;
  const RIGHT_2 = 8;
  const RIGHT_3 = 9;
  const map = (n: string): string => `${B}/fires_${n}_king1.png`;

  it('with all five pictures there, right 2 burning alone lights from right 2\'s own sheet, and left 2 as on the one-sheet road', async () => {
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(packagePaper()) } });
    const right = await taken([RIGHT_2]);
    expect(right.lights.map((l) => l.map)).toEqual([map('right2')]);
    expect(right.lights[0]!.light).toBeGreaterThan(0);
    const left = await taken([LEFT_2]);
    expect(left.lights.map((l) => l.map)).toEqual([map('left2')]);
    site({});
    const oneSheet = await taken([LEFT_2]);
    expect(oneSheet.summed).toBe(false);
    expect(left.lights[0]!.light).toBeCloseTo(oneSheet.lights[0]!.light, 12);
    expect((await taken([RIGHT_2])).lights).toEqual([]);
  });

  it('keeps the sheets that loaded when one picture is missing: right 2 keeps its light though right 3\'s picture is gone', async () => {
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(packagePaper()) } });
    const whole = { left: await taken([LEFT_2]), right: await taken([RIGHT_2]) };
    for (const broken of [{ status: 404 }, 'no answer'] as File[]) {
      site({ [`${B}/sheets.json`]: { body: JSON.stringify(packagePaper()) }, [map('right3')]: broken });
      const all = await taken();
      expect(all.summed).toBe(true);
      expect(all.maps).toEqual(bayFive.filter((u) => u !== map('right3')));
      expect((await taken([RIGHT_2])).lights).toEqual(whole.right.lights);
      expect((await taken([LEFT_2])).lights).toEqual(whole.left.lights);
      expect((await taken([RIGHT_3])).lights).toEqual([]);
    }
  });

  it('loses only the lamp whose own picture is missing: right 2 dark, the other four as they were', async () => {
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(packagePaper()) } });
    const whole = await taken();
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(packagePaper()) }, [map('right2')]: { status: 404 } });
    expect((await taken([RIGHT_2])).lights).toEqual([]);
    expect((await taken()).lights).toEqual(whole.lights.filter((l) => l.map !== map('right2')));
  });

  it('lights from one sheet when none of the four further pictures arrives', async () => {
    site({ [`${B}/sheets.json`]: { body: JSON.stringify(packagePaper()) }, ...Object.fromEntries(FIRES.slice(1).map((n) => [map(n), { status: 404 }])) });
    const r = await taken();
    expect(r.summed).toBe(false);
    expect(r.maps).toEqual(bayOne);
    expect((await taken([RIGHT_2])).lights).toEqual([]);
  });

  it('selects nothing from a set that is not this model\'s, and nothing without a sheets file: right 2 stays dark, left 2 as before', async () => {
    site({});
    const oneSheet = await taken([LEFT_2]);
    for (const extra of [
      { [`${B}/sheets.json`]: { body: JSON.stringify({ ...packagePaper(), modelSha256: sha(OTHER_MODEL) }) } },
      { [`${B}/sheets.json`]: { body: JSON.stringify({ ...packagePaper(), modelSha256: sha(OTHER_MODEL) }) }, [map('right3')]: { status: 404 } },
      { [`${A}/sheets.json`]: { body: JSON.stringify(architecturePaper(OTHER_MODEL, '9dd1e3a')) } },
      {},
    ] as Array<Record<string, File>>) {
      site(extra);
      const right = await taken([RIGHT_2]);
      expect(right.summed).toBe(false);
      expect(right.lights).toEqual([]);
      expect(furtherAsked(right, B) + furtherAsked(right, A)).toBe(0);
      expect((await taken([LEFT_2])).lights).toEqual(oneSheet.lights);
    }
  });
});
