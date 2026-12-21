// The made cards of the gallery wall torches' rising sparks (parts row gallery.wall-torches-in-holders): the model as
// it lies on disk (public/assets/gallery/air/torch_spark_cards.glb, made by
// pipeline/blender/gallery_hall/make_torch_spark_cards.py), held to the numbers the script gives, and the page held
// to drawing the made cards with the shared glow map on them, moved by the numbers it always worked out from its
// seed. The page has no card of its own: with no model, no spark.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import partsDoc from '../../../parts/PARTS.json';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import { hash01 } from './fire/flicker';
import {
  GALLERY_TORCH_SPARK_CARDS,
  createGalleryTorchFires,
  hangGalleryTorchSparkCards,
  readGalleryTorchSparkCards,
} from './fire/torchFire';
import { GALLERY_TORCHES } from './spec';

const ROOT = resolve(__dirname, '../../..');
const ROW = 'gallery.wall-torches-in-holders';
const M = GALLERY_TORCH_SPARK_CARDS;
const SITE_PATH = '/assets/gallery/air/torch_spark_cards.glb';
const FILE = resolve(ROOT, `public${SITE_PATH}`);
const SCRIPT = 'pipeline/blender/gallery_hall/make_torch_spark_cards.py';
const PER_TORCH = 32;

async function modelOnDisk(): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(FILE)).buffer, '')).scene;
}
const sparksOf = (rig: ReturnType<typeof createGalleryTorchFires>): THREE.Mesh =>
  rig.group.getObjectByName('gallery_torch_sparks') as THREE.Mesh;
/** A torch's cup, where its sparks come from, as the page always placed it. */
function cupOf(torch: (typeof GALLERY_TORCHES)[number]): [number, number, number] {
  const inward = torch.side === 'left' ? 1 : -1;
  return [torch.firePoint[0] - inward * 0.008, torch.firePoint[1] - 0.08, torch.firePoint[2]];
}

