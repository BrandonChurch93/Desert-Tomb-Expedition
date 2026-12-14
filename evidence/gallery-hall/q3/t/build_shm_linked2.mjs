// build_shm_linked2.mjs (bundle files linked too): the builder's OWN scratch (option C), a LINKED build: the same vite build of the tree as it stands, written to
// DTE_DIST_DIR, but the files of public/ are not copied anew: each one that is byte for byte the same as in the reference build DTE_REF_DIR
// is hard-linked to it, and only a file that differs (or is new) is copied. Nothing is deleted or moved; tools/ is not changed; not committed.
import { build } from 'vite';
import { join, dirname, relative } from 'node:path';
import { readdirSync, statSync, readFileSync, linkSync, copyFileSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { loadConfig } from '../../../../tools/lib/config.mjs';
import { ROOT, baseRecord, codeHash, writeJson } from '../../../../tools/lib/record.mjs';

const OUT = process.env.DTE_DIST_DIR; const REF = process.env.DTE_REF_DIR;
if (!OUT || !REF || !OUT.startsWith('/dev/shm/q3/') || !REF.startsWith('/dev/shm/q3/')) { console.log('REFUSED: DTE_DIST_DIR and DTE_REF_DIR must lie under /dev/shm/q3'); process.exit(2); }
if (existsSync(OUT)) { console.log('REFUSED: ' + OUT + ' exists already'); process.exit(2); }
const started = process.hrtime.bigint();
loadConfig();
const code = codeHash();
process.env.DTE_BUILD_CODE_HASH = code;
// the bundle is NOT written by vite: it is handed back in memory, and each file is hard-linked to the reference build's file of the same
// path when byte for byte the same, written only when it differs or is new
const res = await build({ root: ROOT, logLevel: 'warn', build: { outDir: OUT, emptyOutDir: false, copyPublicDir: false, write: false } });
let bLinked = 0, bWritten = 0, bBytes = 0; const bNames = [];
mkdirSync(OUT, { recursive: true });
for (const r of Array.isArray(res) ? res : [res]) for (const o of r.output) {
  const data = Buffer.from(o.type === 'chunk' ? o.code : o.source); const to = join(OUT, o.fileName); const ref = join(REF, o.fileName);
  mkdirSync(dirname(to), { recursive: true });
  if (existsSync(to)) { console.log('REFUSED: two bundle files of one name: ' + o.fileName); process.exit(3); }
  if (existsSync(ref) && statSync(ref).size === data.length && readFileSync(ref).equals(data)) { linkSync(ref, to); bLinked++; } else { writeFileSync(to, data); bWritten++; bBytes += data.length; bNames.push(o.fileName); }
}
console.log(`bundle files linked ${bLinked}, written ${bWritten} (${(bBytes / 1048576).toFixed(2)} MB)${bNames.length ? ': ' + bNames.join(', ') : ''}`);
const PUB = join(ROOT, 'public');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
let linked = 0, copied = 0, copiedBytes = 0; const copiedNames = [];
for (const f of walk(PUB)) {
  const rel = relative(PUB, f); const to = join(OUT, rel); const ref = join(REF, rel);
  mkdirSync(dirname(to), { recursive: true });
  if (existsSync(to)) { console.log('REFUSED: the build wrote a file where a public file goes: ' + rel); process.exit(3); }
  let same = false;
  if (existsSync(ref) && statSync(ref).size === statSync(f).size) same = readFileSync(ref).equals(readFileSync(f));
  if (same) { linkSync(ref, to); linked++; } else { copyFileSync(f, to); copied++; copiedBytes += statSync(f).size; if (copiedNames.length < 12) copiedNames.push(rel); }
}
const seconds = Number(process.hrtime.bigint() - started) / 1e9;
const record = baseRecord({ what: 'builder scratch LINKED build to memory (public files hard-linked to ' + REF + ' where the same)', codeHash: code, buildSeconds: Math.round(seconds * 10) / 10 });
const { machine, ...shipped } = record;
writeJson(join(OUT, 'build-record.json'), shipped);
console.log(`public files linked ${linked}, copied ${copied} (${(copiedBytes / 1048576).toFixed(1)} MB)${copiedNames.length ? ': ' + copiedNames.join(', ') : ''}`);
console.log(`built ${OUT} in ${seconds.toFixed(1)} s (code ${record.codeHash.slice(0, 12)})`);
