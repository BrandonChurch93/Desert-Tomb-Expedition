import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const TARGET_FILES = [
  'src/world/gallery/architecture/loader.ts',
  'src/world/gallery/fire/litAir.ts',
  'src/world/gallery/polish.ts',
  'src/world/gallery/architecture/pourHalo.ts',
] as const;

const REVERSED_SMOOTHSTEP_RE = /smoothstep\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,/g;
const POW_SQUARE_RE = /pow\([^;\n]*,\s*2\.0\s*\)/g;

describe('Order 358 Quest-side GLSL UB hardening', () => {
  for (const relPath of TARGET_FILES) {
    it(`${relPath} has no reversed literal smoothstep(edge0 >= edge1) or pow(x, 2.0) hazards`, () => {
      const src = readFileSync(resolve(process.cwd(), relPath), 'utf8');
      const reversed: string[] = [];
      for (const match of src.matchAll(REVERSED_SMOOTHSTEP_RE)) {
        const edge0 = Number(match[1]);
        const edge1 = Number(match[2]);
        if (edge0 >= edge1) reversed.push(match[0]);
      }
      expect(reversed).toEqual([]);
      const powSquares = [...src.matchAll(POW_SQUARE_RE)].map((m) => m[0]);
      expect(powSquares).toEqual([]);
    });
  }
});
