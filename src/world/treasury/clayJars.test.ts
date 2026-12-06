import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ACTIVE_CLAY_JAR_TREATMENT,
  buildClayOfferingJars,
  createClayJarTextures,
  type ClayJarTreatment,
} from './clayJars';
import {
  TREASURY_AMPHORAE,
  TREASURY_BOUNDS,
  TREASURY_DEFAULT_SEED,
  type TreasuryTier,
} from './spec';

function raycastGlbFloorAt(glbPath: string, x: number, z: number): number[] {
  const buf = readFileSync(glbPath);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = buf.subarray(20 + jsonLen + 8);

  const readAcc = (idx: number): Float32Array | Uint32Array | Uint16Array => {
    const acc = gltf.accessors[idx];
    const bv = gltf.bufferViews[acc.bufferView];
    const off = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const comp = acc.type === 'VEC3' ? 3 : acc.type === 'SCALAR' ? 1 : 2;
    if (acc.componentType === 5126) return new Float32Array(bin.buffer, bin.byteOffset + off, acc.count * comp);
    if (acc.componentType === 5125) return new Uint32Array(bin.buffer, bin.byteOffset + off, acc.count * comp);
    return new Uint16Array(bin.buffer, bin.byteOffset + off, acc.count * comp);
  };

  const hits: number[] = [];
  for (const prim of gltf.meshes[0].primitives) {
    const pos = readAcc(prim.attributes.POSITION);
    const idx = readAcc(prim.indices);
    for (let t = 0; t < idx.length; t += 3) {
      const i0 = idx[t] * 3;
      const i1 = idx[t + 1] * 3;
      const i2 = idx[t + 2] * 3;
      const x0 = pos[i0], y0 = pos[i0 + 1], z0 = pos[i0 + 2];
      const x1 = pos[i1], y1 = pos[i1 + 1], z1 = pos[i1 + 2];
      const x2 = pos[i2], y2 = pos[i2 + 1], z2 = pos[i2 + 2];
      if (Math.max(y0, y1, y2) > -3.1) continue;
      const denom = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
      if (Math.abs(denom) < 1e-10) continue;
      const a = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / denom;
      const b = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / denom;
      const c = 1 - a - b;
      if (a >= -1e-4 && b >= -1e-4 && c >= -1e-4) {
        hits.push(a * y0 + b * y1 + c * y2);
      }
    }
  }
  return hits;
}

describe('Treasury R6 clay offering jars & floor contact', () => {
  const treatments: readonly ClayJarTreatment[] = ['hand_turned_ovoid', 'lugged_amphora_limewash'];
  const tiers: readonly TreasuryTier[] = ['rough', 'preview', 'film'];

  it('seats all 3 jar feet flush on both the code floor and treasury.glb floor (-3.500 m)', () => {
    for (const jar of TREASURY_AMPHORAE) {
      const glbHits = raycastGlbFloorAt(
        'public/assets/pillars_treasury/treasury.glb',
        jar.centre[0],
        jar.centre[2],
      );
      expect(glbHits.length).toBeGreaterThan(0);
      for (const y of glbHits) {
        expect(Math.abs(y - TREASURY_BOUNDS.floorLevel)).toBeLessThan(0.0005);
      }
    }

    for (const treatment of treatments) {
      for (const tier of tiers) {
        const bundle = buildClayOfferingJars({
          specs: TREASURY_AMPHORAE,
          floorLevel: TREASURY_BOUNDS.floorLevel,
          tier,
          seed: TREASURY_DEFAULT_SEED,
          treatment,
        });

        expect(bundle.footContacts).toHaveLength(TREASURY_AMPHORAE.length);
        for (const fc of bundle.footContacts) {
          expect(Math.abs(fc.gapMm)).toBeLessThan(0.05);
          expect(fc.footVertexCount).toBeGreaterThanOrEqual(18);
          expect(fc.footRadiusMin).toBeGreaterThan(0.11);
          expect(fc.maxRadialIrregularityMm).toBeGreaterThan(6.0);
        }

        // Cloth drapes cleanly over the jar shoulder with positive clearance (no poke-through)
        expect(bundle.minClothClearanceMm).toBeGreaterThanOrEqual(4.0);

        // Every jar & cloth vertex stays strictly inside Area 4a bounds
        bundle.jarsGeometry.computeBoundingBox();
        const jb = bundle.jarsGeometry.boundingBox!;
        expect(jb.min.x).toBeGreaterThanOrEqual(TREASURY_BOUNDS.min[0]);
        expect(jb.max.x).toBeLessThanOrEqual(TREASURY_BOUNDS.max[0]);
        expect(jb.min.y).toBeGreaterThanOrEqual(TREASURY_BOUNDS.floorLevel - 0.001);
        expect(jb.max.y).toBeLessThanOrEqual(TREASURY_BOUNDS.ceilingLevel);
        expect(jb.min.z).toBeGreaterThanOrEqual(TREASURY_BOUNDS.min[2]);
        expect(jb.max.z).toBeLessThanOrEqual(TREASURY_BOUNDS.max[2]);

        bundle.jarsGeometry.dispose();
        bundle.clothsGeometry.dispose();
        bundle.contactShadowGeometry.dispose();
      }
    }
  });

  it('produces distinct resource stats for both treatments with hand_turned_ovoid selected and lighter', () => {
    expect(ACTIVE_CLAY_JAR_TREATMENT).toBe('hand_turned_ovoid');
    const a = buildClayOfferingJars({
      specs: TREASURY_AMPHORAE,
      floorLevel: TREASURY_BOUNDS.floorLevel,
      tier: 'preview',
      seed: TREASURY_DEFAULT_SEED,
      treatment: 'hand_turned_ovoid',
    });
    const b = buildClayOfferingJars({
      specs: TREASURY_AMPHORAE,
      floorLevel: TREASURY_BOUNDS.floorLevel,
      tier: 'preview',
      seed: TREASURY_DEFAULT_SEED,
      treatment: 'lugged_amphora_limewash',
    });
    const texA = createClayJarTextures(TREASURY_DEFAULT_SEED, 'preview', 'hand_turned_ovoid');
    const texB = createClayJarTextures(TREASURY_DEFAULT_SEED, 'preview', 'lugged_amphora_limewash');

    expect(a.stats.drawCalls).toBe(3);
    // Ovoid jar bodies are lighter (no shoulder lugs) while 3-turn cord has slightly more cloth/cord tris
    expect(a.stats.jarTriangles).toBeLessThan(b.stats.jarTriangles);
    expect(a.stats.clothTriangles).toBeGreaterThan(b.stats.clothTriangles);
    expect(texA.totalBytes).toBe(texB.totalBytes);
    expect(a.stats.totalTriangles).toBeLessThan(12_000);
    expect(b.stats.totalTriangles).toBeLessThan(12_000);

    a.jarsGeometry.dispose();
    a.clothsGeometry.dispose();
    a.contactShadowGeometry.dispose();
    b.jarsGeometry.dispose();
    b.clothsGeometry.dispose();
    b.contactShadowGeometry.dispose();
    texA.dispose();
    texB.dispose();
  });
});
