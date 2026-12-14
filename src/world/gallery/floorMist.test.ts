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
    for (const name of NAMES) {
      const mesh = air.group.getObjectByName(name) as THREE.Mesh;
      expect(mesh.userData.part, name).toBe('floor_mist');
      expect(mesh.geometry.getAttribute('position'), name).toBeUndefined();
    }
    air.dispose();
  });

  it('draws each made card from its own tiles, lit by the torches and moved by the clock alone', () => {
    const { nodes } = readModel();
    const shape = new THREE.Texture();
    const density = new THREE.Texture();
    const cards = new Map<string, GalleryFloorMistCard>(
      nodes.map((node) => [node.name, { ...node.extras, geometry: new THREE.PlaneGeometry(1, 1) }]),
    );
    const air = createGalleryAir(7, { mist: { cards, shape, density } });
    const materialOf = (name: string): THREE.ShaderMaterial =>
      (air.group.getObjectByName(name) as THREE.Mesh).material as THREE.ShaderMaterial;
    for (const node of nodes) {
      const mesh = air.group.getObjectByName(node.name) as THREE.Mesh;
      const u = materialOf(node.name).uniforms;
      expect(mesh.geometry, node.name).toBe(cards.get(node.name)!.geometry);
      expect(u.uShape.value, node.name).toBe(shape);
      expect(u.uDensity.value, node.name).toBe(density);
      expect((u.uShapeAt.value as THREE.Vector4).toArray(), node.name).toEqual([...node.extras.shapeAt]);
      expect((u.uDensityAt.value as THREE.Vector4).toArray(), node.name).toEqual([...node.extras.densityAt]);
      expect((u.uAlong.value as THREE.Vector4).toArray(), node.name).toEqual([...node.extras.along]);
      expect(u.uFull.value, node.name).toBe(node.extras.full);
      expect(u.uFar.value, node.name).toBe(M.lit[node.extras.kind].far);
    }
    // the clock is the only thing that moves the mist: the same tiles, a later time
    air.update(12.5, 1);
    for (const name of NAMES) {
      expect(materialOf(name).uniforms.uTimeS.value, name).toBe(12.5);
      expect(materialOf(name).uniforms.uShare.value, name).toBeGreaterThan(0);
    }
    // no torch lit: no mist shows
    air.update(12.5, 0);
    for (const name of NAMES) expect(materialOf(name).visible, name).toBe(false);
    air.dispose();
    cards.forEach((card) => card.geometry.dispose());
  });
});
