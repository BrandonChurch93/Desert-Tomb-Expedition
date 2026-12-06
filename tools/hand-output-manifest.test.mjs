import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../public/assets/hands/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', root), 'utf8'));

describe('published hand outputs match the hand manifest, cuffs included', () => {
  for (const [side, entry] of Object.entries(manifest.hands)) {
    it(side, () => {
      const b = readFileSync(new URL(entry.glb, root));
      expect(b.toString('ascii', 0, 4)).toBe('glTF');
      expect(b.readUInt32LE(8)).toBe(b.length);
      expect(b.length).toBe(entry.bytes);
      const gltf = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
      const primitives = gltf.meshes.flatMap(m => m.primitives);
      expect(primitives.every(p => (p.mode ?? 4) === 4)).toBe(true);
      const counts = primitives.map(p => {
        const vertices = gltf.accessors[p.attributes.POSITION].count;
        const indices = p.indices === undefined ? vertices : gltf.accessors[p.indices].count;
        return [vertices, indices / 3];
      });
      expect(counts.reduce((n, c) => n + c[0], 0)).toBe(entry.vertices);
      expect(counts.reduce((n, c) => n + c[1], 0)).toBe(entry.triangles);
      expect(gltf.skins[0].joints.map(i => gltf.nodes[i].name).sort()).toEqual([...entry.bones].sort());
    });
  }
});
