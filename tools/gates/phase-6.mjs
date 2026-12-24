// Read-only gate for Phase 6, The whole piece and the film preview (kit/08-BUILD-ORDER.md:204-257).
// Run by tools/gate.mjs, after the start check and the picture check.
// Emits PASS / FAIL / NOTE / UNKNOWN lines, each with file:line, reading all thresholds from config.
// Performs no builds, no browser runs, and no file writes.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { exists, git, readText } from '../lib/checks.mjs';
import { codeHash } from '../lib/record.mjs';
import { DEFAULT_OUT_REL, evaluateFirstDrawStamp } from '../film-first-draw-check.mjs';
import { validateBuiltParts } from './phase-3.mjs';

const MB_DECIMAL = 1_000_000;
const MIB = 1024 * 1024;

function fmtTriple(bytes) {
  return `${bytes} B (${(bytes / MB_DECIMAL).toFixed(2)} MB decimal, ${(bytes / MIB).toFixed(2)} MiB)`;
}

function findLineNumber(text, pattern) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    if (pattern.test(lines[i])) return i + 1;
  }
  return 1;
}

function collectFilesRecursive(dir, maxDepth = 4, depth = 0) {
  if (!existsSync(dir) || depth > maxDepth) return [];
  const out = [];
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...collectFilesRecursive(full, maxDepth, depth + 1));
    else if (e.isFile()) out.push(full);
  }
  return out;
}

/** Pure decimal-MB budget evaluation for dist/ totals and largest hosted file. */
export function evaluateDistBudgetTotals(totalBytes, largest, fileCount, config) {
  const totalMbLimit = config?.budgets?.site?.totalMb;
  const largestMbLimit = config?.budgets?.site?.largestFileMb;
  const hostedMaxMb = config?.repo?.hostedFileMaxMb;
  const totalMb = totalBytes / MB_DECIMAL;
  const totalMib = totalBytes / MIB;
  const largestMb = largest.bytes / MB_DECIMAL;
  const largestMib = largest.bytes / MIB;
  const errors = [];
  if (typeof totalMbLimit !== 'number' || typeof largestMbLimit !== 'number' || typeof hostedMaxMb !== 'number') {
    errors.push('missing numeric budgets.site.totalMb / largestFileMb / repo.hostedFileMaxMb in config/showcase.json');
  } else {
    if (largestMbLimit !== hostedMaxMb) {
      errors.push(`budgets.site.largestFileMb (${largestMbLimit} MB decimal) !== repo.hostedFileMaxMb (${hostedMaxMb} MB decimal)`);
    }
    if (totalMb > totalMbLimit) {
      errors.push(`dist/ total ${fmtTriple(totalBytes)} > budgets.site.totalMb (${totalMbLimit} MB decimal)`);
    }
    if (largestMb > hostedMaxMb) {
      errors.push(`dist/${largest.rel} is ${fmtTriple(largest.bytes)} > repo.hostedFileMaxMb (${hostedMaxMb} MB decimal)`);
    }
  }
  return {
    present: true,
    ok: errors.length === 0,
    fileCount,
    totalBytes,
    totalMb,
    totalMib,
    largest,
    largestMb,
    largestMib,
    totalMbLimit,
    hostedMaxMb,
    errors,
  };
}

/** Measures an existing dist/ folder against config.budgets.site and config.repo.hostedFileMaxMb (read-only). */
export function checkDistBudgets(root, config) {
  const distDir = join(root, 'dist');
  if (!existsSync(distDir) || !existsSync(join(distDir, 'index.html'))) {
    return { present: false };
  }
  const files = collectFilesRecursive(distDir, 12);
  let totalBytes = 0;
  let largest = { rel: '', bytes: 0 };
  for (const f of files) {
    const size = statSync(f).size;
    totalBytes += size;
    if (size > largest.bytes) largest = { rel: relative(distDir, f).replace(/\\/g, '/'), bytes: size };
  }
  return evaluateDistBudgetTotals(totalBytes, largest, files.length, config);
}

/**
 * Evaluates a measured rough-tier budget record against config.budgets.rough.
 * Rough-tier overs are recorded as NOTE (never FAIL / never gated).
 */
