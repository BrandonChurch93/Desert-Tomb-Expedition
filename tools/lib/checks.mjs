// Checks that the lead's tools share (tools/gate.mjs, tools/gates/phase-<N>.mjs, tools/status.mjs).
//
//   startCheck    kit/08-BUILD-ORDER.md, Before Phase 0, in every task; Phase 0, Before step 1.
//   pictureCheck  AGENTS.md, Stop conditions, 1; kit/08-BUILD-ORDER.md, Phase 0, step 11;
//                 kit/addenda/002, Part D, rules 4 to 6.
//   worldFilesCheck  the two world files against world.inventory.sha256 and world.layout.sha256.
//
// Every number comes from config/showcase.json. Nothing here edits a file, but for one case:
// pictureCheck with { restore: true } writes a picture of keys or keysPending (or the manifest)
// back from the commit of the repo's own history that holds it as on record. The sha256 on
// record is never changed, and no picture is ever opened: files are hashed, byte for byte.
//
// A line is { kind, text }. Kinds: PASS, FAIL, NOTE, WARN, LOOK. A check returns
// { ok, lines, managerLines, ... }; `ok` is false only when a line is a FAIL.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { cpus, hostname, totalmem, platform, arch } from 'node:os';
import { dirname, join, basename, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const BLOCKED_PICTURES = 'BLOCKED: the reference images are not approved.';

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
export const readText = (root, rel) => readFileSync(join(root, rel), 'utf8');
export const readConfig = (root = ROOT) => JSON.parse(readText(root, 'config/showcase.json'));
export const exists = (root, rel) => existsSync(join(root, rel));
export const sha256OfFile = (root, rel) => (exists(root, rel) ? sha256(readFileSync(join(root, rel))) : null);

/** git, as text. Returns null when the command fails. */
export function git(root, args, opts = {}) {
  try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], ...opts }).replace(/\n+$/, ''); } catch { return null; }
}
/** git, as bytes (a blob). Returns null when the command fails. */
export function gitBytes(root, args) {
  try { return execFileSync('git', args, { cwd: root, maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; }
}

/** The time in Mountain Time (America/Boise), as the lead's tools write it. */
export function mountainTime(date = new Date()) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Boise', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date) + ' MT';
}

/** The short record that goes with an output: commit, time in Mountain Time, machine. */
export function shortRecord(root = ROOT, extra = {}) {
  return {
    project: readConfig(root).name,
    when: mountainTime(),
    commit: git(root, ['rev-parse', '--short', 'HEAD']) ?? 'UNKNOWN',
    branch: git(root, ['rev-parse', '--abbrev-ref', 'HEAD']) ?? 'UNKNOWN',
    workingTreeClean: git(root, ['status', '--porcelain']) === '',
    machine: { host: hostname(), platform: platform(), arch: arch(), processors: cpus().length, memoryGb: Math.round(totalmem() / 2 ** 30 * 10) / 10, node: process.version },
    ...extra,
  };
}

/** Collects the lines of a check. */
export class Lines {
  constructor() { this.lines = []; this.managerLines = []; }
  add(kind, text) { this.lines.push({ kind, text: String(text).replace(/\s*\n\s*/g, ' ') }); return this; }
  pass(text) { return this.add('PASS', text); }
  fail(text) { return this.add('FAIL', text); }
  note(text) { return this.add('NOTE', text); }
  warn(text) { return this.add('WARN', text); }
  look(text) { return this.add('LOOK', text); }
  unknown(text) { return this.add('UNKNOWN', text); }
  manager(text) { const line = `FOR THE MANAGER: ${text}`; if (!this.managerLines.includes(line)) this.managerLines.push(line); return this; }
  take(result) { this.lines.push(...result.lines); for (const m of result.managerLines ?? []) if (!this.managerLines.includes(m)) this.managerLines.push(m); return this; }
  get ok() { return !this.lines.some((l) => l.kind === 'FAIL'); }
  count(kind) { return this.lines.filter((l) => l.kind === kind).length; }
}
export const formatLine = (l) => `${l.kind}  ${l.text}`;
export const clip = (text, n = 160) => { const t = String(text).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 3).trimEnd() + '...' : t; };

