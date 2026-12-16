// The made cards of the gallery's drifting dust motes (parts row gallery.lit-air-motes): the model as it lies on disk
// (public/assets/gallery/air/lit_air_mote_cards.glb, made by pipeline/blender/gallery_hall/make_lit_air_mote_cards.py),
// held to the numbers the page once drew its bare points by, and the page held to drawing the made cards with the
// made dust map on them. The page has no card of its own: with no model, no mote.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import partsDoc from '../../../parts/PARTS.json';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import { hash01 } from './fire/flicker';
import { GALLERY_LIT_AIR_MOTE_CARDS, createGalleryLitAir, readGalleryLitAirMoteCards } from './fire/litAir';
import { GALLERY_TORCHES } from './spec';

const ROOT = resolve(__dirname, '../../..');
const ROW = 'gallery.lit-air-motes';
const M = GALLERY_LIT_AIR_MOTE_CARDS;
const FILE = resolve(ROOT, 'public', M.glb.replace(/^\//, ''));
const SCRIPT = 'pipeline/blender/gallery_hall/make_lit_air_mote_cards.py';
const SEED = 1922;
const PER_POOL = 48;

async function modelOnDisk(): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(FILE)).buffer, '')).scene;
}
const motesOf = (rig: ReturnType<typeof createGalleryLitAir>): THREE.Mesh =>
  rig.group.getObjectByName('gallery_lit_air_motes') as THREE.Mesh;
/** The dust map as the page holds it once it is loaded: an image of the map's own size. */
function loadedMap(): THREE.Texture {
  const map = new THREE.Texture();
  (map as { image: unknown }).image = { width: 208, height: 476 };
  return map;
}