export function evaluateRoughTierBudgetNote(measuredRough, config) {
  const rough = config?.budgets?.rough ?? {};
  const overs = [];
  if (typeof measuredRough?.triangles === 'number' && typeof rough.triangles === 'number' && measuredRough.triangles > rough.triangles) {
    overs.push(`triangles ${measuredRough.triangles} > ${rough.triangles}`);
  }
  if (typeof measuredRough?.drawCalls === 'number' && typeof rough.drawCalls === 'number' && measuredRough.drawCalls > rough.drawCalls) {
    overs.push(`drawCalls ${measuredRough.drawCalls} > ${rough.drawCalls}`);
  }
  if (typeof measuredRough?.textureMb === 'number' && typeof rough.textureMb === 'number' && measuredRough.textureMb > rough.textureMb) {
    overs.push(`textureMb ${measuredRough.textureMb} MB decimal > ${rough.textureMb} MB decimal`);
  }
  return { kind: 'NOTE', hasOvers: overs.length > 0, overs };
}

/** Checks parts/PARTS.json for zero remaining stand-ins across all units in config.units. */
export function checkPartsZeroStandins(partsDoc, config) {
  const unitNames = Object.keys(config?.units ?? {});
  const standIns = [];
  const missingUnits = [];
  let totalParts = 0;
  for (const u of unitNames) {
    const unitObj = partsDoc?.units?.[u];
    if (!unitObj || !Array.isArray(unitObj.parts)) {
      missingUnits.push(u);
      continue;
    }
    for (const p of unitObj.parts) {
      totalParts += 1;
      if (p?.state === 'stand-in') standIns.push(p.id ?? `${u}.(unknown)`);
    }
  }
  return {
    ok: missingUnits.length === 0 && standIns.length === 0 && totalParts > 0,
    unitCount: unitNames.length,
    totalParts,
    missingUnits,
    standIns,
  };
}

/** Parses ffprobe JSON stream metadata for a whole-film preview against config.film.maxSeconds and config.film.fps. */
export function evaluatePreviewProbe(probeJson, config) {
  const maxSeconds = config?.film?.maxSeconds;
  const expectedFps = config?.film?.fps;
  if (typeof maxSeconds !== 'number' || typeof expectedFps !== 'number') {
    return { ok: false, reason: 'missing film.maxSeconds or film.fps in config/showcase.json' };
  }
  const vStream = (probeJson?.streams ?? []).find((s) => s.codec_type === 'video');
  const duration = Number(vStream?.duration ?? probeJson?.format?.duration);
  const nbFrames = Number(vStream?.nb_frames);
  if (!Number.isFinite(duration) || duration <= 0) {
    return { ok: false, reason: 'ffprobe returned no positive video duration' };
  }
  const expectedFrames = Math.round(duration * expectedFps);
  const withinMax = duration <= maxSeconds;
  const framesMatch = Number.isFinite(nbFrames) && Math.abs(nbFrames - expectedFrames) <= 1;
  return {
    ok: withinMax && framesMatch,
    duration,
    maxSeconds,
    nbFrames,
    expectedFrames,
    expectedFps,
    withinMax,
    framesMatch,
  };
}

/** Finds a logged Phase 6 build freeze commit SHA in kit/PROGRESS.md. */
export function findFreezeRecord(progressText) {
  const lines = progressText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (
      /^\s*[-*]?\s*(?:phase\s*6\s+)?(?:build\s+)?freeze(?:\s+commit)?\s*:/i.test(line) &&
      !/not\s+reached|before\s+the\s+freeze|until\s+freeze/i.test(line)
    ) {
      const m = line.match(/\b([0-9a-f]{7,40})\b/i);
      if (m) return { found: true, commit: m[1], line: i + 1, text: line.trim() };
    }
  }
  return { found: false, commit: null, line: 1, text: '' };
}

/** Extracts a Review stop status line and its 1-based line number from kit/PROGRESS.md. */
function readReviewStop(progressText, stopNumber) {
  const re = new RegExp(`^-\\s*Review stop ${stopNumber}[^:\\n]*:\\s*(.+)$`);
  const lines = progressText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const m = lines[i].match(re);
    if (m) return { line: i + 1, value: m[1].trim() };
  }
  return { line: 1, value: null };
}

/** A line records a play length only if it names it: "whole play", "play length" or "length of the play". */
const PLAY_LENGTH_PHRASE = /\bwhole[\s-]+play\b|\bplay[\s-]+length\b|\blength\s+of\s+(?:the\s+)?(?:whole\s+)?play\b/i;
/** What follows the minutes of a clock stamp ("4:59 AM MT", "16:20 UTC"), not of a length. */
const CLOCK_STAMP_TAIL = /^\s*(?:AM|PM|MT|MST|MDT|UTC)\b/i;

