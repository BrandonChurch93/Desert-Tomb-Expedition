// Gate of Phase 5: Sound (kit/08-BUILD-ORDER.md:179-202).
// Read-only gate: mutates nothing, makes zero API calls, reads all thresholds from config/showcase.json.
// Emits PASS / FAIL / NOTE / UNKNOWN lines, each with file:line and kit reference.

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { exists, readText } from '../lib/checks.mjs';

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

/** Validates audio/LEDGER.csv row arithmetic and total against config.elevenlabs.cap. */
export function evaluateLedgerCsv(csvText, config) {
  const cap = config?.elevenlabs?.cap;
  const heldForNotes = config?.elevenlabs?.heldForNotes;
  const rawLines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (rawLines.length === 0) {
    return { ok: false, rows: 0, chargedRows: 0, totalCharged: 0, cap, heldForNotes, errors: ['empty CSV'] };
  }
  const header = parseCsvLine(rawLines[0]).map((h) => h.trim());
  const chargedIdx = header.indexOf('charged_credits');
  const runningIdx = header.indexOf('running_total');
  if (chargedIdx < 0 || runningIdx < 0) {
    return { ok: false, rows: 0, chargedRows: 0, totalCharged: 0, cap, heldForNotes, errors: ['missing charged_credits or running_total column'] };
  }

  let running = 0;
  let chargedRows = 0;
  const errors = [];
  for (let i = 1; i < rawLines.length; i += 1) {
    const cols = parseCsvLine(rawLines[i]);
    const charged = Number(cols[chargedIdx]);
    const recordedTotal = Number(cols[runningIdx]);
    if (!Number.isFinite(charged) || !Number.isFinite(recordedTotal)) {
      errors.push(`line ${i + 1}: non-numeric charged_credits or running_total`);
      continue;
    }
    running += charged;
    if (charged > 0) chargedRows += 1;
    if (Math.abs(running - recordedTotal) > 1e-6) {
      errors.push(`line ${i + 1}: running_total=${recordedTotal} != cumulative sum=${running}`);
    }
  }
  if (typeof cap === 'number' && running > cap) {
    errors.push(`total charged (${running}) exceeds elevenlabs.cap (${cap})`);
  }
  return {
    ok: errors.length === 0,
    rows: rawLines.length - 1,
    chargedRows,
    totalCharged: running,
    cap,
    heldForNotes,
    errors,
  };
}

/** Extracts the Open items section lines from kit/PROGRESS.md. */
export function extractOpenItemsSection(progressText) {
  const lines = progressText.split(/\r?\n/);
  let start = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (/^##\s+Open items\b/i.test(lines[i])) {
      start = i;
      break;
    }
  }
  if (start < 0) return { found: false, startLine: 1, items: [] };
  const items = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    if (/^##\s+/.test(lines[i])) break;
    if (lines[i].trim().length > 0) items.push({ line: i + 1, text: lines[i].trim() });
  }
  return { found: true, startLine: start + 1, items };
}

/** Checks CREDITS.md for sound / ElevenLabs credit lines. */
export function hasSoundCreditsLine(creditsText) {
  const lines = creditsText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    if (/\b(?:elevenlabs|sound|audio|sfx)\b/i.test(lines[i])) {
      return { found: true, line: i + 1, text: lines[i].trim() };
    }
  }
  return { found: false, line: 1, text: '' };
}