describe('gallery torch spark cards (gallery.wall-torches-in-holders)', () => {
  it('the model is one mesh of 512 cards, each of four points and two triangles with one UV set', async () => {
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
      ['POSITION', 'TEXCOORD_0', '_SPARK_ORIGIN', '_SPARK_TORCH_IDX', '_SPARK_K'].sort(),
    );

    const geo = ((await modelOnDisk()).getObjectByName(M.mesh) as THREE.Mesh).geometry;
    expect(geo.type).toBe('BufferGeometry');
    expect(M.cards).toBe(512);
    expect(M.cards).toBe(GALLERY_TORCHES.length * PER_TORCH);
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

  it('each torch has 32 cards in a ring round its cup, where a spark starts its rise, each naming its torch and itself', async () => {
    const geo = ((await modelOnDisk()).getObjectByName(M.mesh) as THREE.Mesh).geometry;
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const origin = geo.getAttribute('_spark_origin');
    const torchIdx = geo.getAttribute('_spark_torch_idx');
    const sparkK = geo.getAttribute('_spark_k');
    expect(origin.itemSize).toBe(3);
    const half = 0.042 / 2;
    for (const torch of GALLERY_TORCHES) {
      const cup = cupOf(torch);
      for (let k = 0; k < PER_TORCH; k++) {
        const card = torch.index * PER_TORCH + k;
        const a = (2 * Math.PI * k) / PER_TORCH;
        const mid = [cup[0] + Math.cos(a) * 0.018, cup[1] + 0.06, cup[2] + Math.sin(a) * 0.018];
        const corners = new Set<string>();
        for (let c = 0; c < 4; c++) {
          const i = card * 4 + c;
          // the numbers the page moves the card by: the same in all four corners
          expect([origin.getX(i), origin.getY(i), origin.getZ(i)]).toEqual(cup.map(Math.fround));
          expect(torchIdx.getX(i)).toBe(torch.index);
          expect(sparkK.getX(i)).toBe(k);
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
  });

  it('the page hangs the made cards on its sparks, each spark moved by the numbers its seed always gave it', async () => {
    const rig = createGalleryTorchFires(7, []);
    const other = createGalleryTorchFires(1922, []);
    const gone = createGalleryTorchFires(7, []);
    const sparks = sparksOf(rig);
    expect(sparks).toBeInstanceOf(THREE.Mesh);
    expect(sparks).not.toBeInstanceOf(THREE.Points);
    // no model yet: nothing is drawn. The waiting mesh names what the hung cards name, each empty
    const names = ['position', 'uv', 'aOrigin', 'aParams', 'aTorchIdx'];
    for (const name of names) expect(sparks.geometry.getAttribute(name).count, name).toBe(0);
    const waitingGone = sparksOf(gone).geometry;
    gone.dispose();

    const made = readGalleryTorchSparkCards(await modelOnDisk());
    hangGalleryTorchSparkCards(made);
    // a rig taken down before the cards came is left alone
    expect(sparksOf(gone).geometry).toBe(waitingGone);
    for (const [r, seed] of [[rig, 7], [other, 1922]] as const) {
      const geo = sparksOf(r).geometry;
      expect(Object.keys(geo.attributes).sort()).toEqual([...names].sort());
      // the model's own points, triangles and UV set
      expect(geo.getAttribute('position')).toBe(made.getAttribute('position'));
      expect(geo.getAttribute('uv')).toBe(made.getAttribute('uv'));
      expect(geo.index).toBe(made.index);
      expect(geo.getAttribute('aOrigin')).toBe(made.getAttribute('_spark_origin'));
      expect(geo.getAttribute('aTorchIdx')).toBe(made.getAttribute('_spark_torch_idx'));
      const params = geo.getAttribute('aParams');
      expect(params.itemSize).toBe(4);
      expect(params.count).toBe(M.cards * 4);
      for (const torch of GALLERY_TORCHES) {
        for (let k = 0; k < PER_TORCH; k++) {
          const n = torch.index * 97 + k;
          const want = [
            hash01(seed, n, 11),
            hash01(seed, n, 23),
            0.45 + 0.75 * hash01(seed, n, 37),
            0.028 + 0.028 * hash01(seed, n, 53),
          ].map(Math.fround);
          for (let c = 0; c < 4; c++) {
            const i = (torch.index * PER_TORCH + k) * 4 + c;
            expect([params.getX(i), params.getY(i), params.getZ(i), params.getW(i)]).toEqual(want);
          }
        }
      }
    }
    // each sparks mesh has its own numbers; a second hanging finds nothing waiting
    expect(sparksOf(rig).geometry.getAttribute('aParams')).not.toBe(sparksOf(other).geometry.getAttribute('aParams'));
    const hung = sparksOf(rig).geometry;
    hangGalleryTorchSparkCards(made);
    expect(sparksOf(rig).geometry).toBe(hung);

    // a model that is not the made one is refused
    const noModel = /torch_spark_cards\.glb/;
    expect(() => readGalleryTorchSparkCards(new THREE.Group())).toThrow(noModel);
    const bare = await modelOnDisk();
    (bare.getObjectByName(M.mesh) as THREE.Mesh).geometry.deleteAttribute('uv');
    expect(() => readGalleryTorchSparkCards(bare)).toThrow(noModel);
    const renamed = await modelOnDisk();
    renamed.getObjectByName(M.mesh)!.name = 'something_else';
    expect(() => readGalleryTorchSparkCards(renamed)).toThrow(noModel);
    const moved = await modelOnDisk();
    moved.getObjectByName(M.mesh)!.position.set(0, 0.1, 0);
    expect(() => readGalleryTorchSparkCards(moved)).toThrow(noModel);
    rig.dispose();
    other.dispose();
  });

  it('the sparks keep one program and their motion, sized and placed on screen as the point was', () => {
    const src = readFileSync(resolve(ROOT, 'src/world/gallery/fire/torchFire.ts'), 'utf8');
    const part = (name: string): string => {
      const a = src.indexOf(`const ${name} = /* glsl */ \``);
      expect(a, name).toBeGreaterThan(-1);
      return src.slice(a, src.indexOf('`;', a));
    };
    const vert = part('SPARK_VERT');
    const frag = part('SPARK_FRAG');
    expect(vert).not.toMatch(/gl_PointSize/);
    expect(frag).not.toMatch(/gl_PointCoord/);
    // the motion is the point's: the life, the rise, the swirl, by the same numbers
    expect(vert).toContain('float period = 1.05 + aParams.y * 1.15;');
    expect(vert).toContain('float life = fract((uTimeS + aParams.x * 17.31 + uSeed * 0.37) / period);');
    expect(vert).toContain('float rise = life * (0.48 + aParams.y * 0.82);');
    expect(vert).toContain('float ang = aParams.x * 6.283185 + life * (4.5 + aParams.z * 3.5);');
    expect(vert).toContain('float rad = (0.018 + life * 0.13 * aParams.z) * (0.65 + 0.35 * sin(uTimeS * 2.7 + aParams.x * 11.0));');
    expect(vert).toContain('float sizePx = aParams.w * (1.0 - 0.55 * life) * lit * (260.0 / max(camDist, 2.0));');
    // 6 pixels at most and 1.5 at least, as the point was drawn, and on the rasterizer's own sub-pixel grid
    expect(vert).toContain('float side = clamp(sizePx, 1.5, 6.0);');
    expect(vert).toContain('* uGrid + 0.5) / uGrid');
    // the corner a point of the card is comes from the made card's UV
    expect(vert).toContain('vec2 corner = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);');
    expect(vert).toContain('gl_Position.xy += corner * (side / uViewport.zw) * gl_Position.w;');
    // the glow is the shared glow map's, tinted and faded as it was
    expect(frag).toContain('vec4 glow = texture2D(uGlowMap, vec2(0.5) + d * 0.2);');
    expect(frag).toContain('float edge = pow(max(0.0, 1.0 - r2), 2.4);');
    expect(frag).toContain('gl_FragColor = vec4(glow.rgb * tint * vHot, core * fade);');
    // no points and no card of its own left for the sparks
    expect(src).not.toMatch(/new THREE\.Points\(/);
    expect(src).toMatch(/new THREE\.Mesh\(noSparkCardsYet\(\), sparkMat\)/);

    const rig = createGalleryTorchFires(7, []);
    const mat = sparksOf(rig).material as THREE.ShaderMaterial;
    expect(mat.vertexShader).toBe(vert.slice(vert.indexOf('`') + 1));
    expect(mat.fragmentShader).toBe(frag.slice(frag.indexOf('`') + 1));
    expect(mat.uniforms.uViewport!.value).toBeInstanceOf(THREE.Vector4);
    expect(mat.uniforms.uGrid!.value).toBe(16);
    expect(mat.uniforms.uGlowMap!.value).toBeInstanceOf(THREE.Texture);
    expect(mat.side).toBe(THREE.DoubleSide);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(sparksOf(rig).renderOrder).toBe(15);
    expect(sparksOf(rig).frustumCulled).toBe(false);
    rig.dispose();
  });

  it('the parts row, the hall\'s list of made files and the kept script name the made cards as they lie on disk', () => {
    const rows = (partsDoc as { units: Record<string, { parts: Array<Record<string, unknown>> }> }).units.gallery!.parts;
    const row = rows.find((r) => r.id === ROW)!;
    expect(row.state).toBe('built');
    const files = row.files as Array<{ path: string; sha256: string; bytes: number; script?: string }>;
    const entry = files.find((f) => f.path === `public${SITE_PATH}`)!;
    expect(entry).toBeDefined();
    const bytes = readFileSync(FILE);
    expect(entry.bytes).toBe(bytes.length);
    expect(entry.sha256).toBe(createHash('sha256').update(bytes).digest('hex'));
    expect(entry.script).toBe(SCRIPT);
    // the page's code for the fire, as the row counts it
    const code = files.find((f) => f.path === 'src/world/gallery/fire/torchFire.ts')!;
    const codeBytes = readFileSync(resolve(ROOT, code.path));
    expect(code.bytes).toBe(codeBytes.length);
    expect(code.sha256).toBe(createHash('sha256').update(codeBytes).digest('hex'));
    expect(Object.values(GALLERY_BUILT_ASSETS).flat()).toContain(SITE_PATH);
    expect(M.glb).toBe('../air/torch_spark_cards.glb');
    // the clone the tests run in may be a sparse one without the pipeline folder: then the commit is what holds it
    const here = resolve(ROOT, SCRIPT);
    if (existsSync(here)) expect(readFileSync(here, 'utf8')).toContain('torch_spark_cards.glb');
  });
});