/**
 * Finds a recorded performer whole-play length in kit/PROGRESS.md (in minutes).
 * Only lines that hold a play-length phrase are read; the word "performer" alone is not enough.
 * An m:ss followed by AM, PM, MT, MST, MDT or UTC is a clock stamp and is skipped.
 */
export function findRecordedPlayMinutes(progressText) {
  const lines = progressText.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!PLAY_LENGTH_PHRASE.test(line)) continue;
    for (const mmss of line.matchAll(/\b(\d{1,2}):(\d{2})\b/g)) {
      if (CLOCK_STAMP_TAIL.test(line.slice(mmss.index + mmss[0].length))) continue;
      return { found: true, minutes: Number(mmss[1]) + Number(mmss[2]) / 60, line: i + 1, raw: mmss[0] };
    }
    const mins = line.match(/\b(\d+(?:\.\d+)?)\s*(?:min|minutes)\b/i);
    if (mins) return { found: true, minutes: Number(mins[1]), line: i + 1, raw: mins[0] };
  }
  return { found: false, minutes: null, line: 1, raw: null };
}

/** Reads the stamped out/work/film-first-draw-check.json (read-only, no browser) and evaluates PASS/FAIL/UNKNOWN. */
export function checkFirstDrawIndependence(root, currentCodeHash = codeHash(root)) {
  const rel = DEFAULT_OUT_REL;
  const full = join(root, rel);
  if (!existsSync(full)) {
    return { rel, ...evaluateFirstDrawStamp(null, currentCodeHash) };
  }
  try {
    const doc = JSON.parse(readFileSync(full, 'utf8'));
    return { rel, ...evaluateFirstDrawStamp(doc, currentCodeHash) };
  } catch (e) {
    return {
      rel,
      status: 'UNKNOWN',
      message: `film first-draw independence UNKNOWN (unreadable JSON: ${e?.message ?? e}; run npm run film-first-draw-check)`,
    };
  }
}

