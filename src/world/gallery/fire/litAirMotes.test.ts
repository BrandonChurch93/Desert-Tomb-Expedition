import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GALLERY_TORCHES } from '../spec';
import { hash01 } from './flicker';

describe('Gallery lit air motes GLB (gallery.lit-air-motes)', () => {
  it('exports 768 POINTS with exact torch anchors and deterministic mote attributes', () => {
    const glbPath = resolve(process.cwd(), 'public/assets/gallery/air/lit_air_motes.glb');
    const buf = readFileSync(glbPath);
    expect(buf.readUInt32LE(0)).toBe(0x46546c67); // glTF magic
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
      meshes: Array<{
        name: string;
        primitives: Array<{ mode?: number; attributes: Record<string, number> }>;
      }>;
      accessors: Array<{ bufferView: number; byteOffset?: number; count: number; type: string }>;
      bufferViews: Array<{ byteOffset?: number }>;
    };

    const mesh = gltf.meshes.find((m) => m.name === 'gallery_lit_air_motes');
    expect(mesh).toBeDefined();
    const prim = mesh!.primitives[0]!;
    expect(prim.mode).toBe(0); // POINTS
    expect(Object.keys(prim.attributes)).toEqual(
      expect.arrayContaining([
        'POSITION',
        '_MOTE_P0',
        '_MOTE_P1',
        '_MOTE_P2',
        '_MOTE_P3',
        '_MOTE_TORCH_IDX',
      ]),
    );

    const binOff = 20 + jsonLen + 8;
    const readAttr = (name: string) => {
      const acc = gltf.accessors[prim.attributes[name]!]!;
      const bv = gltf.bufferViews[acc.bufferView]!;
      const off = binOff + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
      const stride = acc.type === 'VEC3' ? 3 : 1;
      const out = new Float32Array(acc.count * stride);
      for (let i = 0; i < out.length; i++) out[i] = buf.readFloatLE(off + i * 4);
      return { count: acc.count, data: out };
    };

    const pos = readAttr('POSITION');
    const p0 = readAttr('_MOTE_P0');
    const p1 = readAttr('_MOTE_P1');
    const p2 = readAttr('_MOTE_P2');
    const p3 = readAttr('_MOTE_P3');
    const ti = readAttr('_MOTE_TORCH_IDX');

    expect(pos.count).toBe(GALLERY_TORCHES.length * 48);
    expect(p0.count).toBe(768);
    expect(ti.count).toBe(768);

    // Spot-check first and last mote against deterministic formula (seed 1922)
    const firstTorch = GALLERY_TORCHES[0]!;
    expect(pos.data[0]).toBeCloseTo(firstTorch.firePoint[0] + 0.85, 5);
    expect(pos.data[1]).toBeCloseTo(firstTorch.firePoint[1] - 0.65, 5);
    expect(pos.data[2]).toBeCloseTo(firstTorch.firePoint[2], 5);
    expect(p0.data[0]).toBeCloseTo(0.25 + 2.25 * Math.sqrt(hash01(1922, 0, 7)), 5);
    expect(p1.data[0]).toBeCloseTo(-1.85 + 3.15 * hash01(1922, 0, 19), 5);
    expect(p2.data[0]).toBeCloseTo(hash01(1922, 0, 31) * Math.PI * 2, 5);
    expect(p3.data[0]).toBeCloseTo(hash01(1922, 0, 47), 5);
    expect(ti.data[0]).toBe(0);
    expect(ti.data[767]).toBe(15);
  });
});
