#!/usr/bin/env node
// npm run status  (kit/05-ARCHITECTURE.md, The helper commands and Status pictures; kit/shared/status.md)
//
// Gathers the newest screenshots, the newest finished preview, the live address and the status
// lines, and writes them to the tracked folder out/status/. It never waits for a render: it takes
// what is finished now.
//
//   node tools/status.mjs
//     --decision "<the one question for Brandon, or None>"
//     --landed "<1 to 2 lines of MEASURED work since the last status>"
//     --open "<open items, if the list of kit/PROGRESS.md is not what the status should say>"
//     --manager "<a line for the manager>"        (may be given more than once)
//     --quiet                                      (prints only where the files lie)
//
// What a machine can know is filled in. What only the lead can say is left as a slot that reads
// [LEAD WRITES: ...]; a status with a slot left in it is not sent. `--decision` and `--landed`
// fill the two slots.
//
// What it reads, and never changes: config/showcase.json, kit/PROGRESS.md (Status, Phases, Units,
// Open items, For Brandon to decide, Clock), kit/CLOCK.json, audio/LEDGER.csv.
// It never runs tools/clock.mjs: any call of that tool ticks the clock. The hours are worked out
// from kit/CLOCK.json as the last tick left it, with the pure functions of tools/lib/clock-core.mjs.
//
// What it writes:
//   out/status/status.txt      the status lines (kit/shared/status.md; AGENTS.md, Showing the work)
//   out/status/status.json     what was gathered, with the sha256 and the length of every file in
//                              its place, and a short record (commit, time in Mountain Time, machine)
//   out/status/<pictures>      the newest screenshots, at most work.statusScreenshots.count, each
//                              with its longest edge at most work.statusScreenshots.longestEdgePx.
//                              A screenshot is only scaled down, never drawn on.
//   out/work/attach/<files>    a fresh copy of each picture and of the preview, to attach
//                              (kit/addenda/002, Part D: no file is attached from where it lies).
//                              Their names follow export.pattern. git ignores the folder.
//
// Where the screenshots and previews are looked for (the plainest reading of
// kit/05-ARCHITECTURE.md, The helper commands, and kit/06-ASSETS.md, What is committed):
//   screenshots: the PNG and JPEG files of out/work/stills/ (`npm run still`) and the kept stills
//                under out/ (`npm run keep`), newest first by the time the file was written. Not a
//                diagnostic view, not a tuning look, not a crop, sheet or comparison in out/work/.
//   preview:     the newest MP4 named as export.files.preview names a preview, anywhere under
//                out/ or deliver/, that ffprobe reads whole: a file still being written is passed over.
// Never anything under planning/ or references/. No picture is opened: files are measured with
// ffprobe, scaled with ffmpeg and hashed.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, extname, join } from 'node:path';
import { ROOT, clip, git, mountainTime, phasesTable, pictureCheck, progressSection, readConfig, readText, sectionBullets, sectionIsNone, sha256, shortRecord, statusLine } from './lib/checks.mjs';
import { report, scoresFromProgress } from './lib/clock-core.mjs';

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const all = (f) => args.flatMap((a, i) => (a === f && args[i + 1] !== undefined ? [args[i + 1]] : []));
if (has('--help') || has('-h')) {
  console.log('Usage: node tools/status.mjs [--decision "<question or None>"] [--landed "<what landed>"] [--open "<open items>"] [--manager "<line>"]... [--quiet]');
  process.exit(0);
}
const quiet = has('--quiet');
const slot = (what) => `[LEAD WRITES: ${what}]`;

const config = readConfig(ROOT);
const name = config.name;
const TO = config.manager?.toManager ?? 'FOR THE MANAGER:';
const progress = readText(ROOT, 'kit/PROGRESS.md');
const now = Date.now();
const notes = []; // what the lead should know of this run; printed, and kept in status.json
const n = (x) => Number(x).toLocaleString('en-US');
const h2 = (x) => Number(x).toFixed(2);

// ---------------------------------------------------------------------------------------------
// The pictures and the preview.

const STATUS_DIR = join(ROOT, 'out', 'status');
const ATTACH_DIR = join(ROOT, 'out', 'work', 'attach');
const rel = (p) => p.slice(ROOT.length + 1).split('\\').join('/');

