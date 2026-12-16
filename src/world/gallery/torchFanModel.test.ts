// The made pieces of the torch light fans (parts row gallery.wall-torches-in-holders): the two cards and the map of a
// fan's body as they lie on disk in the air's own folder (public/assets/gallery/air), held to the planes and to the
// formula the page once wrote and to what is written beside the fans' shader (GALLERY_TORCH_FAN in fire/litAir.ts).
// The page has no card and no body of its own: with no model and no map, no fan.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import {
  AIR_FAN_NEAR_FADE_M,
  GALLERY_TORCH_FAN,
  createGalleryLitAir,
  hangGalleryTorchFanCards,
  readGalleryTorchFanCards,
} from './fire/litAir';
import { readGalleryAirMade } from './polish';
import { GALLERY_TORCHES } from './spec';

const ROOT = resolve(__dirname, '../../..');
const PUBLIC = resolve(ROOT, 'public');
const ROW = 'gallery.wall-torches-in-holders';
const F = GALLERY_TORCH_FAN;
// the table's paths are written from the architecture folder, where the loader reads
const onDisk = (file: string): string => resolve(PUBLIC, 'assets/gallery/architecture', file);

async function modelOnDisk(file: string): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(onDisk(file))).buffer, '')).scene;
}
/** The fan's body map as the page holds it once it is loaded: an image of the map's own size. */
function loadedBody(): THREE.Texture {
  const map = new THREE.Texture();
  (map as { image: unknown }).image = { width: F.width, height: F.height };
  return map;
}
const readMade = (): ReturnType<typeof readGalleryAirMade> =>
  readGalleryAirMade({ model: modelOnDisk, map: async (file) => (file === F.map ? loadedBody() : new THREE.Texture()) });
const sheetsOf = (rig: ReturnType<typeof createGalleryLitAir>): THREE.Mesh[] =>
  GALLERY_TORCHES.flatMap(
    (t) => rig.group.getObjectByName(`gallery_air_fan_${t.side}_${t.pillarNumber}`)!.children as THREE.Mesh[],
  );
const kindOf = (k: number): 'near' | 'mid' => (GALLERY_TORCHES[Math.floor(k / 2)].pillarNumber >= 2 ? 'mid' : 'near');
const bodyOf = (sheet: THREE.Mesh): { value: THREE.Texture | null } => (sheet.material as THREE.ShaderMaterial).uniforms.uMap;

/** Reads an 8-bit grey PNG (the kind the script writes): its size and its levels, top row first. */
function greyPng(file: Buffer): { width: number; height: number; levels: Uint8Array } {
  let width = 0;
  let height = 0;
  const packed: Buffer[] = [];
  for (let at = 8; at < file.length; ) {
    const size = file.readUInt32BE(at);
    const kind = file.toString('latin1', at + 4, at + 8);
    if (kind === 'IHDR') {
      width = file.readUInt32BE(at + 8);
      height = file.readUInt32BE(at + 12);
      // 8 bits, grey, not interlaced
      expect(Array.from(file.subarray(at + 16, at + 21))).toEqual([8, 0, 0, 0, 0]);
    }
    if (kind === 'IDAT') packed.push(file.subarray(at + 8, at + 8 + size));
    at += 12 + size;
  }
  const rows = inflateSync(Buffer.concat(packed));
  expect(rows.length).toBe((width + 1) * height);
  const levels = new Uint8Array(width * height);
  for (let row = 0; row < height; row++) {
    const filter = rows[row * (width + 1)];
    for (let col = 0; col < width; col++) {
      const left = col > 0 ? levels[row * width + col - 1] : 0;
      const up = row > 0 ? levels[(row - 1) * width + col] : 0;
      const upLeft = row > 0 && col > 0 ? levels[(row - 1) * width + col - 1] : 0;
      const nearest = (): number => {
        const [a, b, c] = [Math.abs(up - upLeft), Math.abs(left - upLeft), Math.abs(left + up - 2 * upLeft)];
        return a <= b && a <= c ? left : b <= c ? up : upLeft;
      };
      const from = [0, left, up, (left + up) >> 1, nearest()][filter];
      levels[row * width + col] = (rows[row * (width + 1) + 1 + col] + from) & 255;
    }
  }
  return { width, height, levels };
}

