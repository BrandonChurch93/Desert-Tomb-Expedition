// Unit tests proving that the single freshness gate (codeHash + ensureBuilt in tools/lib/record.mjs & tools/lib/serve.mjs)
// rebuilds dist/ whenever any build input changes (src/, public/assets/, config/, world/, parts/, index.html,
// package.json, package-lock.json, tsconfig.json, vite.config.ts, tools/build.mjs) and skips only when nothing changed.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { codeHash, packsDigest, EMPTY_PACKS_SHA256 } from './lib/record.mjs';
import { ensureBuilt, readDistCodeHash, readDistStamp } from './lib/serve.mjs';

function makeTempProject() {
  const dir = mkdtempSync(join(tmpdir(), 'dte-still-rebuild-'));
  mkdirSync(join(dir, 'src'), { recursive: true });
  mkdirSync(join(dir, 'public/assets/gallery'), { recursive: true });
  mkdirSync(join(dir, 'config'), { recursive: true });
  mkdirSync(join(dir, 'world'), { recursive: true });
  mkdirSync(join(dir, 'parts'), { recursive: true });
  mkdirSync(join(dir, 'tools/lib'), { recursive: true });
  writeFileSync(join(dir, 'src/app.ts'), 'export const v = 1;\n');
  writeFileSync(join(dir, 'public/assets/gallery/king.glb'), Buffer.from([0x67, 0x6c, 0x54, 0x46, 1]));
  writeFileSync(join(dir, 'index.html'), '<!doctype html>\n');
  writeFileSync(join(dir, 'config/showcase.json'), '{"seed":1}\n');
  writeFileSync(join(dir, 'config/look.json'), '{"galleryLighting":{"gain":1.25}}\n');
  writeFileSync(join(dir, 'world/layout.json'), '{"units":[]}\n');
  writeFileSync(join(dir, 'world/inventory.json'), '{"items":[]}\n');
  writeFileSync(join(dir, 'parts/PARTS.json'), '{"units":{}}\n');
  writeFileSync(join(dir, 'package.json'), '{"name":"test"}\n');
  writeFileSync(join(dir, 'package-lock.json'), '{}\n');
  writeFileSync(join(dir, 'tsconfig.json'), '{}\n');
  writeFileSync(join(dir, 'vite.config.ts'), 'export default {};\n');
  mkdirSync(join(dir, 'audio'), { recursive: true });
  writeFileSync(join(dir, 'audio/packs.json'), '{"packs":{}}\n');
  writeFileSync(join(dir, 'tools/build.mjs'), '// build\n');
  return dir;
}

function fakeBuild(dir) {
  mkdirSync(join(dir, 'dist'), { recursive: true });
  writeFileSync(join(dir, 'dist/index.html'), '<!doctype html>\n');
  writeFileSync(join(dir, 'dist/build-record.json'), JSON.stringify({ codeHash: codeHash(dir), packs: packsDigest(dir) }));
}

