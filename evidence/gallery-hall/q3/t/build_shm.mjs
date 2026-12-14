// build_shm.mjs: the builder's OWN scratch copy of tools/build.mjs (option C): the same vite build of the tree as it
// stands, written to memory (/dev/shm/q3/dist) instead of dist/. Not committed; tools/ is not changed.
import { build } from 'vite';
import { join } from 'node:path';
import { loadConfig } from '../../../../tools/lib/config.mjs';
import { ROOT, baseRecord, codeHash, writeJson } from '../../../../tools/lib/record.mjs';

const OUT = process.env.DTE_DIST_DIR || '/dev/shm/q3/dist';
const started = process.hrtime.bigint();
loadConfig();
const code = codeHash();
process.env.DTE_BUILD_CODE_HASH = code;
await build({ root: ROOT, logLevel: 'warn', build: { outDir: OUT, emptyOutDir: true } });
const seconds = Number(process.hrtime.bigint() - started) / 1e9;
const record = baseRecord({ what: 'builder scratch build to memory', codeHash: code, buildSeconds: Math.round(seconds * 10) / 10 });
const { machine, ...shipped } = record;
writeJson(join(OUT, 'build-record.json'), shipped);
console.log(`built ${OUT} in ${seconds.toFixed(1)} s (code ${record.codeHash.slice(0, 12)})`);