const sstep = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
/** The body the page once wrote in the fans' shader, the part of it that hangs on the fan alone. */
const pageBody = (dx: number, down: number): number =>
  Math.exp(-dx * dx * 1.15) *
  sstep(2, 0, dx) *
  (sstep(0, 0.3, down) * 0.9 * sstep(0.08, 0.6, down) * Math.exp(-down * 0.42) * (1 - sstep(0.3, 0.92, down)));

describe('gallery torch light fans (made model and made map)', () => {
  it('lie in the air folder, are listed with their row, and are two small cards and one small grey map', async () => {
    expect(F.glb.startsWith('../air/')).toBe(true);
    expect(F.map.startsWith('../air/maps/')).toBe(true);
    expect(existsSync(onDisk(F.glb))).toBe(true);
    expect(existsSync(onDisk(F.map))).toBe(true);
    expect(GALLERY_BUILT_ASSETS[ROW]).toContain('/assets/gallery/air/torch_fan_cards.glb');
    expect(GALLERY_BUILT_ASSETS[ROW]).toContain('/assets/gallery/air/maps/torch_fan_body.png');
    expect(statSync(onDisk(F.glb)).size).toBeLessThanOrEqual(3000);
    expect(statSync(onDisk(F.map)).size).toBeLessThanOrEqual(3000);
    const meshes: THREE.Mesh[] = [];
    (await modelOnDisk(F.glb)).traverse((child) => {
      if (child instanceof THREE.Mesh) meshes.push(child);
    });
    expect(meshes.map((mesh) => mesh.name).sort()).toEqual([F.mid.name, F.near.name]);
    for (const mesh of meshes) expect(mesh.geometry.index!.count / 3).toBe(F.trianglesEach);
    // the script that makes both is kept, and the files are the ones it wrote
    expect(existsSync(resolve(ROOT, 'pipeline/blender/gallery_hall/make_torch_fan.py'))).toBe(true);
    const sha = (file: string): string => createHash('sha256').update(readFileSync(onDisk(file))).digest('hex');
    expect(sha(F.glb)).toBe('0f0272159f1e3d52d440b8b50016d63aaeeffdd6c30ffd7b73a16e9509289e85');
    expect(sha(F.map)).toBe('4c87c75a41b5b01273ce91c68139ea34a545661013d3c76b00c86e1c302df790');
  });

  it('are the cards the page once wrote: 3.8 x 4.4 m and 4.4 x 5.4 m hanging from the torch, corner for corner', async () => {
    const scene = await modelOnDisk(F.glb);
    const made = readGalleryTorchFanCards(scene, loadedBody());
    for (const kind of ['near', 'mid'] as const) {
      const [wide, long] = F[kind].size;
      const plane = new THREE.PlaneGeometry(wide, long, 1, 1);
      plane.translate(0, -long / 2, 0);
      for (const name of ['position', 'normal', 'uv']) {
        const was = Array.from(plane.getAttribute(name).array as Float32Array);
        const is = Array.from(made[kind].getAttribute(name).array as Float32Array);
        expect(is.length).toBe(was.length);
        // every number is the plane's own, bit for bit (-0 and 0 are one number)
        is.forEach((v, i) => expect(v + 0).toBe(was[i] + 0));
      }
      expect(Array.from(made[kind].index!.array)).toEqual(Array.from(plane.index!.array));
      expect(made[kind].type).toBe('BufferGeometry');
      plane.dispose();
    }
  });

  it('holds in its map the body the page once wrote, to within half a grey level, and is no flat map', () => {
    const png = greyPng(readFileSync(onDisk(F.map)));
    expect([png.width, png.height]).toEqual([F.width, F.height]);
    let worst = 0;
    let brightest = 0;
    const levels = new Set<number>();
    for (let row = 0; row < F.height; row++) {
      for (let col = 0; col < F.width; col++) {
        const level = png.levels[row * F.width + col];
        levels.add(level);
        brightest = Math.max(brightest, level);
        // a texel holds the square root of its share of the fullest light; rows run from the torch down, columns
        // from the fan's middle line out to dxFull half-spreads
        const want = Math.sqrt(pageBody((col * F.dxFull) / (F.width - 1), row / (F.height - 1)) / F.full) * 255;
        worst = Math.max(worst, Math.abs(level - want));
      }
    }
    expect(worst).toBeLessThanOrEqual(0.51);
    // the fullest light is the map's top level or the one below it; the torch's row and the outer column are dark
    expect(brightest).toBeGreaterThanOrEqual(254);
    expect(levels.size).toBeGreaterThan(200);
    for (let col = 0; col < F.width; col++) expect(png.levels[col]).toBe(0);
    for (let row = 0; row < F.height; row++) expect(png.levels[row * F.width + F.width - 1]).toBe(0);
  });

  it('are the only card and the only body a fan has: none before they are read, the made ones after', async () => {
    const rig = createGalleryLitAir(7);
    const sheets = sheetsOf(rig);
    expect(sheets.length).toBe(GALLERY_TORCHES.length * 2);
    for (const sheet of sheets) {
      expect(sheet.geometry.getAttribute('position').count).toBe(0);
      expect(bodyOf(sheet).value).toBeNull();
    }
    const scene = await modelOnDisk(F.glb);
    const made = readGalleryTorchFanCards(scene, loadedBody());
    hangGalleryTorchFanCards(made);
    sheets.forEach((sheet, k) => {
      expect(sheet.geometry).toBe(made[kindOf(k)]);
      expect(bodyOf(sheet).value).toBe(made.body);
    });
    // the body is read as it stands: no smaller copies, no flip
    expect(made.body.generateMipmaps).toBe(false);
    expect(made.body.minFilter).toBe(THREE.LinearFilter);
    expect(made.body.magFilter).toBe(THREE.LinearFilter);
    // fans hung after that read wait for the next one; the hall's own air reader brings it
    const later = createGalleryLitAir(7);
    for (const sheet of sheetsOf(later)) expect(sheet.geometry.getAttribute('position').count).toBe(0);
    await readMade();
    sheetsOf(later).forEach((sheet) => {
      expect(sheet.geometry.getAttribute('position').count).toBe(4);
      expect(bodyOf(sheet).value).not.toBeNull();
    });
    sheets.forEach((sheet, k) => expect(sheet.geometry).toBe(made[kindOf(k)]));
    rig.dispose();
    later.dispose();
  });

  it('leaves taken-down fans alone', async () => {
    const rig = createGalleryLitAir(7);
    const sheets = sheetsOf(rig);
    rig.dispose();
    await readMade();
    for (const sheet of sheets) {
      expect(sheet.geometry.getAttribute('position').count).toBe(0);
      expect(bodyOf(sheet).value).toBeNull();
    }
  });

  it('is skipped inside its near fade before and after the cards are hung, by the same answer', async () => {
    const rig = createGalleryLitAir(7);
    rig.group.updateMatrixWorld(true);
    const renderer = null as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    const cameras = [
      [0, -1.85, -78.0, 0, -1.6, -70.3],
      [-2.6, -1.2, -72.4, -4.4, -0.6, -74.8],
      [2.9, -2.4, -80.6, 4.3, -0.2, -81.2],
    ].map(([x, y, z, tx, ty, tz]) => {
      const camera = new THREE.PerspectiveCamera(43, 1280 / 720, 0.05, 400);
      camera.position.set(x, y, z);
      camera.lookAt(tx, ty, tz);
      camera.updateMatrixWorld(true);
      camera.updateProjectionMatrix();
      return camera;
    });
    const during = (mesh: THREE.Mesh): number[] =>
      cameras.map((camera) => {
        mesh.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as unknown as THREE.Group);
        const count = mesh.geometry.drawRange.count;
        mesh.onAfterRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as unknown as THREE.Group);
        expect(mesh.geometry.drawRange.count).toBe(Infinity);
        return count;
      });
    const sheets = sheetsOf(rig);
    const before = sheets.map(during);
    hangGalleryTorchFanCards(readGalleryTorchFanCards(await modelOnDisk(F.glb), loadedBody()));
    rig.group.updateMatrixWorld(true);
    const after = sheets.map(during);
    expect(after).toEqual(before);
    // both answers are given from these three places: some fans are skipped, some are drawn
    expect(after.flat()).toContain(0);
    expect(after.flat()).toContain(Infinity);
    expect(AIR_FAN_NEAR_FADE_M).toBe(2.4);
    rig.dispose();
  });

  it('refuses a model that is not the one the script makes', async () => {
    const noModel = /torch_fan_cards\.glb is not the model as it was made/;
    const short = await modelOnDisk(F.glb);
    short.remove(short.getObjectByName(F.near.name)!);
    expect(() => readGalleryTorchFanCards(short, loadedBody())).toThrow(noModel);
    const renamed = await modelOnDisk(F.glb);
    renamed.getObjectByName(F.mid.name)!.name = 'some_other_card';
    expect(() => readGalleryTorchFanCards(renamed, loadedBody())).toThrow(noModel);
    const more = await modelOnDisk(F.glb);
    more.add(new THREE.Mesh(new THREE.BufferGeometry()));
    expect(() => readGalleryTorchFanCards(more, loadedBody())).toThrow(noModel);
    const other = await modelOnDisk(F.glb);
    (other.getObjectByName(F.near.name) as THREE.Mesh).geometry = new THREE.PlaneGeometry(3.8, 4.4, 2, 2);
    expect(() => readGalleryTorchFanCards(other, loadedBody())).toThrow(noModel);
    const bare = await modelOnDisk(F.glb);
    (bare.getObjectByName(F.mid.name) as THREE.Mesh).geometry.deleteAttribute('normal');
    expect(() => readGalleryTorchFanCards(bare, loadedBody())).toThrow(noModel);
    expect(() => readGalleryTorchFanCards(new THREE.Group(), loadedBody())).toThrow(noModel);
  });

  it('guard: a plane written in the page is a stand-in; the made card with the made map on it is not', async () => {
    const rig = createGalleryLitAir(7);
    const sheet = sheetsOf(rig)[5];
    const body = bodyOf(sheet);
    // no card yet: nothing made is drawn. The waiting sheet names a place, a facing and a UV set, each empty, as
    // the made card names them, so the renderer keeps it on the fans' own program
    expect(isDrawnAsStandIn(sheet, ROW)).toBe(true);
    for (const name of ['position', 'normal', 'uv']) expect(sheet.geometry.getAttribute(name).count).toBe(0);
    expect(Object.keys(sheet.geometry.attributes).sort()).toEqual(['normal', 'position', 'uv']);
    expect(sheet.geometry.index).toBeNull();
    // what the page drew before: its own plane, with or without a map on it
    const waiting = sheet.geometry;
    const [wide, long] = F[kindOf(5)].size;
    const plane = new THREE.PlaneGeometry(wide, long, 1, 1);
    sheet.geometry = plane;
    expect(isDrawnAsStandIn(sheet, ROW)).toBe(true);
    body.value = loadedBody();
    expect(isDrawnAsStandIn(sheet, ROW)).toBe(true);
    sheet.geometry = waiting;
    plane.dispose();
    // the made card with no map loaded is still a stand-in; with the made map it is the built part
    hangGalleryTorchFanCards(readGalleryTorchFanCards(await modelOnDisk(F.glb), loadedBody()));
    expect(Object.keys(sheet.geometry.attributes).sort()).toEqual(['normal', 'position', 'uv']);
    expect(isDrawnAsStandIn(sheet, ROW)).toBe(false);
    body.value = null;
    expect(isDrawnAsStandIn(sheet, ROW)).toBe(true);
    // the counter gives the sheet to the torches' row or to none; it is never another row's
    expect([ROW, null, undefined]).toContain(resolveObjectPartId(sheet));
    rig.dispose();
  });

  it('has no plane and no body of its own left in the page for the fans', () => {
    const page = readFileSync(resolve(ROOT, 'src/world/gallery/fire/litAir.ts'), 'utf8');
    const from = page.indexOf('const waitingFans: WaitingTorchFans = {');
    const to = page.indexOf('TORCH_FANS_AWAITING_CARDS.add(waitingFans);');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    expect(page.slice(from, to)).not.toMatch(/PlaneGeometry/);
    const shaderFrom = page.indexOf('const FAN_FRAG =');
    const shaderTo = page.indexOf('`;', shaderFrom);
    const shader = page.slice(shaderFrom, shaderTo);
    expect(shader).toMatch(/texture2D\(uMap/);
    // the formula's two parts are gone from the shader: the feathered wedge and the long tail
    expect(shader).not.toMatch(/exp\(-dx \* dx/);
    expect(shader).not.toMatch(/exp\(-down \* 0\.42\)/);
    expect(shader).not.toMatch(/smoothstep\(0\.3, 0\.92, down\)/);
  });
});
