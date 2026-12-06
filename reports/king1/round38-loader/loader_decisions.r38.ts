// Round 38, King 1: which light sheets does the real first-bay loader ask for, and which does it take?
//
// This runs the loader itself (src/world/gallery/bay1/loader.ts, imported, not copied, not changed) in node.
// Only the three ways it reaches the network are replaced, each by a recorder that answers from the files of
// one git tree (R38_REF, default origin/main):
//   fetch                       -> the tree's bytes, or the failure a case asks for
//   THREE.TextureLoader.load    -> a texture object that carries only its address and the sha256 of the bytes
//                                  (no picture is decoded or opened)
//   GLTFLoader.loadAsync        -> the tree's model bytes, parsed by the real GLTFLoader
// What the loader took is read back from what it hands to the renderer: the light uniforms of King 1's
// material, and the layers of the sum it draws (seen by a stand-in renderer that only notes what it is given).
//
// Nothing is rendered, baked or written to the site. Run from the repo root:
//   npx vitest run --config reports/king1/round38-loader/vitest.r38.config.ts
// R38_OUT=<file> writes the record as JSON; R38_REF=<git ref> picks the tree.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { BAY1_BASE_URL, KING1_MULTI_SHEETS_BASE_URL, loadGalleryBay1 } from '../../../src/world/gallery/bay1/loader';