function walk(dir, skip = () => false) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (skip(p)) continue;
    if (e.isDirectory()) out.push(...walk(p, skip));
    else if (e.isFile()) out.push(p);
  }
  return out;
}
function probe(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  try {
    const j = JSON.parse(r.stdout);
    const s = j.streams?.[0];
    if (!s || !s.width || !s.height) return null;
    return { width: s.width, height: s.height, seconds: j.format?.duration === undefined ? null : Number(j.format.duration) };
  } catch { return null; }
}
const fileFacts = (p) => { const b = readFileSync(p); return { sha256: sha256(b), bytes: b.length }; };
const newestFirst = (a, b) => b.mtimeMs - a.mtimeMs || a.path.localeCompare(b.path);

// Screenshots.
const wanted = config.work?.statusScreenshots ?? {};
const count = wanted.count; const edge = wanted.longestEdgePx;
const isPicture = (p) => /\.(png|jpe?g)$/i.test(p);
const OUT = join(ROOT, 'out');
const candidates = [
  ...walk(join(OUT, 'work', 'stills')),
  ...walk(OUT, (p) => p === join(OUT, 'work') || p === STATUS_DIR),
].filter(isPicture).filter((p) => {
  // A diagnostic view is not a picture of the world as a visitor sees it: `npm run still` writes
  // its record beside the still, and the record names the diagnostic.
  const record = p.replace(/\.[^.]+$/, '.json');
  if (!existsSync(record)) return true;
  try { return !JSON.parse(readFileSync(record, 'utf8')).diagnostic; } catch { return true; }
}).map((p) => ({ path: p, mtimeMs: statSync(p).mtimeMs })).sort(newestFirst);

const hadFfmpeg = spawnSync('ffprobe', ['-version'], { encoding: 'utf8' }).status === 0 && spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0;
if (!hadFfmpeg) notes.push('ffmpeg or ffprobe is not on the path, so no screenshot and no preview was gathered');
if (typeof count !== 'number' || typeof edge !== 'number') notes.push('work.statusScreenshots.count or work.statusScreenshots.longestEdgePx is not a number in the config, so no screenshot was gathered');

// What the last run wrote to out/status/ is taken away first, so the folder holds one status.
let before = null;
try { before = JSON.parse(readFileSync(join(STATUS_DIR, 'status.json'), 'utf8')); } catch { /* the first run */ }
mkdirSync(STATUS_DIR, { recursive: true });
mkdirSync(ATTACH_DIR, { recursive: true });
for (const f of before?.wrote ?? []) {
  if (typeof f === 'string' && /^out\/status\/[^/]+$/.test(f)) rmSync(join(ROOT, f), { force: true });
}
for (const f of before?.attach ?? []) {
  if (typeof f?.copy === 'string' && /^out\/work\/attach\/[^/]+$/.test(f.copy)) rmSync(join(ROOT, f.copy), { force: true });
}

