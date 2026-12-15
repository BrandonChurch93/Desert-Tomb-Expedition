// The made cards of the floor dust banks (parts row gallery.floor-dust-bank): the model as it lies on disk in the
// air's own folder (public/assets/gallery/air), held to the hall's own numbers and to what is written beside the
// banks' shader (GALLERY_FLOOR_DUST_BANK in fire/litAir.ts). The page has no card of its own: with no model, no bank.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../parts/register';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import {
  AIR_DUST_NEAR_FADE_M,
  GALLERY_FLOOR_DUST_BANK,
  GALLERY_LIT_AIR_MAP,
  createGalleryLitAir,
  hangGalleryFloorDustBankCards,
  readGalleryFloorDustBankCards,
} from './fire/litAir';
import { readGalleryAirMade } from './polish';
import { GALLERY_BOUNDS } from './spec';

const ROOT = resolve(__dirname, '../../..');
const PUBLIC = resolve(ROOT, 'public');
const ROW = 'gallery.floor-dust-bank';
// the table's path is written from the architecture folder, where the loader reads
const onDisk = (file: string): string => resolve(PUBLIC, 'assets/gallery/architecture', file);

async function modelOnDisk(file: string): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(onDisk(file))).buffer, '')).scene;
}
const readMade = (): ReturnType<typeof readGalleryAirMade> =>
  readGalleryAirMade({ model: modelOnDisk, map: async () => new THREE.Texture() });
const banksOf = (rig: ReturnType<typeof createGalleryLitAir>): THREE.Mesh[] =>
  GALLERY_FLOOR_DUST_BANK.z.map((_, k) => rig.group.getObjectByName(`${GALLERY_FLOOR_DUST_BANK.name}${k}`) as THREE.Mesh);
/** The lit dust map as the page holds it once it is loaded: an image of the map's own size. */
function loadedDustMap(): THREE.Texture {
  const map = new THREE.Texture();
  (map as { image: unknown }).image = { width: GALLERY_LIT_AIR_MAP.width, height: GALLERY_LIT_AIR_MAP.height };
  return map;
}

