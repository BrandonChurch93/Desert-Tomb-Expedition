// Unit test proving that npm run still (via openSession -> codeHash + ensureBuilt)
// rebuilds dist/ whenever anything under src/, public/, or config/look.json changes.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { codeHash } from './lib/record.mjs';
import { ensureBuilt } from './lib/serve.mjs';

function makeTempProject() {
  const dir = mkdtempSync(join(tmpdir(), 'dte-still-rebuild-'));
  mkdirSync(join(dir, 'src'), { recursive: true });
  mkdirSync(join(dir, 'public/assets/gallery'), { recursive: true });
  mkdirSync(join(dir, 'config'), { recursive: true });
  mkdirSync(join(dir, 'world'), { recursive: true });
  writeFileSync(join(dir, 'src/app.ts'), 'export const v = 1;\n');
  writeFileSync(join(dir, 'public/assets/gallery/test.json'), '{"v":1}\n');
  writeFileSync(join(dir, 'index.html'), '<!doctype html>\n');
  writeFileSync(join(dir, 'config/showcase.json'), '{}\n');
  writeFileSync(join(dir, 'config/look.json'), '{"galleryLighting":{"gain":1.25}}\n');
  writeFileSync(join(dir, 'world/layout.json'), '{}\n');
  writeFileSync(join(dir, 'package-lock.json'), '{}\n');
  writeFileSync(join(dir, 'vite.config.ts'), 'export default {};\n');
  return dir;
}

function fakeBuild(dir) {
  mkdirSync(join(dir, 'dist'), { recursive: true });
  writeFileSync(join(dir, 'dist/index.html'), '<!doctype html>\n');
  writeFileSync(join(dir, 'dist/build-record.json'), JSON.stringify({ codeHash: codeHash(dir) }));
}

describe('ensureBuilt + codeHash (npm run still / dist freshness)', () => {
  it('rebuilds when dist/ is missing, skips when unchanged, and rebuilds on src/, public/, or config/look.json changes', () => {
    const dir = makeTempProject();
    try {
      let builds = 0;
      const runBuild = () => { builds += 1; fakeBuild(dir); };

      // 1. Missing dist/ triggers build
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(1);

      // 2. Nothing changed -> no rebuild
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(false);
      expect(builds).toBe(1);

      // 3. Edit under src/ -> rebuilds
      writeFileSync(join(dir, 'src/app.ts'), 'export const v = 2;\n');
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(2);

      // 4. Edit under public/ -> rebuilds
      writeFileSync(join(dir, 'public/assets/gallery/test.json'), '{"v":2}\n');
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(3);

      // 5. Add new file under public/ -> rebuilds
      writeFileSync(join(dir, 'public/assets/gallery/extra.png'), Buffer.from([1, 2, 3, 4]));
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(4);

      // 6. Edit config/look.json -> rebuilds
      writeFileSync(join(dir, 'config/look.json'), '{"galleryLighting":{"gain":1.4}}\n');
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(5);

      // 7. Stable again -> no rebuild
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(false);
      expect(builds).toBe(5);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
