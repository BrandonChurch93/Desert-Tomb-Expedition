// Gate of Phase 4: The remaining units (kit/08-BUILD-ORDER.md:155-177).
// Read-only gate: mutates nothing, launches no browser, reads all thresholds from config/showcase.json.
// Emits PASS / FAIL / NOTE / UNKNOWN lines, each with file:line and kit reference.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { exists, readText } from '../lib/checks.mjs';
import { validateBuiltParts } from './phase-3.mjs';

function findLineNumber(text, pattern) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    if (pattern.test(lines[i])) return i + 1;
  }
  return 1;
}

function collectFilesRecursive(dir, maxDepth = 4, depth = 0, out = []) {
  if (!existsSync(dir) || depth > maxDepth) return out;
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const ent of entries) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === 'work') continue;
      collectFilesRecursive(full, maxDepth, depth + 1, out);
    } else if (ent.isFile()) {
      out.push(full);
    }
  }
  return out;
}

/** Checks that every unit in config.units has a non-empty sheet at kit/sheets/<unit>.md. */
export function checkUnitSheets(root, config) {
  const unitNames = Object.keys(config?.units ?? {});
  const missing = [];
  const empty = [];
  for (const unit of unitNames) {
    const rel = `kit/sheets/${unit}.md`;
    const full = join(root, rel);
    if (!existsSync(full)) missing.push(rel);
    else if (statSync(full).size === 0) empty.push(rel);
  }
  return { ok: missing.length === 0 && empty.length === 0 && unitNames.length > 0, total: unitNames.length, missing, empty };
}

/** Checks parts/PARTS.json for zero stand-in parts across all config.units. */
export function checkPartsZeroStandins(partsDoc, config) {
  const unitNames = Object.keys(config?.units ?? {});
  const unitsObj = partsDoc?.units ?? {};
  const missingUnits = [];
  const standIns = [];
  let totalParts = 0;
  for (const unit of unitNames) {
    const entry = unitsObj[unit];
    if (!entry || !Array.isArray(entry.parts)) {
      missingUnits.push(unit);
      continue;
    }
    for (const part of entry.parts) {
      totalParts += 1;
      if (part?.state !== 'built') standIns.push(part?.id ?? `${unit}.<unnamed>`);
    }
  }
  return { ok: missingUnits.length === 0 && standIns.length === 0 && totalParts > 0, totalParts, missingUnits, standIns };
}

/** Reads kit/CLOCK.json and compares usedHours against half of total allocated quality hours. */
export function evaluateQualityClock(clockDoc, config) {
  const baseHours = typeof clockDoc?.quality?.hours === 'number' ? clockDoc.quality.hours : config?.quality?.hours;
  const addedHours = Array.isArray(clockDoc?.quality?.added)
    ? clockDoc.quality.added.reduce((sum, a) => sum + (typeof a?.hours === 'number' ? a.hours : 0), 0)
    : 0;
  const totalHours = typeof baseHours === 'number' ? baseHours + addedHours : null;
  const usedHours = typeof clockDoc?.quality?.usedHours === 'number' ? clockDoc.quality.usedHours : null;
  if (totalHours === null || usedHours === null) {
    return { ok: false, known: false, totalHours, usedHours, halfHours: null };
  }
  const halfHours = totalHours / 2;
  return { ok: usedHours <= halfHours, known: true, totalHours, usedHours, halfHours };
}

/** Checks whether kit/PROGRESS.md records the Phase 4 step-2 escape test with numbers. */
export function findEscapeTestRecord(progressText) {
  const lines = progressText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/\bescape\b/i.test(line) && /\b(?:sand|dust|breaking|collapse|fps|ms|frames?)\b/i.test(line) && /\d/.test(line)) {
      return { found: true, line: i + 1, text: line.trim() };
    }
  }
  return { found: false, line: 1, text: '' };
}