// ---------------------------------------------------------------------------------------------
// kit/PROGRESS.md, read as the lead keeps it.

/** The text of a `## heading` section (without its heading line), or null. `### ` works with level 3. */
export function progressSection(text, heading, level = 2) {
  const marks = '#'.repeat(level) + ' ';
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.startsWith(marks) && l.slice(marks.length).trim() === heading);
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const m = /^(#{1,6}) /.exec(lines[i]);
    if (m && m[1].length <= level) { end = i; break; }
  }
  return lines.slice(start + 1, end).join('\n').trim();
}
/** The value of a `- Label: value` line under Status, or null. */
export function statusLine(text, label) {
  const status = progressSection(text, 'Status');
  if (status === null) return null;
  const line = status.split('\n').find((l) => l.startsWith(`- ${label}:`));
  return line === undefined ? null : line.slice(label.length + 3).trim();
}
/** The top-level bullets of a section. A section that reads `none` has no bullets. */
export function sectionBullets(sectionText) {
  if (sectionText === null) return [];
  const out = [];
  for (const l of sectionText.split('\n')) {
    if (/^- /.test(l)) out.push(l.slice(2));
    else if (/^\s+- /.test(l) && out.length) out[out.length - 1] += '\n' + l;
  }
  return out;
}
export const sectionIsNone = (sectionText) => sectionText === null || /^none\.?$/i.test(sectionText.trim()) || sectionText.trim() === '';
/** The rows of the Phases table: { phase, summary, receives, status }. */
export function phasesTable(text) {
  const section = progressSection(text, 'Phases');
  if (section === null) return [];
  const rows = [];
  for (const l of section.split('\n')) {
    if (!/^\|/.test(l)) continue;
    const cells = l.split('|').slice(1, -1).map((x) => x.trim());
    if (cells.length < 4 || !/^\d+$/.test(cells[0])) continue;
    rows.push({ phase: Number(cells[0]), summary: cells[1], receives: cells[2], status: cells[3] });
  }
  return rows;
}

// ---------------------------------------------------------------------------------------------
// The start check.

const WORDS_DATE = /Brandon, [A-Z][a-z]{2} \d{1,2}, \d{4}(, \d{1,2}:\d{2} [AP]M MT)?/;
/** Does a key hold Brandon's words with their date? Form only: his name, a date, a quoted passage. */
export function holdsWordsWithDate(value) {
  return typeof value === 'string' && WORDS_DATE.test(value) && /"[^"]{3,}"/.test(value);
}
/** The answers the opener allows for the final resolution, read from kit/shared/openers.md. */
export function openerResolutionAnswers(root = ROOT) {
  let text;
  try { text = readText(root, 'kit/shared/openers.md'); } catch { return null; }
  const m = /^Final resolution: <([^>]+)>/m.exec(text);
  return m ? m[1].split('|').map((s) => s.trim()).filter(Boolean) : null;
}
const at = (obj, path) => path.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), obj);

export const START_KEYS = ['hold.liftedWords', 'quality.hours', 'quality.pickedOn', 'film.finalResolution', 'film.finalResolutionWords', 'review.words', 'keysPendingWords'];

/**
 * The start check (kit/08-BUILD-ORDER.md, Before Phase 0, in every task).
 * Fails when the kit says draft, sits under planning/kit-draft/, or one of the seven keys does not
 * hold what it must. elevenlabs.cap or elevenlabs.heldForNotes not being a number is reported and
 * is not a failure: it means no call to ElevenLabs of any kind.
 */