export default async function phase5({ root, config, L }) {
  const emitUnknown = (msg) => (typeof L.unknown === 'function' ? L.unknown(msg) : L.add('UNKNOWN', msg));

  const el = config?.elevenlabs ?? {};
  const hasCap = typeof el.cap === 'number' && typeof el.heldForNotes === 'number';
  const rawApproved = String(el?.soundTest?.approvedWords ?? '').trim();
  const soundTestApproved = rawApproved.length > 0 && !/^not approved yet\b/i.test(rawApproved);

  // 1. Cap & approval state from config/showcase.json (kit/08-BUILD-ORDER.md:185,188,192,194)
  if (hasCap) {
    L.pass(
      `config/showcase.json:1 elevenlabs.cap=${el.cap}, heldForNotes=${el.heldForNotes} (rows 1-5 spend limit ${el.cap - el.heldForNotes}), soundTest.approvedWords=${soundTestApproved ? 'set' : 'unset'} [kit/08-BUILD-ORDER.md:185,188]`,
    );
  } else {
    L.note('config/showcase.json:1 elevenlabs.cap or heldForNotes is not a number (0 credits; silent-world mode) [kit/08-BUILD-ORDER.md:192]');
  }

  // 2. audio/LEDGER.csv arithmetic & cap (kit/08-BUILD-ORDER.md:201)
  let ledgerRes = null;
  if (!exists(root, 'audio/LEDGER.csv')) {
    if (hasCap) L.fail('audio/LEDGER.csv:1 missing [kit/08-BUILD-ORDER.md:201]');
    else L.note('audio/LEDGER.csv:1 absent under 0-credit mode [kit/08-BUILD-ORDER.md:192,201]');
  } else {
    ledgerRes = evaluateLedgerCsv(readText(root, 'audio/LEDGER.csv'), config);
    if (ledgerRes.ok) {
      L.pass(
        `audio/LEDGER.csv:1 ${ledgerRes.rows} row(s) (${ledgerRes.chargedRows} charged) add up to ${ledgerRes.totalCharged} credits <= elevenlabs.cap (${ledgerRes.cap}) [kit/08-BUILD-ORDER.md:201]`,
      );
    } else {
      L.fail(`audio/LEDGER.csv:1 ledger check failed (${ledgerRes.errors.join('; ')}) [kit/08-BUILD-ORDER.md:201]`);
    }
  }

  // 3. Machine checks (kit/12-SOUND.md, 6. Checks that need no ears) in audio/records/ (kit/08-BUILD-ORDER.md:201)
  const recordsDir = join(root, 'audio', 'records');
  if (!existsSync(recordsDir)) {
    L.fail('audio/records/:1 directory missing; machine check records not found [kit/08-BUILD-ORDER.md:201]');
  } else {
    const recFiles = readdirSync(recordsDir).filter((f) => !f.startsWith('.'));
    if (ledgerRes && recFiles.length >= ledgerRes.chargedRows && recFiles.length > 0) {
      L.pass(`audio/records/:1 ${recFiles.length} machine-check record file(s) cover ${ledgerRes.chargedRows} charged ledger row(s) [kit/08-BUILD-ORDER.md:201]`);
    } else if (recFiles.length > 0) {
      L.note(`audio/records/:1 ${recFiles.length} record file(s) found vs ${ledgerRes?.chargedRows ?? 0} charged ledger row(s) [kit/08-BUILD-ORDER.md:201]`);
    } else {
      L.fail('audio/records/:1 no machine-check record files found [kit/08-BUILD-ORDER.md:201]');
    }
  }

  // 4. CREDITS.md carries sound lines (kit/08-BUILD-ORDER.md:201)
  if (!exists(root, 'CREDITS.md')) {
    L.fail('CREDITS.md:1 missing [kit/08-BUILD-ORDER.md:201]');
  } else {
    const cred = hasSoundCreditsLine(readText(root, 'CREDITS.md'));
    if (cred.found) {
      L.pass(`CREDITS.md:${cred.line} sound credit line present [kit/08-BUILD-ORDER.md:201]`);
    } else {
      L.fail('CREDITS.md:1 carries no sound / ElevenLabs credit lines [kit/08-BUILD-ORDER.md:201]');
    }
  }

  // 5. Rows 1-5 & row 6 samplers, or waiting/owed line under Open items in kit/PROGRESS.md (kit/08-BUILD-ORDER.md:194,201)
  if (!exists(root, 'kit/PROGRESS.md')) {
    L.fail('kit/PROGRESS.md:1 missing; cannot verify Open items or Review stop 2 status [kit/08-BUILD-ORDER.md:201]');
  } else {
    const prog = readText(root, 'kit/PROGRESS.md');
    const stop2Match = prog.match(/^- Review stop 2[^:\n]*:\s*(.+)$/m);
    const stop2Line = stop2Match ? prog.slice(0, stop2Match.index).split(/\r?\n/).length : 1;
    const stop2Val = stop2Match ? stop2Match[1].trim() : 'missing';
    L.note(`kit/PROGRESS.md:${stop2Line} Review stop 2 status: "${stop2Val}" [kit/08-BUILD-ORDER.md:187,201]`);

    const openSec = extractOpenItemsSection(prog);
    if (!soundTestApproved) {
      const waitingItem = openSec.items.find((it) => /\b(?:sound|review stop 2|rows?\s*2|samplers?)\b/i.test(it.text));
      const namesOwedRows = openSec.items.some((it) => /\brows?\s*2\b/i.test(it.text) && /\bsamplers?\b|\brow\s*6\b/i.test(it.text));
      if (waitingItem && namesOwedRows) {
        L.pass(`kit/PROGRESS.md:${waitingItem.line} Open items names owed rows (rows 2-5 + row 6 samplers) and what they wait for [kit/08-BUILD-ORDER.md:201]`);
      } else if (waitingItem) {
        L.fail(
          `kit/PROGRESS.md:${waitingItem.line} Open items logs sound pause/stop 2, but does not explicitly name owed rows (rows 2-5) and row 6 samplers as required by kit/08-BUILD-ORDER.md:201`,
        );
      } else {
        L.fail(`kit/PROGRESS.md:${openSec.startLine} Open items missing waiting/owed line for rows 2-5 and row 6 samplers [kit/08-BUILD-ORDER.md:201]`);
      }
    } else {
      const expectedFiles = el?.list?.files ?? 0;
      const kept = ledgerRes?.chargedRows ?? 0;
      if (expectedFiles > 0 && kept >= expectedFiles) {
        L.pass(`audio/LEDGER.csv:1 ${kept}/${expectedFiles} sound list files kept [kit/08-BUILD-ORDER.md:201]`);
      } else {
        L.fail(`audio/LEDGER.csv:1 only ${kept}/${expectedFiles} sound list files kept after sound test approval [kit/08-BUILD-ORDER.md:201]`);
      }
    }
  }

  // 6. Listening checks stay UNKNOWN until Brandon listens (kit/08-BUILD-ORDER.md:198)
  emitUnknown('kit/08-BUILD-ORDER.md:198 nobody in the build can hear; checks that need ears stay UNKNOWN until Brandon has listened');
  L.note('kit/08-BUILD-ORDER.md:202 Phase 5 has no review stop ("Review stop: no.")');
}
