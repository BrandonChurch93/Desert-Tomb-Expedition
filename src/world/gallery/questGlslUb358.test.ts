import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// CPU-only TypeScript helpers (not GLSL shaders) that call a local JS smoothstep(a, b, x).
const NON_GLSL_SMOOTHSTEP_FILES = new Set(['src/world/front/geometry.ts']);

// Matches literal GLSL smoothstep(edge0, edge1, ...) including leading-dot floats (.76) and trailing-dot floats (2.).
const REVERSED_SMOOTHSTEP_RE = /(?<!\.)\bsmoothstep\(\s*(-?(?:\d+(?:\.\d*)?|\.\d+))\s*,\s*(-?(?:\d+(?:\.\d*)?|\.\d+))\s*,/g;
// Matches GLSL pow(..., 2.0) / pow(..., 2.) / pow(..., 2) while excluding JS Math.pow(...).
const POW_SQUARE_RE = /(?<!Math\.)\bpow\([^;\n]*,\s*2(?:\.0*)?\s*\)/g;

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectSourceFiles(full, out);
    } else if (entry.endsWith('.ts') && !entry.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

describe('Orders 358 & 363 Quest-side GLSL UB hardening (repo-wide)', () => {
  const root = process.cwd();
  const files = collectSourceFiles(resolve(root, 'src')).sort();

  it('has no reversed literal GLSL smoothstep(edge0 >= edge1) across src/', () => {
    const hits: string[] = [];
    for (const absPath of files) {
      const relPath = relative(root, absPath).replace(/\\/g, '/');
      if (NON_GLSL_SMOOTHSTEP_FILES.has(relPath)) continue;
      const src = readFileSync(absPath, 'utf8');
      for (const match of src.matchAll(REVERSED_SMOOTHSTEP_RE)) {
        const edge0 = Number(match[1]);
        const edge1 = Number(match[2]);
        if (edge0 >= edge1) hits.push(`${relPath}: ${match[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('has no GLSL pow(x, 2.0) / pow(x, 2.) hazards across src/', () => {
    const hits: string[] = [];
    for (const absPath of files) {
      const relPath = relative(root, absPath).replace(/\\/g, '/');
      const src = readFileSync(absPath, 'utf8');
      for (const match of src.matchAll(POW_SQUARE_RE)) {
        hits.push(`${relPath}: ${match[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
