// npm run build: the config is checked first (disk checks included), then vite makes dist/.
import { build } from 'vite';
import { join } from 'node:path';
import { loadConfig } from './lib/config.mjs';
import { ROOT, baseRecord, writeJson } from './lib/record.mjs';

const started = process.hrtime.bigint();
loadConfig(); // fails loudly, naming the key, before anything is built
await build({ root: ROOT, logLevel: 'warn' });
const seconds = Number(process.hrtime.bigint() - started) / 1e9;
const record = baseRecord({ what: 'npm run build', buildSeconds: Math.round(seconds * 10) / 10 });
// What ships with the site names no machine: the record in dist/ leaves out the machine that built it.
// The whole record, machine included, stays on that machine under out/work/build/, which git ignores.
const { machine, ...shipped } = record;
writeJson(join(ROOT, 'out', 'work', 'build', 'build-record.json'), record);
writeJson(join(ROOT, 'dist', 'build-record.json'), shipped);
console.log(`built dist/ in ${seconds.toFixed(1)} s (code ${record.codeHash.slice(0, 12)})`);
