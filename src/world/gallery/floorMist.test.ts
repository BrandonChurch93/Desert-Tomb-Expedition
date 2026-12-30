import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createGalleryAir, GALLERY_FLOOR_MIST, type GalleryFloorMistCard } from './polish';

// The floor mist's own test. Every count and limit is read from the mist's one table (GALLERY_FLOOR_MIST); the files
// are the ones the page loads (made in Blender by pipeline/blender/gallery_hall/make_floor_mist.py).
const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = resolve(HERE, '../../../public/assets/gallery/architecture');
const M = GALLERY_FLOOR_MIST;
const FILES = [M.glb, M.shape, M.density].map((file) => resolve(PUBLIC_DIR, file));

interface MadeNode {
  readonly name: string;
  readonly mesh: number;
  readonly extras: Omit<GalleryFloorMistCard, 'geometry'>;
}

/** The model's own list of cards (the glb's JSON part), and how many corners each card's triangles name. */
function readModel(): { nodes: MadeNode[]; cornersOf: (node: MadeNode) => number } {
  const glb = readFileSync(FILES[0]);
  expect(glb.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8')) as {
    nodes: MadeNode[];
    meshes: { primitives: { indices: number }[] }[];
    accessors: { count: number }[];
  };
  return {
    nodes: json.nodes.filter((node) => node.mesh !== undefined),
    cornersOf: (node) => json.meshes[node.mesh].primitives.reduce((n, p) => n + json.accessors[p.indices].count, 0),
  };
}

const NAMES = [
  ...Array.from({ length: M.sheets }, (_, k) => `gallery_floor_mist_${k}`),
  ...Array.from({ length: M.billows }, (_, k) => `gallery_floor_billow_${k}`),
  ...Array.from({ length: M.banks }, (_, k) => `gallery_floor_bank_${k}`),
];

describe('gallery floor mist (made model and maps)', () => {
  it('holds the cards the table names, two triangles each, every tile inside its map', () => {
    const { nodes, cornersOf } = readModel();
    expect(nodes.map((node) => node.name).sort()).toEqual([...NAMES].sort());
    const count = { sheet: 0, billow: 0, bank: 0 };
    for (const node of nodes) {
      const u = node.extras;
      count[u.kind]++;
      expect(cornersOf(node), node.name).toBe(3 * M.trianglesACard);
      for (const at of [u.shapeAt, u.densityAt]) {
        expect(at.length, node.name).toBe(4);
        expect(Math.min(...at), node.name).toBeGreaterThanOrEqual(0);
        expect(at[0] + at[2], node.name).toBeLessThanOrEqual(1);
        expect(at[1] + at[3], node.name).toBeLessThanOrEqual(1);
      }
      expect(u.along.length, node.name).toBe(4);
      expect(u.across.length, node.name).toBe(3);
      expect(u.full, node.name).toBeGreaterThan(0);
      expect(Number.isFinite(u.z), node.name).toBe(true);
    }
    expect(count).toEqual({ sheet: M.sheets, billow: M.billows, bank: M.banks });
  });

  it('keeps the model and its two grey maps inside the weight the table allows', () => {
    expect(FILES.reduce((bytes, file) => bytes + statSync(file).size, 0)).toBeLessThanOrEqual(M.bytesAtMost);
    for (const file of FILES.slice(1)) {
      const png = readFileSync(file);
      expect(png.subarray(1, 4).toString('latin1'), file).toBe('PNG');
      expect(png.readUInt32BE(16), file).toBeGreaterThan(0); // width
      expect(png.readUInt32BE(20), file).toBeGreaterThan(0); // height
      expect([png[24], png[25]], file).toEqual([8, 0]); // 8 bits a texel, grey
    }
  });

  it('lays nothing where no card was handed in', () => {
    const air = createGalleryAir(7);
    const mesh = air.group.getObjectByName('gallery_floor_mist') as THREE.Mesh;
    expect(mesh.userData.part).toBe('floor_mist');
    expect(mesh.geometry.getAttribute('position')).toBeUndefined();
    const meta = mesh.userData.mistCards as Map<string, { hasGeometry: boolean }>;
    for (const name of NAMES) {
      expect(meta.get(name)?.hasGeometry, name).toBe(false);
    }
    air.dispose();
  });

  it('draws all made cards in one merged mesh from their own tiles, lit by the torches and moved by the clock alone', () => {
    const { nodes } = readModel();
    const shape = new THREE.Texture();
    const density = new THREE.Texture();
    const cards = new Map<string, GalleryFloorMistCard>(
      nodes.map((node) => [node.name, { ...node.extras, geometry: new THREE.PlaneGeometry(1, 1) }]),
    );
    const air = createGalleryAir(7, { mist: { cards, shape, density } });
    const mesh = air.group.getObjectByName('gallery_floor_mist') as THREE.Mesh;
    const mat = mesh.material as THREE.ShaderMaterial;
    const u = mat.uniforms;
    expect(u.uShape.value).toBe(shape);
    expect(u.uDensity.value).toBe(density);
    expect(mesh.geometry.getIndex()?.count).toBe(NAMES.length * 3 * M.trianglesACard);
    const meta = mesh.userData.mistCards as Map<
      string,
      {
        shapeAt: readonly number[];
        densityAt: readonly number[];
        along: readonly number[];
        full: number;
        far: number;
        hasGeometry: boolean;
      }
    >;
    for (const node of nodes) {
      const m = meta.get(node.name)!;
      expect(m.hasGeometry, node.name).toBe(true);
      expect([...m.shapeAt], node.name).toEqual([...node.extras.shapeAt]);
      expect([...m.densityAt], node.name).toEqual([...node.extras.densityAt]);
      expect([...m.along], node.name).toEqual([...node.extras.along]);
      expect(m.full, node.name).toBe(node.extras.full);
      expect(m.far, node.name).toBe(M.lit[node.extras.kind].far);
    }
    // the clock is the only thing that moves the mist: the same tiles, a later time
    air.update(12.5, 1);
    expect(mat.uniforms.uTimeS.value).toBe(12.5);
    expect(mat.uniforms.uShare.value).toBeGreaterThan(0);
    expect(mat.visible).toBe(true);
    // no torch lit: no mist shows
    air.update(12.5, 0);
    expect(mat.visible).toBe(false);
    air.dispose();
    cards.forEach((card) => card.geometry.dispose());
  });
});
