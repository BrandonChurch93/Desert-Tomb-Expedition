// Order 495db: standalone scanner for recorded film PNG frames and optional recorder logs.
//
// Usage:
//   node tools/film-frame-scan.mjs --frames-dir <folder> [--log <recorder.log|record.json>]
//                                  [--min-draw-seconds <S>] [--allow <n,n,...>]
//
// Checks every .png file in <folder> (sorted by filename) and exits 1 listing failing frames if any:
//   (a) is one colour throughout (e.g. all-black 0,0,0), unless its frame or tick number is in --allow;
//   (b) cannot be decoded as a PNG;
//   (c) differs in width or height from the first decodable frame.
// When --log is given (either a record-walk.mjs stdout text log or its JSON record with secondsOfEachFrame),
// exits 1 listing any frame whose draw time is strictly below --min-draw-seconds (default: 0.25 s;
// configurable because a GPU draws far faster than a CPU).
//
// On exit 0, prints: frames scanned, one-colour frames, shortest draw time, and median draw time.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';

/** Default draw-time floor in seconds when --log is supplied (catches 0.0-0.1 s starved CPU draws; override on GPU). */
export const DEFAULT_MIN_DRAW_SECONDS = 0.25;

/** Extract the integer frame index from a filename such as frame-000168.png (or null if none). */
export function parseFrameNumberFromName(fileName) {
  const m = String(fileName).match(/(\d+)\.png$/i);
  return m ? Number.parseInt(m[1], 10) : null;
}

/** Parse --allow values (comma-separated or repeated non-negative integers: frame or tick numbers). */
export function parseAllowList(raw) {
  const set = new Set();
  if (raw === undefined || raw === null || raw === '') return set;
  const items = Array.isArray(raw) ? raw : [raw];
  for (const item of items) {
    for (const part of String(item).split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      if (!/^\d+$/.test(trimmed)) {
        throw new Error(`film-frame-scan: --allow expects non-negative integers (got "${trimmed}")`);
      }
      set.add(Number.parseInt(trimmed, 10));
    }
  }
  return set;
}

/**
 * Inspect one decoded RGBA buffer for uniform colour.
 * Returns { isOneColour: true, rgba: [r,g,b,a] } only when every pixel equals pixel 0 exactly.
 * A very dark frame with even a 1/255 variation on a single pixel returns isOneColour: false.
 */
export function checkOneColourRgba(data, width, height) {
  const totalPixels = width * height;
  if (totalPixels === 0 || data.length < 4) {
    return { isOneColour: true, rgba: [0, 0, 0, 0] };
  }
  const r0 = data[0];
  const g0 = data[1];
  const b0 = data[2];
  const a0 = data[3];
  const expectedBytes = totalPixels * 4;
  for (let i = 4; i < expectedBytes; i += 4) {
    if (data[i] !== r0 || data[i + 1] !== g0 || data[i + 2] !== b0 || data[i + 3] !== a0) {
      return { isOneColour: false, rgba: null };
    }
  }
  return { isOneColour: true, rgba: [r0, g0, b0, a0] };
}

/**
 * Parse draw times from either:
 *   1. A record-walk.mjs JSON record containing secondsOfEachFrame (and optional onlyTicks/fromTick/tickHz/fps); or
 *   2. A record-walk.mjs text log containing lines like:
 *      "record-walk: frame 169 of 300, tick 11234, 0.050 s; 540.1 s so far"
 *      (note: record-walk prints 1-based frame index `k + 1`; stored as 0-based `frame: k` plus `displayFrame: k + 1`).
 */
export function parseRecorderLog(text) {
  const trimmed = String(text ?? '').trim();
  const entries = [];
  if (!trimmed) return { format: 'text', entries };

  if (trimmed.startsWith('{')) {
    let obj;
    try {
      obj = JSON.parse(trimmed);
    } catch (err) {
      throw new Error(`film-frame-scan: failed to parse JSON log: ${err.message}`);
    }
    if (!Array.isArray(obj.secondsOfEachFrame)) {
      throw new Error('film-frame-scan: JSON log is missing secondsOfEachFrame array');
    }
    const fromTick = Number.isInteger(obj.fromTick) ? obj.fromTick : null;
    const tickHz = typeof obj.tickHz === 'number' && obj.tickHz > 0 ? obj.tickHz : null;
    const fps = typeof obj.fps === 'number' && obj.fps > 0 ? obj.fps : null;
    const onlyFrames = Array.isArray(obj.onlyTicks?.frames) ? obj.onlyTicks.frames : null;

    for (let i = 0; i < obj.secondsOfEachFrame.length; i += 1) {
      const sec = Number(obj.secondsOfEachFrame[i]);
      if (!Number.isFinite(sec)) continue;
      const k = onlyFrames && Number.isInteger(onlyFrames[i]) ? onlyFrames[i] : i;
      const tick =
        fromTick !== null && tickHz !== null && fps !== null
          ? fromTick + Math.round((k * tickHz) / fps)
          : null;
      entries.push({ frame: k, displayFrame: k + 1, tick, seconds: sec });
    }
    return { format: 'json', entries };
  }

  // Text log: match record-walk progress lines or generic "frame N ... X.XXX s" lines.
  const rwRe = /record-walk:\s*frame\s+(\d+)\s+of\s+(\d+),\s*tick\s+(\d+),\s*([0-9]+(?:\.[0-9]+)?)\s*s\b/i;
  const genericRe = /\bframe\s+(\d+)(?:[^,\n]*?\btick\s+(\d+))?[^,\n]*?[,:]\s*([0-9]+(?:\.[0-9]+)?)\s*s\b/i;

  for (const line of trimmed.split(/\r?\n/)) {
    let m = line.match(rwRe);
    if (m) {
      const displayFrame = Number.parseInt(m[1], 10);
      const tick = Number.parseInt(m[3], 10);
      const seconds = Number.parseFloat(m[4]);
      entries.push({ frame: Math.max(0, displayFrame - 1), displayFrame, tick, seconds });
      continue;
    }
    m = line.match(genericRe);
    if (m) {
      const frame = Number.parseInt(m[1], 10);
      const tick = m[2] !== undefined ? Number.parseInt(m[2], 10) : null;
      const seconds = Number.parseFloat(m[3]);
      entries.push({ frame, displayFrame: frame, tick, seconds });
    }
  }
  return { format: 'text', entries };
}

