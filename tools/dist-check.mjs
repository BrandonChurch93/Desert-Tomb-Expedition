// npm run dist-check [-- --dist <folder>]
// Reads every file of dist/ and fails when the built site carries what it must not:
//   1. any of the strings of FORBIDDEN (text of config/showcase.json that the page never reads);
//   2. any http:// or https:// address whose host is not in ALLOWED_HOSTS below;
//   3. the machine that built it, in the build record that ships (dist/build-record.json).
// The page carries only the config keys listed in src/core/config-pick.mjs; this check is the proof of it.
// It reads dist/ as it stands and builds nothing: run npm run build first.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateNoticesFile } from './lib/notices.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Strings that must not be anywhere in dist/. */
export const FORBIDDEN = ['perplexity.ai', 'liftedWords', 'capWords', 'approvedWords', 'e3024a60', 'api.elevenlabs.io'];

/**
 * The hosts an address in dist/ may name, each with where it comes from and why it is let through.
 * Every one is written by a shipped package in its own code, not by this project; no package is edited.
 * kind 'name': the address is a name or a note, not a place a page loads from.
 * kind 'named, never fetched': a place the package would load from by default; the test scene never asks for it
 *   (measured: the built page makes no request off its own origin in capture, live, autopilot and probe).
 * A host that is not here fails the check. Add one only with its reason.
 */
export const ALLOWED_HOSTS = {
  'www.w3.org': { kind: 'name', from: 'three and the headset SDK', why: 'the names of the XHTML, SVG and XLink namespaces given to createElementNS; a name, not a file' },
  'json-schema.org': { kind: 'name', from: 'zod and the headset SDK', why: 'the "$schema" name of a JSON schema draft; a name, not a file' },
  'iwsdk.dev': { kind: 'name', from: 'the headset SDK (@iwsdk/core)', why: 'the "$id" of its scene schema, and the page a deprecation warning points to; neither is loaded' },
  'iwsdk.local': { kind: 'name', from: 'the headset SDK (@iwsdk/core)', why: 'a made-up base given to new URL() to read a path when there is no page address; never requested' },
  '[${}]': { kind: 'name', from: 'zod', why: 'its IPv6 check builds http://[<the text>] and hands it to new URL() to see if it parses; never requested' },
  'jcgt.org': { kind: 'name', from: 'three', why: 'a note inside a shader, naming the paper its GGX sampling comes from' },
  'unpkg.com': { kind: 'named, never fetched', from: 'the headset SDK\'s model loader', why: 'the default place for its Draco and KTX2 decoders; the gallery\'s model files go through three\'s own loader and need no decoder (tools/network-hosts.test.mjs; MEASURED by tools/network-hosts.mjs: 0 requests leave the site)' },
  'cdn.jsdelivr.net': { kind: 'named, never fetched', from: 'the headset SDK\'s controller input', why: 'the default place for the models of the controllers; asked for only when a headset session shows them, and the test scene makes its world with xr: false' },
  'api.dicebear.com': { kind: 'named, never fetched', from: 'the headset SDK\'s panel kit', why: 'the default picture of its avatar part; the test scene makes no panel (spatialUI: false)' },
};

const AROUND = 30; // characters kept on each side of an address: about 60 around it

