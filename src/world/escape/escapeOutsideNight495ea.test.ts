// Order 495ea: Escape Outside S13 at night (facade and statues readable, canyon walls not flat black, boulders
// that read as broken rock). These tests cover the new behaviour only; no older test is changed.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cleaveDoorwayBlocks, DOORWAY_CLEAVE_MIN_TRIANGLES, DOORWAY_CLEAVE_PLANES } from './doorwayMasonry';
import { buildAngularBoulderGeometry } from './exteriorNightFraming';
import { ESCAPE_ROCK_NIGHT_HELPERS_GLSL, ESCAPE_ROCK_NIGHT_RELIEF_GLSL, ESCAPE_ROCK_NIGHT_VERTEX_GLSL } from './nightSky';

function readSource(rel: string): string {
  return readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
}

/** One big block (a box of 108 triangles) and one little chip (12 triangles), in one geometry, like the model file. */
function buildBlockAndChip(): { geom: THREE.BufferGeometry; blockVerts: number; chipVerts: number } {
  const block = new THREE.BoxGeometry(1.2, 0.8, 1.0, 3, 3, 3).toNonIndexed();
  block.translate(2, 1, -3);
  const chip = new THREE.BoxGeometry(0.2, 0.2, 0.2).toNonIndexed();
  chip.translate(-4, 0.1, 5);
  const a = block.getAttribute('position').array as Float32Array;
  const b = chip.getAttribute('position').array as Float32Array;
  const merged = new Float32Array(a.length + b.length);
  merged.set(a, 0);
  merged.set(b, a.length);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(merged, 3));
  geom.computeVertexNormals();
  return { geom, blockVerts: a.length / 3, chipVerts: b.length / 3 };
}

describe('Order 495ea (c): the fallen doorway blocks are broken along flat faces', () => {
  it('keeps every count, leaves chips alone, and moves no point out of its block', () => {
    const { geom, blockVerts, chipVerts } = buildBlockAndChip();
    expect(blockVerts / 3).toBeGreaterThanOrEqual(DOORWAY_CLEAVE_MIN_TRIANGLES);
    expect(chipVerts / 3).toBeLessThan(DOORWAY_CLEAVE_MIN_TRIANGLES);
    expect(DOORWAY_CLEAVE_PLANES).toBeGreaterThanOrEqual(3);
    const before = Float32Array.from(geom.getAttribute('position').array as Float32Array);
    cleaveDoorwayBlocks(geom);
    const after = geom.getAttribute('position').array as Float32Array;
    expect(after.length).toBe(before.length);
    expect(geom.getIndex()).toBeNull();

    // The chip is the same to the last bit.
    for (let i = blockVerts * 3; i < before.length; i++) expect(after[i]).toBe(before[i]);

    // The block: some points moved, none left the box the block filled, none moved away from the block's middle.
    const centre = new THREE.Vector3(2, 1, -3);
    const half = new THREE.Vector3(0.6, 0.4, 0.5);
    let moved = 0;
    for (let i = 0; i < blockVerts; i++) {
      const bx = before[i * 3] - centre.x;
      const by = before[i * 3 + 1] - centre.y;
      const bz = before[i * 3 + 2] - centre.z;
      const ax = after[i * 3] - centre.x;
      const ay = after[i * 3 + 1] - centre.y;
      const az = after[i * 3 + 2] - centre.z;
      expect(Math.abs(ax)).toBeLessThanOrEqual(half.x + 1e-5);
      expect(Math.abs(ay)).toBeLessThanOrEqual(half.y + 1e-5);
      expect(Math.abs(az)).toBeLessThanOrEqual(half.z + 1e-5);
      expect(Math.hypot(ax, ay, az)).toBeLessThanOrEqual(Math.hypot(bx, by, bz) + 1e-5);
      if (Math.hypot(ax - bx, ay - by, az - bz) > 1e-4) moved++;
    }
    // A box that keeps all its corners square would still read as a cube.
    expect(moved).toBeGreaterThan(blockVerts * 0.05);
    for (const v of after) expect(Number.isFinite(v)).toBe(true);
  });

  it('gives the same shape on every load and does not break a block twice', () => {
    const one = buildBlockAndChip().geom;
    const two = buildBlockAndChip().geom;
    cleaveDoorwayBlocks(one);
    cleaveDoorwayBlocks(two);
    const a = one.getAttribute('position').array as Float32Array;
    const b = two.getAttribute('position').array as Float32Array;
    expect(Array.from(a)).toEqual(Array.from(b));
    const once = Float32Array.from(a);
    cleaveDoorwayBlocks(one);
    expect(Array.from(one.getAttribute('position').array as Float32Array)).toEqual(Array.from(once));
  });

  it('is the first step of shaping the doorway masonry, and the material key that older tests pin is kept', () => {
    const src = readSource('./doorwayMasonry.ts');
    const shape = src.slice(src.indexOf('export function shapeDoorwayMasonry'));
    expect(shape.indexOf('cleaveDoorwayBlocks(geom)')).toBeGreaterThan(0);
    expect(src).toContain("'escape-doorway-masonry-v7'");
  });
});