/** Compute shortest and median draw times (in seconds) from parsed log entries. */
export function summarizeDrawTimes(entries) {
  if (!entries || entries.length === 0) {
    return { count: 0, shortestSeconds: null, medianSeconds: null };
  }
  const sorted = entries.map((e) => e.seconds).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return {
    count: sorted.length,
    shortestSeconds: sorted[0],
    medianSeconds: median,
  };
}

/**
 * Scan a directory of PNG frames and an optional recorder log.
 * Returns a structured report with `ok: boolean` and lists of failures.
 */
export function scanFrames({
  framesDir,
  logPath = null,
  minDrawSeconds = DEFAULT_MIN_DRAW_SECONDS,
  allow = new Set(),
}) {
  if (!framesDir) {
    throw new Error('film-frame-scan: --frames-dir is required');
  }
  if (!Number.isFinite(minDrawSeconds) || minDrawSeconds < 0) {
    throw new Error(`film-frame-scan: --min-draw-seconds must be a non-negative number (got ${minDrawSeconds})`);
  }

  const allowSet = allow instanceof Set ? allow : parseAllowList(allow);
  const dirStat = statSync(framesDir);
  if (!dirStat.isDirectory()) {
    throw new Error(`film-frame-scan: not a directory: ${framesDir}`);
  }

  const pngFiles = readdirSync(framesDir)
    .filter((f) => f.toLowerCase().endsWith('.png'))
    .sort((a, b) => a.localeCompare(b));

  if (pngFiles.length === 0) {
    throw new Error(`film-frame-scan: no .png files found in ${framesDir}`);
  }

  let logEntries = [];
  let logFormat = null;
  const tickByFrame = new Map();
  if (logPath) {
    const parsed = parseRecorderLog(readFileSync(logPath, 'utf8'));
    logEntries = parsed.entries;
    logFormat = parsed.format;
    for (const e of logEntries) {
      if (e.tick !== null && e.frame !== null) tickByFrame.set(e.frame, e.tick);
    }
  }

  let expectedSize = null; // { width, height, file }
  const undecodable = [];
  const sizeMismatch = [];
  const oneColour = [];
  const allowedOneColour = [];

  for (const file of pngFiles) {
    const fullPath = join(framesDir, file);
    const frame = parseFrameNumberFromName(file);
    const tick = frame !== null && tickByFrame.has(frame) ? tickByFrame.get(frame) : null;

    let decoded;
    try {
      const buf = readFileSync(fullPath);
      decoded = PNG.sync.read(buf);
    } catch (err) {
      undecodable.push({ file, frame, tick, error: String(err?.message || err) });
      continue;
    }

    if (!expectedSize) {
      expectedSize = { width: decoded.width, height: decoded.height, file };
    } else if (decoded.width !== expectedSize.width || decoded.height !== expectedSize.height) {
      sizeMismatch.push({
        file,
        frame,
        tick,
        width: decoded.width,
        height: decoded.height,
        expectedWidth: expectedSize.width,
        expectedHeight: expectedSize.height,
      });
    }

    const uniform = checkOneColourRgba(decoded.data, decoded.width, decoded.height);
    if (uniform.isOneColour) {
      const isAllowed =
        (frame !== null && allowSet.has(frame)) ||
        (tick !== null && allowSet.has(tick));
      const item = { file, frame, tick, rgba: uniform.rgba };
      if (isAllowed) {
        allowedOneColour.push(item);
      } else {
        oneColour.push(item);
      }
    }
  }

  const underFloor = [];
  for (const e of logEntries) {
    if (e.seconds < minDrawSeconds) {
      underFloor.push({
        frame: e.frame,
        displayFrame: e.displayFrame,
        tick: e.tick,
        seconds: e.seconds,
        floorSeconds: minDrawSeconds,
      });
    }
  }

  const drawStats = summarizeDrawTimes(logEntries);
  const ok =
    undecodable.length === 0 &&
    sizeMismatch.length === 0 &&
    oneColour.length === 0 &&
    underFloor.length === 0;

  return {
    ok,
    framesDir,
    logPath,
    logFormat,
    minDrawSeconds,
    framesScanned: pngFiles.length,
    expectedSize,
    oneColourCount: oneColour.length + allowedOneColour.length,
    disallowedOneColourCount: oneColour.length,
    allowedOneColourCount: allowedOneColour.length,
    undecodable,
    sizeMismatch,
    oneColour,
    allowedOneColour,
    underFloor,
    drawStats,
  };
}

