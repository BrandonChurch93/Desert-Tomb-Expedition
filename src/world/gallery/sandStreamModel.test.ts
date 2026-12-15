// The made sand stream card (parts row gallery.the-long-crack-in-the-gallery-ceiling-with-its-s): the model as it lies
// on disk in the air's own folder (public/assets/gallery/air), held to the hall's own numbers and to what is written
// beside its shader (GALLERY_SAND_STREAM in polish.ts). The page has no card of its own: with no model, no stream.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import { GALLERY_SAND_STREAM, createGalleryCeilingOpening, readGalleryAirMade } from './polish';
import { GALLERY_SAND_CONE } from './spec';

const ROOT = resolve(__dirname, '../../..');
const PUBLIC = resolve(ROOT, 'public');
// the table's path is written from the architecture folder, where the loader reads
const onDisk = (file: string): string => resolve(PUBLIC, 'assets/gallery/architecture', file);

async function modelOnDisk(file: string): Promise<THREE.Object3D> {
  return (await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(onDisk(file))).buffer, '')).scene;
}
const readMade = (): ReturnType<typeof readGalleryAirMade> =>
  readGalleryAirMade({ model: modelOnDisk, map: async () => new THREE.Texture() });

/** The crack's place in the hall, as the loader reads it. */
function crackPlace(): [number, number, number] {
  const file = JSON.parse(readFileSync(onDisk('placement.json'), 'utf8')) as {
    placements: Array<{ part: string; position: [number, number, number] }>;
  };
  return file.placements.find((p) => p.part === 'ceiling_crack')!.position;
}

describe('gallery sand stream (made model)', () => {
  it('lies in the air folder, is listed with the crack row, and is one small mesh of two triangles', async () => {
    expect(GALLERY_SAND_STREAM.glb.startsWith('../air/')).toBe(true);
    expect(existsSync(onDisk(GALLERY_SAND_STREAM.glb))).toBe(true);
    expect(GALLERY_BUILT_ASSETS['gallery.the-long-crack-in-the-gallery-ceiling-with-its-s']).toContain(
      '/assets/gallery/air/sand_stream.glb',
    );
    expect(statSync(onDisk(GALLERY_SAND_STREAM.glb)).size).toBeLessThanOrEqual(2000);
    const meshes: THREE.Mesh[] = [];
    (await modelOnDisk(GALLERY_SAND_STREAM.glb)).traverse((child) => {
      if (child instanceof THREE.Mesh) meshes.push(child);
    });
    expect(meshes.length).toBe(1);
    expect(meshes[0].geometry.index!.count / 3).toBe(GALLERY_SAND_STREAM.triangles);
  });

  it('stands where the sand falls: from the crack in the ceiling down onto the top of the cone, 1.8 m wide', async () => {
    const card = (await readMade()).sandStream!;
    const crack = crackPlace();
    const cone = GALLERY_SAND_CONE.centre;
    const foot = cone[1] + GALLERY_SAND_CONE.height;
    const pos = card.geometry.getAttribute('position');
    const uv = card.geometry.getAttribute('uv');
    expect(pos.count).toBe(4);
    const seen = new Set<string>();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + card.position.x;
      const y = pos.getY(i) + card.position.y;
      const z = pos.getZ(i) + card.position.z;
      const right = uv.getX(i) > 0.5;
      const top = uv.getY(i) > 0.5;
      seen.add(`${right ? 'right' : 'left'} ${top ? 'top' : 'foot'}`);
      // the map's left is the hall's left as seen from the entrance, its top is the crack
      expect(uv.getX(i)).toBeCloseTo(right ? 1 : 0, 6);
      expect(uv.getY(i)).toBeCloseTo(top ? 1 : 0, 6);
      expect(x).toBeCloseTo(cone[0] + (right ? 0.5 : -0.5) * GALLERY_SAND_STREAM.wideM, 5);
      expect(y).toBeCloseTo(top ? crack[1] : foot, 5);
      expect(z).toBeCloseTo(cone[2], 5);
    }
    expect([...seen].sort()).toEqual(['left foot', 'left top', 'right foot', 'right top']);
    // the model's own place is the card's middle
    expect(card.position.x).toBeCloseTo(cone[0], 6);
    expect(card.position.y).toBeCloseTo((crack[1] + foot) / 2, 6);
    expect(card.position.z).toBeCloseTo(cone[2], 6);
  });

  it('is the only card the stream has: none before the model is read, the made one after', async () => {
    const opening = createGalleryCeilingOpening(7, crackPlace());
    const stream = opening.group.getObjectByName('gallery_sand_stream') as THREE.Mesh;
    expect(stream.geometry.getAttribute('position')).toBeUndefined();
    const card = (await readMade()).sandStream!;
    expect(stream.geometry).toBe(card.geometry);
    expect(stream.position.toArray()).toEqual(card.position.toArray());
    // a stream hung after that read waits for the next one
    const later = createGalleryCeilingOpening(7, crackPlace());
    const laterStream = later.group.getObjectByName('gallery_sand_stream') as THREE.Mesh;
    expect(laterStream.geometry.getAttribute('position')).toBeUndefined();
    const again = (await readMade()).sandStream!;
    expect(laterStream.geometry).toBe(again.geometry);
    expect(stream.geometry).toBe(card.geometry);
    opening.dispose();
    later.dispose();
  });

  it('leaves a taken-down opening alone', async () => {
    const opening = createGalleryCeilingOpening(7, crackPlace());
    const stream = opening.group.getObjectByName('gallery_sand_stream') as THREE.Mesh;
    opening.dispose();
    await readMade();
    expect(stream.geometry.getAttribute('position')).toBeUndefined();
  });

  it('has no plane of its own left in the page, and the hall hangs the opening before it reads the air', () => {
    const page = readFileSync(resolve(ROOT, 'src/world/gallery/polish.ts'), 'utf8');
    const from = page.indexOf("stream.name = 'gallery_sand_stream'");
    expect(from).toBeGreaterThan(0);
    const hung = page.slice(page.lastIndexOf('const streamMat', from), from);
    expect(hung).not.toMatch(/PlaneGeometry/);
    expect(page).not.toMatch(/PlaneGeometry\(\s*1\.8\s*,\s*streamTall/);
    const loader = readFileSync(resolve(ROOT, 'src/world/gallery/architecture/loader.ts'), 'utf8');
    const opens = loader.indexOf('createGalleryCeilingOpening(GALLERY_CRACK_SEED');
    const reads = loader.indexOf('await readGalleryAirMade(');
    expect(opens).toBeGreaterThan(0);
    expect(reads).toBeGreaterThan(opens);
  });
});
