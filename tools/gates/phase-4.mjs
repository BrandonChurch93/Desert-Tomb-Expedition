// Gate of Phase 4: The remaining units (kit/08-BUILD-ORDER.md:155-177).
// Read-only gate: mutates nothing, launches no browser, reads all thresholds from config/showcase.json.
// Emits PASS / FAIL / NOTE / UNKNOWN lines, each with file:line and kit reference.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { exists, readText } from '../lib/checks.mjs';
import { validateBuiltParts } from './phase-3.mjs';

export const COMPARISON_DIR = 'out/comparisons';
export const COMPARISON_MANIFEST_PATH = 'out/comparisons/manifest.json';

const HEX64_RE = /^[0-9a-f]{64}$/;
const COMMIT_SHA_RE = /^[0-9a-f]{7,40}$/i;
const IMAGE_EXT_RE = /\.(?:png|jpe?g|webp)$/i;
const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function readPngDimensions(buf) {
  if (buf.length < 24) return null;
  if (!buf.subarray(0, 8).equals(PNG_SIG)) return null;
  if (buf.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function readJpegDimensions(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 3 < buf.length) {
    if (buf[offset] !== 0xff) return null;
    while (offset < buf.length && buf[offset] === 0xff) offset += 1;
    if (offset >= buf.length) return null;
    const marker = buf[offset];
    offset += 1;
    if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue; // standalone markers
    if (offset + 1 >= buf.length) return null;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) return null;
    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (segLen < 7) return null;
      return {
        height: buf.readUInt16BE(offset + 3),
        width: buf.readUInt16BE(offset + 5),
      };
    }
    offset += segLen;
  }
  return null;
}

/**
 * Ruling 538xm: validate comparison images against `out/comparisons/manifest.json`
 * (aligned with Treasury Job 494zf schema).
 * Requires an exact 1-to-1 key map for config.keys + config.keysPending, paths strictly
 * inside `out/comparisons/`, non-empty files matching recorded sha256, byte size, and
 * actual PNG/JPEG header dimensions, matching referenceSha256 from config, valid
 * captureCommit, and zero duplicate paths or sha256s.
 */
