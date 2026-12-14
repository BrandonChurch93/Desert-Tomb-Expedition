#!/usr/bin/env node
// npm run gate -- --phase <N>   (kit/05-ARCHITECTURE.md, The helper commands; kit/08-BUILD-ORDER.md)
//
// Runs a phase's checks and prints one line a check. The same lines go to
// out/work/gates/phase-<N>.txt and phase-<N>.json, with a short record (commit, time in Mountain
// Time, machine). The exit code is 0 only when no line fails.
//
//   node tools/gate.mjs --start             only the start check and the picture check: first in every task
//   node tools/gate.mjs --start --restore   a picture that no longer matches is put back from the commit of
//                                           the repo's own history that holds it as on record, and the whole
//                                           check runs again (kit/addenda/002, Part D, rule 5)
//   node tools/gate.mjs --phase 0           the checks of Phase 0, one for each thing its "Done when" names
//   node tools/gate.mjs --phase 1           the checks of Phase 1 (adventure on paper and rough cut)
//   node tools/gate.mjs --phase 2           the checks of Phase 2 (engine and blockout)
//   node tools/gate.mjs --phase 3           the checks of Phase 3 (the look sample and Review stop 1)
//
// The lines:  PASS  met, decided by this machine       FAIL  not met
//             LOOK  no machine can decide: what the lead must confirm, and where. Listed; it does not fail the gate
//             WARN  a warning that is not a stop       NOTE  what was found, for the record
// A phase is one file, tools/gates/phase-<N>.mjs, whose default export is a function
// (ctx) => void that adds its lines to ctx.L. A new phase is added by adding its file.
// The gate never guesses a PASS, edits no file of the kit, and opens no picture: files are hashed.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, Lines, formatLine, shortRecord, startCheck, pictureCheck, readConfig } from './lib/checks.mjs';

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const restore = has('--restore');
const quiet = has('--quiet');

function usage(code) {
  console.log('Usage: node tools/gate.mjs --start [--restore] | --phase <N> [--restore]');
  process.exit(code);
}
if (has('--help') || has('-h')) usage(0);
const phaseArg = val('--phase');
if (!has('--start') && phaseArg === undefined) usage(2);

const L = new Lines();
const extra = []; // lines that are not checks: the stop line, the lines for the manager
let name; let title;
let blocked = false;

/** The start check and the picture check. Returns false when the start check failed: nothing more is run. */
function startChecks() {
  const start = startCheck(ROOT);
  L.take(start);
  const pictures = pictureCheck(ROOT, { restore });
  L.take(pictures);
  if (pictures.blocked) { blocked = true; extra.push(...pictures.extraLines); }
  return { start, pictures };
}

if (has('--start')) {
  name = 'start'; title = 'the start check and the picture check';
  startChecks();
} else {
  if (!/^\d+$/.test(String(phaseArg))) { console.error(`--phase takes a whole number; it was given "${phaseArg}"`); process.exit(2); }
  const n = Number(phaseArg);
  name = `phase-${n}`; title = `the gate of Phase ${n}`;
  const file = join(ROOT, 'tools', 'gates', `phase-${n}.mjs`);
  if (!existsSync(file)) {
    L.fail(`Phase ${n} has no gate file yet: tools/gates/phase-${n}.mjs is not there, so none of its checks was run`);
  } else {
    const run = startChecks();
    let config = null; try { config = readConfig(ROOT); } catch { /* the start check has said so */ }
    if (config === null) L.fail(`Phase ${n}: config/showcase.json cannot be read, so the checks of the phase were not run`);
    else {
      try {
        const mod = await import(pathToFileURL(file).href);
        if (typeof mod.default !== 'function') L.fail(`tools/gates/phase-${n}.mjs has no default export that is a function, so its checks were not run`);
        else await mod.default({ root: ROOT, config, L, restore, phase: n, start: run.start, pictures: run.pictures });
      } catch (e) {
        L.fail(`tools/gates/phase-${n}.mjs stopped with an error, so the gate is not met: ${e && e.message ? e.message : e}`);
      }
    }
  }
}

const record = shortRecord(ROOT, { command: `gate ${args.join(' ')}`.trim() });
const counts = Object.fromEntries(['PASS', 'FAIL', 'LOOK', 'WARN', 'NOTE', 'UNKNOWN'].map((k) => [k, L.count(k)]));
const ok = L.ok;
const verdict = ok
  ? (counts.LOOK ? `no line fails; ${counts.LOOK} line(s) for the lead to confirm (LOOK)` : 'no line fails')
  : `${counts.FAIL} line(s) fail`;
const head = `npm run gate, ${title}: ${record.when}, commit ${record.commit}${record.workingTreeClean ? '' : ' with changes not committed'}, machine ${record.machine.host} (${record.machine.processors} processors): ${verdict}`;
const unknownPart = counts.UNKNOWN ? `, ${counts.UNKNOWN} UNKNOWN` : '';
const tail = [`${counts.PASS} PASS, ${counts.FAIL} FAIL, ${counts.LOOK} LOOK, ${counts.WARN} WARN, ${counts.NOTE} NOTE${unknownPart}.`, ...extra, ...L.managerLines];
const text = [head, ...L.lines.map(formatLine), ...tail].join('\n') + '\n';

const out = join(ROOT, 'out', 'work', 'gates');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, `${name}.txt`), text);
writeFileSync(join(out, `${name}.json`), JSON.stringify({ gate: name, ok, blocked, counts, lines: L.lines, stopLines: extra, managerLines: L.managerLines, record }, null, 2) + '\n');
if (!quiet) process.stdout.write(text + `The lines: out/work/gates/${name}.txt and ${name}.json.\n`);
process.exit(ok ? 0 : 1);
