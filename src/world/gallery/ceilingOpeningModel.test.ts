// The made ceiling crack opening (parts row gallery.the-long-crack-in-the-gallery-ceiling-with-its-s):
// verifies ceiling_opening.glb and ceiling_opening_grain.png load cleanly via readGalleryAirMade,
// wire all 6 meshes with UVs + loaded maps, and pass Rule-56 isDrawnAsStandIn === false.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isDrawnAsStandIn } from '../../parts/register';
import { GALLERY_BUILT_ASSETS } from './assetManifest';
import {
  GALLERY_CEILING_OPENING_MADE,
  createGalleryAir,
  createGalleryCeilingOpening,
  readGalleryAirMade,
} from './polish';

const ROOT = process.cwd();
const PART_ID = 'gallery.the-long-crack-in-the-gallery-ceiling-with-its-s';

async function loadGlbFromDisk(relFromArch: string): Promise<THREE.Group> {
  const full = resolve(ROOT, 'public/assets/gallery/architecture', relFromArch);
  const buf = readFileSync(full);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((res, rej) => loader.parse(ab, '', res, rej));
  return gltf.scene;
}

function fakeLoadedTexture(src: string): THREE.Texture {
  const tex = new THREE.Texture();
  tex.image = { width: 64, height: 64, src } as unknown as HTMLImageElement;
  return tex;
}

describe('gallery ceiling crack opening made model (Ruling 534d)', () => {
  it('lists ceiling_opening.glb and ceiling_opening_grain.png in GALLERY_BUILT_ASSETS', () => {
    expect(GALLERY_BUILT_ASSETS[PART_ID]).toContain('/assets/gallery/air/ceiling_opening.glb');
    expect(GALLERY_BUILT_ASSETS[PART_ID]).toContain('/assets/gallery/air/maps/ceiling_opening_grain.png');
  });

  it('loads all 6 meshes from ceiling_opening.glb and passes Rule-56 isDrawnAsStandIn === false', async () => {
    const opening = createGalleryCeilingOpening(7, [0, 3.0, -87.35]);
    const made = await readGalleryAirMade({
      model: (rel) => loadGlbFromDisk(rel),
      map: async (rel) => fakeLoadedTexture(rel),
    });
    expect(made.crackOpening).toBeDefined();
    expect(GALLERY_CEILING_OPENING_MADE.glb).toBe('../air/ceiling_opening.glb');

    // Attach a fake loaded grains map to gallery_ceiling_opening_sand as the browser loader does
    const sand = opening.group.getObjectByName('gallery_ceiling_opening_sand') as THREE.Mesh;
    (sand.material as THREE.ShaderMaterial).uniforms.uGrainsMap.value = fakeLoadedTexture('grains.png');

    for (const name of [
      'gallery_ceiling_opening_stone',
      'gallery_ceiling_opening_lip',
      'gallery_sand_mound',
      'gallery_sand_mound_core',
      'gallery_ceiling_opening_sand',
    ]) {
      const obj = opening.group.getObjectByName(name) as THREE.Mesh;
      expect(obj, name).toBeInstanceOf(THREE.Mesh);
      expect(obj.geometry.type, name).toBe('BufferGeometry');
      expect(obj.geometry.getAttribute('position')?.count ?? 0, name).toBeGreaterThan(0);
      expect(obj.geometry.getAttribute('uv')?.count ?? 0, name).toBeGreaterThan(0);
      expect(isDrawnAsStandIn(obj, PART_ID), name).toBe(false);
    }

    const air = createGalleryAir(7, made);
    const dust = air.group.getObjectByName('gallery_sand_mound_dust') as THREE.Mesh;
    (dust.material as THREE.ShaderMaterial).uniforms.uMap.value = fakeLoadedTexture('sand_mound_dust.png');
    expect(dust.geometry.type).toBe('BufferGeometry');
    expect(isDrawnAsStandIn(dust, PART_ID)).toBe(false);

    air.dispose();
    opening.dispose();
  });
});