export default async function phase4({ root, config, L }) {
  const emitUnknown = (msg) => (typeof L.unknown === 'function' ? L.unknown(msg) : L.add('UNKNOWN', msg));

  // 1. Unit sheets for every unit (kit/08-BUILD-ORDER.md:165,176)
  const sheets = checkUnitSheets(root, config);
  if (sheets.ok) {
    L.pass(`kit/sheets/:1 sheets present and non-empty for all ${sheets.total}/${sheets.total} unit(s) [kit/08-BUILD-ORDER.md:165,176]`);
  } else {
    L.fail(
      `kit/sheets/:1 missing=${sheets.missing.length} (${sheets.missing.join(', ') || 'none'}), empty=${sheets.empty.length} (${sheets.empty.join(', ') || 'none'}) [kit/08-BUILD-ORDER.md:165,176]`,
    );
  }

  // 2. Zero stand-ins + rule-56 parts check (kit/08-BUILD-ORDER.md:176)
  if (!exists(root, 'parts/PARTS.json')) {
    L.fail('parts/PARTS.json:1 missing [kit/08-BUILD-ORDER.md:176]');
  } else {
    try {
      const partsDoc = JSON.parse(readText(root, 'parts/PARTS.json'));
      const standinRes = checkPartsZeroStandins(partsDoc, config);
      if (standinRes.ok) {
        L.pass(`parts/PARTS.json:1 0/${standinRes.totalParts} stand-in parts remain across all units [kit/08-BUILD-ORDER.md:176]`);
      } else {
        const parts = [];
        if (standinRes.missingUnits.length) parts.push(`missing units: ${standinRes.missingUnits.join(', ')}`);
        if (standinRes.standIns.length) parts.push(`${standinRes.standIns.length}/${standinRes.totalParts} stand-in part(s) remain`);
        L.fail(`parts/PARTS.json:1 ${parts.join('; ')} [kit/08-BUILD-ORDER.md:176]`);
      }
      const r56 = validateBuiltParts(root, partsDoc, { config });
      if (r56.ok) {
        L.pass(`parts/PARTS.json:1 rule-56 built-parts validation green (${r56.checked} built row(s)) [kit/08-BUILD-ORDER.md:176]`);
      } else {
        L.fail(`parts/PARTS.json:1 rule-56 built-parts validation failed (${r56.errors.length} error(s): ${r56.errors[0]}) [kit/08-BUILD-ORDER.md:176]`);
      }
    } catch (e) {
      L.fail(`parts/PARTS.json:1 cannot parse (${e?.message ?? e}) [kit/08-BUILD-ORDER.md:176]`);
    }
  }

  // 3. Comparison image for every picture in keys and keysPending (kit/08-BUILD-ORDER.md:176)
  const keyIds = [...Object.keys(config?.keys ?? {}), ...Object.keys(config?.keysPending ?? {})];
  const imageFiles = [
    ...collectFilesRecursive(join(root, 'out'), 4),
    ...collectFilesRecursive(join(root, 'deliver'), 3),
  ]
    .map((p) => relative(root, p).replace(/\\/g, '/'))
    .filter((f) => /\.(?:png|jpe?g|webp)$/i.test(f));

  const missingKeys = keyIds.filter((id) => {
    const keyFile = (config?.keys?.[id]?.file ?? config?.keysPending?.[id]?.file ?? '').split('/').pop()?.replace(/\.[^.]+$/, '') ?? '';
    const tokens = [id.toLowerCase(), keyFile.toLowerCase()].filter(Boolean);
    return !imageFiles.some((f) => tokens.some((t) => f.toLowerCase().includes(t)));
  });
  if (missingKeys.length === 0 && keyIds.length > 0) {
    L.pass(`out/:1 comparison image(s) present for all ${keyIds.length}/${keyIds.length} keys/keysPending picture(s) [kit/08-BUILD-ORDER.md:176]`);
  } else {
    L.fail(`out/:1 comparison image(s) missing in out/ or deliver/ for ${missingKeys.length}/${keyIds.length} key(s): ${missingKeys.slice(0, 8).join(', ')}${missingKeys.length > 8 ? ' ...' : ''} [kit/08-BUILD-ORDER.md:176]`);
  }

  // 4. Walker's still for every low view in views (kit/08-BUILD-ORDER.md:169-170,176)
  const walkerViews = Object.keys(config?.views ?? {}).filter((k) => k.endsWith('.walker'));
  if (walkerViews.length === 0) {
    L.pass(`config/showcase.json:1 0 low/walker views defined in config.views (project has no low view) [kit/08-BUILD-ORDER.md:170,176]`);
  } else {
    const missingWalkers = walkerViews.filter((v) => !imageFiles.some((f) => f.toLowerCase().includes(v.toLowerCase())));
    if (missingWalkers.length === 0) {
      L.pass(`out/:1 walker stills present for all ${walkerViews.length} low view(s) [kit/08-BUILD-ORDER.md:176]`);
    } else {
      L.fail(`out/:1 missing walker still(s) for ${missingWalkers.join(', ')} [kit/08-BUILD-ORDER.md:176]`);
    }
  }

  // 5. Escape test of step 2 recorded with its numbers (kit/08-BUILD-ORDER.md:158,176)
  if (!exists(root, 'kit/PROGRESS.md')) {
    L.fail('kit/PROGRESS.md:1 missing; cannot verify step-2 escape test record [kit/08-BUILD-ORDER.md:176]');
  } else {
    const prog = readText(root, 'kit/PROGRESS.md');
    const esc = findEscapeTestRecord(prog);
    if (esc.found) {
      L.pass(`kit/PROGRESS.md:${esc.line} escape test record with numbers logged [kit/08-BUILD-ORDER.md:176]`);
    } else {
      L.fail('kit/PROGRESS.md:1 step-2 escape test with numbers not found [kit/08-BUILD-ORDER.md:176]');
    }
  }

  // 6. Quality clock check before freeze (kit/08-BUILD-ORDER.md:172)
  if (!exists(root, 'kit/CLOCK.json')) {
    emitUnknown('kit/CLOCK.json:1 missing; pre-freeze quality-hours share unmeasured [kit/08-BUILD-ORDER.md:172]');
  } else {
    try {
      const clockDoc = JSON.parse(readFileSync(join(root, 'kit', 'CLOCK.json'), 'utf8'));
      const clk = evaluateQualityClock(clockDoc, config);
      if (!clk.known) {
        emitUnknown('kit/CLOCK.json:1 quality.usedHours or total hours missing [kit/08-BUILD-ORDER.md:172]');
      } else if (clk.ok) {
        L.pass(`kit/CLOCK.json:1 usedHours ${clk.usedHours.toFixed(2)}h <= half of ${clk.totalHours}h (${clk.halfHours.toFixed(1)}h) [kit/08-BUILD-ORDER.md:172]`);
      } else {
        L.note(`kit/CLOCK.json:1 usedHours ${clk.usedHours.toFixed(2)}h > half of ${clk.totalHours}h (${clk.halfHours.toFixed(1)}h) before freeze [kit/08-BUILD-ORDER.md:172]`);
      }
    } catch (e) {
      L.fail(`kit/CLOCK.json:1 cannot parse (${e?.message ?? e}) [kit/08-BUILD-ORDER.md:172]`);
    }
  }

  // 7. npm run walk & set-back lists (kit/08-BUILD-ORDER.md:176)
  if (!exists(root, 'package.json')) {
    L.fail('package.json:1 missing; cannot verify walk script [kit/08-BUILD-ORDER.md:176]');
  } else {
    const pkgText = readText(root, 'package.json');
    const pkg = JSON.parse(pkgText);
    if (pkg?.scripts?.walk) {
      const ln = findLineNumber(pkgText, /"walk"\s*:/);
      L.pass(`package.json:${ln} script "walk" exists ("${pkg.scripts.walk}") [kit/08-BUILD-ORDER.md:176]`);
    } else {
      L.fail('package.json:1 script "walk" is missing [kit/08-BUILD-ORDER.md:176]');
    }
  }
  emitUnknown('tools/gates/phase-4.mjs:1 read-only gate does not execute npm run walk or set-back lists live; run npm run walk separately for runtime verification [kit/08-BUILD-ORDER.md:176]');
  L.note('kit/08-BUILD-ORDER.md:177 Phase 4 has no review stop ("Review stop: no.")');
}