export function startCheck(root = ROOT, given = {}) {
  const L = new Lines();
  const missing = [];
  const bad = (what, line) => { missing.push(what); L.fail(line); };
  let config = given.config;
  if (config === undefined) {
    try { config = readConfig(root); } catch (e) { L.fail(`start check: config/showcase.json cannot be read (${e.message})`); L.manager('the start check failed before it began: config/showcase.json cannot be read. Nothing is built.'); return { ok: false, lines: L.lines, managerLines: L.managerLines, keys: {} }; }
  }
  const name = config.name ?? 'this project';

  // The kit does not say draft.
  let progress = given.progress;
  if (progress === undefined) { try { progress = readText(root, 'kit/PROGRESS.md'); } catch { progress = null; } }
  const build = progress === null ? null : statusLine(progress, 'Build');
  if (build === null) bad('the "Build:" line under Status in kit/PROGRESS.md', 'start check: kit/PROGRESS.md has no "Build:" line under Status, so it cannot be read whether the kit says draft');
  else if (/\bdraft\b/i.test(build)) bad('a kit that does not say draft', `start check: the "Build:" line of kit/PROGRESS.md says draft: "${clip(build, 120)}"`);
  else L.pass(`start check: the "Build:" line of kit/PROGRESS.md does not say draft ("${clip(build, 70)}")`);

  let kickoff = given.kickoff;
  if (kickoff === undefined) { try { kickoff = readText(root, 'kit/10-KICKOFF.md'); } catch { kickoff = null; } }
  if (kickoff === null) bad('kit/10-KICKOFF.md', 'start check: kit/10-KICKOFF.md cannot be read, so its first lines cannot be checked for draft');
  else {
    const first = kickoff.split('\n'); const stop = first.findIndex((l) => /^## /.test(l));
    const head = first.slice(0, stop < 0 ? first.length : stop).join('\n');
    if (/\bdraft\b/i.test(head)) bad('a kit that does not say draft', 'start check: the first lines of kit/10-KICKOFF.md (above its first heading) say draft');
    else L.pass('start check: the first lines of kit/10-KICKOFF.md (above its first heading) do not say draft');
  }

  // The kit does not sit under planning/kit-draft/.
  let real = root; try { real = realpathSync(root); } catch { /* keep */ }
  const under = (real + sep).includes(`${sep}planning${sep}kit-draft${sep}`);
  if (under || !exists(root, 'kit/PROGRESS.md') || !exists(root, 'AGENTS.md')) bad('a kit at the root of the repo', `start check: the kit read here does not sit at the root of the repo (${under ? 'this folder is under planning/kit-draft/' : 'AGENTS.md or kit/PROGRESS.md is missing at the root'})`);
  else L.pass(`start check: the kit sits at the root of the repo (AGENTS.md and kit/), not under planning/kit-draft/${exists(root, 'planning/kit-draft') ? '; a folder planning/kit-draft/ is in the repo and is not what is read' : ', which is not in the repo'}`);

  // The seven keys.
  const keys = {};
  for (const key of START_KEYS) keys[key] = at(config, key);
  const words = (key, what) => {
    const v = keys[key];
    if (holdsWordsWithDate(v)) L.pass(`start check: ${key} holds Brandon's words with their date (${what}): "${clip(v, 90)}"`);
    else bad(`${key} (${what})`, `start check: ${key} does not hold Brandon's words with their date (${what}); it reads ${v === undefined ? 'nothing' : JSON.stringify(clip(String(v), 80))}`);
  };
  words('hold.liftedWords', 'his words lifting the hold on the final plan');
  const hours = keys['quality.hours'];
  if (typeof hours === 'number' && Number.isFinite(hours) && hours > 0) L.pass(`start check: quality.hours is a number (${hours})`);
  else bad('quality.hours as a number', `start check: quality.hours is not a number above 0; it reads ${JSON.stringify(hours)}`);
  words('quality.pickedOn', 'his words on the quality hours');
  const answers = given.resolutionAnswers ?? openerResolutionAnswers(root);
  const res = keys['film.finalResolution'];
  if (answers === null) bad('the four answers of the opener in kit/shared/openers.md', 'start check: the answers of the opener for the final resolution cannot be read from kit/shared/openers.md');
  else if (answers.includes(res)) L.pass(`start check: film.finalResolution holds one of the ${answers.length} answers of the opener ("${res}")`);
  else bad('film.finalResolution as one of the answers of the opener', `start check: film.finalResolution reads ${JSON.stringify(res)}, which is none of the answers of the opener (${answers.join(' | ')})`);
  words('film.finalResolutionWords', 'his words on the final resolution');
  words('review.words', 'his words on the review stops');
  words('keysPendingWords', 'his words on the final picture set');

  // The cap and the credits kept for his notes: reported, never a failure.
  const cap = at(config, 'elevenlabs.cap'); const held = at(config, 'elevenlabs.heldForNotes');
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const paidCalls = isNum(cap) && isNum(held);
  L.note(`start check: elevenlabs.cap ${isNum(cap) ? `is a number (${cap})` : `is not a number (${JSON.stringify(cap)})`} and elevenlabs.heldForNotes ${isNum(held) ? `is a number (${held})` : `is not a number (${JSON.stringify(held)})`}. ${paidCalls ? 'Not a part of the start check; the other conditions of a paid call are in kit/12-SOUND.md, 5. Spending.' : 'That does not fail the start: it means no call to ElevenLabs of any kind, not even a test [HOUSE-RULES 17].'}`);

  if (missing.length) L.manager(`${name}: the start check failed and nothing is built. Missing: ${[...new Set(missing)].join('; ')} (kit/08-BUILD-ORDER.md, Before Phase 0, in every task).`);
  return { ok: L.ok, lines: L.lines, managerLines: L.managerLines, keys, paidCalls, missing };
}

// ---------------------------------------------------------------------------------------------
// The picture check.

/** The lines of references/approved/MANIFEST.sha256: `<sha256>  <file name>`, two spaces; names hold spaces. */
export function parseManifest(text) {
  const entries = new Map(); const badLines = [];
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (line === '') continue;
    const m = /^([0-9a-f]{64}) {2}(.+)$/.exec(line);
    if (!m) { badLines.push(line); continue; }
    entries.set(m[2], m[1]);
  }
  return { entries, badLines };
}

