// Order 495ja (Ruling 130): prove pinned sound-pack SHA-256 verification passes on
// Desert-Tomb-Expedition-Sound @ 613ba994 and fails before Vite runs on 8929a36.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT, assertPinnedPacks, readPackPin, sha256, verifyPackDigests } from './lib/record.mjs';

const COMMIT_613BA994 = '613ba9948bc4a0cf63095ee391e6cf4e8fc1913c';
const PACK_NAMES = [
  'pack_beds.mp3',
  'pack_core.mp3',
  'pack_creatures_escape.mp3',
  'pack_mechanisms.mp3',
];
const DIGESTS_8929A36 = {
  'pack_beds.mp3': '474b6bc3236c15b2dd7332ecec609f67c330c5fb4aeb1242edd900c42eced1bc',
  'pack_core.mp3': '882d88d2eb8c77ef1c30756c8f0496831e21644d4844a8311036cd08447ef822',
  'pack_creatures_escape.mp3': 'fff5cede04d20e46de9375f61ae429988b38ed4736d615301ce5fc8266ba6ab2',
  'pack_mechanisms.mp3': '1c7b228333f493d3e45c7e505005d10c5e46e4d4293a34f4570f859a20895444',
};

function hasPrivateCommit(commit) {
  const privateDir = join(ROOT, 'audio', 'private');
  if (!existsSync(join(privateDir, '.git'))) return false;
  try {
    execFileSync('git', ['-C', privateDir, 'cat-file', '-e', `${commit}^{commit}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function extractPrivatePacks(commit, destDir) {
  const privateDir = join(ROOT, 'audio', 'private');
  mkdirSync(destDir, { recursive: true });
  for (const name of PACK_NAMES) {
    const buf = execFileSync('git', ['-C', privateDir, 'show', `${commit}:packs/${name}`], { maxBuffer: 20 * 1024 * 1024 });
    writeFileSync(join(destDir, name), buf);
  }
}

describe('sound pack SHA-256 pin (audio/pack-digests.json)', () => {
  it('pins all four 613ba994 pack digests and differs from all four 8929a36 digests', () => {
    const pin = readPackPin(ROOT);
    expect(pin).not.toBeNull();
    expect(pin.privateRepoCommit).toBe(COMMIT_613BA994);
    expect(Object.keys(pin.packs).sort()).toEqual(PACK_NAMES);
    for (const name of PACK_NAMES) {
      expect(pin.packs[name]).toMatch(/^[0-9a-f]{64}$/);
      expect(pin.packs[name]).not.toBe(DIGESTS_8929A36[name]);
    }
  });

  it('passes when present packs match the pin, fails with commit hash on mismatch, and allows absent packs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-pack-pin-'));
    try {
      const packsDir = join(dir, 'audio', 'private', 'packs');
      const goodBytes = {
        'pack_beds.mp3': Buffer.from('613ba994-beds'),
        'pack_core.mp3': Buffer.from('613ba994-core'),
        'pack_creatures_escape.mp3': Buffer.from('613ba994-creatures'),
        'pack_mechanisms.mp3': Buffer.from('613ba994-mechanisms'),
      };
      const pin = {
        privateRepo: 'Desert-Tomb-Expedition-Sound',
        privateRepoBranch: 'candidate/sound-495it',
        privateRepoCommit: COMMIT_613BA994,
        packs: Object.fromEntries(Object.entries(goodBytes).map(([k, v]) => [k, sha256(v)])),
      };
      mkdirSync(join(dir, 'audio'), { recursive: true });
      writeFileSync(join(dir, 'audio', 'pack-digests.json'), JSON.stringify(pin, null, 2));

      // Absent packs: preserves today's behavior (does not throw) and records pinned vs empty present
      const absent = assertPinnedPacks(dir);
      expect(absent.status).toBe('absent');
      expect(absent.pinned).toEqual(pin.packs);
      expect(absent.present).toEqual({});

      // Matching packs (simulating 613ba994): passes and records pinned === present
      mkdirSync(packsDir, { recursive: true });
      for (const [name, buf] of Object.entries(goodBytes)) {
        writeFileSync(join(packsDir, name), buf);
      }
      const matched = assertPinnedPacks(dir);
      expect(matched.status).toBe('match');
      expect(matched.present).toEqual(pin.packs);

      // Mismatched packs (simulating 8929a36 originals): fails and names commit 613ba994
      writeFileSync(join(packsDir, 'pack_core.mp3'), Buffer.from('8929a36-core-original'));
      const bad = verifyPackDigests(dir);
      expect(bad.status).toBe('mismatch');
      expect(bad.mismatches).toHaveLength(1);
      expect(bad.mismatches[0].file).toBe('pack_core.mp3');
      expect(() => assertPinnedPacks(dir)).toThrow(COMMIT_613BA994);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('passes real 613ba994 packs and rejects real 8929a36 packs when private repo is cloned', () => {
    if (!hasPrivateCommit('613ba994') || !hasPrivateCommit('8929a36')) return;
    const tmp = mkdtempSync(join(tmpdir(), 'dte-pack-real-'));
    try {
      const dir613 = join(tmp, '613ba994');
      extractPrivatePacks('613ba994', dir613);
      const passRes = assertPinnedPacks(ROOT, { packDir: dir613 });
      expect(passRes.status).toBe('match');
      expect(passRes.present).toEqual(passRes.pinned);

      const dir892 = join(tmp, '8929a36');
      extractPrivatePacks('8929a36', dir892);
      const failRes = verifyPackDigests(ROOT, { packDir: dir892 });
      expect(failRes.status).toBe('mismatch');
      expect(failRes.mismatches).toHaveLength(4);
      expect(failRes.present).toEqual(DIGESTS_8929A36);
      expect(() => assertPinnedPacks(ROOT, { packDir: dir892 })).toThrow(COMMIT_613BA994);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