export default async function phase6({ root, config, L }) {
  const emitUnknown = (msg) => (typeof L.unknown === 'function' ? L.unknown(msg) : L.add('UNKNOWN', msg));

  // 1. Required Phase 6 helper scripts in package.json (kit/08-BUILD-ORDER.md:212-213,219)
  if (!exists(root, 'package.json')) {
    L.fail('package.json:1 missing; cannot verify Phase 6 scripts [kit/08-BUILD-ORDER.md:219]');
  } else {
    const pkgText = readText(root, 'package.json');
    const pkg = JSON.parse(pkgText);
    const scripts = pkg?.scripts ?? {};
    for (const name of ['test', 'determinism', 'walk', 'perform']) {
      if (scripts[name]) {
        const ln = findLineNumber(pkgText, new RegExp(`"${name}"\\s*:`));
        L.pass(`package.json:${ln} script "${name}" exists ("${scripts[name]}") [kit/08-BUILD-ORDER.md:213,219]`);
      } else {
        L.fail(`package.json:1 script "${name}" is missing [kit/08-BUILD-ORDER.md:213,219]`);
      }
    }
    if (scripts.film) {
      const ln = findLineNumber(pkgText, /"film"\s*:/);
      L.pass(`package.json:${ln} script "film" exists ("${scripts.film}") [kit/08-BUILD-ORDER.md:213]`);
    } else {
      L.fail('package.json:1 script "film" (npm run film) is missing [kit/08-BUILD-ORDER.md:213]');
    }
    if (scripts.hostcheck) {
      const ln = findLineNumber(pkgText, /"hostcheck"\s*:/);
      L.pass(`package.json:${ln} script "hostcheck" exists ("${scripts.hostcheck}") [kit/08-BUILD-ORDER.md:219]`);
    } else {
      const dcLn = findLineNumber(pkgText, /"dist-check"\s*:/);
      L.fail(
        `package.json:${dcLn} script "hostcheck" is missing; tools/dist-check.mjs does not build clean or check budgets.site, repo.hostedFileMaxMb, or host.xrCheck [kit/05-ARCHITECTURE.md:221; kit/08-BUILD-ORDER.md:219]`,
      );
    }
  }

  // 2. Parts check: 0 stand-ins across all units + rule-56 built parts check (kit/08-BUILD-ORDER.md:210,219)
  if (!exists(root, 'parts/PARTS.json')) {
    L.fail('parts/PARTS.json:1 missing [kit/08-BUILD-ORDER.md:210,219]');
  } else {
    try {
      const partsDoc = JSON.parse(readText(root, 'parts/PARTS.json'));
      const standinRes = checkPartsZeroStandins(partsDoc, config);
      if (standinRes.ok) {
        L.pass(
          `parts/PARTS.json:1 0 stand-ins across all ${standinRes.unitCount} config.units (${standinRes.totalParts} parts) [kit/08-BUILD-ORDER.md:210,219]`,
        );
      } else {
        L.fail(
          `parts/PARTS.json:1 ${standinRes.standIns.length}/${standinRes.totalParts} stand-in part(s) remain${standinRes.missingUnits.length ? `; missing units: ${standinRes.missingUnits.join(', ')}` : ''} [kit/08-BUILD-ORDER.md:210,219]`,
        );
      }
      const builtCheck = validateBuiltParts(root, partsDoc, { config });
      if (builtCheck.ok) {
        L.pass(
          `parts/PARTS.json:1 rule-56 built-parts validation green (${builtCheck.checked} built row(s)) [kit/08-BUILD-ORDER.md:219]`,
        );
      } else {
        L.fail(
          `parts/PARTS.json:1 rule-56 built-parts validation has ${builtCheck.errors.length} error(s); first: ${builtCheck.errors[0]} [kit/08-BUILD-ORDER.md:219]`,
        );
      }
    } catch (e) {
      L.fail(`parts/PARTS.json:1 invalid JSON: ${e?.message ?? e} [kit/08-BUILD-ORDER.md:219]`);
    }
  }

  // 3. Shipped site budgets (read-only on dist/ if present; thresholds from config/showcase.json in MB decimal) (kit/08-BUILD-ORDER.md:212)
  const distCheck = checkDistBudgets(root, config);
  if (!distCheck.present) {
    emitUnknown(
      `dist/index.html:1 not present on disk; budgets.site.totalMb (${config?.budgets?.site?.totalMb} MB decimal) and repo.hostedFileMaxMb (${config?.repo?.hostedFileMaxMb} MB decimal) unmeasured in read-only gate [kit/08-BUILD-ORDER.md:212]`,
    );
  } else if (distCheck.ok) {
    L.pass(
      `dist/index.html:1 total ${fmtTriple(distCheck.totalBytes)} <= ${distCheck.totalMbLimit} MB decimal, largest ${distCheck.largest.rel} (${fmtTriple(distCheck.largest.bytes)} <= ${distCheck.hostedMaxMb} MB decimal) across ${distCheck.fileCount} files [kit/08-BUILD-ORDER.md:212]`,
    );
  } else {
    L.fail(`dist/index.html:1 ${distCheck.errors.join('; ')} [kit/08-BUILD-ORDER.md:212]`);
  }

  // 3b. Rough-tier budget overs are recorded as NOTE (never gated)
  const budgetJsonPath = join(root, 'out', 'work', 'budget', 'budget.json');
  if (existsSync(budgetJsonPath)) {
    try {
      const bDoc = JSON.parse(readFileSync(budgetJsonPath, 'utf8'));
      const rNote = evaluateRoughTierBudgetNote(bDoc?.rough ?? bDoc, config);
      L.note(
        rNote.hasOvers
          ? `out/work/budget/budget.json:1 rough-tier budget over(s) recorded, not gated: ${rNote.overs.join('; ')} [config/showcase.json budgets.rough]`
          : `out/work/budget/budget.json:1 rough-tier budgets within config.budgets.rough (recorded, not gated) [config/showcase.json budgets.rough]`,
      );
    } catch {
      L.note('out/work/budget/budget.json:1 unreadable; rough-tier overs are recorded as notes, not gated [config/showcase.json budgets.rough]');
    }
  } else {
    L.note(
      `config/showcase.json:1 rough-tier budgets (triangles=${config?.budgets?.rough?.triangles}, drawCalls=${config?.budgets?.rough?.drawCalls}, textureMb=${config?.budgets?.rough?.textureMb} MB decimal) are recorded as notes when over, not gated`,
    );
  }

  // 4. Progress & Review stops 1, 2, 3 + freeze + performer play length (kit/08-BUILD-ORDER.md:212-257)
  if (!exists(root, 'kit/PROGRESS.md')) {
    L.fail('kit/PROGRESS.md:1 missing [kit/08-BUILD-ORDER.md:214-219]');
  } else {
    const prog = readText(root, 'kit/PROGRESS.md');

    // Review stop 1 (holds recording the full film, whole-film preview, freeze, and Review stop 3)
    const stop1 = readReviewStop(prog, 1);
    if (stop1.value && /^approved\b/i.test(stop1.value)) {
      L.pass(`kit/PROGRESS.md:${stop1.line} Review stop 1 approved ("${stop1.value}") [kit/08-BUILD-ORDER.md:213-214,228,241]`);
    } else {
      L.fail(
        `kit/PROGRESS.md:${stop1.line} Review stop 1 is not approved ("${stop1.value ?? 'missing'}"); holds full film recording, freeze, and Review stop 3 [kit/08-BUILD-ORDER.md:213-214,228,242]`,
      );
    }

    // Performer whole unhurried play length vs config.walk.minPlayMinutes (short play does not fail gate)
    const minPlay = config?.walk?.minPlayMinutes;
    const playRec = findRecordedPlayMinutes(prog);
    if (!playRec.found) {
      L.fail(
        `kit/PROGRESS.md:1 performer whole play length not recorded beside walk.minPlayMinutes (${minPlay} min) [kit/08-BUILD-ORDER.md:212,219]`,
      );
    } else if (typeof minPlay === 'number' && playRec.minutes >= minPlay) {
      L.pass(
        `kit/PROGRESS.md:${playRec.line} performer whole play length (${playRec.raw}) >= walk.minPlayMinutes (${minPlay} min) [kit/08-BUILD-ORDER.md:212,219]`,
      );
    } else {
      L.note(
        `kit/PROGRESS.md:${playRec.line} performer whole play length (${playRec.raw}) < walk.minPlayMinutes (${minPlay} min); short play does not hold gate [kit/08-BUILD-ORDER.md:212,219]`,
      );
    }

    // Freeze logged with commit SHA
    const freeze = findFreezeRecord(prog);
    if (freeze.found) {
      const validCommit = git(root, ['cat-file', '-t', freeze.commit]) === 'commit';
      if (validCommit) {
        L.pass(`kit/PROGRESS.md:${freeze.line} freeze logged on valid commit ${freeze.commit} [kit/08-BUILD-ORDER.md:215,219]`);
      } else {
        L.fail(
          `kit/PROGRESS.md:${freeze.line} freeze commit ${freeze.commit} is not a valid commit in this clone [kit/08-BUILD-ORDER.md:215,219]`,
        );
      }
    } else {
      L.fail('kit/PROGRESS.md:1 freeze commit not logged [kit/08-BUILD-ORDER.md:215,219]');
    }

    // Review stop 3 delivered
    const stop3 = readReviewStop(prog, 3);
    if (stop3.value && /^(waiting|approved)\b/i.test(stop3.value)) {
      L.pass(`kit/PROGRESS.md:${stop3.line} Review stop 3 delivered ("${stop3.value}") [kit/08-BUILD-ORDER.md:216,219-220,230]`);
    } else {
      L.fail(
        `kit/PROGRESS.md:${stop3.line} Review stop 3 not delivered ("${stop3.value ?? 'missing'}"); holds final render and BUILD COMPLETE [kit/08-BUILD-ORDER.md:216,219-220,230]`,
      );
    }

    // Review stop 2 status (sound test; informational for Phase 6, holds rows 2-5 and final render)
    const stop2 = readReviewStop(prog, 2);
    const rawApprovedWords = String(config?.elevenlabs?.soundTest?.approvedWords ?? '').trim();
    const soundApproved = rawApprovedWords.length > 0 && !/^not approved yet\b/i.test(rawApprovedWords);
    if (stop2.value && /^approved\b/i.test(stop2.value) && soundApproved) {
      L.pass(`kit/PROGRESS.md:${stop2.line} Review stop 2 approved with elevenlabs.soundTest.approvedWords [kit/08-BUILD-ORDER.md:229,241]`);
    } else {
      L.note(
        `kit/PROGRESS.md:${stop2.line} Review stop 2 is "${stop2.value ?? 'missing'}" (approvedWords=${soundApproved ? 'set' : 'unset'}); Review stop 3 block must state sound status in one line [kit/08-BUILD-ORDER.md:229,241,243,245]`,
      );
    }
  }

  // 5. Whole-film preview checked with ffprobe against config.film.maxSeconds & config.film.fps (kit/08-BUILD-ORDER.md:213,219)
  const artifactFiles = [
    ...collectFilesRecursive(join(root, 'out'), 4),
    ...collectFilesRecursive(join(root, 'deliver'), 3),
  ].map((p) => relative(root, p).replace(/\\/g, '/'));

  const wholeFilmFiles = artifactFiles.filter((f) => /The Whole Film.*\.mp4$/i.test(f));
  if (wholeFilmFiles.length === 0) {
    L.fail(
      `out/:1 whole-film preview (${config?.export?.files?.previewWholeFilm ?? 'The Whole Film'}) not found in out/ or deliver/ [kit/08-BUILD-ORDER.md:213,219]`,
    );
  } else {
    const target = wholeFilmFiles.sort().at(-1);
    try {
      const raw = execFileSync(
        'ffprobe',
        ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', join(root, target)],
        { encoding: 'utf8', maxBuffer: 1 << 22 },
      );
      const res = evaluatePreviewProbe(JSON.parse(raw), config);
      if (res.ok) {
        L.pass(
          `${target}:1 duration ${res.duration.toFixed(2)}s <= film.maxSeconds (${res.maxSeconds}s), ${res.nbFrames} frames matches ${res.expectedFps} fps [kit/08-BUILD-ORDER.md:219]`,
        );
      } else {
        L.fail(
          `${target}:1 ffprobe check failed (duration=${res.duration}s vs max=${res.maxSeconds}s, frames=${res.nbFrames} vs expected=${res.expectedFrames}) [kit/08-BUILD-ORDER.md:219]`,
        );
      }
    } catch (e) {
      emitUnknown(`${target}:1 ffprobe could not inspect whole-film preview (${e?.message ?? e}) [kit/08-BUILD-ORDER.md:219]`);
    }
  }

  const promptText = config?.film?.promptText;
  L.note(
    `config/showcase.json:1 film.promptText is ${promptText === 'asked at the rough cut' ? '"asked at the rough cut" (Without Prompt preview)' : 'populated'} [kit/08-BUILD-ORDER.md:213]`,
  );

  // 6. Unit stills for Review stop 3 (every unit in config.units) (kit/08-BUILD-ORDER.md:218,230)
  const unitNames = Object.keys(config?.units ?? {});
  const pngFiles = artifactFiles.filter((f) => /\.png$/i.test(f));
  const missingStills = unitNames.filter((u) => {
    const re = new RegExp(`(^|[\\/ _-])${u}([\\._ -]|$)`, 'i');
    return !pngFiles.some((f) => re.test(f) && /Beside Its (Picture|Look Targets)|\.test/i.test(f));
  });
  if (missingStills.length === 0 && unitNames.length > 0) {
    L.pass(`out/:1 Review stop 3 stills found for all ${unitNames.length} units [kit/08-BUILD-ORDER.md:218,230]`);
  } else {
    L.fail(
      `out/:1 Review stop 3 unit still(s) missing for ${missingStills.length}/${unitNames.length} unit(s): ${missingStills.join(', ')} [kit/08-BUILD-ORDER.md:218,230]`,
    );
  }

  // 6b. Film first-draw independence (read-only stamped JSON check; Rulings 538ym/538zi, Order 495bq)
  const firstDraw = checkFirstDrawIndependence(root);
  const firstDrawLine = `${firstDraw.rel}:1 ${firstDraw.message} [Rulings 538ym/538zi; Order 495bq]`;
  if (firstDraw.status === 'PASS') L.pass(firstDrawLine);
  else if (firstDraw.status === 'FAIL') L.fail(firstDrawLine);
  else emitUnknown(firstDrawLine);

  // 7. Read-only UNKNOWN checks: runtime commands, live address, headset feature, human review rounds (:212,219,238-255)
  emitUnknown(
    'tools/gates/phase-6.mjs:1 read-only gate does not run npm test, npm run determinism, or npm run walk; run separately for runtime green status [kit/08-BUILD-ORDER.md:219]',
  );
  emitUnknown(
    `config/showcase.json:1 live address signed-out desktop pass, headset-emulator pass, and host.xrCheck ("${config?.host?.xrCheck}") require live network/browser verification [kit/08-BUILD-ORDER.md:212,219]`,
  );
  L.note(
    'kit/08-BUILD-ORDER.md:238-239,251,255 only Brandon\'s quoted words release Review stops 1-3 (manager cannot release); post-freeze notes run as review rounds and stop-3 approval accepts every unit shown',
  );
}
