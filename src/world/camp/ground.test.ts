// Camp / canyon ground apron (trial): what the new sand and rocks are, measured from their own points.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import {
  CAMP_GROUND_ROCKS,
  CAMP_GROUND_ROCK_PART,
  CAMP_GROUND_SAND_PART,
  buildCampGroundApron,
  buildCampGroundRocks,
  buildCampGroundSand,
  campGroundHeight,
  campGroundPlace,
} from './ground';

const FLOOR = -1.2;

/** Lowest and highest y of one mesh of the camp's .glb as it lies on disk. */
function heightsOf(name: string): { min: number; max: number } {
  const b = readFileSync(resolve(__dirname, '../../../public/assets/camp/camp_hero.glb'));
  const jsonLength = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLength).toString('utf-8'));
  const mesh = json.meshes.find((m: { name: string }) => m.name === name);
  const a = json.accessors[mesh.primitives[0].attributes.POSITION];
  return { min: a.min[1], max: a.max[1] };
}

describe('camp ground apron (trial)', () => {
  it('lies under the floor slabs wherever a slab is, so the slabs are what is walked on', () => {
    for (let z = 20.5; z <= 22; z += 0.25) for (let x = -3.5; x <= 3.5; x += 0.25) expect(campGroundHeight(x, z)).toBeLessThan(FLOOR - 0.02);
    for (let along = -1.2; along <= 8.4; along += 0.2) {
      for (let side = -1.25; side <= 1.25; side += 0.25) {
        const x = along * Math.sin((35 * Math.PI) / 180) + side * Math.cos((35 * Math.PI) / 180);
        const z = 22 + along * Math.cos((35 * Math.PI) / 180) - side * Math.sin((35 * Math.PI) / 180);
        const p = campGroundPlace(x, z);
        expect(p.off).toBeLessThan(1e-6);
        expect(campGroundHeight(x, z)).toBeLessThan(FLOOR - 0.02);
      }
    }
  });

  it('banks up beside the slabs and never stands higher than 0.6 m over the floor', () => {
    const g = buildCampGroundSand();
    const pos = g.getAttribute('position');
    let top = -Infinity;
    let low = Infinity;
    for (let i = 0; i < pos.count; i++) {
      top = Math.max(top, pos.getY(i));
      low = Math.min(low, pos.getY(i));
    }
    expect(top).toBeLessThan(FLOOR + 0.6);
    expect(low).toBeGreaterThan(-1.38);
    // one metre off the bent slab's left edge, mid-leg: above the floor's level
    const s = Math.sin((35 * Math.PI) / 180);
    const c = Math.cos((35 * Math.PI) / 180);
    expect(campGroundHeight(4 * s - 2.25 * c, 22 + 4 * c + 2.25 * s)).toBeGreaterThan(FLOOR + 0.05);
  });

  it('sinks under the camp sand before that sand begins, and ends beneath it', () => {
    const terrain = heightsOf('camp_sand_terrain_hero');
    const s = Math.sin((35 * Math.PI) / 180);
    const c = Math.cos((35 * Math.PI) / 180);
    for (let side = -8; side <= 8; side += 0.5) {
      for (let along = 9.5; along <= 13.5; along += 0.1) {
        expect(campGroundHeight(along * s + side * c, 22 + along * c - side * s)).toBeLessThan(terrain.min);
      }
    }
  });

  it('is one unbroken net facing up, with no square missing outside the slabs', () => {
    const g = buildCampGroundSand();
    const pos = g.getAttribute('position');
    const nrm = g.getAttribute('normal');
    const index = g.getIndex()!;
    expect(index.count / 3).toBeGreaterThan(5000);
    // every square of the net that is not wholly under a slab and not past the end has its two triangles
    const used = new Set<number>();
    for (let i = 0; i < index.count; i++) used.add(index.getX(i));
    for (const i of used) expect(nrm.getY(i)).toBeGreaterThan(0.5);
    let missing = 0;
    for (let i = 0; i < pos.count; i++) {
      const p = campGroundPlace(pos.getX(i), pos.getZ(i));
      if (p.off > 0.01 && p.along < 13.2 && !used.has(i)) missing++;
    }
    expect(missing).toBe(0);
  });

  it('keeps every rock off the band the walker is held to and off both slabs', () => {
    const g = buildCampGroundRocks();
    const pos = g.getAttribute('position');
    expect(pos.count).toBe(CAMP_GROUND_ROCKS.length * 7 * 11);
    for (let i = 0; i < pos.count; i++) {
      const p = campGroundPlace(pos.getX(i), pos.getZ(i));
      expect(p.off).toBeGreaterThan(0.05);
    }
    for (const rock of CAMP_GROUND_ROCKS) expect(Math.abs(rock.side)).toBeGreaterThan(1.25 + 0.5);
  });

  it('stands under rows the parts list already has, as stand-ins', () => {
    const { sand, rocks } = buildCampGroundApron(new THREE.MeshStandardMaterial());
    expect(resolveObjectPartId(sand)).toBe(CAMP_GROUND_SAND_PART);
    expect(resolveObjectPartId(rocks)).toBe(CAMP_GROUND_ROCK_PART);
    expect(isPartStandIn(CAMP_GROUND_SAND_PART)).toBe(true);
    expect(isPartStandIn(CAMP_GROUND_ROCK_PART)).toBe(true);
  });
});