describe('gallery lit air mote cards (gallery.lit-air-motes)', () => {
  it('the model is one mesh of 768 cards, each of four points and two triangles with one UV set', async () => {
    const buf = readFileSync(FILE);
    expect(buf.readUInt32LE(0)).toBe(0x46546c67);
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
      meshes: Array<{ name: string; primitives: Array<{ mode?: number; indices?: number; attributes: Record<string, number> }> }>;
      nodes: Array<{ name: string; translation?: number[]; rotation?: number[]; scale?: number[] }>;
      materials?: unknown[];
      images?: unknown[];
    };
    expect(gltf.meshes.map((m) => m.name)).toEqual([M.mesh]);
    expect(gltf.nodes).toEqual([{ mesh: 0, name: M.mesh }]);
    expect(gltf.materials).toBeUndefined();
    expect(gltf.images).toBeUndefined();
    const prim = gltf.meshes[0]!.primitives;
    expect(prim.length).toBe(1);
    expect(prim[0]!.mode ?? 4).toBe(4); // triangles
    expect(Object.keys(prim[0]!.attributes).sort()).toEqual(
      ['POSITION', 'TEXCOORD_0', '_MOTE_ANCHOR', '_MOTE_P0', '_MOTE_P1', '_MOTE_P2', '_MOTE_P3', '_MOTE_TORCH_IDX'].sort(),
    );

    const geo = ((await modelOnDisk()).getObjectByName(M.mesh) as THREE.Mesh).geometry;
    expect(geo.type).toBe('BufferGeometry');
    expect(M.cards).toBe(GALLERY_TORCHES.length * PER_POOL);
    expect(geo.getAttribute('position').count).toBe(M.cards * 4);
    expect(geo.getAttribute('uv').count).toBe(M.cards * 4);
    expect(geo.index!.count).toBe(M.cards * 6);
    // each card's two triangles use its own four points and no other card's
    for (let q = 0; q < M.cards; q++) {
      const used = new Set<number>();
      for (let k = 0; k < 6; k++) used.add(geo.index!.getX(q * 6 + k));
      expect([...used].sort((a, b) => a - b)).toEqual([q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 3]);
    }
  });

  it('each card is the mote the page drew: its anchor, drift numbers and torch to the bit, at rest where the page puts it', async () => {
    const geo = ((await modelOnDisk()).getObjectByName(M.mesh) as THREE.Mesh).geometry;
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const anchor = geo.getAttribute('_mote_anchor');
    const p = ['_mote_p0', '_mote_p1', '_mote_p2', '_mote_p3'].map((n) => geo.getAttribute(n));
    const torch = geo.getAttribute('_mote_torch_idx');
    expect(anchor.itemSize).toBe(3);
    let q = 0;
    for (let t = 0; t < GALLERY_TORCHES.length; t++) {
      const spec = GALLERY_TORCHES[t]!;
      const inward = spec.side === 'left' ? 1 : -1;
      const a = [spec.firePoint[0] + inward * 0.85, spec.firePoint[1] - 0.65, spec.firePoint[2]];
      for (let k = 0; k < PER_POOL; k++, q++) {
        const want = [
          0.25 + 2.25 * Math.sqrt(hash01(SEED, t * 131 + k, 7)),
          -1.85 + 3.15 * hash01(SEED, t * 131 + k, 19),
          hash01(SEED, t * 131 + k, 31) * Math.PI * 2,
          hash01(SEED, t * 131 + k, 47),
        ];
        const mid = [
          Math.min(3.55, Math.max(-3.55, a[0]! + Math.cos(want[2]!) * want[0]!)),
          Math.min(1.65, Math.max(-3.42, a[1]! + want[1]!)),
          a[2]! + Math.sin(want[2]!) * want[0]!,
        ];
        const half = 0.5 * (0.026 + 0.032 * ((want[3]! * 7.13) % 1));
        const corners = new Set<string>();
        for (let c = 0; c < 4; c++) {
          const i = q * 4 + c;
          // the numbers the program moves the card by: the same in all four corners, and the page's own to the bit
          expect(torch.getX(i)).toBe(t);
          expect([anchor.getX(i), anchor.getY(i), anchor.getZ(i)]).toEqual(a.map(Math.fround));
          expect(p.map((attr) => attr.getX(i))).toEqual(want.map(Math.fround));
          // the corner: left or right, top or bottom of the card by its UV ((0, 0) the top left), upright, facing +z
          const u = uv.getX(i);
          const v = uv.getY(i);
          expect([0, 1]).toContain(u);
          expect([0, 1]).toContain(v);
          corners.add(`${u},${v}`);
          expect(pos.getX(i)).toBeCloseTo(mid[0]! + (u * 2 - 1) * half, 5);
          expect(pos.getY(i)).toBeCloseTo(mid[1]! + (1 - v * 2) * half, 5);
          expect(pos.getZ(i)).toBeCloseTo(mid[2]!, 4);
        }
        expect(corners.size).toBe(4);
      }
    }
    expect(q).toBe(M.cards);
  });

  it('the page reads the made cards and draws them, the made dust map on them, as cards and not as points', async () => {
    const rig = createGalleryLitAir(7);
    const motes = motesOf(rig);
    const mat = motes.material as THREE.ShaderMaterial;
    expect(motes).toBeInstanceOf(THREE.Mesh);
    expect(resolveObjectPartId(motes)).toBe(ROW);
    // no model yet: nothing is drawn. The waiting mesh names what the made cards name, each empty
    for (const name of ['position', 'uv', 'aAnchor', 'aParams', 'aTorchIdx']) {
      expect(motes.geometry.getAttribute(name).count, name).toBe(0);
    }
    expect(isDrawnAsStandIn(motes, ROW)).toBe(true);

    const geo = readGalleryLitAirMoteCards(await modelOnDisk());
    expect(geo.getAttribute('aAnchor')).toBe(geo.getAttribute('_mote_anchor'));
    expect(geo.getAttribute('aTorchIdx')).toBe(geo.getAttribute('_mote_torch_idx'));
    const packed = geo.getAttribute('aParams');
    expect(packed.itemSize).toBe(4);
    expect(packed.count).toBe(M.cards * 4);
    for (const i of [0, 1, 191, 1536, 3071]) {
      expect([packed.getX(i), packed.getY(i), packed.getZ(i), packed.getW(i)]).toEqual(
        ['_mote_p0', '_mote_p1', '_mote_p2', '_mote_p3'].map((n) => geo.getAttribute(n).getX(i)),
      );
    }
    const waiting = motes.geometry;
    motes.geometry = geo;
    // the made cards without the made map: still nothing made is drawn on them
    expect(isDrawnAsStandIn(motes, ROW)).toBe(true);
    mat.uniforms.uMap!.value = loadedMap();
    expect(isDrawnAsStandIn(motes, ROW)).toBe(false);
    // what the page drew before, a cloud of bare points, is a stand-in with or without the map
    const cloud = new THREE.Points(geo, mat);
    cloud.name = motes.name;
    expect(isDrawnAsStandIn(cloud, ROW)).toBe(true);
    mat.uniforms.uMap!.value = null;
    motes.geometry = waiting;

    // a model that is not the made one is refused
    const noModel = /lit_air_mote_cards\.glb/;
    expect(() => readGalleryLitAirMoteCards(new THREE.Group())).toThrow(noModel);
    const bare = await modelOnDisk();
    (bare.getObjectByName(M.mesh) as THREE.Mesh).geometry.deleteAttribute('uv');
    expect(() => readGalleryLitAirMoteCards(bare)).toThrow(noModel);
    const renamed = await modelOnDisk();
    renamed.getObjectByName(M.mesh)!.name = 'something_else';
    expect(() => readGalleryLitAirMoteCards(renamed)).toThrow(noModel);
    rig.dispose();
  });

  it('the motes keep one program, sized and placed on screen as the point was, the made map on the made card', () => {
    const src = readFileSync(resolve(ROOT, 'src/world/gallery/fire/litAir.ts'), 'utf8');
    const part = (name: string): string => {
      const a = src.indexOf(`const ${name} = /* glsl */ \``);
      expect(a, name).toBeGreaterThan(-1);
      return src.slice(a, src.indexOf('`;', a));
    };
    const vert = part('MOTE_VERT');
    const frag = part('MOTE_FRAG');
    expect(vert).not.toMatch(/gl_PointSize/);
    expect(frag).not.toMatch(/gl_PointCoord/);
    expect(vert).toContain('(0.026 + 0.032 * fract(aParams.w * 7.13)) * (360.0 / max(-mvPos.z, 0.4))');
    // 8 pixels at most and 1 at least, as a point is drawn, and on the rasterizer's own sub-pixel grid
    expect(vert).toContain('float side = clamp(sz, 1.0, 8.0);');
    expect(vert).toContain('* uGrid + 0.5) / uGrid');
    // the corner a point of the card is comes from the made card's UV
    expect(vert).toContain('vec2 corner = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);');
    expect(vert).toContain('gl_Position.xy += corner * (side / uViewport.zw) * gl_Position.w;');
    expect(frag).toContain('texture2D(uMap, uMoteAt.xy + at * uMoteAt.zw)');
    // no points and no shape of its own left for the motes
    expect(src).not.toMatch(/new THREE\.Points\(emptyMoteGeo/);
    expect(src).toMatch(/new THREE\.Mesh\(emptyMoteGeo, moteMat\)/);

    const rig = createGalleryLitAir(7);
    const mat = motesOf(rig).material as THREE.ShaderMaterial;
    expect(mat.vertexShader).toBe(vert.slice(vert.indexOf('`') + 1));
    expect(mat.uniforms.uViewport!.value).toBeInstanceOf(THREE.Vector4);
    expect(mat.uniforms.uGrid!.value).toBe(16);
    expect(mat.side).toBe(THREE.DoubleSide);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    rig.dispose();
  });

  it('the parts row, the manifest and the kept script name the made cards as they lie on disk', () => {
    const rows = (partsDoc as { units: Record<string, { parts: Array<Record<string, unknown>> }> }).units.gallery!.parts;
    const row = rows.find((r) => r.id === ROW)!;
    expect(row.state).toBe('built');
    const files = row.files as Array<{ path: string; sha256: string; bytes: number; script: string }>;
    const entry = files.find((f) => f.path === `public${M.glb}`)!;
    expect(entry).toBeDefined();
    const bytes = readFileSync(FILE);
    expect(entry.bytes).toBe(bytes.length);
    expect(entry.sha256).toBe(createHash('sha256').update(bytes).digest('hex'));
    expect(entry.script).toBe(SCRIPT);
    expect(row.keptScripts as string[]).toContain(SCRIPT);
    expect(GALLERY_BUILT_ASSETS[ROW]).toContain(M.glb);
    // the clone the tests run in may be a sparse one without the pipeline folder: then the commit is what holds it
    const here = resolve(ROOT, SCRIPT);
    if (existsSync(here)) expect(readFileSync(here, 'utf8')).toContain('lit_air_mote_cards.glb');
  });
});