const pattern = String(config.export?.pattern ?? `${name} - <What it is> - <Res>`);
const named = (what, res) => pattern.replace('<What it is>', what).replace('<Res>', res);
const patternRe = new RegExp('^' + pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('<What it is>', '(.+)').replace('<Res>', '\\d+x\\d+') + '$');
const tidy = (s) => s.replace(/[^\w .()'-]+/g, ' ').replace(/\s+/g, ' ').trim();

const screenshots = [];
const usedNames = new Set();
if (hadFfmpeg && typeof count === 'number' && typeof edge === 'number') {
  for (const c of candidates) {
    if (screenshots.length >= count) break;
    const size = probe(c.path);
    if (size === null) { notes.push(`${rel(c.path)} could not be measured by ffprobe and was passed over`); continue; }
    const longest = Math.max(size.width, size.height);
    const f = longest > edge ? edge / longest : 1;
    const w = Math.max(1, Math.round(size.width * f)); const h = Math.max(1, Math.round(size.height * f));
    const base = basename(c.path, extname(c.path));
    const m = patternRe.exec(base);
    const what = m ? m[1] : `Status Still ${String(screenshots.length + 1).padStart(2, '0')} ${tidy(base.replace(/[.\s_-]*\d{3,5}x\d{3,5}/, ''))}`;
    const ext = f === 1 ? extname(c.path).toLowerCase() : '.png';
    let file = named(what, `${w}x${h}`) + ext;
    for (let k = 2; usedNames.has(file); k++) file = named(`${what} (${k})`, `${w}x${h}`) + ext;
    usedNames.add(file);
    const dest = join(STATUS_DIR, file);
    if (f === 1) copyFileSync(c.path, dest);
    else {
      // Scaled down and nothing else: no text, no mark, no line is drawn.
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', c.path, '-vf', `scale=${w}:${h}:flags=lanczos`, '-frames:v', '1', dest], { encoding: 'utf8' });
      if (r.status !== 0 || !existsSync(dest)) { notes.push(`${rel(c.path)} could not be scaled by ffmpeg and was passed over`); usedNames.delete(file); continue; }
    }
    screenshots.push({ file: rel(dest), width: w, height: h, scaled: f !== 1, ...fileFacts(dest), from: { file: rel(c.path), width: size.width, height: size.height, written: mountainTime(new Date(c.mtimeMs)), ...fileFacts(c.path) } });
  }
}

// The newest finished preview.
const previewName = String(config.export?.files?.preview ?? '');
const previewRe = previewName ? new RegExp('^' + previewName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('<NN>', '\\d+').replace('<What>', '.+') + '$') : null;
let preview = null;
if (hadFfmpeg && previewRe) {
  const found = [...walk(OUT, (p) => p === STATUS_DIR || p === ATTACH_DIR), ...walk(join(ROOT, 'deliver'))]
    .filter((p) => previewRe.test(basename(p))).map((p) => ({ path: p, mtimeMs: statSync(p).mtimeMs })).sort(newestFirst);
  for (const c of found) {
    const facts = probe(c.path);
    // A preview that ffprobe cannot read whole is still being written, or broken: not finished.
    if (facts === null || !(facts.seconds > 0)) { notes.push(`${rel(c.path)} is not a finished preview (ffprobe cannot read it whole) and was passed over; the status does not wait for it`); continue; }
    preview = { file: rel(c.path), width: facts.width, height: facts.height, seconds: Math.round(facts.seconds * 100) / 100, written: mountainTime(new Date(c.mtimeMs)), ...fileFacts(c.path) };
    break;
  }
}

// Fresh copies to attach (addendum 002, Part D). Hashes and lengths above are of the files in their places.
const attach = [];
for (const s of screenshots) {
  const copy = join(ATTACH_DIR, basename(s.file));
  rmSync(copy, { force: true }); copyFileSync(join(ROOT, s.file), copy);
  attach.push({ copy: rel(copy), of: s.file });
}
if (preview) {
  const copy = join(ATTACH_DIR, basename(preview.file));
  rmSync(copy, { force: true }); copyFileSync(join(ROOT, preview.file), copy);
  attach.push({ copy: rel(copy), of: preview.file });
}

// ---------------------------------------------------------------------------------------------
// The status lines.

// The phase.
const phaseLine = statusLine(progress, 'Phase');
const phases = phasesTable(progress);
const phaseName = (row) => { const i = row.summary.indexOf(':'); return i < 0 ? null : row.summary.slice(0, i).trim(); };
const phaseWork = (row) => { const i = row.summary.indexOf(':'); const t = (i < 0 ? row.summary : row.summary.slice(i + 1)).trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
const isDone = (row) => /^(done|complete)\b/i.test(row.status);
const remaining = phases.filter((r) => !isDone(r));
if (!phases.length) notes.push('the Phases table of kit/PROGRESS.md could not be read');
if (phaseLine === null) notes.push('kit/PROGRESS.md has no "Phase:" line under Status');

// The clock, from kit/CLOCK.json as the last tick left it. Nothing is ticked.
let clockLines; let clockFacts = null;
try {
  const clock = JSON.parse(readText(ROOT, 'kit/CLOCK.json'));
  const lastTick = clock.lastTickAt ? Date.parse(clock.lastTickAt) : null;
  // The report is taken at the moment of the last tick: time since then is not on the clock yet.
  const r = report(clock, config, lastTick ?? now);
  let state;
  if (!r.started) state = 'not started: it starts when the first unit has no stand-in left in it';
  else if (r.usedUp) state = 'used up';
  else if (r.waitingForBrandon) state = 'standing: the build waits for Brandon';
  else state = r.running ? 'running: the quality team is working' : 'standing: the quality team is not working';
  const half = r.leftBeforeBuildDoneHours !== null
    ? ` Half is held back for the finished film: ${h2(r.leftBeforeBuildDoneHours)} of ${h2(r.halfHours)} hours are left until the build team has finished${r.halfReached ? '; that half is used, so quality work rests until then' : ''}.`
    : ' The build team has finished: the half held back is in use for the finished film.';
  clockLines = `Quality hours: ${h2(r.usedHours)} used of ${r.limitHours}, ${h2(r.leftHours)} left. The clock is ${state}.${half} (kit/CLOCK.json, last tick ${lastTick === null ? 'none' : mountainTime(new Date(lastTick))})`;
  clockFacts = { usedHours: r.usedHours, limitHours: r.limitHours, leftHours: r.leftHours, started: r.started, running: r.running, halfHours: r.halfHours, leftBeforeBuildDoneHours: r.leftBeforeBuildDoneHours, lastTick: lastTick === null ? null : mountainTime(new Date(lastTick)) };
  const block = progressSection(progress, 'Clock');
  const stamp = block === null ? null : /Quality clock of .*?, ([A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2} [AP]M MT)/.exec(block);
  if (lastTick !== null && stamp && stamp[1] !== mountainTime(new Date(lastTick))) notes.push(`the "Clock" block of kit/PROGRESS.md is of ${stamp[1]}, and kit/CLOCK.json was last ticked ${mountainTime(new Date(lastTick))}: the status gives the hours of kit/CLOCK.json`);
  if (lastTick !== null && r.running) notes.push(`the quality clock is running and was last ticked ${Math.round((now - lastTick) / 60000)} minutes ago: tick it (npm run clock -- --status) before the status is sent, then run this again`);
} catch (e) {
  clockLines = `Quality hours: ${slot('kit/CLOCK.json could not be read; the hours used and left, from npm run clock')}`;
  notes.push(`kit/CLOCK.json could not be read (${clip(e.message, 80)})`);
}

// The project's score and the lowest unit, from the Units table of kit/PROGRESS.md.
const scores = scoresFromProgress(progress);
const aim = config.quality?.aim; const minimum = config.quality?.minimum;
let scoreLine;
if (scores.lowest) {
  const notJudged = scores.units.length - scores.judged.length;
  const unitName = config.units?.[scores.lowest.id]?.name;
  scoreLine = `Score: the project's score is ${scores.lowest.score} of 10, the lowest unit${notJudged ? ` judged so far (${notJudged} of ${scores.units.length} units not judged yet)` : ''}. Lowest unit: ${unitName ? `${unitName} (\`${scores.lowest.id}\`)` : scores.lowest.id}, ${scores.lowest.scoreText}. The aim is ${aim}, the minimum ${minimum}.`;
} else scoreLine = `Score: none yet. No unit has been judged, so there is no lowest unit. The aim is ${aim}, the minimum ${minimum}.`;

// Open items.
const openBullets = sectionBullets(progressSection(progress, 'Open items')).map((b) => clip(b.split('\n')[0], 220));
const decide = progressSection(progress, 'For Brandon to decide');
const decideBullets = sectionIsNone(decide) ? [] : sectionBullets(decide).map((b) => clip(b.split('\n')[0], 220));
let openText;
if (val('--open') !== undefined) openText = val('--open');
else if (!openBullets.length && !decideBullets.length) openText = 'None';
else openText = '\n' + [...openBullets.map((b) => `- ${b}`), ...decideBullets.map((b) => `- For Brandon to decide: ${b}`)].join('\n');

// The live address: the working address, the private working copy (addendum 001, Part A).
const live = statusLine(progress, 'Live address');
const liveLine = live === null || /^none\.?$/i.test(live)
  ? 'Live address: none yet.'
  : `Live address: ${live}${/private working copy/i.test(live) ? '' : ' (the private working copy)'}`;
const reviewPage = statusLine(progress, 'Review page');
const head = git(ROOT, ['rev-parse', '--short', 'HEAD']) ?? 'UNKNOWN';
const branch = git(ROOT, ['rev-parse', '--abbrev-ref', 'HEAD']) ?? 'UNKNOWN';
const links = `Links: ${config.repo?.url ?? 'the repo'}, branch ${branch}, commit ${head}${reviewPage && !/^none\.?$/i.test(reviewPage) ? `; review page: ${reviewPage}` : ''}`;

// ElevenLabs credits spent, from audio/LEDGER.csv (0 while the file is not there).
function csvRows(text) {
  const rows = []; let row = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((c) => c.trim() !== '')) rows.push(row); row = []; }
    else cell += ch;
  }
  row.push(cell); if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}
let spent = 0; let calls = 0; let ledgerKnown = true;
const ledgerFile = join(ROOT, 'audio', 'LEDGER.csv');
if (existsSync(ledgerFile)) {
  const rows = csvRows(readFileSync(ledgerFile, 'utf8'));
  const header = rows[0] ?? [];
  const col = header.findIndex((c) => /charged/i.test(c));
  if (col < 0) { ledgerKnown = false; notes.push('audio/LEDGER.csv has no column whose name holds "charged" (kit/12-SOUND.md, 5. Spending: credits charged), so the credits spent are UNKNOWN to this command'); }
  else {
    for (const r of rows.slice(1)) {
      const v = Number(String(r[col] ?? '').replace(/,/g, '').trim());
      if (String(r[col] ?? '').trim() === '' || !Number.isFinite(v)) { ledgerKnown = false; notes.push(`audio/LEDGER.csv has a row whose credits charged do not read as a number ("${clip(r[col] ?? '', 30)}"), so the credits spent are UNKNOWN to this command`); break; }
      spent += v; calls++;
    }
  }
}
const el = config.elevenlabs ?? {};
let creditsLine;
if (!ledgerKnown) creditsLine = `ElevenLabs credits: ${slot('UNKNOWN to this command: audio/LEDGER.csv could not be read as the ledger; the credits spent, from the ledger')}`;
else if (typeof el.cap !== 'number') creditsLine = spent === 0 ? 'ElevenLabs credits: 0 credits (no budget set)' : `ElevenLabs credits: ${n(spent)} credits spent in ${n(calls)} call(s), and elevenlabs.cap holds no number (no budget set)`;
else {
  const first = typeof el.capAfterSoundTest === 'number' && el.cap !== el.capAfterSoundTest;
  let capText = `the cap of ${n(el.cap)}`;
  if (first) {
    // Addendum 002, Part B, rule 2: the first cap is given as Brandon's own number, with the date
    // and time of his words. They are the newest dated words in elevenlabs.capWords that hold the number.
    const words = String(el.capWords ?? '');
    const digits = [String(el.cap), n(el.cap)];
    let when = null;
    for (const m of words.matchAll(/Brandon, ([A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2} [AP]M MT)[^"]{0,200}"([^"]*)"/g)) if (digits.some((d) => m[2].includes(d))) when = m[1];
    if (when === null) notes.push('elevenlabs.capWords holds no dated words of Brandon that name the number of elevenlabs.cap, so the date and time of his words are left as a slot');
    capText = `the first cap of ${n(el.cap)}, Brandon's own number (his words of ${when ?? slot('the date and time of his words on the first cap')})${typeof el.heldForNotes === 'number' ? `; ${n(el.heldForNotes)} of them are kept for his notes` : ''}. The full cap, ${n(el.capAfterSoundTest)}, comes only after he has heard the sound test and approved it`;
  }
  creditsLine = `ElevenLabs credits: ${n(spent)} spent of ${capText}${existsSync(ledgerFile) ? ` (${n(calls)} call(s) in audio/LEDGER.csv)` : ' (audio/LEDGER.csv is not there yet: no call has been made)'}`;
}

// The lines for the manager.
const decision = val('--decision');
const managerLines = [];
const addManager = (line) => { const l = line.startsWith(TO) ? line : `${TO} ${line}`; if (!managerLines.includes(l)) managerLines.push(l); };
if (decision !== undefined && !/^none\.?$/i.test(decision.trim())) addManager(`${name}: the question to Brandon in this status: ${decision.trim()}`);
// The pictures: a picture of keysPending that is missing or changed puts one line here.
const pictures = pictureCheck(ROOT, { config });
for (const l of pictures.managerLines ?? []) addManager(l.replace(/^FOR THE MANAGER:\s*/, ''));
if (!pictures.ok) notes.push('the picture check does not pass: run `node tools/gate.mjs --start` before anything else');
for (const l of all('--manager')) addManager(l);

const attachedNames = attach.map((a) => basename(a.copy));
const attachedLine = attachedNames.length
  ? `Attached: ${attachedNames.join('; ')}`
  : `Attached: ${slot('no screenshot of the world and no finished preview exist yet; name what is attached, each a fresh copy under out/work/attach/')}`;
if (screenshots.length === 1) notes.push('one screenshot was found; kit/shared/status.md asks for 2 to 4');

const lines = [
  `Decision needed: ${decision !== undefined ? decision.trim() : slot('one question for Brandon, or None')}`,
  '',
  `Status (${mountainTime(new Date(now))}): ${phaseLine === null ? slot('the phase') : `Phase ${phaseLine}`}`,
  `What landed: ${val('--landed') !== undefined ? val('--landed').trim() : slot('1 to 2 lines of MEASURED work since the last status')}`,
  attachedLine,
  '',
  'Phases remaining:',
  ...(remaining.length
    ? remaining.map((r) => `- Phase ${r.phase}${phaseName(r) ? ` (${phaseName(r)})` : ''}${/^in progress\b/i.test(r.status) ? ', in progress' : ''}: ${phaseWork(r)} | You receive: ${r.receives}`)
    : [phases.length ? '- None: every phase is done.' : `- ${slot('the Phases table of kit/PROGRESS.md could not be read')}`]),
  '',
  `Open items:${openText.startsWith('\n') ? '' : ' '}${openText}`,
  scoreLine,
  clockLines,
  liveLine,
  links,
  creditsLine,
  ...managerLines,
  ...(managerLines.length ? [] : [`${slot(`lines that start "${TO}", one a line, or take this line out`)}`]),
];
const text = lines.join('\n') + '\n';
const slotsLeft = (text.match(/\[LEAD WRITES: /g) ?? []).length;

const wrote = ['out/status/status.txt', 'out/status/status.json', ...screenshots.map((s) => s.file)];
writeFileSync(join(STATUS_DIR, 'status.txt'), text);
writeFileSync(join(STATUS_DIR, 'status.json'), JSON.stringify({
  status: 'out/status/status.txt',
  slotsLeft,
  phase: phaseLine,
  phasesRemaining: remaining.map((r) => ({ phase: r.phase, name: phaseName(r), status: r.status, receives: r.receives })),
  screenshots, preview, attach,
  liveAddress: live === null || /^none\.?$/i.test(live) ? null : live,
  score: scores.lowest ? { project: scores.lowest.score, lowestUnit: scores.lowest.id, lowestUnitScore: scores.lowest.scoreText, judged: scores.judged.length, units: scores.units.length } : { project: null, lowestUnit: null, judged: 0, units: scores.units.length },
  clock: clockFacts,
  credits: { spent: ledgerKnown ? spent : null, calls: ledgerKnown ? calls : null, cap: typeof el.cap === 'number' ? el.cap : null, ledger: existsSync(ledgerFile) ? 'audio/LEDGER.csv' : null },
  managerLines, notes, wrote,
  record: shortRecord(ROOT, { command: `status ${args.map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(' ')}`.trim(), note: 'A sha256 and a length here are of the file in its place, never of a copy under out/work/attach/.' }),
}, null, 2) + '\n');

if (!quiet) process.stdout.write(text + '\n');
for (const note of notes) console.log(`NOTE  ${note}`);
console.log(`The status: out/status/status.txt (${slotsLeft} slot(s) left for the lead), with out/status/status.json. ${screenshots.length} screenshot(s) in out/status/${preview ? `, the preview ${preview.file}` : ', no finished preview'}. ${attach.length} fresh cop${attach.length === 1 ? 'y' : 'ies'} to attach in out/work/attach/.`);
