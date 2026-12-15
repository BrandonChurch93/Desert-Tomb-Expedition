// npm run build: the config is checked first (disk checks included), then vite makes dist/.
// Pass --play-only (or `npm run build:play-only`) to omit verified film-only / uncalled
// assets by class, enable film-detail runtime fallback, and record the omitted-files
// manifest in build-record.json. Default `npm run build` stays byte-for-byte unchanged.
import { build } from 'vite';
import { join } from 'node:path';
import { loadConfig } from './lib/config.mjs';
import { prunePlayOnlyDist } from './lib/play-only.mjs';
import { ROOT, baseRecord, codeHash, writeJson } from './lib/record.mjs';

const playOnly = process.argv.includes('--play-only');
const started = process.hrtime.bigint();
loadConfig(); // fails loudly, naming the key, before anything is built
const code = codeHash();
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
  buildSeconds: Math.round(seconds * 10) / 10,
  ...(playOnlySummary ? { playOnly: playOnlySummary.manifest } : {}),
});
// What ships with the site names no machine: the record in dist/ leaves out the machine that built it.
// The whole record, machine included, stays on that machine under out/work/build/, which git ignores.
const { machine, ...shipped } = record;
writeJson(join(ROOT, 'out', 'work', 'build', 'build-record.json'), record);
writeJson(join(ROOT, 'dist', 'build-record.json'), shipped);
if (playOnlySummary) {
  console.log(
    `built dist/ (--play-only: omitted ${playOnlySummary.removedFiles} files, ${playOnlySummary.removedBytes} B) in ${seconds.toFixed(1)} s (code ${record.codeHash.slice(0, 12)})`,
  );
} else {
  console.log(`built dist/ in ${seconds.toFixed(1)} s (code ${record.codeHash.slice(0, 12)})`);
}