/** Every commit of the repo's own history that touched a path: HEAD's history first, then the other branches. */
function commitsFor(root, rel) {
  const seen = new Set(); const out = [];
  for (const scope of [[], ['--all']]) {
    const log = git(root, ['log', '--format=%H', ...scope, '--', rel]);
    for (const c of (log ?? '').split('\n').filter(Boolean)) if (!seen.has(c)) { seen.add(c); out.push(c); }
  }
  return out;
}
/**
 * Looks through the repo's own history for a copy of `rel` that `accept(bytes)` takes.
 * Returns { commit, bytes } for the newest such commit, or null.
 */
export function findInHistory(root, rel, accept) {
  const tried = new Map(); // blob id -> accepted?
  for (const commit of commitsFor(root, rel)) {
    const tree = git(root, ['ls-tree', commit, '--', rel]);
    const m = tree ? /^\d+ blob ([0-9a-f]+)\t/.exec(tree) : null;
    if (!m) continue; // the path is not in that commit (it was deleted there)
    if (tried.has(m[1])) { if (tried.get(m[1])) { const bytes = gitBytes(root, ['cat-file', 'blob', m[1]]); if (bytes) return { commit, bytes }; } continue; }
    const bytes = gitBytes(root, ['cat-file', 'blob', m[1]]);
    const yes = bytes !== null && accept(bytes);
    tried.set(m[1], yes);
    if (yes) return { commit, bytes };
  }
  return null;
}
const short = (commit) => commit.slice(0, 7);