describe('Order 495ea (c): the foreground boulders of S13a have flat break faces', () => {
  /** Share of triangles whose three corners face the same way (within about 2.5 degrees): flat faces. */
  function flatShare(g: THREE.BufferGeometry): number {
    const flatG = g.getIndex() ? g.toNonIndexed() : g;
    const n = flatG.getAttribute('normal').array as Float32Array;
    const tris = n.length / 9;
    let flat = 0;
    for (let t = 0; t < tris; t++) {
      const o = t * 9;
      const d01 = n[o] * n[o + 3] + n[o + 1] * n[o + 4] + n[o + 2] * n[o + 5];
      const d02 = n[o] * n[o + 6] + n[o + 1] * n[o + 7] + n[o + 2] * n[o + 8];
      if (d01 > 0.999 && d02 > 0.999) flat++;
    }
    return flat / tris;
  }

  it('a faceted boulder has many flat faces, a boulder that is not faceted has next to none', () => {
    const smooth = buildAngularBoulderGeometry(1.2, 0.9, 1.1, 4711);
    const faceted = buildAngularBoulderGeometry(1.2, 0.9, 1.1, 4711, 2, false, true);
    expect(faceted.getAttribute('position').count).toBe(smooth.getAttribute('position').count);
    expect(flatShare(faceted)).toBeGreaterThan(0.10);
    expect(flatShare(smooth)).toBeLessThan(0.02);
    for (const v of faceted.getAttribute('position').array as Float32Array) expect(Number.isFinite(v)).toBe(true);
    for (const v of faceted.getAttribute('normal').array as Float32Array) expect(Number.isFinite(v)).toBe(true);
  });

  it('is repeatable, and leaving the switch off is the same as not giving it', () => {
    const a = buildAngularBoulderGeometry(1.0, 0.8, 1.3, 99, 2, false, true);
    const b = buildAngularBoulderGeometry(1.0, 0.8, 1.3, 99, 2, false, true);
    expect(Array.from(a.getAttribute('position').array as Float32Array)).toEqual(
      Array.from(b.getAttribute('position').array as Float32Array),
    );
    const off = buildAngularBoulderGeometry(1.0, 0.8, 1.3, 99, 2, false, false);
    const none = buildAngularBoulderGeometry(1.0, 0.8, 1.3, 99);
    expect(Array.from(off.getAttribute('position').array as Float32Array)).toEqual(
      Array.from(none.getAttribute('position').array as Float32Array),
    );
    expect(Array.from(off.getAttribute('normal').array as Float32Array)).toEqual(
      Array.from(none.getAttribute('normal').array as Float32Array),
    );
  });

  it('only the S13a boulders ask for break faces', () => {
    const src = readSource('./exteriorNightFraming.ts');
    const calls = src.match(/buildAngularBoulderGeometry\([^)]*\)/g) ?? [];
    const faceted = calls.filter((c) => /,\s*true\)$/.test(c) && /false,\s*true\)$/.test(c));
    expect(faceted).toEqual(['buildAngularBoulderGeometry(sx, sy, sz, s, 2, false, true)']);
  });
});

