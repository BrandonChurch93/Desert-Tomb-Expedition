import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ARCH_END_WALL_SOUTH_SHADE_GAIN, type ArchPlacementFile } from './loader';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = resolve(HERE, '../../../../public/assets/gallery/architecture');

interface Accessor {
  readonly bufferView: number;
  readonly byteOffset?: number;
  readonly componentType: number;
  readonly count: number;
  readonly type: 'SCALAR' | 'VEC2' | 'VEC3';
}

/** The near end wall's file, read as numbers. */
function readWall(): {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array | null;
  uv1: Float32Array;
  index: Uint16Array;
} {
  const file = readFileSync(resolve(PUBLIC_DIR, 'end_wall_south.glb'));
  const jsonLength = file.readUInt32LE(12);
  const doc = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8')) as {
    accessors: Accessor[];
    bufferViews: { byteOffset?: number }[];
    meshes: { primitives: { attributes: Record<string, number>; indices: number }[] }[];
  };
  const bin = file.subarray(20 + jsonLength + 8);
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3 } as const;
  const bytes = (at: number): Buffer => {
    const a = doc.accessors[at]!;
    const from = (doc.bufferViews[a.bufferView]!.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const size = a.componentType === 5126 ? 4 : 2;
    return Buffer.from(bin.subarray(from, from + a.count * width[a.type] * size));
  };
  const floats = (at: number): Float32Array => {
    const b = bytes(at);
    return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  };
  const prim = doc.meshes[0]!.primitives[0]!;
  const idx = bytes(prim.indices);
  return {
    position: floats(prim.attributes.POSITION!),
    normal: floats(prim.attributes.NORMAL!),
    color: prim.attributes.COLOR_0 === undefined ? null : floats(prim.attributes.COLOR_0),
    uv1: floats(prim.attributes.TEXCOORD_1!),
    index: new Uint16Array(idx.buffer, idx.byteOffset, idx.byteLength / 2),
  };
}

describe("the near end wall's shade", () => {
  const wall = readWall();
  const placement = JSON.parse(readFileSync(resolve(PUBLIC_DIR, 'placement.json'), 'utf8')) as ArchPlacementFile;

  it('is a factor at every vertex, over 0 and never over 1', () => {
    expect(wall.color).not.toBeNull();
    const color = wall.color!;
    expect(color.length).toBe(wall.position.length);
    let least = Infinity;
    let greatest = -Infinity;
    for (const c of color) {
      least = Math.min(least, c);
      greatest = Math.max(greatest, c);
    }
    expect(least).toBeGreaterThan(0.05);
    expect(greatest).toBeLessThanOrEqual(1);
  });

  it('leaves the faces that are not the front as bright as they were: 1 / gain, which the loader lifts back to 1', () => {
    const color = wall.color!;
    let sideVertices = 0;
    for (let v = 0; v < wall.normal.length / 3; v++) {
      if (Math.abs(wall.normal[v * 3 + 2]!) > 0.5) continue; // the front looks along +z
      sideVertices++;
      for (let c = 0; c < 3; c++) {
        expect(color[v * 3 + c]! * ARCH_END_WALL_SOUTH_SHADE_GAIN).toBeCloseTo(1, 5);
      }
    }
    expect(sideVertices).toBe(48); // 12 quads: reveals, the pier's thin sides, head, the hood's top and underside
  });

  it('keeps the shape: the same box, the front in its three planes, the baked light chart inside its rectangle', () => {
    const p = wall.position;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let v = 0; v < p.length / 3; v++) {
      for (let c = 0; c < 3; c++) {
        min[c] = Math.min(min[c]!, p[v * 3 + c]!);
        max[c] = Math.max(max[c]!, p[v * 3 + c]!);
      }
      if (wall.normal[v * 3 + 2]! > 0.5) {
        const z = p[v * 3 + 2]!;
        expect([-0.07, 0, 0.075].some((plane) => Math.abs(z - plane) < 1e-6)).toBe(true);
      }
    }
    expect(min.map((n) => Number(n.toFixed(4)))).toEqual([-4.4, 0, -0.32]);
    expect(max.map((n) => Number(n.toFixed(4)))).toEqual([4.4, 6.5, 0.075]);
    for (const t of wall.uv1) {
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThanOrEqual(1);
    }
  });

  it('holds the triangles the placement file names', () => {
    expect(wall.index.length / 3).toBe(placement.parts.end_wall_south!.triangles);
  });
});