function pictureCheckOnce(root, config, { restore }) {
  const L = new Lines();
  const name = config.name ?? 'this project';
  const keys = config.keys ?? {};
  const pending = config.keysPending ?? {};
  const manifestRel = 'references/approved/MANIFEST.sha256';
  let blocked = false;      // the stop of AGENTS.md, Stop conditions, 1
  const restored = [];      // { path, commit }
  const restorable = [];    // { path, commit }: found in history, not written back (no --restore)
  const fine = new Set();   // paths under references/ that match their record now

  // Every file of keys: it exists and its sha256 equals the config's.
  const keyNames = Object.keys(keys);
  const perKey = {};
  let matched = 0;
  const checkEntry = (key, entry, isPending) => {
    const label = isPending ? `keysPending.${key}` : `keys.${key}`;
    const rel = entry?.file; const want = entry?.sha256;
    if (typeof rel !== 'string' || !/^[0-9a-f]{64}$/.test(String(want))) {
      if (isPending) { L.warn(`pictures: ${label} names no file or no sha256 in the config`); L.manager(`${name}: the pending picture ${key} has no file or no sha256 in the config. The build goes on from the rest.`); } else { L.fail(`pictures: ${label} names no file or no sha256 in the config`); blocked = true; }
      return 'bad';
    }
    const got = sha256OfFile(root, rel);
    if (got === want) { fine.add(rel); return 'match'; }
    const state = got === null ? 'is missing' : `has changed (its sha256 is ${got}; on record: ${want})`;
    const found = findInHistory(root, rel, (bytes) => sha256(bytes) === want);
    if (found && restore) {
      mkdirSync(dirname(join(root, rel)), { recursive: true });
      writeFileSync(join(root, rel), found.bytes);
      restored.push({ path: rel, commit: found.commit, key: label });
      L.note(`pictures: ${label}, ${rel}, ${state}. Commit ${short(found.commit)} holds it with the sha256 on record: written back from that commit (--restore). The whole check runs again.`);
      return 'restored';
    }
    if (found) {
      restorable.push({ path: rel, commit: found.commit, key: label });
      const text = `pictures: ${label}, ${rel}, ${state}. Commit ${short(found.commit)} holds it with the sha256 on record. Not the stop yet: run \`node tools/gate.mjs --start --restore\` to put it back from that commit (addendum 002, Part D, rule 5)`;
      if (isPending) L.warn(text); else L.fail(text);
      return 'restorable';
    }
    if (isPending) {
      L.warn(`pictures: ${label}, ${rel}, ${state}, and no commit of the repo's history holds it with the sha256 on record. A warning, not a stop: the build goes on from the rest`);
      L.manager(`${name}: the pending picture ${key} (${rel}) ${got === null ? 'is missing' : 'has changed'} and no commit holds a copy with the sha256 on record (${String(want).slice(0, 12)}...). The build goes on from the rest (kit/08-BUILD-ORDER.md, Phase 0, step 11).`);
      return 'warned';
    }
    L.fail(`pictures: ${label}, ${rel}, ${state}, and no commit of the repo's history holds it with the sha256 on record`);
    blocked = true;
    return 'blocked';
  };
  for (const key of keyNames) { perKey[key] = checkEntry(key, keys[key], false); if (perKey[key] === 'match') matched++; }
  if (keyNames.length === 0) { L.fail('pictures: keys is empty in the config'); blocked = true; }
  else if (matched === keyNames.length) L.pass(`pictures: every file of keys is there and its sha256 equals the config's (${matched} of ${keyNames.length})`);
  else L.note(`pictures: ${matched} of ${keyNames.length} files of keys match the config`);

  // The files of keysPending, in the same pass: a warning, never the stop.
  const pendingNames = Object.keys(pending);
  let pendingMatched = 0;
  for (const key of pendingNames) if (checkEntry(key, pending[key], true) === 'match') pendingMatched++;
  if (pendingNames.length === 0) L.pass('pictures: keysPending is empty, so no pending picture is to be checked');
  else if (pendingMatched === pendingNames.length) L.pass(`pictures: every file of keysPending is there and its sha256 equals the config's (${pendingMatched} of ${pendingNames.length})`);

  // The manifest agrees.
  const wanted = new Map(); // file name in references/approved/ -> sha256 on record
  for (const [, e] of [...Object.entries(keys), ...Object.entries(pending)]) if (typeof e?.file === 'string' && dirname(e.file) === 'references/approved') wanted.set(basename(e.file), e.sha256);
  const keyFiles = new Map(Object.values(keys).filter((e) => typeof e?.file === 'string').map((e) => [basename(e.file), e.sha256]));
  const manifestFaults = (text) => {
    const { entries, badLines } = parseManifest(text);
    const faults = [];
    for (const l of badLines) faults.push(`a line is not "<sha256>  <file name>": "${clip(l, 60)}"`);
    for (const [file, sha] of keyFiles) {
      if (!entries.has(file)) faults.push(`it has no line for "${file}"`);
      else if (entries.get(file) !== sha) faults.push(`its sha256 for "${file}" is not the config's`);
    }
    for (const [file, sha] of entries) if (wanted.has(file) && !keyFiles.has(file) && wanted.get(file) !== sha) faults.push(`its sha256 for the pending "${file}" is not the config's`);
    return { faults, entries };
  };
  if (!exists(root, manifestRel)) {
    const found = findInHistory(root, manifestRel, (bytes) => manifestFaults(bytes.toString('utf8')).faults.length === 0);
    if (found && restore) { writeFileSync(join(root, manifestRel), found.bytes); restored.push({ path: manifestRel, commit: found.commit, key: 'the manifest' }); L.note(`pictures: ${manifestRel} is missing. Commit ${short(found.commit)} holds one that agrees with the config: written back from that commit (--restore). The whole check runs again.`); }
    else if (found) { restorable.push({ path: manifestRel, commit: found.commit, key: 'the manifest' }); L.fail(`pictures: ${manifestRel} is missing. Commit ${short(found.commit)} holds one that agrees with the config. Not the stop yet: run \`node tools/gate.mjs --start --restore\` to put it back from that commit`); }
    else { L.fail(`pictures: ${manifestRel} is missing, and no commit of the repo's history holds one that agrees with the config`); blocked = true; }
  } else {
    const { faults, entries } = manifestFaults(readText(root, manifestRel));
    if (faults.length === 0) {
      fine.add(manifestRel);
      L.pass(`pictures: ${manifestRel} agrees with the config for every file of keys (${keyFiles.size} of ${keyFiles.size}; the manifest holds ${entries.size} lines)`);
      const extra = [...entries.keys()].filter((f) => !wanted.has(f));
      if (extra.length) L.note(`pictures: the manifest names ${extra.length} file(s) that neither keys nor keysPending names: ${extra.map((f) => `"${f}"`).join(', ')}`);
    } else {
      const found = findInHistory(root, manifestRel, (bytes) => manifestFaults(bytes.toString('utf8')).faults.length === 0);
      const what = `pictures: ${manifestRel} does not agree with the config: ${faults.slice(0, 4).join('; ')}${faults.length > 4 ? `; and ${faults.length - 4} more` : ''}`;
      if (found && restore) { writeFileSync(join(root, manifestRel), found.bytes); restored.push({ path: manifestRel, commit: found.commit, key: 'the manifest' }); L.note(`${what}. Commit ${short(found.commit)} holds one that agrees: written back from that commit (--restore). The whole check runs again.`); }
      else if (found) { restorable.push({ path: manifestRel, commit: found.commit, key: 'the manifest' }); L.fail(`${what}. Commit ${short(found.commit)} holds one that agrees. Not the stop yet: run \`node tools/gate.mjs --start --restore\` to put it back from that commit`); }
      else { L.fail(`${what}, and no commit of the repo's history holds one that agrees`); blocked = true; }
    }
  }

  // git lists no changed file under references/.
  // -z: one entry a NUL, so a file name with spaces is never quoted.
  const porcelain = git(root, ['status', '--porcelain', '-z', '--', 'references/']);
  if (porcelain === null) L.fail('pictures: `git status --porcelain references/` could not be run, so it is not known whether a file under references/ has changed');
  else if (porcelain === '') L.pass('pictures: `git status --porcelain references/` is empty: no file under references/ differs from the last commit');
  else {
    const rows = porcelain.split('\0').filter((l) => l.length > 3 && /^[ MADRCU?!T]{2} /.test(l)).map((l) => ({ code: l.slice(0, 2), path: l.slice(3) }));
    const explained = rows.filter((r) => fine.has(r.path) && r.code.trim() !== '');
    const other = rows.filter((r) => !explained.includes(r));
    for (const r of explained) L.note(`pictures: ${r.path} differs from the last commit and has the sha256 on record: the last commit holds the changed file. Commit the file as it now is (addendum 002, Part D, rule 5)`);
    if (other.length === 0) L.pass(`pictures: \`git status --porcelain references/\` lists only ${explained.length} file(s) put back as on record; no other file under references/ differs from the last commit`);
    else L.fail(`pictures: \`git status --porcelain references/\` is not empty (${other.length} path(s)): ${other.slice(0, 6).map((r) => `${r.code.trim()} ${r.path}`).join('; ')}${other.length > 6 ? '; ...' : ''}. A commit of the build never changes a file under references/: put each back as the last commit had it (addendum 002, Part D, rule 4)`);
  }

  return { L, blocked, restored, restorable, perKey };
}

