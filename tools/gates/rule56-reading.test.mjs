import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { summarizeRule56BuiltParts } from './phase-3.mjs';

describe('summarizeRule56BuiltParts (Status 483 Order 1)', () => {
  it('prints exact 3 counts for matching files, committed map scripts, and hidden dup/runtime surface passes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'r56-test-'));
    try {
      mkdirSync(join(dir, 'public/assets/test'), { recursive: true });
      mkdirSync(join(dir, 'pipeline/test'), { recursive: true });
      mkdirSync(join(dir, 'src/test'), { recursive: true });

      const mapBuf = Buffer.from('fake-png-bytes');
      const mapSha = createHash('sha256').update(mapBuf).digest('hex');
      writeFileSync(join(dir, 'public/assets/test/part_albedo.png'), mapBuf);
      writeFileSync(join(dir, 'pipeline/test/build_part.py'), '# generator\n');
      writeFileSync(join(dir, 'src/test/clean.ts'), 'export const ok = true;\n');
      writeFileSync(join(dir, 'src/test/dirty.ts'), 'const t = new THREE.CanvasTexture(c);\n');

      const doc = {
        units: {
          test: {
            parts: [
              {
                id: 'test.clean-built',
                state: 'built',
                script: 'pipeline/test/build_part.py',
                files: [
                  { path: 'public/assets/test/part_albedo.png', bytes: mapBuf.length, sha256: mapSha, script: 'pipeline/test/build_part.py' },
                  { path: 'src/test/clean.ts', bytes: 24 },
                ],
              },
              {
                id: 'test.bad-hash-and-surface',
                state: 'built',
                files: [
                  { path: 'public/assets/test/part_albedo.png', bytes: mapBuf.length, sha256: 'deadbeef' },
                  { path: 'src/test/dirty.ts', bytes: 38 },
                ],
              },
              {
                id: 'test.standin-ignored',
                state: 'stand-in',
                files: [],
              },
            ],
          },
        },
      };

      const res = summarizeRule56BuiltParts(dir, doc);
      expect(res.totalBuilt).toBe(2);
      expect(res.withMatchingFileList).toBe(1);
      expect(res.withCommittedMapScript).toBe(1);
      expect(res.withCodeDupOrSurfacePass).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
