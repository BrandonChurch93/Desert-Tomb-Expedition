// npm run build: the config is checked first (disk checks included), then vite makes dist/.
// Pass --play-only (or `npm run build:play-only`) to omit verified film-only / uncalled
// assets by class, enable film-detail runtime fallback, and record the omitted-files
// manifest in build-record.json. Default `npm run build` stays byte-for-byte unchanged.
import { build } from 'vite';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { loadConfig } from './lib/config.mjs';
import { prunePlayOnlyDist } from './lib/play-only.mjs';
import { ROOT, assertPinnedPacks, baseRecord, codeHash, packsDigest, writeJson } from './lib/record.mjs';

const playOnly = process.argv.includes('--play-only');
const started = process.hrtime.bigint();
loadConfig(); // fails loudly, naming the key, before anything is built

// Order 495ja (Ruling 130): verify private sound packs against audio/pack-digests.json before copying or running Vite.
// When packs are absent from audio/private/packs/, keep today's behavior (skip copy and let Vite build).
const packPinCheck = assertPinnedPacks(ROOT);

// Ruling 538ro (494rr): copy private sound packs into public/audio/ before Vite builds when present.
const privatePacksDir = join(ROOT, 'audio', 'private', 'packs');
const publicAudioDir = join(ROOT, 'public', 'audio');
if (existsSync(privatePacksDir)) {
  const packFiles = readdirSync(privatePacksDir).filter((f) => /^pack_.*\.mp3$/i.test(f));
  if (packFiles.length > 0) {
    mkdirSync(publicAudioDir, { recursive: true });
    for (const file of packFiles) {
      copyFileSync(join(privatePacksDir, file), join(publicAudioDir, file));
    }
  }
}

const code = codeHash();
const packs = packsDigest();
const prevHashEnv = process.env.DTE_BUILD_CODE_HASH;
const prevPlayOnlyEnv = process.env.DTE_PLAY_ONLY;
process.env.DTE_BUILD_CODE_HASH = code;
if (playOnly) process.env.DTE_PLAY_ONLY = '1';
else delete process.env.DTE_PLAY_ONLY;
try {
  await build({ root: ROOT, logLevel: 'warn' });
} finally {
  if (prevHashEnv === undefined) delete process.env.DTE_BUILD_CODE_HASH;
  else process.env.DTE_BUILD_CODE_HASH = prevHashEnv;
  if (prevPlayOnlyEnv === undefined) delete process.env.DTE_PLAY_ONLY;
  else process.env.DTE_PLAY_ONLY = prevPlayOnlyEnv;
}
let playOnlySummary = null;
if (playOnly) {
  playOnlySummary = prunePlayOnlyDist(join(ROOT, 'dist'), ROOT);
}
const seconds = Number(process.hrtime.bigint() - started) / 1e9;
const record = baseRecord({
  what: playOnly ? 'npm run build:play-only' : 'npm run build',
  codeHash: code,
  packs,
  packPin: {
    status: packPinCheck.status,
    privateRepoCommit: packPinCheck.privateRepoCommit,
    pinned: packPinCheck.pinned,
    present: packPinCheck.present,
  },
  buildSeconds: Math.round(seconds * 10) / 10,
  ...(playOnlySummary ? { playOnly: playOnlySummary.manifest } : {}),
});
// Ruling 538yc: the shipped dist/build-record.json keeps only machine-independent fields so the
// same tracked head produces byte-identical dist/ on every machine and under every branch name.
// The five machine-dependent fields stay in the unshipped full record under out/work/build/.
const { machine, branch, madeAtMountainTime, buildSeconds, workingTreeClean, ...shipped } = record;
writeJson(join(ROOT, 'out', 'work', 'build', 'build-record.json'), record);
writeJson(join(ROOT, 'dist', 'build-record.json'), shipped);
if (playOnlySummary) {
  console.log(
    `built dist/ (--play-only: omitted ${playOnlySummary.removedFiles} files, ${playOnlySummary.removedBytes} B) in ${seconds.toFixed(1)} s (code ${record.codeHash.slice(0, 12)})`,
  );
} else {
  console.log(`built dist/ in ${seconds.toFixed(1)} s (code ${record.codeHash.slice(0, 12)})`);
}

// Ruling 538ro (494rr): report how many of the expected sound packs reached dist/audio/ (0 of 4 is loud, not a failure).
const packIndexPath = join(ROOT, 'audio', 'packs.json');
const expectedPackFiles = existsSync(packIndexPath)
  ? Object.values(JSON.parse(readFileSync(packIndexPath, 'utf8')).packs ?? {}).map((p) => basename(p.file))
  : [];
const distAudioDir = join(ROOT, 'dist', 'audio');
let reachedPacks = 0;
let reachedBytes = 0;
const missingPacks = [];
for (const file of expectedPackFiles) {
  const full = join(distAudioDir, file);
  if (existsSync(full) && statSync(full).size > 0) {
    reachedPacks += 1;
    reachedBytes += statSync(full).size;
  } else {
    missingPacks.push(file);
  }
}
if (reachedPacks === expectedPackFiles.length && expectedPackFiles.length > 0) {
  console.log(`sound packs: ${reachedPacks} of ${expectedPackFiles.length} reached dist/audio/ (${reachedBytes} B)`);
} else {
  console.warn(
    `WARNING: sound packs: ${reachedPacks} of ${expectedPackFiles.length} reached dist/audio/ (silent world when 0; missing: ${missingPacks.join(', ')})`,
  );
}