/**
 * The picture check. First in every task (AGENTS.md, Stop conditions, 1).
 * With { restore: true } a picture that no longer matches is written back from the commit of the
 * repo's own history that holds it with the sha256 on record, and the whole check runs again.
 * Where no commit holds a matching file of keys, `blocked` is true and the lines hold, exactly:
 * BLOCKED: the reference images are not approved.
 */
export function pictureCheck(root = ROOT, { restore = false, config } = {}) {
  let cfg = config;
  if (cfg === undefined) {
    try { cfg = readConfig(root); } catch (e) { const L = new Lines(); L.fail(`pictures: config/showcase.json cannot be read (${e.message})`); return { ok: false, blocked: false, lines: L.lines, managerLines: [], restored: [], restorable: [], extraLines: [] }; }
  }
  const name = cfg.name ?? 'this project';
  let run = pictureCheckOnce(root, cfg, { restore });
  const L = new Lines();
  const restored = [...run.restored];
  if (restore && run.restored.length) {
    // The whole check again, on the files as they now are. Nothing more is written back.
    L.lines.push(...run.L.lines.filter((l) => l.kind === 'NOTE' && /written back/.test(l.text)));
    run = pictureCheckOnce(root, cfg, { restore: false });
    L.note(`pictures: the whole check was run again after ${restored.length} file(s) were put back from history`);
    for (const r of restored) L.manager(`${name}: ${r.key}, ${r.path}, no longer matched its sha256 on record and was put back from commit ${short(r.commit)} of the repo's own history, which holds it as on record. The check was run again${run.L.ok ? ' and every hash matches' : ' and does not pass yet'}. Not the stop (addendum 002, Part D, rule 5).`);
  }
  L.take({ lines: run.L.lines, managerLines: run.L.managerLines });
  const extraLines = [];
  if (run.blocked) extraLines.push(BLOCKED_PICTURES);
  return { ok: L.ok, blocked: run.blocked, lines: L.lines, managerLines: L.managerLines, restored, restorable: run.restorable, extraLines };
}

