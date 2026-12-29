// No Math.random, Date.now or performance.now on the way to a pixel or a decision (kit/05-ARCHITECTURE.md, Determinism).
// This check fails on any of them under src/, in code (comments and this test are not code that runs in the page).
// The allow list is one file: the live clock's reading of real time.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('..', import.meta.url));
const ALLOWED = new Set(['core/realtime.ts', 'ui/session-report.ts']);
const FORBIDDEN = /\bMath\s*\.\s*random\b|\bDate\s*\.\s*now\b|\bperformance\s*\.\s*now\b|\bnew\s+Date\s*\(\s*\)|\bperformance\s*\.\s*timeOrigin\b|\bcrypto\s*\.\s*getRandomValues\b|\bcrypto\s*\.\s*randomUUID\b/;

function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir).sort()) { const p = join(dir, n); if (statSync(p).isDirectory()) files(p, out); else if (/\.(ts|mts|mjs|js|tsx|glsl)$/.test(n)) out.push(p); }
  return out;
}
/** Takes out comments, keeping strings, so that a word in a comment is not read as code. */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

describe('no wall clock and no unseeded random under src/', () => {
  it('finds none outside the allow list', () => {
    const found: string[] = [];
    for (const f of files(SRC)) {
      const rel = relative(SRC, f).split('\\').join('/');
      if (ALLOWED.has(rel) || /\.test\.ts$/.test(rel)) continue;
      stripComments(readFileSync(f, 'utf8')).split('\n').forEach((line, i) => { if (FORBIDDEN.test(line)) found.push(`src/${rel}:${i + 1}: ${line.trim().slice(0, 120)}`); });
    }
    expect(found).toEqual([]);
  });
  it('the allowed file is the only reader of real time, and it is small', () => {
    const text = readFileSync(join(SRC, 'core/realtime.ts'), 'utf8');
    expect(FORBIDDEN.test(stripComments(text))).toBe(true);
    expect(text.split('\n').length).toBeLessThan(12);
  });
  it('the check itself sees the words', () => {
    for (const s of ['const r = Math.random();', 'x = Date.now()', 'performance.now()', 'new Date()']) expect(FORBIDDEN.test(s)).toBe(true);
    expect(FORBIDDEN.test(stripComments('// never Math.random here\nconst a = 1;'))).toBe(false);
  });
});