function walk(dir, out = []) {
  for (const n of readdirSync(dir).sort()) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const oneLine = (s) => s.replace(/[\x00-\x1f\x7f-\uffff]+/g, ' ');

/** The host an address names: lower case, no user, no port. A host built from a variable is written with ${}. */
export function hostOf(address) {
  let h = address.replace(/^https?:\/\//i, '');
  h = h.replace(/\$\{[^}]*\}/g, '${}');
  h = h.split(/[\/?#]/)[0];
  h = h.slice(h.lastIndexOf('@') + 1);
  if (!h.startsWith('[')) h = h.replace(/:\d*$/, '');
  return h.toLowerCase();
}

/** Every http:// or https:// address in a text: { address, host, index, around }. */
export function addressesIn(text) {
  const out = [];
  for (const m of text.matchAll(/https?:\/\/[^\s"'`<>\\)(,;|]*/gi)) {
    out.push({ address: m[0], host: hostOf(m[0]), index: m.index, around: oneLine(text.slice(Math.max(0, m.index - AROUND), m.index + m[0].length + AROUND)) });
  }
  return out;
}

/** Reads one text. Returns { forbidden: [{ string, count, around }], addresses: [...] }. */
export function checkText(text, forbidden = FORBIDDEN) {
  const found = [];
  for (const s of forbidden) {
    let count = 0, first = -1;
    for (let i = text.indexOf(s); i >= 0; i = text.indexOf(s, i + s.length)) { if (first < 0) first = i; count++; }
    if (count) found.push({ string: s, count, around: oneLine(text.slice(Math.max(0, first - AROUND), first + s.length + AROUND)) });
  }
  return { forbidden: found, addresses: addressesIn(text) };
}

/**
 * Reads every file under a folder. A file with a zero byte is counted as binary; it is read all the same,
 * byte for byte, so that a string inside a binary file is found too.
 */
export function checkDist(dist, { forbidden = FORBIDDEN, allowed = ALLOWED_HOSTS } = {}) {
  const files = walk(dist);
  const result = { files: files.length, textFiles: 0, binaryFiles: 0, bytes: 0, forbidden: [], notAllowed: [], allowed: {} };
  for (const f of files) {
    const buf = readFileSync(f);
    const rel = relative(dist, f).split('\\').join('/');
    result.bytes += buf.length;
    if (buf.includes(0)) result.binaryFiles++; else result.textFiles++;
    const r = checkText(buf.toString('latin1'), forbidden);
    for (const x of r.forbidden) result.forbidden.push({ file: rel, ...x });
    if (rel === 'THIRD-PARTY-NOTICES.txt') continue; // plain text licence notices, never executed or fetched
    for (const a of r.addresses) {
      if (Object.prototype.hasOwnProperty.call(allowed, a.host)) {
        const e = (result.allowed[a.host] ??= { count: 0, files: new Set() });
        e.count++; e.files.add(rel);
      } else result.notAllowed.push({ file: rel, host: a.host, around: a.around });
    }
  }
  result.ok = result.forbidden.length === 0 && result.notAllowed.length === 0;
  return result;
}

/** True when the shipped build record carries machine- or environment-dependent fields (Ruling 538yc). */
export function machineNamedIn(dist) {
  const p = join(dist, 'build-record.json');
  if (!existsSync(p)) return false;
  const record = JSON.parse(readFileSync(p, 'utf8'));
  return ['machine', 'hostname', 'cpuModel', 'branch', 'madeAtMountainTime', 'buildSeconds', 'workingTreeClean'].some(
    (k) => Object.prototype.hasOwnProperty.call(record, k),
  );
}

function main() {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--dist');
  const dist = i >= 0 && argv[i + 1] ? argv[i + 1] : join(ROOT, 'dist');
  if (!existsSync(dist) || !existsSync(join(dist, 'index.html'))) {
    console.error(`dist-check: no built site at ${dist} (run npm run build first)`);
    process.exit(2);
  }
  const r = checkDist(dist);
  console.log(`dist-check: read ${r.files} files of ${relative(ROOT, dist) || dist}/ (${r.textFiles} text, ${r.binaryFiles} binary, ${r.bytes} bytes)`);
  console.log(`forbidden strings (${FORBIDDEN.join(', ')}): ${r.forbidden.length ? r.forbidden.length + ' FOUND' : 'none found'}`);
  for (const x of r.forbidden) console.log(`  FAIL ${x.file}: "${x.string}" ${x.count} time${x.count === 1 ? '' : 's'}; first: ...${x.around}...`);
  console.log(`addresses whose host is not allowed: ${r.notAllowed.length ? r.notAllowed.length + ' FOUND' : 'none'}`);
  for (const x of r.notAllowed) console.log(`  FAIL ${x.file}: host ${x.host}: ...${x.around}...`);
  const hosts = Object.keys(r.allowed).sort();
  console.log(`addresses whose host is allowed: ${hosts.reduce((n, h) => n + r.allowed[h].count, 0)}, on ${hosts.length} hosts, each written by a shipped package:`);
  for (const h of hosts) {
    const a = ALLOWED_HOSTS[h];
    console.log(`  ${h} (${r.allowed[h].count}; ${a.kind}; ${a.from}): ${a.why}`);
  }
  for (const h of Object.keys(ALLOWED_HOSTS)) if (!r.allowed[h]) console.log(`  note: ${h} is on the allow-list and is not in dist/ any more; it can come off the list`);
  const names = machineNamedIn(dist);
  console.log(`the build record that ships (build-record.json) names the machine that built it: ${names ? 'YES, FAIL' : 'no'}`);
  const noticesPath = join(dist, 'THIRD-PARTY-NOTICES.txt');
  const distRelFiles = walk(dist).map((f) => relative(dist, f).split('\\').join('/'));
  const noticesValidation = existsSync(noticesPath)
    ? validateNoticesFile(readFileSync(noticesPath, 'utf8'), distRelFiles)
    : { ok: false, errors: ['THIRD-PARTY-NOTICES.txt is missing.'] };
  const hasNotices = noticesValidation.ok;
  console.log(
    `shipped third-party notices (THIRD-PARTY-NOTICES.txt): ${
      hasNotices
        ? 'present and valid (' + statSync(noticesPath).size + ' bytes)'
        : 'FAIL (' + noticesValidation.errors.join('; ') + ')'
    }`,
  );
  const ok = r.ok && !names && hasNotices;
  console.log(ok ? 'dist-check: PASS' : 'dist-check: FAIL');
  process.exit(ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