describe('ensureBuilt + codeHash (dist freshness across all build inputs)', () => {
  it('rebuilds when a file under public/assets/ is modified, added, or deleted', () => {
    const dir = makeTempProject();
    try {
      let builds = 0;
      const runBuild = () => {
        builds += 1;
        fakeBuild(dir);
      };

      // Initial build
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(1);
      expect(readDistCodeHash(dir)).toBe(codeHash(dir));

      // Unchanged -> skips rebuild
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(false);
      expect(builds).toBe(1);

      // Modify an existing asset under public/assets/ -> MUST rebuild
      writeFileSync(join(dir, 'public/assets/gallery/king.glb'), Buffer.from([0x67, 0x6c, 0x54, 0x46, 2]));
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(2);

      // Add a new file under public/assets/ -> MUST rebuild
      const extraAsset = join(dir, 'public/assets/gallery/extra.ktx2');
      writeFileSync(extraAsset, Buffer.from([1, 2, 3, 4]));
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(3);

      // Delete that file under public/assets/ -> MUST rebuild
      rmSync(extraAsset);
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(4);

      // Unchanged again -> skips rebuild
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(false);
      expect(builds).toBe(4);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rebuilds on src/, config/, world/, parts/, and build-pipeline edits, and ignores mtime-only touches', () => {
    const dir = makeTempProject();
    try {
      let builds = 0;
      const runBuild = () => {
        builds += 1;
        fakeBuild(dir);
      };

      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(1);

      // Touching file mtime without changing bytes -> MUST NOT rebuild (hash-based, not file times)
      const future = new Date(Date.now() + 60_000);
      utimesSync(join(dir, 'public/assets/gallery/king.glb'), future, future);
      utimesSync(join(dir, 'src/app.ts'), future, future);
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(false);
      expect(builds).toBe(1);

      // Every input category triggers a rebuild
      const edits = [
        ['src/app.ts', 'export const v = 2;\n'],
        ['config/showcase.json', '{"seed":2}\n'],
        ['config/look.json', '{"galleryLighting":{"gain":1.4}}\n'],
        ['world/layout.json', '{"units":["gallery"]}\n'],
        ['world/inventory.json', '{"items":["torch"]}\n'],
        ['parts/PARTS.json', '{"units":{"gallery":{}}}\n'],
        ['index.html', '<!doctype html><!-- v2 -->\n'],
        ['vite.config.ts', 'export default { base: "./" };\n'],
        ['package.json', '{"name":"test","version":"1.0.0"}\n'],
        ['tools/build.mjs', '// build v2\n'],
      ];
      for (const [rel, content] of edits) {
        writeFileSync(join(dir, rel), content);
        const before = builds;
        expect(ensureBuilt(codeHash(dir), { root: dir, runBuild }), `expected rebuild after editing ${rel}`).toBe(true);
        expect(builds).toBe(before + 1);
      }

      // Unrelated file outside build inputs -> MUST NOT rebuild
      mkdirSync(join(dir, 'docs'), { recursive: true });
      writeFileSync(join(dir, 'docs/notes.md'), 'hello\n');
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('keeps codeHash identical with and without packs, hashes audio/packs.json, and rebuilds when packs appear (Ruling 538yc)', () => {
    const dir = makeTempProject();
    try {
      let builds = 0;
      const runBuild = () => {
        builds += 1;
        fakeBuild(dir);
      };

      // 0-pack build
      const code0 = codeHash(dir);
      expect(packsDigest(dir)).toEqual({ count: 0, bytes: 0, sha256: EMPTY_PACKS_SHA256 });
      expect(ensureBuilt(code0, { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(1);
      expect(readDistStamp(dir)).toEqual({ codeHash: code0, packs: { count: 0, bytes: 0, sha256: EMPTY_PACKS_SHA256 } });
      expect(ensureBuilt(code0, { root: dir, runBuild })).toBe(false);

      // Packs appear in audio/private/packs/ (and public/audio/) -> codeHash MUST stay identical, but serve MUST rebuild
      mkdirSync(join(dir, 'audio/private/packs'), { recursive: true });
      mkdirSync(join(dir, 'public/audio'), { recursive: true });
      writeFileSync(join(dir, 'audio/private/packs/pack_core.mp3'), Buffer.from([1, 2, 3, 4]));
      writeFileSync(join(dir, 'public/audio/pack_core.mp3'), Buffer.from([1, 2, 3, 4]));
      expect(codeHash(dir)).toBe(code0);
      expect(packsDigest(dir).count).toBe(1);
      expect(packsDigest(dir).bytes).toBe(4);
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(2);
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(false);

      // One-byte edit to tracked audio/packs.json -> codeHash MUST change and trigger rebuild
      writeFileSync(join(dir, 'audio/packs.json'), '{"packs":{"a":1}}\n');
      expect(codeHash(dir)).not.toBe(code0);
      expect(ensureBuilt(codeHash(dir), { root: dir, runBuild })).toBe(true);
      expect(builds).toBe(3);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
