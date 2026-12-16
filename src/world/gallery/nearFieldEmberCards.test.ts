// The made cards of the gallery's low drifting embers (parts row gallery.near-field-embers): the model as it lies on
// disk (public/assets/gallery/air/near_field_ember_cards.glb, made by
// pipeline/blender/gallery_hall/make_near_field_ember_cards.py), held to the numbers of the cloud of bare points the
// page once drew, and the page held to drawing the made cards with the made ember tiles on them. The page has no
// card of its own: with no model, no ember.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import partsDoc from '../../../parts/PARTS.json';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import { hash01 } from './fire/flicker';
import {
  GALLERY_NEAR_FIELD_EMBERS_GLB,
  GALLERY_NEAR_FIELD_EMBER_CARDS,
  createGalleryLitAir,
  readGalleryNearFieldEmberCards,
} from './fire/litAir';

const ROOT = resolve(__dirname, '../../..');
const ROW = 'gallery.near-field-embers';
const M = GALLERY_NEAR_FIELD_EMBER_CARDS;
const FILE = resolve(ROOT, 'public', M.glb.replace(/^\//, ''));
const CLOUD = resolve(ROOT, 'public', GALLERY_NEAR_FIELD_EMBERS_GLB.url.replace(/^\//, ''));
const SCRIPT = 'pipeline/blender/gallery_hall/make_near_field_ember_cards.py';
const SEED = 1922;

async function sceneOf(file: string): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, '')).scene;
}
const modelOnDisk = (): Promise<THREE.Object3D> => sceneOf(FILE);
const embersOf = (rig: ReturnType<typeof createGalleryLitAir>): THREE.Mesh =>
  rig.group.getObjectByName('gallery_near_field_embers') as THREE.Mesh;
/** The dust map as the page holds it once it is loaded: an image of the map's own size. */
function loadedMap(): THREE.Texture {
  const map = new THREE.Texture();
  (map as { image: unknown }).image = { width: 208, height: 476 };
  return map;
}

describe('gallery near-field ember cards (gallery.near-field-embers)', () => {
  it('the model is one mesh of 230 cards, each of four points and two triangles with one UV set', async () => {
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
      ['POSITION', 'TEXCOORD_0', '_EMBER_BASE', '_EMBER_SPEED', '_EMBER_PHASE', '_EMBER_SIZE', '_EMBER_DRIFT_AMP'].sort(),
    );

    const geo = ((await modelOnDisk()).getObjectByName(M.mesh) as THREE.Mesh).geometry;
    expect(geo.type).toBe('BufferGeometry');
    expect(M.cards).toBe(GALLERY_NEAR_FIELD_EMBERS_GLB.count);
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

  it('each card is the ember the page drew: the old cloud to the bit, and at rest where its rise starts', async () => {
    const geo = ((await modelOnDisk()).getObjectByName(M.mesh) as THREE.Mesh).geometry;
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const base = geo.getAttribute('_ember_base');
    const names = ['_ember_speed', '_ember_phase', '_ember_size', '_ember_drift_amp'];
    const nums = names.map((n) => geo.getAttribute(n));
    expect(base.itemSize).toBe(3);

    // the cloud of bare points the embers were drawn from: the same numbers, ember for ember
    let cloud: THREE.BufferGeometry | null = null;
    (await sceneOf(CLOUD)).traverse((o) => {
      if (!cloud && o instanceof THREE.Points) cloud = o.geometry as THREE.BufferGeometry;
    });
    expect(cloud).not.toBeNull();
    const old = cloud! as THREE.BufferGeometry;
    const oldPos = old.getAttribute('position');
    const oldNums = ['_a_speed', '_a_phase', '_a_size', '_a_drift_amp'].map((n) => old.getAttribute(n));
    expect(oldPos.count).toBe(M.cards);

    const pageSeed = (SEED % 1000) * 0.7319 + 23.4;
    for (let e = 0; e < M.cards; e++) {
      const want = [
        hash01(SEED, e * 97 + 61, 109),
        hash01(SEED, e * 97 + 79, 113),
        0.042 + 0.068 * hash01(SEED, e * 53 + 7, 127),
        0.14 + 0.24 * hash01(SEED, e * 71 + 11, 131),
      ];
      const b = [oldPos.getX(e), oldPos.getY(e), oldPos.getZ(e)];
      expect(b[0]).toBe(Math.fround((hash01(SEED, e * 97 + 13, 101) * 2 - 1) * 3.75));
      expect(b[1]).toBe(Math.fround(-3.5 + 0.08 + hash01(SEED, e * 97 + 29, 103) * 1.2));
      expect(b[2]!).toBeCloseTo(-71.2 - Math.pow(hash01(SEED, e * 97 + 43, 107), 1.1) * 12.8, 4);
      const big = ((want[1]! * 23.17 + pageSeed * 1.13) * 7.31) % 1;
      const half = 0.5 * want[2]! * (0.4 + 1.5 * big * big);
      const corners = new Set<string>();
      for (let c = 0; c < 4; c++) {
        const i = e * 4 + c;
        // the numbers the program moves the card by: the same in all four corners, and the old cloud's to the bit
        expect([base.getX(i), base.getY(i), base.getZ(i)]).toEqual(b);
        expect(nums.map((attr) => attr.getX(i))).toEqual(oldNums.map((attr) => attr.getX(e)));
        expect(nums.map((attr) => attr.getX(i))).toEqual(want.map(Math.fround));
        // the corner: left or right, top or bottom of the card by its UV ((0, 0) the top left), upright, facing +z
        const u = uv.getX(i);
        const v = uv.getY(i);
        expect([0, 1]).toContain(u);
        expect([0, 1]).toContain(v);
        corners.add(`${u},${v}`);
        expect(pos.getX(i)).toBeCloseTo(b[0]! + (u * 2 - 1) * half, 5);
        expect(pos.getY(i)).toBeCloseTo(b[1]! + (1 - v * 2) * half, 5);
        expect(pos.getZ(i)).toBeCloseTo(b[2]!, 4);
      }
      expect(corners.size).toBe(4);
    }
  });

  it('the page reads the made cards and draws them, the made ember tiles on them, as cards and not as points', async () => {
    const rig = createGalleryLitAir(7);
    const embers = embersOf(rig);
    const mat = embers.material as THREE.ShaderMaterial;
    expect(embers).toBeInstanceOf(THREE.Mesh);
    expect(resolveObjectPartId(embers)).toBe(ROW);
    // no model yet: nothing is drawn. The waiting mesh names what the made cards name, each empty
    for (const name of ['position', 'uv', 'aBasePos', 'aSeedParams']) {
      expect(embers.geometry.getAttribute(name).count, name).toBe(0);
    }
    expect(isDrawnAsStandIn(embers, ROW)).toBe(true);

    const geo = readGalleryNearFieldEmberCards(await modelOnDisk());
    expect(geo.getAttribute('aBasePos')).toBe(geo.getAttribute('_ember_base'));
    const packed = geo.getAttribute('aSeedParams');
    expect(packed.itemSize).toBe(4);
    expect(packed.count).toBe(M.cards * 4);
    for (const i of [0, 1, 191, 536, 919]) {
      expect([packed.getX(i), packed.getY(i), packed.getZ(i), packed.getW(i)]).toEqual(
        ['_ember_speed', '_ember_phase', '_ember_size', '_ember_drift_amp'].map((n) => geo.getAttribute(n).getX(i)),
      );
    }
    const waiting = embers.geometry;
    embers.geometry = geo;
    // the made cards without the made map: still nothing made is drawn on them
    expect(isDrawnAsStandIn(embers, ROW)).toBe(true);
    mat.uniforms.uMap!.value = loadedMap();
    expect(isDrawnAsStandIn(embers, ROW)).toBe(false);
    // what the page drew before, a cloud of bare points, is a stand-in with or without the map
    const cloud = new THREE.Points(geo, mat);
    cloud.name = embers.name;
    cloud.userData = { ...embers.userData };
    expect(isDrawnAsStandIn(cloud, ROW)).toBe(true);
    mat.uniforms.uMap!.value = null;
    embers.geometry = waiting;

    // a model that is not the made one is refused
    const noModel = /near_field_ember_cards\.glb/;
    expect(() => readGalleryNearFieldEmberCards(new THREE.Group())).toThrow(noModel);
    const bare = await modelOnDisk();
    (bare.getObjectByName(M.mesh) as THREE.Mesh).geometry.deleteAttribute('uv');
    expect(() => readGalleryNearFieldEmberCards(bare)).toThrow(noModel);
    const renamed = await modelOnDisk();
    renamed.getObjectByName(M.mesh)!.name = 'something_else';
    expect(() => readGalleryNearFieldEmberCards(renamed)).toThrow(noModel);
    rig.dispose();
  });

  it('the embers keep one program and their motion, sized and placed on screen as the point was', () => {
    const src = readFileSync(resolve(ROOT, 'src/world/gallery/fire/litAir.ts'), 'utf8');
    const part = (name: string): string => {
      const a = src.indexOf(`const ${name} = /* glsl */ \``);
      expect(a, name).toBeGreaterThan(-1);
      return src.slice(a, src.indexOf('`;', a));
    };
    const vert = part('EMBER_VERT');
    const frag = part('EMBER_FRAG');
    expect(vert).not.toMatch(/gl_PointSize/);
    expect(frag).not.toMatch(/gl_PointCoord/);
    // the motion is the point's: the rise, the sway, the fade and the pulse, by the same numbers
    expect(vert).toContain('float t = uTimeS * (0.22 + aSeedParams.x * 0.32);');
    expect(vert).toContain('float cycle = fract(t * 0.28 + aSeedParams.y);');
    expect(vert).toContain('float rise = cycle * 1.35;');
    expect(vert).toContain('vec3 pos = aBasePos + vec3(swayX, rise, swayZ);');
    expect(vert).toContain('float pulse = 0.68 + 0.32 * sin(uTimeS * 5.3 + p * 4.1);');
    expect(vert).toContain('float sz = aSeedParams.z * (0.4 + 1.5 * big * big) * (440.0 / max(-mvPos.z, 0.5));');
    // 17 pixels at most and 1.4 at least, as the point was drawn, and on the rasterizer's own sub-pixel grid
    expect(vert).toContain('float side = clamp(sz, 1.4, 17.0);');
    expect(vert).toContain('* uGrid + 0.5) / uGrid');
    // the corner a point of the card is comes from the made card's UV
    expect(vert).toContain('vec2 corner = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);');
    expect(vert).toContain('gl_Position.xy += corner * (side / uViewport.zw) * gl_Position.w;');
    expect(frag).toContain('texture2D(uMap, uCoreAt.xy + uv * uCoreAt.zw)');
    expect(frag).toContain('texture2D(uMap, uHaloAt.xy + uv * uHaloAt.zw)');
    // no points and no shape of its own left for the embers
    expect(src).not.toMatch(/new THREE\.Points\(emptyEmberGeo/);
    expect(src).toMatch(/new THREE\.Mesh\(emptyEmberGeo, emberMat\)/);

    const rig = createGalleryLitAir(7);
    const mat = embersOf(rig).material as THREE.ShaderMaterial;
    expect(mat.vertexShader).toBe(vert.slice(vert.indexOf('`') + 1));
    expect(mat.uniforms.uViewport!.value).toBeInstanceOf(THREE.Vector4);
    expect(mat.uniforms.uGrid!.value).toBe(16);
    expect(mat.side).toBe(THREE.DoubleSide);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    rig.dispose();
  });

  it('the parts row and the kept script name the made cards as they lie on disk', () => {
    const rows = (partsDoc as { units: Record<string, { parts: Array<Record<string, unknown>> }> }).units.gallery!.parts;
    const row = rows.find((r) => r.id === ROW)!;
    expect(row.state).toBe('built');
    expect(row.method).toBe('mesh');
    const files = row.files as Array<{ path: string; sha256: string; bytes: number; script: string }>;
    const entry = files.find((f) => f.path === `public${M.glb}`)!;
    expect(entry).toBeDefined();
    const bytes = readFileSync(FILE);
    expect(entry.bytes).toBe(bytes.length);
    expect(entry.sha256).toBe(createHash('sha256').update(bytes).digest('hex'));
    expect(entry.script).toBe(SCRIPT);
    expect(row.keptScripts as string[]).toContain(SCRIPT);
    // the clone the tests run in may be a sparse one without the pipeline folder: then the commit is what holds it
    const here = resolve(ROOT, SCRIPT);
    if (existsSync(here)) expect(readFileSync(here, 'utf8')).toContain('near_field_ember_cards.glb');
  });
});