// ---------------------------------------------------------------------------------------------
// The two world files.

/** world/inventory.json and world/layout.json against world.inventory.sha256 and world.layout.sha256. */
export function worldFilesCheck(root = ROOT, { config } = {}) {
  const L = new Lines();
  const cfg = config ?? readConfig(root);
  const name = cfg.name ?? 'this project';
  for (const which of ['inventory', 'layout']) {
    const entry = cfg.world?.[which];
    if (!entry?.path || !entry?.sha256) { L.fail(`world: the config has no world.${which}.path or no world.${which}.sha256`); continue; }
    const got = sha256OfFile(root, entry.path);
    if (got === null) { L.fail(`world: ${entry.path} is missing`); L.manager(`${name}: ${entry.path} is missing. world/ changes only by addendum; nothing was mended by hand.`); }
    else if (got === entry.sha256) L.pass(`world: ${entry.path} has the sha256 of world.${which}.sha256 (${got.slice(0, 12)}...)`);
    else { L.fail(`world: ${entry.path} has the sha256 ${got}; world.${which}.sha256 is ${entry.sha256}`); L.manager(`${name}: ${entry.path} does not match world.${which}.sha256 (it is ${got.slice(0, 12)}..., on record ${String(entry.sha256).slice(0, 12)}...). world/ changes only by addendum; nothing was mended by hand.`); }
  }
  return { ok: L.ok, lines: L.lines, managerLines: L.managerLines };
}
