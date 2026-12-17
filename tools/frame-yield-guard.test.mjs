/**
 * Ruling 538jx guard test (i): forbids direct `requestAnimationFrame(...)` calls in `src/`
 * play-path code outside the explicit allow-list (`src/core/frameYield.ts` helper and the
 * desktop-only render loop in `src/main.ts`).
 *
 * Why: Headset browsers may pause `window.requestAnimationFrame` during an immersive WebXR
 * session. All play-path frame waits must route through `yieldNextFrame` / `scheduleNextFrame`
 * in `src/core/frameYield.ts` (Ruling 538jw).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..');
const SRC_DIR = join(ROOT, 'src');

/**
 * Exact allow-listed count of direct `requestAnimationFrame(` call sites per non-test file in `src/`.
 * Comments and `typeof requestAnimationFrame` feature checks are excluded.
 */
const RAF_CALL_ALLOWLIST = {
  'src/core/frameYield.ts': 1, // helper branch (a)
  'src/main.ts': 4,            // desktop-only render loop (`requestAnimationFrame(loop)`)
};

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
}

function walkPlayPathFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkPlayPathFiles(full, out);
      continue;
    }
    if (!/\.(ts|tsx|js|mjs)$/.test(entry.name)) continue;
    if (/\.test\.(ts|tsx|js|mjs)$/.test(entry.name)) continue;
    out.push(full);
  }
  return out;
}

describe('Ruling 538jx play-path requestAnimationFrame guard', () => {
  it('forbids direct requestAnimationFrame(...) calls outside the allow-list', () => {
    const found = {};
    for (const file of walkPlayPathFiles(SRC_DIR)) {
      const text = stripComments(readFileSync(file, 'utf8'));
      const matches = text.match(/\brequestAnimationFrame\s*\(/g);
      if (matches && matches.length > 0) {
        const rel = relative(ROOT, file).replace(/\\/g, '/');
        found[rel] = matches.length;
      }
    }

    const sortedFound = Object.fromEntries(Object.entries(found).sort(([a], [b]) => a.localeCompare(b)));
    const sortedExpected = Object.fromEntries(
      Object.entries(RAF_CALL_ALLOWLIST).sort(([a], [b]) => a.localeCompare(b)),
    );

    expect(
      sortedFound,
      'Direct requestAnimationFrame(...) call outside Ruling 538jx allow-list: use yieldNextFrame() / scheduleNextFrame() from src/core/frameYield.ts instead.',
    ).toEqual(sortedExpected);
  });
});