const ROOT = resolve(__dirname, '../../..');
const REF = process.env.R38_REF ?? 'origin/main';
const git = (...a: string[]): Buffer => execFileSync('git', a, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
const sha = (b: Uint8Array | string): string => createHash('sha256').update(b).digest('hex');

// ---- the tree's files, by site address -------------------------------------------------------------------
const cache = new Map<string, Buffer | null>();
function treeBytes(url: string): Buffer | null {
  if (!cache.has(url)) {
    let b: Buffer | null = null;
    try { b = git('show', `${REF}:public${url}`); } catch { b = null; }
    cache.set(url, b);
  }
  return cache.get(url)!;
}

type Rule =
  | { kind: 'status'; status: number }            // the server answers, but not with the file
  | { kind: 'reject' }                            // the request itself fails
  | { kind: 'body'; text: string; note: string }  // the server answers 200 with this text
  | { kind: 'from'; url: string };                // the server answers with another address's bytes
interface Attempt { via: 'fetch' | 'texture' | 'model'; url: string; outcome: string; bytes?: number; sha256?: string; note?: string }

let rules = new Map<string, Rule>();
let attempts: Attempt[] = [];

function answer(url: string): { ok: boolean; outcome: string; body?: Buffer; note?: string } {
  const r = rules.get(url);
  if (r?.kind === 'reject') return { ok: false, outcome: 'request failed' };
  if (r?.kind === 'status') return { ok: false, outcome: `HTTP ${r.status}` };
  if (r?.kind === 'body') return { ok: true, outcome: 'HTTP 200', body: Buffer.from(r.text), note: r.note };
  const src = r?.kind === 'from' ? r.url : url;
  const b = treeBytes(src);
  if (!b) return { ok: false, outcome: 'HTTP 404', note: 'not in the tree' };
  return { ok: true, outcome: 'HTTP 200', body: b, note: r?.kind === 'from' ? `bytes of ${src}` : undefined };
}
const note = (via: Attempt['via'], url: string, a: ReturnType<typeof answer>): void => {
  attempts.push({ via, url, outcome: a.outcome, ...(a.body ? { bytes: a.body.length, sha256: sha(a.body) } : {}), ...(a.note ? { note: a.note } : {}) });
};

// ---- the R37 hand lists (my own proof file; not extracted again) ----------------------------------------
const proof = JSON.parse(readFileSync(resolve(ROOT, 'reports/king1/round37-hands/hands_king_left1.json'), 'utf8'));
const expand = (ranges: number[][]): number[] => ranges.flatMap(([a, b]) => Array.from({ length: b! - a! + 1 }, (_, i) => a! + i));

// ---- one run of the real loader ---------------------------------------------------------------------------
async function run(name: string, why: string, r: Array<[string, Rule]>): Promise<any> {
  rules = new Map(r);
  attempts = [];
  let flush: ((renderer: any) => void) | null = null;
  let gold: any = null;
  const envCapture: any = {
    registerFlush: (f: any) => { flush = f; },
    registerGoldTarget: (t: any) => { gold = t; },
  };
  const out: any = { case: name, why, rules: r.map(([url, rule]) => ({ url, ...rule, ...(rule.kind === 'body' ? { text: `${rule.text.length} characters` } : {}) })) };
  let loaded: Awaited<ReturnType<typeof loadGalleryBay1>> | null = null;
  try {
    loaded = await loadGalleryBay1({ seed: 1, envCapture });
  } catch (e) {
    out.loader = 'threw';
    out.error = String((e as Error)?.message ?? e).slice(0, 160);
  }
  out.attempted = attempts.slice();
  out.architectureSheetsAsked = attempts.some((a) => a.url === `${KING1_MULTI_SHEETS_BASE_URL}/sheets.json`);
  out.architecturePicturesAsked = attempts.filter((a) => a.via === 'texture' && a.url.startsWith(KING1_MULTI_SHEETS_BASE_URL)).length;
  if (!loaded) return out;
  out.loader = 'returned';

  // every torch lit at time 0, as the gallery does after loading; then let the loader draw its sum
  loaded.setLitTorches(new Array(16).fill(true), 0);
  const u = gold!.uniforms;
  const layers: any[] = [];
  let target: any = null;
  const renderer: any = {
    xr: { enabled: false }, shadowMap: { autoUpdate: true }, autoClear: true,
    getRenderTarget: () => null, getClearColor: () => undefined, getClearAlpha: () => 1,
    setRenderTarget: (t: any) => { if (t) target = t; }, setClearColor: () => undefined, clear: () => undefined,
    render: (scene: THREE.Scene) => {
      for (const q of scene.children as any[]) {
        const t = q.material.uniforms.tLayer.value;
        layers.push({ url: t.userData.url, sha256: t.userData.sha256, bytes: t.userData.bytes, drawn: q.material.visible, scale: q.material.uniforms.uScale.value });
      }
    },
  };
  if (flush) (flush as any)(renderer);

  const light = u.uGalleryLight.value as THREE.Texture;
  const single = Boolean(light?.userData?.url);
  out.lightPath = single ? 'one sheet, read by the material itself' : 'several sheets, summed into one target';
  out.selected = single
    ? [{ url: light.userData.url, sha256: light.userData.sha256, bytes: light.userData.bytes }]
    : layers;
  out.sumTargetPx = target ? [target.width, target.height] : null;
  out.materialRange = u.uGalleryRange.value;
  out.materialIntensity = u.uGalleryIntensity.value;
  out.tint = (u.uGalleryTint.value.toArray() as number[]).map((x) => Number(x.toFixed(4)));

  // the paper that goes with what was taken, and the digest it records for the model
  const dir = out.selected[0].url.replace(/\/[^/]+$/, '');
  const paperUrl = single ? `${dir}/fires_left2_king1.json` : `${dir}/sheets.json`;
  const pa = answer(paperUrl);
  let paper: any = null;
  try { paper = JSON.parse(pa.body!.toString('utf8')); } catch { paper = null; }
  const model = attempts.find((a) => a.via === 'model')!;
  out.paper = { url: paperUrl, served: pa.note ?? 'its own bytes', model: paper?.model ?? null, modelSha256: paper?.modelSha256 ?? null, ranges: paper?.sheets?.map((s: any) => s.range) ?? (paper ? [paper.range] : null) };
  out.model = { url: model.url, sha256: model.sha256, bytes: model.bytes };
  out.modelDigestMatch = paper?.modelSha256 ? paper.modelSha256 === model.sha256 : 'no digest in that paper';

  // the hands, in the geometry the loader hands on: do the R37 lists still address the same second UV?
  const mesh = loaded.meshes.find((m) => m.geometry.getAttribute('position').count === proof.model.primitiveVertices);
  out.meshes = loaded.meshes.map((m) => m.geometry.getAttribute('position').count);
  out.oneMaterialForAll = new Set(loaded.meshes.map((m) => (m.material as THREE.Material).uuid)).size === 1;
  out.hands = {};
  for (const [hand, set] of Object.entries<any>(proof.sets)) {
    const uv = mesh?.geometry.getAttribute('uv1');
    if (!uv) { out.hands[hand] = 'no primitive of that size, or no second UV'; continue; }
    const idx = expand(set.ranges);
    const buf = Buffer.alloc(idx.length * 8);
    idx.forEach((v, i) => { buf.writeFloatLE(uv.getX(v), i * 8); buf.writeFloatLE(uv.getY(v), i * 8 + 4); });
    out.hands[hand] = { vertices: idx.length, secondUvSha256Equal: sha(buf) === set.secondUvSha256 };
  }
  loaded.dispose();
  return out;
}

// ---- the cases ----------------------------------------------------------------------------------------------
const B = BAY1_BASE_URL;
const A = KING1_MULTI_SHEETS_BASE_URL;
const HTML = '<!doctype html><html><head><title>site</title></head><body><div id="app"></div></body></html>';
const record: any = { ref: REF, cases: [] };

describe('Round 38: the first bay loader, asked versus taken', () => {
  let tex: any; let glb: any;
  beforeAll(() => {
    record.refCommit = git('rev-parse', REF).toString().trim();
    record.loaderBlobInTree = git('rev-parse', `${REF}:src/world/gallery/bay1/loader.ts`).toString().trim();
    record.loaderBlobRun = git('hash-object', 'src/world/gallery/bay1/loader.ts').toString().trim();
    record.three = THREE.REVISION;
    vi.stubGlobal('fetch', async (input: any) => {
      const url = String(input);
      const a = answer(url);
      note('fetch', url, a);
      if (a.outcome === 'request failed') throw new TypeError('fetch failed');
      return new Response(a.body ?? '', { status: a.ok ? 200 : Number(a.outcome.replace('HTTP ', '')) });
    });
    tex = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (url: string, onLoad?: any, _p?: any, onError?: any) {
      const a = answer(url);
      note('texture', url, a);
      const t = new THREE.Texture();
      t.name = url;
      if (a.body) t.userData = { url, sha256: sha(a.body), bytes: a.body.length };
      void Promise.resolve().then(() => (a.ok ? onLoad?.(t) : onError?.(new Error(a.outcome))));
      return t;
    } as any);
    glb = vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(function (this: GLTFLoader, url: string) {
      const a = answer(url);
      note('model', url, a);
      if (!a.body) return Promise.reject(new Error(a.outcome));
      const ab = a.body.buffer.slice(a.body.byteOffset, a.body.byteOffset + a.body.byteLength);
      return new Promise((res, rej) => this.parse(ab as ArrayBuffer, '', res as any, rej));
    } as any);
  });
  afterAll(() => {
    tex.mockRestore(); glb.mockRestore(); vi.unstubAllGlobals();
    const brief = record.cases.map((c: any) => ({
      case: c.case, loader: c.loader, path: c.lightPath ?? c.error, taken: (c.selected ?? []).map((s: any) => s.url.replace('/assets/gallery/', '')),
      architectureSheetsAsked: c.architectureSheetsAsked, architecturePicturesAsked: c.architecturePicturesAsked, modelDigestMatch: c.modelDigestMatch,
    }));
    console.log(JSON.stringify({ ref: record.ref, refCommit: record.refCommit, loaderIsTheTrees: record.loaderBlobInTree === record.loaderBlobRun, brief }, null, 1));
    if (process.env.R38_OUT) writeFileSync(resolve(ROOT, process.env.R38_OUT), JSON.stringify(record, null, 1) + '\n');
  });

  it('runs the loader of the tree, unchanged', () => {
    expect(record.loaderBlobRun).toBe(record.loaderBlobInTree);
  });

  it('1. primary answers correctly: the bay\'s own five sheets are taken and the architecture folder is never asked', async () => {
    const c = await run('1 primary answers correctly', 'the tree as it is', []);
    record.cases.push(c);
    expect(c.loader).toBe('returned');
    expect(c.selected.map((s: any) => s.url)).toEqual(['left2', 'left3', 'left4', 'right2', 'right3'].map((n) => `${B}/fires_${n}_king1.png`));
    expect(c.selected.every((s: any) => s.drawn && s.scale > 0)).toBe(true);
    expect(c.architectureSheetsAsked).toBe(false);
    expect(c.architecturePicturesAsked).toBe(0);
    expect(c.modelDigestMatch).toBe(true);
    expect(c.model.sha256).toBe(proof.model.sha256);
    for (const h of Object.values<any>(c.hands)) expect(h.secondUvSha256Equal).toBe(true);
  });

  const failing: Array<[string, string, Array<[string, Rule]>]> = [
    ['2 primary sheets.json answers 404', 'a deliberately failing primary request', [[`${B}/sheets.json`, { kind: 'status', status: 404 }]]],
    ['3 primary sheets.json request fails outright', 'a deliberately failing primary request (no answer at all)', [[`${B}/sheets.json`, { kind: 'reject' }]]],
    ['4 primary sheets.json answers 200 with a web page', 'what a host that serves its front page for a missing file would send (made-up body)', [[`${B}/sheets.json`, { kind: 'body', text: HTML, note: 'made-up web page' }]]],
    ['5 primary sheets.json fine, one of its pictures fails', 'one sheet picture missing', [[`${B}/fires_left3_king1.png`, { kind: 'status', status: 404 }]]],
  ];
  for (const [name, why, r] of failing) {
    it(`${name}: the architecture paper is asked, refused, and one bay sheet is taken`, async () => {
      const c = await run(name, why, r);
      record.cases.push(c);
      expect(c.loader).toBe('returned');
      expect(c.architectureSheetsAsked).toBe(true);
      expect(c.architecturePicturesAsked).toBe(0);
      expect(c.selected.map((s: any) => s.url)).toEqual([`${B}/fires_left2_king1.png`]);
      expect(c.lightPath).toMatch(/^one sheet/);
    });
  }

  it('6. primary fails and the architecture paper named the wanted commit (made-up paper): the architecture pictures are taken, on a model they were not baked for', async () => {
    const real = treeBytes(`${A}/sheets.json`)!.toString('utf8');
    const doc = JSON.parse(real);
    const made = JSON.stringify({ ...doc, model: 'public/assets/gallery/bay1/king_left1.glb at e3f9fe8' });
    const c = await run('6 primary 404, architecture paper made to name e3f9fe8', 'made-up: only the model line of the architecture paper is changed, to see what the loader would then take',
      [[`${B}/sheets.json`, { kind: 'status', status: 404 }], [`${A}/sheets.json`, { kind: 'body', text: made, note: 'the tree\'s architecture paper with its model line changed to "... at e3f9fe8"' }]]);
    record.cases.push(c);
    expect(c.selected.map((s: any) => s.url)).toEqual(['left2', 'left3', 'left4', 'right2', 'right3'].map((n) => `${A}/fires_${n}_king1.png`));
    expect(c.modelDigestMatch).toBe(false);
  });

  it('7. the architecture shape of paper put at the primary address: taken without any check of its model', async () => {
    const c = await run('7 architecture-shaped paper at the primary address', 'the second manifest shape at the first address: is its model line or digest looked at there?',
      [[`${B}/sheets.json`, { kind: 'from', url: `${A}/sheets.json` }]]);
    record.cases.push(c);
    expect(c.lightPath).toMatch(/^several/);
    expect(c.selected.every((s: any) => s.url.startsWith(`${B}/`))).toBe(true);
    expect(c.architectureSheetsAsked).toBe(false);
    expect(c.modelDigestMatch).toBe(false);
  });

  it('8. the bay shape of paper put at the architecture address, primary failing: refused, though its digest is the model\'s', async () => {
    const c = await run('8 bay-shaped paper at the architecture address, primary 404', 'the first manifest shape at the second address: is a matching digest enough there?',
      [[`${B}/sheets.json`, { kind: 'status', status: 404 }], [`${A}/sheets.json`, { kind: 'from', url: `${B}/sheets.json` }]]);
    record.cases.push(c);
    expect(c.architectureSheetsAsked).toBe(true);
    expect(c.architecturePicturesAsked).toBe(0);
    expect(c.lightPath).toMatch(/^one sheet/);
  });

  it('9. the first notes file fails: the loader throws and takes nothing', async () => {
    const c = await run('9 fires_left2_king1.json answers 404', 'the request the loader makes before any sheet', [[`${B}/fires_left2_king1.json`, { kind: 'status', status: 404 }]]);
    record.cases.push(c);
    expect(c.loader).toBe('threw');
  });
});
