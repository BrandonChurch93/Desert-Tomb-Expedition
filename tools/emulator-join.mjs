// Joins the part records (three of the rooms run, four of the draw run, three of the messages run) of a headset emulator run into its whole record:
//   node tools/emulator-join.mjs rooms   -> tools/reports/phase-2/emulator-rooms.txt
//   node tools/emulator-join.mjs draw    -> tools/reports/phase-2/emulator-draw.txt
//   node tools/emulator-join.mjs messages -> tools/reports/phase-2/emulator-messages.txt
//   node tools/emulator-join.mjs hands    -> tools/reports/phase-2/emulator-hands.txt (from HANDS_PART = 1, 2)
// Each part was run alone (ROOMS_PART = 1, 2, 3; DRAW_PART = 1, 2, 3, 4). The whole record names each part's sha256 and its count
// of checks, then holds the parts' lines as they stand. It runs nothing itself and passes only if every part passed.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeRecord } from './lib/emulator.mjs';

/** What a part's last line says of its checks: [passed, of, everyPassed]. */
export function resultOf(text) {
  const last = text.trimEnd().split('\n').pop() ?? '';
  const m = last.match(/result: (every check passed|A CHECK FAILED); (\d+) of (\d+) checks passed/);
  return m ? { passed: Number(m[2]), of: Number(m[3]), ok: m[1] === 'every check passed' } : null;
}

/** How many parts each run is cut into. */
export const PARTS = { rooms: 3, draw: 4, messages: 3, hands: 2 };

/** The whole record's lines from the parts' texts (each line without its "emulator | " prefix). */
export function joined(run, parts) {
  const lines = [`the whole ${run} run, in the headset emulator, as its ${parts.length} parts joined; each part was run alone on the machine. The emulator is not a headset: no line of this record is a number from a headset`];
  let passed = 0;
  let of = 0;
  let ok = true;
  parts.forEach((p, i) => {
    const r = p.text === null ? null : resultOf(p.text);
    if (!r) { ok = false; lines.push(`part ${i + 1} of ${parts.length} | MISSING: ${p.name} ${p.text === null ? 'is not there' : 'has no result line'}`); return; }
    passed += r.passed; of += r.of; ok = ok && r.ok && r.passed === r.of;
    lines.push(`part ${i + 1} of ${parts.length} | ${p.name} | sha256 ${createHash('sha256').update(p.text).digest('hex')} | ${r.passed} of ${r.of} checks passed${r.ok ? '' : ' | NOT EVERY CHECK PASSED OR THE PART WAS STOPPED'}`);
  });
  for (const p of parts) if (p.text !== null) for (const l of p.text.trimEnd().split('\n')) lines.push(l.replace(/^emulator \| /, ''));
  lines.push(`result of the whole: ${ok ? 'every check passed' : 'A CHECK FAILED OR A PART IS MISSING'}; ${passed} of ${of} checks passed in the ${parts.length} parts; the lines marked MISSING or NOT AS THE KIT HAS IT are not passed`);
  return { lines, ok, passed, of };
}

if (process.argv[1] && process.argv[1].endsWith('emulator-join.mjs')) {
  const run = process.argv[2];
  if (!(run in PARTS)) { console.error('usage: node tools/emulator-join.mjs rooms|draw|messages|hands'); process.exit(2); }
  const dir = join(process.cwd(), 'tools', 'reports', 'phase-2');
  const parts = Array.from({ length: PARTS[run] }, (_, i) => i + 1).map((n) => {
    const name = `emulator-${run}-part-${n}.txt`;
    const path = join(dir, name);
    return { name, text: existsSync(path) ? readFileSync(path, 'utf8') : null };
  });
  const j = joined(run, parts);
  const rec = writeRecord(`emulator-${run}.txt`, j.lines);
  console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256}); ${j.passed} of ${j.of} checks; ${j.ok ? 'every check passed' : 'NOT WHOLE'}`);
  process.exit(j.ok ? 0 : 1);
}