describe('gallery floor dust banks (made model)', () => {
  it('lies in the air folder, is listed with its row beside the map it carries, and is ten small cards of one shape', async () => {
    const D = GALLERY_FLOOR_DUST_BANK;
    expect(D.glb.startsWith('../air/')).toBe(true);
    expect(existsSync(onDisk(D.glb))).toBe(true);
    expect(GALLERY_BUILT_ASSETS[ROW]).toEqual(['/assets/gallery/air/floor_dust_bank.glb', GALLERY_LIT_AIR_MAP.url]);
    expect(statSync(onDisk(D.glb)).size).toBeLessThanOrEqual(3000);
    const meshes: THREE.Mesh[] = [];
    (await modelOnDisk(D.glb)).traverse((child) => {
      if (child instanceof THREE.Mesh) meshes.push(child);
    });
    expect(meshes.map((mesh) => mesh.name).sort()).toEqual(D.z.map((_, k) => `${D.name}${k}`));
    expect(D.z.length).toBe(GALLERY_LIT_AIR_MAP.kinds.bank.count);
    for (const mesh of meshes) {
      expect(mesh.geometry).toBe(meshes[0].geometry);
      expect(mesh.geometry.index!.count / 3).toBe(D.trianglesEach);
    }
    // the map on the cards is the made one, as it lies on disk
    const map = readFileSync(resolve(PUBLIC, GALLERY_LIT_AIR_MAP.url.slice(1)));
    expect(map.length).toBe(GALLERY_LIT_AIR_MAP.bytes);
    expect(createHash('sha256').update(map).digest('hex')).toBe(GALLERY_LIT_AIR_MAP.sha256);
  });

  it('is the card the page once wrote: 7.6 m wide and 1.55 m high from its foot, corner for corner', async () => {
    const made = (await readMade()).floorDustBank!;
    const [wide, high] = GALLERY_LIT_AIR_MAP.kinds.bank.size;
    const plane = new THREE.PlaneGeometry(wide, high, 1, 1);
    plane.translate(0, high / 2, 0);
    for (const name of ['position', 'normal', 'uv']) {
      const was = Array.from(plane.getAttribute(name).array as Float32Array);
      const is = Array.from(made.geometry.getAttribute(name).array as Float32Array);
      expect(is.length).toBe(was.length);
      // the page's plane, lifted by half its height, stood 0.00000002 m off the floor (a rounding left over);
      // the made card's foot is on it. Every other number is the plane's own, bit for bit (-0 and 0 are one number)
      is.forEach((v, i) => {
        const foot = name === 'position' && i % 3 === 1 && Math.abs(was[i]) < 1e-7;
        if (foot) expect(v).toBe(0);
        else expect(v + 0).toBe(was[i] + 0);
      });
    }
    expect(Array.from(made.geometry.index!.array)).toEqual(Array.from(plane.index!.array));
    expect(made.geometry.type).toBe('BufferGeometry');
    plane.dispose();
  });

  it('stands on the floor on the middle line, at the ten places down the hall', async () => {
    const made = (await readMade()).floorDustBank!;
    expect(made.positions.length).toBe(GALLERY_FLOOR_DUST_BANK.z.length);
    made.positions.forEach((at, k) => {
      expect(at.x).toBe(0);
      expect(at.y).toBe(GALLERY_BOUNDS.floorLevel);
      // the model holds single-precision numbers
      expect(at.z).toBe(Math.fround(GALLERY_FLOOR_DUST_BANK.z[k]));
      expect(at.z).toBeLessThan(GALLERY_BOUNDS.max[2]);
      expect(at.z).toBeGreaterThan(GALLERY_BOUNDS.min[2]);
    });
  });

  it('is the only card a bank has: none before the model is read, the made one after', async () => {
    const rig = createGalleryLitAir(7);
    const banks = banksOf(rig);
    for (const bank of banks) expect(bank.geometry.getAttribute('position').count).toBe(0);
    const made = (await readMade()).floorDustBank!;
    banks.forEach((bank, k) => {
      expect(bank.geometry).toBe(made.geometry);
      expect(bank.position.toArray()).toEqual(made.positions[k].toArray());
    });
    // banks hung after that read wait for the next one
    const later = createGalleryLitAir(7);
    for (const bank of banksOf(later)) expect(bank.geometry.getAttribute('position').count).toBe(0);
    const again = (await readMade()).floorDustBank!;
    for (const bank of banksOf(later)) expect(bank.geometry).toBe(again.geometry);
    for (const bank of banks) expect(bank.geometry).toBe(made.geometry);
    rig.dispose();
    later.dispose();
  });

  it('leaves taken-down banks alone', async () => {
    const rig = createGalleryLitAir(7);
    const banks = banksOf(rig);
    rig.dispose();
    await readMade();
    for (const bank of banks) expect(bank.geometry.getAttribute('position').count).toBe(0);
  });

  it('is skipped inside its near fade before and after the model is hung, by the same answer', async () => {
    const rig = createGalleryLitAir(7);
    rig.group.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera(43, 1280 / 720, 0.05, 400);
    camera.position.set(0, -1.85, -78.0);
    camera.lookAt(0, -1.6, -70.3);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    const renderer = null as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    const during = (mesh: THREE.Mesh): number => {
      mesh.onBeforeRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as unknown as THREE.Group);
      const count = mesh.geometry.drawRange.count;
      mesh.onAfterRender(renderer, scene, camera, mesh.geometry, mesh.material as THREE.Material, null as unknown as THREE.Group);
      expect(mesh.geometry.drawRange.count).toBe(Infinity);
      return count;
    };
    const banks = banksOf(rig);
    const before = banks.map(during);
    hangGalleryFloorDustBankCards(readGalleryFloorDustBankCards(await modelOnDisk(GALLERY_FLOOR_DUST_BANK.glb)));
    rig.group.updateMatrixWorld(true);
    const after = banks.map(during);
    expect(after).toEqual(before);
    // the bank 1.2 m ahead is inside 1.8 m; those 3 m and 4.8 m ahead are not
    expect(after.slice(0, 3)).toEqual([Infinity, Infinity, 0]);
    expect(AIR_DUST_NEAR_FADE_M).toBe(1.8);
    rig.dispose();
  });

  it('refuses a model that is not the one the script makes', async () => {
    const refused = /floor_dust_bank\.glb is not the model as it was made/;
    const short = await modelOnDisk(GALLERY_FLOOR_DUST_BANK.glb);
    short.remove(short.children[0]);
    expect(() => readGalleryFloorDustBankCards(short)).toThrow(refused);
    const renamed = await modelOnDisk(GALLERY_FLOOR_DUST_BANK.glb);
    renamed.getObjectByName(`${GALLERY_FLOOR_DUST_BANK.name}4`)!.name = 'some_other_card';
    expect(() => readGalleryFloorDustBankCards(renamed)).toThrow(refused);
    const more = await modelOnDisk(GALLERY_FLOOR_DUST_BANK.glb);
    more.add(new THREE.Mesh(new THREE.BufferGeometry()));
    expect(() => readGalleryFloorDustBankCards(more)).toThrow(refused);
    const other = await modelOnDisk(GALLERY_FLOOR_DUST_BANK.glb);
    (other.getObjectByName(`${GALLERY_FLOOR_DUST_BANK.name}7`) as THREE.Mesh).geometry = new THREE.PlaneGeometry(7.6, 1.55);
    expect(() => readGalleryFloorDustBankCards(other)).toThrow(refused);
    const bare = await modelOnDisk(GALLERY_FLOOR_DUST_BANK.glb);
    (bare.children[0] as THREE.Mesh).geometry.deleteAttribute('normal');
    expect(() => readGalleryFloorDustBankCards(bare)).toThrow(refused);
    expect(() => readGalleryFloorDustBankCards(new THREE.Group())).toThrow(refused);
  });

  it('guard: a plane written in the page is a stand-in; the made card with the made map on it is not', async () => {
    const rig = createGalleryLitAir(7);
    const bank = banksOf(rig)[3];
    const uniforms = (bank.material as THREE.ShaderMaterial).uniforms;
    expect(resolveObjectPartId(bank)).toBe(ROW);
    // no card yet: nothing made is drawn. The waiting bank names a place, a facing and a UV set, each empty, as
    // the made card names them, so the renderer keeps it on the dust cards' one program
    expect(isDrawnAsStandIn(bank, ROW)).toBe(true);
    for (const name of ['position', 'normal', 'uv']) expect(bank.geometry.getAttribute(name).count).toBe(0);
    expect(Object.keys(bank.geometry.attributes).sort()).toEqual(['normal', 'position', 'uv']);
    expect(bank.geometry.index).toBeNull();
    // what the page drew before: its own plane, even with the made map on it
    const waiting = bank.geometry;
    const [wide, high] = GALLERY_LIT_AIR_MAP.kinds.bank.size;
    const plane = new THREE.PlaneGeometry(wide, high, 1, 1);
    uniforms.uMap.value = loadedDustMap();
    bank.geometry = plane;
    expect(isDrawnAsStandIn(bank, ROW)).toBe(true);
    bank.geometry = waiting;
    plane.dispose();
    // the made card with no map loaded is still a stand-in; with the made map it is the built part
    uniforms.uMap.value = null;
    await readMade();
    expect(Object.keys(bank.geometry.attributes).sort()).toEqual(['normal', 'position', 'uv']);
    expect(isDrawnAsStandIn(bank, ROW)).toBe(true);
    uniforms.uMap.value = loadedDustMap();
    expect(isDrawnAsStandIn(bank, ROW)).toBe(false);
    rig.dispose();
  });

  it('has no plane of its own left in the page for the banks', () => {
    const page = readFileSync(resolve(ROOT, 'src/world/gallery/fire/litAir.ts'), 'utf8');
    const from = page.indexOf('const bankZs = GALLERY_FLOOR_DUST_BANK.z;');
    const to = page.indexOf('FLOOR_DUST_BANKS_AWAITING_CARDS.add(waitingBanks);');
    expect(from).toBeGreaterThan(0);
    expect(to).toBeGreaterThan(from);
    expect(page.slice(from, to)).not.toMatch(/PlaneGeometry/);
    expect(page).not.toMatch(/PlaneGeometry\(\s*M\.kinds\.bank/);
  });
});
