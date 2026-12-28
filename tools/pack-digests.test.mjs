// Order 495ja / 495jb (Rulings 130 & 131) + Lead Order T830/T837 (Stop 2 clean): prove pinned
// sound-pack SHA-256 verification passes on Desert-Tomb-Expedition-Sound @ 40d90738, fails on
// c116fbda, 05dbde8c, 613ba994, and 8929a36, and blocks stale packs in public/audio/ when
// audio/private/packs/ is absent.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT, assertPinnedPacks, readPackPin, sha256, verifyPackDigests } from './lib/record.mjs';

const COMMIT_40D90738 = '40d907382a1012d7dec2de377569c43820d29855';
const PACK_NAMES = [
  'pack_beds.mp3',
  'pack_core.mp3',
  'pack_creatures_escape.mp3',
  'pack_mechanisms.mp3',
];
const DIGESTS_40D90738 = {
  'pack_beds.mp3': '37a56f2983c18d607eb87b1fb63b56c0029fd2579af935d5d5f3c8a4776658e1',
  'pack_core.mp3': 'f776cf88294f3a14faf8ae98402c0c3573d86d341084391b280b7db054c70cc2',
  'pack_creatures_escape.mp3': 'd4d604ab949bd32f22dddf969b2c41c4612f83b9f082a2625d3004d66e3ad755',
  'pack_mechanisms.mp3': '019318fd2db82749124808e32ef08f48d09cbff9fdae50f61ba491461f948b97',
};
const DIGESTS_C116FBDA = {
  'pack_beds.mp3': '071fd17ddb1887c765c77500f0cbba5b6375d1cf0d0456e1bfe8dded27a93ba2',
  'pack_core.mp3': '356cf7507e2abf61e1be8dd944fb793d76ff97c2578e0c3b4bddff8a36f0381f',
  'pack_creatures_escape.mp3': '27a9f8b088d78c30eb2487934d84167c1d187715bc197687edf3a70b64e6586d',
  'pack_mechanisms.mp3': '2b5e4710bc1130fb1a555fed2c3a7b7dd1e77cbe136ed81136cc5937cfc513e3',
};
const DIGESTS_05DBDE8C = {
  'pack_beds.mp3': '1eac643f899775f444575a8eaf288b3687a14ea0d860aef2e6d384ceccc8520b',
  'pack_core.mp3': '0b8007865ad8116a910be13f02a5f1124bf7ab8609e34aee2fdffe7ab0957ea3',
  'pack_creatures_escape.mp3': '448b89b1e03744c1f02b5adbadb1263f2b2d4de88f2319c2f373f3873afa21e6',
  'pack_mechanisms.mp3': '7129f0e31d53f80834670209ab65271b7a7da5fde346da5637ffdfd4e9239dc4',
};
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
  it('pins all four 40d90738 Stop-2 clean pack digests and differs from c116fbda, 05dbde8c, 613ba994, and 8929a36 packs', () => {
    const pin = readPackPin(ROOT);
    expect(pin).not.toBeNull();
    expect(pin.privateRepoCommit).toBe(COMMIT_40D90738);
    expect(Object.keys(pin.packs).sort()).toEqual(PACK_NAMES);
    expect(pin.packs).toEqual(DIGESTS_40D90738);
    for (const name of PACK_NAMES) {
      expect(pin.packs[name]).toMatch(/^[0-9a-f]{64}$/);
      expect(pin.packs[name]).not.toBe(DIGESTS_C116FBDA[name]);
      expect(pin.packs[name]).not.toBe(DIGESTS_05DBDE8C[name]);
      expect(pin.packs[name]).not.toBe(DIGESTS_613BA994[name]);
      expect(pin.packs[name]).not.toBe(DIGESTS_8929A36[name]);
    }
  });

  it('passes matching packs, fails mismatched packs, blocks stale public/audio/ when audio/private/packs/ is absent, and allows no packs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-pack-pin-'));
    try {
      const privatePacksDir = join(dir, 'audio', 'private', 'packs');
      const publicAudioDir = join(dir, 'public', 'audio');
      const goodBytes = {
        'pack_beds.mp3': Buffer.from('40d90738-beds'),
        'pack_core.mp3': Buffer.from('40d90738-core'),
        'pack_creatures_escape.mp3': Buffer.from('40d90738-creatures'),
        'pack_mechanisms.mp3': Buffer.from('40d90738-mechanisms'),
      };
      const pin = {
        privateRepo: 'Desert-Tomb-Expedition-Sound',
        privateRepoBranch: 'candidate/sound-stop2-clean',
        privateRepoCommit: COMMIT_40D90738,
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
        writeFileSync(join(publicAudioDir, name), name === 'pack_core.mp3' ? Buffer.from('stale-c116fbda-core') : buf);
      }
      const stalePublic = verifyPackDigests(dir);
      expect(stalePublic.status).toBe('mismatch');
      expect(stalePublic.mismatches).toHaveLength(1);
      expect(stalePublic.mismatches[0].file).toBe('pack_core.mp3');
      expect(() => assertPinnedPacks(dir)).toThrow(COMMIT_40D90738);

      // Matching packs in audio/private/packs/ override stale public/audio/ and pass
      mkdirSync(privatePacksDir, { recursive: true });
      for (const [name, buf] of Object.entries(goodBytes)) {
        writeFileSync(join(privatePacksDir, name), buf);
      }
      const matched = assertPinnedPacks(dir);
      expect(matched.status).toBe('match');
      expect(matched.present).toEqual(pin.packs);

      // Mismatched packs in audio/private/packs/: fail and name commit 40d90738
      writeFileSync(join(privatePacksDir, 'pack_core.mp3'), Buffer.from('8929a36-core-original'));
      const bad = verifyPackDigests(dir);
      expect(bad.status).toBe('mismatch');
      expect(bad.mismatches).toHaveLength(1);
      expect(() => assertPinnedPacks(dir)).toThrow(COMMIT_40D90738);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('passes real 40d90738 packs and rejects real c116fbda, 05dbde8c, 613ba994, and 8929a36 packs when private repo is cloned', () => {
    if (!hasPrivateCommit('40d90738') || !hasPrivateCommit('c116fbda') || !hasPrivateCommit('05dbde8c') || !hasPrivateCommit('613ba994') || !hasPrivateCommit('8929a36')) return;
    const tmp = mkdtempSync(join(tmpdir(), 'dte-pack-real-'));
    try {
      const dirClean = join(tmp, '40d90738');
      extractPrivatePacks('40d90738', dirClean);
      const passRes = assertPinnedPacks(ROOT, { packDir: dirClean });
      expect(passRes.status).toBe('match');
      expect(passRes.present).toEqual(passRes.pinned);

      const dirStop2 = join(tmp, 'c116fbda');
      extractPrivatePacks('c116fbda', dirStop2);
      const failStop2 = verifyPackDigests(ROOT, { packDir: dirStop2 });
      expect(failStop2.status).toBe('mismatch');
      expect(failStop2.mismatches).toHaveLength(4);
      expect(failStop2.present).toEqual(DIGESTS_C116FBDA);
      expect(() => assertPinnedPacks(ROOT, { packDir: dirStop2 })).toThrow(COMMIT_40D90738);

      const dir05d = join(tmp, '05dbde8c');
      extractPrivatePacks('05dbde8c', dir05d);
      const fail05d = verifyPackDigests(ROOT, { packDir: dir05d });
      expect(fail05d.status).toBe('mismatch');
      expect(fail05d.mismatches).toHaveLength(4);
      expect(fail05d.present).toEqual(DIGESTS_05DBDE8C);
      expect(() => assertPinnedPacks(ROOT, { packDir: dir05d })).toThrow(COMMIT_40D90738);

      const dir613 = join(tmp, '613ba994');
      extractPrivatePacks('613ba994', dir613);
      const fail613 = verifyPackDigests(ROOT, { packDir: dir613 });
      expect(fail613.status).toBe('mismatch');
      expect(fail613.mismatches).toHaveLength(4);
      expect(fail613.present).toEqual(DIGESTS_613BA994);
      expect(() => assertPinnedPacks(ROOT, { packDir: dir613 })).toThrow(COMMIT_40D90738);

      const dir892 = join(tmp, '8929a36');
      extractPrivatePacks('8929a36', dir892);
      const fail892 = verifyPackDigests(ROOT, { packDir: dir892 });
      expect(fail892.status).toBe('mismatch');
      expect(fail892.mismatches).toHaveLength(4);
      expect(fail892.present).toEqual(DIGESTS_8929A36);
      expect(() => assertPinnedPacks(ROOT, { packDir: dir892 })).toThrow(COMMIT_40D90738);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