export function validateComparisonManifest(root, config) {
  const expectedMap = new Map();
  for (const [id, entry] of Object.entries(config?.keys ?? {})) expectedMap.set(id, entry);
  for (const [id, entry] of Object.entries(config?.keysPending ?? {})) expectedMap.set(id, entry);
  const expectedCount = expectedMap.size;
  if (expectedCount === 0) {
    return { ok: false, checked: 0, expected: 0, errors: ['config defines 0 keys/keysPending'] };
  }

  const manifestFull = join(root, COMPARISON_MANIFEST_PATH);
  if (!existsSync(manifestFull)) {
    return {
      ok: false,
      checked: 0,
      expected: expectedCount,
      errors: [`${COMPARISON_MANIFEST_PATH} missing`],
    };
  }

  let doc;
  try {
    doc = JSON.parse(readFileSync(manifestFull, 'utf8'));
  } catch (e) {
    return {
      ok: false,
      checked: 0,
      expected: expectedCount,
      errors: [`${COMPARISON_MANIFEST_PATH} invalid JSON (${e?.message ?? e})`],
    };
  }

  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.items)) {
    return {
      ok: false,
      checked: 0,
      expected: expectedCount,
      errors: [`${COMPARISON_MANIFEST_PATH} must contain an items[] array`],
    };
  }

  const errors = [];
  const seenKeys = new Set();
  const seenPaths = new Map();
  const seenHashes = new Map();
  const topCommitSha = typeof doc.captureCommit === 'string' ? doc.captureCommit.trim() : '';

  if (doc.count !== undefined && doc.count !== expectedCount) {
    errors.push(`manifest count=${doc.count} does not match expected ${expectedCount}`);
  }
  if (doc.folder !== undefined && doc.folder !== COMPARISON_DIR) {
    errors.push(`manifest folder="${doc.folder}" must equal "${COMPARISON_DIR}"`);
  }

  for (let i = 0; i < doc.items.length; i += 1) {
    const row = doc.items[i];
    if (!row || typeof row !== 'object') {
      errors.push(`items[${i}] is not an object`);
      continue;
    }
    const keyId = typeof row.id === 'string' ? row.id.trim() : '';
    if (!keyId) {
      errors.push(`items[${i}] missing id`);
      continue;
    }
    if (!expectedMap.has(keyId)) {
      errors.push(`${keyId}: unknown id not in config.keys/keysPending`);
      continue;
    }
    if (seenKeys.has(keyId)) {
      errors.push(`${keyId}: duplicate manifest entry`);
      continue;
    }
    seenKeys.add(keyId);

    const rawPath = typeof row.imagePath === 'string' ? row.imagePath.trim() : '';
    const segments = rawPath.split('/');
    if (
      !rawPath.startsWith(`${COMPARISON_DIR}/`) ||
      rawPath.includes('\\') ||
      rawPath.startsWith('/') ||
      segments.some((s) => s === '' || s === '.' || s === '..') ||
      !IMAGE_EXT_RE.test(rawPath)
    ) {
      errors.push(`${keyId}: imagePath must stay inside ${COMPARISON_DIR}/ and be an image (${rawPath || 'empty'})`);
      continue;
    }
    if (typeof row.outFile === 'string' && row.outFile.trim() && rawPath !== `${COMPARISON_DIR}/${row.outFile.trim()}`) {
      errors.push(`${keyId}: outFile "${row.outFile}" does not match imagePath "${rawPath}"`);
    }
    if (seenPaths.has(rawPath)) {
      errors.push(`${keyId}: duplicate imagePath also used by ${seenPaths.get(rawPath)} (${rawPath})`);
    } else {
      seenPaths.set(rawPath, keyId);
    }

    const commitSha = typeof row.captureCommit === 'string' && row.captureCommit.trim() ? row.captureCommit.trim() : topCommitSha;
    if (!COMMIT_SHA_RE.test(commitSha)) {
      errors.push(`${keyId}: missing or invalid captureCommit (${commitSha || 'empty'})`);
    }

    const expectedRefHash = String(expectedMap.get(keyId)?.sha256 ?? '').trim().toLowerCase();
    const recordedRefHash = typeof row.referenceSha256 === 'string' ? row.referenceSha256.trim().toLowerCase() : '';
    if (!HEX64_RE.test(recordedRefHash) || (expectedRefHash && recordedRefHash !== expectedRefHash)) {
      errors.push(`${keyId}: referenceSha256 does not match config.keys[${keyId}].sha256`);
    }

    if (!Number.isInteger(row.width) || row.width <= 0 || !Number.isInteger(row.height) || row.height <= 0) {
      errors.push(`${keyId}: width and height must be positive integers`);
    }

    const recordedHash = typeof row.sha256 === 'string' ? row.sha256.trim().toLowerCase() : '';
    if (!HEX64_RE.test(recordedHash)) {
      errors.push(`${keyId}: missing or invalid 64-hex sha256`);
    }

    const fullPath = join(root, rawPath);
    if (!existsSync(fullPath)) {
      errors.push(`${keyId}: image file missing at ${rawPath}`);
      continue;
    }
    const st = statSync(fullPath);
    if (!st.isFile() || st.size <= 0) {
      errors.push(`${keyId}: image file is empty or not a regular file at ${rawPath}`);
      continue;
    }
    if (row.bytes !== undefined && (!Number.isInteger(row.bytes) || row.bytes !== st.size)) {
      errors.push(`${keyId}: bytes=${row.bytes} does not match actual file size ${st.size}`);
    }

    const buf = readFileSync(fullPath);
    const actualHash = createHash('sha256').update(buf).digest('hex');
    if (HEX64_RE.test(recordedHash) && actualHash !== recordedHash) {
      errors.push(`${keyId}: image sha256 mismatch (recorded ${recordedHash.slice(0, 12)}, actual ${actualHash.slice(0, 12)})`);
    }
    if (seenHashes.has(actualHash)) {
      errors.push(`${keyId}: duplicate image content (same sha256 as ${seenHashes.get(actualHash)})`);
    } else {
      seenHashes.set(actualHash, keyId);
    }

    const lowerPath = rawPath.toLowerCase();
    if (lowerPath.endsWith('.png')) {
      const dims = readPngDimensions(buf);
      if (!dims) {
        errors.push(`${keyId}: invalid PNG header at ${rawPath}`);
      } else if (Number.isInteger(row.width) && Number.isInteger(row.height) && (dims.width !== row.width || dims.height !== row.height)) {
        errors.push(`${keyId}: PNG dimensions ${dims.width}x${dims.height} do not match manifest ${row.width}x${row.height}`);
      }
    } else if (lowerPath.endsWith('.jpg') || lowerPath.endsWith('.jpeg')) {
      const dims = readJpegDimensions(buf);
      if (!dims) {
        errors.push(`${keyId}: invalid JPEG header at ${rawPath}`);
      } else if (Number.isInteger(row.width) && Number.isInteger(row.height) && (dims.width !== row.width || dims.height !== row.height)) {
        errors.push(`${keyId}: JPEG dimensions ${dims.width}x${dims.height} do not match manifest ${row.width}x${row.height}`);
      }
    }
  }

  for (const id of expectedMap.keys()) {
    if (!seenKeys.has(id)) {
      errors.push(`${id}: missing from ${COMPARISON_MANIFEST_PATH}`);
    }
  }

  return { ok: errors.length === 0, checked: seenKeys.size, expected: expectedCount, errors };
}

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

  // 3. Comparison image for every picture in keys and keysPending (kit/08-BUILD-ORDER.md:176, Ruling 538xm)
  const cmpRes = validateComparisonManifest(root, config);
  if (cmpRes.ok) {
    L.pass(
      `${COMPARISON_MANIFEST_PATH}:1 comparison image(s) verified for all ${cmpRes.checked}/${cmpRes.expected} keys/keysPending picture(s) [kit/08-BUILD-ORDER.md:176]`,
    );
  } else {
    L.fail(
      `${COMPARISON_MANIFEST_PATH}:1 comparison image manifest check failed (${cmpRes.errors.length} error(s): ${cmpRes.errors.slice(0, 4).join('; ')}${cmpRes.errors.length > 4 ? ' ...' : ''}) [kit/08-BUILD-ORDER.md:176]`,
    );
  }

  // 4. Walker's still for every low view in views (kit/08-BUILD-ORDER.md:169-170,176)
  const imageFiles = [
    ...collectFilesRecursive(join(root, 'out'), 4),
    ...collectFilesRecursive(join(root, 'deliver'), 3),
  ]
    .map((p) => relative(root, p).replace(/\\/g, '/'))
    .filter((f) => /\.(?:png|jpe?g|webp)$/i.test(f));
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
