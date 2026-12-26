// Order 495ja / 495jb (Rulings 130 & 131): prove pinned sound-pack SHA-256 verification passes on
// Desert-Tomb-Expedition-Sound @ 05dbde8c, fails on 613ba994 and 8929a36, and blocks stale packs
// in public/audio/ when audio/private/packs/ is absent.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT, assertPinnedPacks, readPackPin, sha256, verifyPackDigests } from './lib/record.mjs';

const COMMIT_05DBDE8C = '05dbde8c9ce6534336d1cf9d996cf1fe2f95068c';
const PACK_NAMES = [
  'pack_beds.mp3',
  'pack_core.mp3',
  'pack_creatures_escape.mp3',
  'pack_mechanisms.mp3',
];
const DIGESTS_613BA994 = {
  'pack_beds.mp3': '1eac643f899775f444575a8eaf288b3687a14ea0d860aef2e6d384ceccc8520b',
  'pack_core.mp3': '4f795847b3cae913908c9627b45d28d219e7e98f2d2b46a7e62a95516ebbd2db',
  'pack_creatures_escape.mp3': '448b89b1e03744c1f02b5adbadb1263f2b2d4de88f2319c2f373f3873afa21e6',
  'pack_mechanisms.mp3': '7129f0e31d53f80834670209ab65271b7a7da5fde346da5637ffdfd4e9239dc4',
};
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
  it('pins all four 05dbde8c pack digests, keeps the 3 unchanged packs, and differs from 613ba994 pack_core and all 8929a36 packs', () => {
    const pin = readPackPin(ROOT);
    expect(pin).not.toBeNull();
    expect(pin.privateRepoCommit).toBe(COMMIT_05DBDE8C);
    expect(Object.keys(pin.packs).sort()).toEqual(PACK_NAMES);
    expect(pin.packs['pack_core.mp3']).not.toBe(DIGESTS_613BA994['pack_core.mp3']);
    for (const unchanged of ['pack_beds.mp3', 'pack_creatures_escape.mp3', 'pack_mechanisms.mp3']) {
      expect(pin.packs[unchanged]).toBe(DIGESTS_613BA994[unchanged]);
    }
    for (const name of PACK_NAMES) {
      expect(pin.packs[name]).toMatch(/^[0-9a-f]{64}$/);
      expect(pin.packs[name]).not.toBe(DIGESTS_8929A36[name]);
    }
  });

  it('passes matching packs, fails mismatched packs, blocks stale public/audio/ when audio/private/packs/ is absent, and allows no packs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-pack-pin-'));
    try {
      const privatePacksDir = join(dir, 'audio', 'private', 'packs');
      const publicAudioDir = join(dir, 'public', 'audio');
      const goodBytes = {
        'pack_beds.mp3': Buffer.from('05dbde8c-beds'),
        'pack_core.mp3': Buffer.from('05dbde8c-core'),
        'pack_creatures_escape.mp3': Buffer.from('05dbde8c-creatures'),
        'pack_mechanisms.mp3': Buffer.from('05dbde8c-mechanisms'),
      };
      const pin = {
        privateRepo: 'Desert-Tomb-Expedition-Sound',
        privateRepoBranch: 'candidate/sound-495jb',
        privateRepoCommit: COMMIT_05DBDE8C,
        packs: Object.fromEntries(Object.entries(goodBytes).map(([k, v]) => [k, sha256(v)])),
      };
      mkdirSync(join(dir, 'audio'), { recursive: true });
      writeFileSync(join(dir, 'audio', 'pack-digests.json'), JSON.stringify(pin, null, 2));

      // No packs anywhere: preserves today's silent-pack warning path (does not throw)
      const absent = assertPinnedPacks(dir);
      expect(absent.status).toBe('absent');
      expect(absent.pinned).toEqual(pin.packs);
      expect(absent.present).toEqual({});

      // Stale packs sitting in public/audio/ while audio/private/packs/ is absent: MUST fail before Vite
      mkdirSync(publicAudioDir, { recursive: true });
      for (const [name, buf] of Object.entries(goodBytes)) {
        writeFileSync(join(publicAudioDir, name), name === 'pack_core.mp3' ? Buffer.from('stale-613ba994-core') : buf);
      }
      const stalePublic = verifyPackDigests(dir);
      expect(stalePublic.status).toBe('mismatch');
      expect(stalePublic.mismatches).toHaveLength(1);
      expect(stalePublic.mismatches[0].file).toBe('pack_core.mp3');
      expect(() => assertPinnedPacks(dir)).toThrow(COMMIT_05DBDE8C);

      // Matching packs in audio/private/packs/ override stale public/audio/ and pass
      mkdirSync(privatePacksDir, { recursive: true });
      for (const [name, buf] of Object.entries(goodBytes)) {
        writeFileSync(join(privatePacksDir, name), buf);
      }
      const matched = assertPinnedPacks(dir);
      expect(matched.status).toBe('match');
      expect(matched.present).toEqual(pin.packs);

      // Mismatched packs in audio/private/packs/: fail and name commit 05dbde8c
      writeFileSync(join(privatePacksDir, 'pack_core.mp3'), Buffer.from('8929a36-core-original'));
      const bad = verifyPackDigests(dir);
      expect(bad.status).toBe('mismatch');
      expect(bad.mismatches).toHaveLength(1);
      expect(() => assertPinnedPacks(dir)).toThrow(COMMIT_05DBDE8C);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('passes real 05dbde8c packs and rejects both real 613ba994 and 8929a36 packs when private repo is cloned', () => {
    if (!hasPrivateCommit('05dbde8c') || !hasPrivateCommit('613ba994') || !hasPrivateCommit('8929a36')) return;
    const tmp = mkdtempSync(join(tmpdir(), 'dte-pack-real-'));
    try {
      const dir05d = join(tmp, '05dbde8c');
      extractPrivatePacks('05dbde8c', dir05d);
      const passRes = assertPinnedPacks(ROOT, { packDir: dir05d });
      expect(passRes.status).toBe('match');
      expect(passRes.present).toEqual(passRes.pinned);

      const dir613 = join(tmp, '613ba994');
      extractPrivatePacks('613ba994', dir613);
      const fail613 = verifyPackDigests(ROOT, { packDir: dir613 });
      expect(fail613.status).toBe('mismatch');
      expect(fail613.mismatches).toHaveLength(1);
      expect(fail613.mismatches[0].file).toBe('pack_core.mp3');
      expect(fail613.present).toEqual(DIGESTS_613BA994);
      expect(() => assertPinnedPacks(ROOT, { packDir: dir613 })).toThrow(COMMIT_05DBDE8C);

      const dir892 = join(tmp, '8929a36');
      extractPrivatePacks('8929a36', dir892);
      const fail892 = verifyPackDigests(ROOT, { packDir: dir892 });
      expect(fail892.status).toBe('mismatch');
      expect(fail892.mismatches).toHaveLength(4);
      expect(fail892.present).toEqual(DIGESTS_8929A36);
      expect(() => assertPinnedPacks(ROOT, { packDir: dir892 })).toThrow(COMMIT_05DBDE8C);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