/** Format human-readable CLI output for a scan report. */
export function formatScanReport(report) {
  const lines = [];
  const shortest =
    report.drawStats.shortestSeconds !== null ? `${report.drawStats.shortestSeconds.toFixed(3)} s` : 'n/a';
  const median =
    report.drawStats.medianSeconds !== null ? `${report.drawStats.medianSeconds.toFixed(3)} s` : 'n/a';

  if (report.ok) {
    const allowNote =
      report.allowedOneColourCount > 0 ? ` (${report.allowedOneColourCount} allow-listed)` : '';
    lines.push(
      `film-frame-scan: PASS — frames scanned: ${report.framesScanned}, one-colour frames: ${report.oneColourCount}${allowNote}, shortest draw time: ${shortest}, median draw time: ${median}`,
    );
    return lines.join('\n');
  }

  lines.push(
    `film-frame-scan: FAIL — frames scanned: ${report.framesScanned}, one-colour: ${report.disallowedOneColourCount} (allowed: ${report.allowedOneColourCount}), undecodable: ${report.undecodable.length}, size-mismatch: ${report.sizeMismatch.length}, under-floor (< ${report.minDrawSeconds} s): ${report.underFloor.length}, shortest draw time: ${shortest}, median draw time: ${median}`,
  );
  for (const f of report.undecodable) {
    lines.push(`  [undecodable] ${f.file}: ${f.error}`);
  }
  for (const f of report.sizeMismatch) {
    lines.push(
      `  [size-mismatch] ${f.file}: ${f.width}x${f.height} (expected ${f.expectedWidth}x${f.expectedHeight})`,
    );
  }
  for (const f of report.oneColour) {
    const tickPart = f.tick !== null ? ` tick=${f.tick}` : '';
    lines.push(
      `  [one-colour] ${f.file} (frame=${f.frame ?? '?'}${tickPart}): rgba(${f.rgba.join(',')})`,
    );
  }
  for (const f of report.underFloor) {
    const tickPart = f.tick !== null ? ` tick=${f.tick}` : '';
    lines.push(
      `  [under-floor] frame=${f.frame} (log frame ${f.displayFrame}${tickPart}): ${f.seconds.toFixed(3)} s < ${f.floorSeconds} s`,
    );
  }
  return lines.join('\n');
}

function parseCliArgs(argv) {
  let framesDir = null;
  let logPath = null;
  let minDrawSeconds = DEFAULT_MIN_DRAW_SECONDS;
  const allowRaw = [];
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--frames-dir' || arg === '--dir') {
      framesDir = argv[++i];
    } else if (arg === '--log') {
      logPath = argv[++i];
    } else if (arg === '--min-draw-seconds' || arg === '--floor') {
      minDrawSeconds = Number(argv[++i]);
    } else if (arg === '--allow') {
      allowRaw.push(argv[++i]);
    } else if (!arg.startsWith('-') && !framesDir) {
      framesDir = arg;
    } else {
      throw new Error(`film-frame-scan: unknown argument "${arg}"`);
    }
  }
  return { framesDir, logPath, minDrawSeconds, allow: parseAllowList(allowRaw), help };
}

export function runCli(argv = process.argv.slice(2)) {
  const opts = parseCliArgs(argv);
  if (opts.help || !opts.framesDir) {
    console.log(
      [
        'Usage: node tools/film-frame-scan.mjs --frames-dir <folder> [--log <log|record.json>] [--min-draw-seconds <S>] [--allow <n,n,...>]',
        `  --min-draw-seconds <S>  Draw-time floor in seconds when --log is given (default: ${DEFAULT_MIN_DRAW_SECONDS} s).`,
        '  --allow <n,n,...>       Comma-separated frame or tick numbers allowed to be one-colour (default: empty).',
      ].join('\n'),
    );
    return opts.help ? 0 : 1;
  }

  const report = scanFrames({
    framesDir: opts.framesDir,
    logPath: opts.logPath,
    minDrawSeconds: opts.minDrawSeconds,
    allow: opts.allow,
  });
  const text = formatScanReport(report);
  if (report.ok) {
    console.log(text);
    return 0;
  }
  console.error(text);
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (err) {
    console.error(String(err?.message || err));
    process.exitCode = 1;
  }
}