describe('Order 495ea (b): canyon walls at night show beds and a moon rim', () => {
  it('the wall relief sits inside the night guard, so the day picture is not touched', () => {
    const src = readSource('./nightSky.ts');
    const use = src.indexOf('${ESCAPE_ROCK_NIGHT_RELIEF_GLSL}');
    expect(use).toBeGreaterThan(0);
    expect(src.indexOf('${ESCAPE_ROCK_NIGHT_RELIEF_GLSL}', use + 1)).toBe(-1);
    const guard = src.lastIndexOf('if (uEscapeUnlitNightBlend > 0.001) {', use);
    const between = src.slice(guard, use);
    expect(guard).toBeGreaterThan(0);
    // No closing brace of the guard between its opening and the relief.
    expect(between.split('\n').some((line) => line.trim() === '}')).toBe(false);
    // The relief only adds light to `moonLuma`; it writes no colour of its own.
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).toContain('moonLuma +=');
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).not.toContain('gl_FragColor');
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).not.toContain('diffuseColor');
  });

  it('has beds, a moon side and a rim, and never darkens the wall', () => {
    expect(ESCAPE_ROCK_NIGHT_HELPERS_GLSL).toContain('float escRockNoise(vec2');
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).toContain('escBedY');
    // The slow parts (where the beds lie, moon side, rim, height) are worked out per wall point.
    expect(ESCAPE_ROCK_NIGHT_VERTEX_GLSL).toContain('escBedY');
    expect(ESCAPE_ROCK_NIGHT_VERTEX_GLSL).toContain('escMoonFace');
    expect(ESCAPE_ROCK_NIGHT_VERTEX_GLSL).toContain('escRim');
    // Every weight in the lift is a plus: the walls can only get lighter than the flat black they were.
    const lift = ESCAPE_ROCK_NIGHT_VERTEX_GLSL.slice(
      ESCAPE_ROCK_NIGHT_VERTEX_GLSL.indexOf('float escLift ='),
      ESCAPE_ROCK_NIGHT_VERTEX_GLSL.indexOf('vEscRockUv ='),
    );
    expect(lift.length).toBeGreaterThan(20);
    expect(lift).not.toMatch(/-\s*\d/);
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).toContain('moonLuma += vEscRockBed.z * escRock * escDetail;');
  });

  it('keeps the costly work off the picture points: one noise read per picture point, the rest per wall point', () => {
    expect((ESCAPE_ROCK_NIGHT_RELIEF_GLSL.match(/escRockNoise\(/g) ?? []).length).toBe(1);
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).not.toContain('sin(');
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).not.toContain('normalize(');
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).not.toContain('pow(');
    expect(ESCAPE_ROCK_NIGHT_RELIEF_GLSL).not.toContain('cameraPosition');
    const src = readSource('./nightSky.ts');
    // The per-wall-point part is used once, in the vertex stage, right after the point is placed.
    const at = src.indexOf('${ESCAPE_ROCK_NIGHT_VERTEX_GLSL}');
    expect(at).toBeGreaterThan(0);
    expect(src.indexOf('${ESCAPE_ROCK_NIGHT_VERTEX_GLSL}', at + 1)).toBe(-1);
    expect(src.slice(at - 60, at)).toContain('#include <begin_vertex>');
  });

  it('the rock program has a new key, the other night modes keep theirs', () => {
    const src = readSource('./nightSky.ts');
    expect(src).toContain("mode === 'rock' ? 'v7' : 'v4'");
  });
});

describe('Order 495ea (a): facade and statues at night keep the light and shade of the lit picture', () => {
  it('the night facade grade follows the lit picture and sits inside the night guard', () => {
    const src = readSource('../front/materials.ts');
    const line = 'float moonFacadeLuma = max(facadeLuma * 1.15 + 0.004, 0.006);';
    const at = src.indexOf(line);
    expect(at).toBeGreaterThan(0);
    expect(src).not.toContain('facadeLuma * 0.34 + 0.038');
    const guard = src.lastIndexOf('uFrontNightBlend > 0.001', at);
    expect(guard).toBeGreaterThan(0);
    expect(at - guard).toBeLessThan(400);
    expect(src).toMatch(/_front_canyon_\$\{mode\}_night_v(?:[4-9]|[1-9]\d+)\b/);
    expect(src).toMatch(/_front_canyon_\$\{mode\}_v(?:[2-9]|[1-9]\d+)\b/);
  });
});
