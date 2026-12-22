import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const TREASURY_ASSETS_DIR = resolve(process.cwd(), 'public/assets/treasury');

function readGlbTriangles(filePath: string): { tris: number; meshNames: string[] } {
  const buf = readFileSync(filePath);
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    meshes?: Array<{
      name?: string;
      primitives?: Array<{ indices?: number; attributes?: Record<string, number> }>;
    }>;
    accessors?: Array<{ count: number }>;
  };
  let tris = 0;
  const meshNames: string[] = [];
  for (const m of gltf.meshes ?? []) {
    if (m.name) meshNames.push(m.name);
    for (const p of m.primitives ?? []) {
      const count =
        p.indices !== undefined
          ? (gltf.accessors?.[p.indices]?.count ?? 0)
          : (gltf.accessors?.[p.attributes?.POSITION ?? -1]?.count ?? 0);
      tris += Math.floor(count / 3);
    }
  }
  return { tris, meshNames };
}

describe('public/assets/treasury model files on disk (Ruling 488 + Ruling 512m #4 + Ruling 538ch)', () => {
  it('verifies every GLB + PBR PNG maps directly from disk and enforces the 2,050,000 B folder cap', () => {
    const files = readdirSync(TREASURY_ASSETS_DIR).sort();
    const totalBytes = files.reduce(
      (sum, f) => sum + statSync(resolve(TREASURY_ASSETS_DIR, f)).size,
      0,
    );
    expect(totalBytes).toBeLessThanOrEqual(2_050_000);

    const glbs = files.filter((f) => f.endsWith('.glb'));
    expect(glbs.length).toBeGreaterThanOrEqual(11);

    for (const glb of glbs) {
      const stem = glb.slice(0, -4);
      const { tris, meshNames } = readGlbTriangles(resolve(TREASURY_ASSETS_DIR, glb));
      expect(meshNames.length).toBeGreaterThan(0);

      if (stem === 'statue_contact_shadow') {
        expect(tris).toBe(4);
        const buf = readFileSync(resolve(TREASURY_ASSETS_DIR, `${stem}_albedo.png`));
        expect(buf.readUInt32BE(0)).toBe(0x89504e47);
        expect(buf.readUInt32BE(16)).toBeGreaterThanOrEqual(64);
        expect(buf.readUInt32BE(20)).toBeGreaterThanOrEqual(64);
        continue;
      }

      if (stem === 'treasury_dust_mote_card') {
        expect(tris).toBe(2);
        const buf = readFileSync(resolve(TREASURY_ASSETS_DIR, 'treasury_dust_mote.png'));
        expect(buf.readUInt32BE(0)).toBe(0x89504e47);
        expect(buf.readUInt32BE(16)).toBeGreaterThanOrEqual(64);
        expect(buf.readUInt32BE(20)).toBeGreaterThanOrEqual(64);
        continue;
      }

      expect(tris).toBeGreaterThan(50);

      if (stem === 'doorway_sconce') {
        for (const variant of ['_stone', '_iron']) {
          for (const suffix of ['_albedo.png', '_normal.png', '_orm.png']) {
            const pngPath = resolve(TREASURY_ASSETS_DIR, `${stem}${variant}${suffix}`);
            const buf = readFileSync(pngPath);
            expect(buf.readUInt32BE(0)).toBe(0x89504e47);
            expect(buf.readUInt32BE(16)).toBeGreaterThanOrEqual(128);
            expect(buf.readUInt32BE(20)).toBeGreaterThanOrEqual(128);
          }
        }
        continue;
      }

      for (const suffix of ['_albedo.png', '_normal.png', '_orm.png']) {
        const pngPath = resolve(TREASURY_ASSETS_DIR, `${stem}${suffix}`);
        const buf = readFileSync(pngPath);
        expect(buf.readUInt32BE(0)).toBe(0x89504e47);
        expect(buf.readUInt32BE(16)).toBeGreaterThanOrEqual(128);
        expect(buf.readUInt32BE(20)).toBeGreaterThanOrEqual(128);
      }
    }
  });
});
