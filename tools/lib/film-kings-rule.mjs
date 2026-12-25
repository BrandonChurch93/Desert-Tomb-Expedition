// The kings-frame compare rule (Lead ruling, Dec 24, 2026):
// At 320x180 on CPU software drawing:
//   - the four joint frames (chunk-boundary frames) stay at 0 px difference;
//   - a body frame passes if it is byte-identical to the one run, OR if it differs in at most 1 px by at most 8 of 255
//     AND a redraw of that tick alone reproduces the chunk bytes;
//   - every tolerated frame is listed (tick, pixel, delta);
//   - at most 1 tolerated frame per 60 frames of a piece, rounded up;
//   - caps at larger sizes and on a T4 are not set (UNKNOWN).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';

export const KINGS_FRAME_RULE = {
  what: 'kings-frame compare rule (320x180, CPU software drawing)',
  size: '320x180',
  width: 320,
  height: 180,
  rendererKind: 'CPU software drawing',
  jointMaxDifferingPixels: 0,
  bodyMaxDifferingPixels: 1,
  bodyMaxChannelDifference: 8,
  redrawMustMatchChunkBytes: true,
  maxToleratedPerFrames: 60,
  capsAtLargerSizes: 'UNKNOWN',
  capsOnT4: 'UNKNOWN',
};

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const frameName = (k) => `frame-${String(k).padStart(6, '0')}.png`;
const readPng = (p) => { const png = PNG.sync.read(readFileSync(p)); return { width: png.width, height: png.height, data: png.data }; };

/** True when a WebGL renderer string names CPU software drawing (SwiftShader / llvmpipe), not a hardware GPU or T4. */
export function isCpuSoftwareRenderer(renderer) {
  if (typeof renderer !== 'string' || !renderer.trim()) return false;
  if (/\b(nvidia|tesla|t4|rtx|gtx|radeon|apple|adreno|mali)\b/i.test(renderer)) return false;
  return /swiftshader|llvmpipe|software/i.test(renderer);
}

/** At most 1 tolerated frame per 60 frames of a piece, rounded up. */
export function maxToleratedFrames(pieceFrames) {
  if (!Number.isInteger(pieceFrames) || pieceFrames <= 0) throw new Error(`film-kings-rule: pieceFrames must be a positive integer (got ${pieceFrames})`);
  return Math.ceil(pieceFrames / KINGS_FRAME_RULE.maxToleratedPerFrames);
}

/**
 * Chunk-boundary joint ticks from a chunks.json manifest: for each pass, every adjacent pair of chunks
 * contributes the last tick of the earlier chunk and the first tick of the next chunk.
 */
export function jointTicksFromChunks(manifest) {
  const rows = Array.isArray(manifest?.chunks) ? manifest.chunks : [];
  const byPass = new Map();
  for (const c of rows) {
    const pass = c.pass ?? 'grid';
    if (!byPass.has(pass)) byPass.set(pass, []);
    byPass.get(pass).push(c);
  }
  const ticks = new Set();
  for (const list of byPass.values()) {
    const sorted = [...list].sort((a, b) => a.firstTick - b.firstTick);
    for (let i = 0; i + 1 < sorted.length; i++) {
      if (Number.isInteger(sorted[i].lastTick)) ticks.add(sorted[i].lastTick);
      if (Number.isInteger(sorted[i + 1].firstTick)) ticks.add(sorted[i + 1].firstTick);
    }
  }
  return [...ticks].sort((a, b) => a - b);
}

/** Lists differing pixels (up to `sampleLimit`) plus exact total count and max channel delta on two RGBA buffers. */
export function diffFramePixels(a, b, width, height, sampleLimit = 4) {
  if (a.length !== b.length || a.length !== width * height * 4) throw new Error(`film-kings-rule: the two frames are not both ${width}x${height}`);
  let differing = 0; let maxDifference = 0; const pixels = [];
  for (let idx = 0, p = 0; idx < a.length; idx += 4, p += 1) {
    const dr = Math.abs(a[idx] - b[idx]);
    const dg = Math.abs(a[idx + 1] - b[idx + 1]);
    const db = Math.abs(a[idx + 2] - b[idx + 2]);
    const da = Math.abs(a[idx + 3] - b[idx + 3]);
    const d = Math.max(dr, dg, db, da);
    if (d > 0) {
      differing += 1;
      if (d > maxDifference) maxDifference = d;
      if (pixels.length < sampleLimit) {
        pixels.push({
          x: p % width,
          y: Math.floor(p / width),
          delta: d,
          channelDeltas: { r: dr, g: dg, b: db, a: da },
          a: [a[idx], a[idx + 1], a[idx + 2], a[idx + 3]],
          b: [b[idx], b[idx + 1], b[idx + 2], b[idx + 3]],
        });
      }
    }
  }
  return { differing, maxDifference, pixels };
}

function framesOfRecord(record) {
  if (record.onlyTicks && Array.isArray(record.onlyTicks.frames)) {
    return record.onlyTicks.frames.map((k) => ({ tick: record.fromTick + Math.round((k * record.tickHz) / record.fps), k }));
  }
  return Array.from({ length: record.framesWritten }, (_, k) => ({ tick: record.fromTick + Math.round((k * record.tickHz) / record.fps), k }));
}

function indexSingleTickRedraws(redrawDirs) {
  const byTick = new Map();
  for (const dir of redrawDirs) {
    const recPath = join(dir, 'record.json');
    if (!existsSync(recPath)) throw new Error(`film-kings-rule: redraw folder has no record.json: ${dir}`);
    const rec = readJson(recPath);
    const entries = framesOfRecord(rec);
    if (entries.length !== 1 || rec.framesWritten !== 1) {
      throw new Error(`film-kings-rule: redraw folder ${dir} holds ${entries.length} frames; a redraw must draw one tick alone`);
    }
    const { tick, k } = entries[0];
    const filePath = join(dir, frameName(k));
    if (!existsSync(filePath)) throw new Error(`film-kings-rule: redraw frame missing: ${filePath}`);
    if (!byTick.has(tick)) byTick.set(tick, []);
    byTick.get(tick).push({ dir, tick, frame: k, filePath, sha256: sha256(readFileSync(filePath)), renderer: rec.renderer ?? null, size: rec.size ?? null });
  }
  return byTick;
}

/**
 * Compares `oneRunDir` (dirA) against `chunkDir` (dirB) under the kings-frame rule.
 * Joint ticks are taken from `jointTicks` if supplied, otherwise derived from `chunks.json` in `chunkDir` (or `oneRunDir`).
 * `redrawDirs` are folders of single-tick redraws (`framesWritten === 1`) whose bytes must reproduce `chunkDir`'s frame.
 */
export function judgeKingsFolders(oneRunDir, chunkDir, { redrawDirs = [], jointTicks = null } = {}) {
  const ra = readJson(join(oneRunDir, 'record.json'));
  const rb = readJson(join(chunkDir, 'record.json'));
  const tb = new Map(framesOfRecord(rb).map((f) => [f.tick, f.k]));

  let resolvedJointTicks;
  if (Array.isArray(jointTicks)) {
    resolvedJointTicks = [...new Set(jointTicks)].sort((a, b) => a - b);
  } else {
    const chunkManifestPath = existsSync(join(chunkDir, 'chunks.json'))
      ? join(chunkDir, 'chunks.json')
      : existsSync(join(oneRunDir, 'chunks.json'))
        ? join(oneRunDir, 'chunks.json')
        : null;
    resolvedJointTicks = chunkManifestPath ? jointTicksFromChunks(readJson(chunkManifestPath)) : [];
  }
  const jointSet = new Set(resolvedJointTicks);
  const redrawsByTick = indexSingleTickRedraws(redrawDirs);

  const rendererAOk = isCpuSoftwareRenderer(ra.renderer);
  const rendererBOk = isCpuSoftwareRenderer(rb.renderer);
  const rendererOk = rendererAOk && rendererBOk;

  const rows = [];
  const toleratedFrames = [];
  const failedFrames = [];
  let all320x180 = true;

  for (const { tick, k: ka } of framesOfRecord(ra)) {
    if (!tb.has(tick)) continue;
    const kb = tb.get(tick);
    const pathA = join(oneRunDir, frameName(ka));
    const pathB = join(chunkDir, frameName(kb));
    const bytesA = readFileSync(pathA);
    const bytesB = readFileSync(pathB);
    const a = readPng(pathA);
    const b = readPng(pathB);
    if (a.width !== b.width || a.height !== b.height) throw new Error(`film-kings-rule: the frames at tick ${tick} are ${a.width}x${a.height} and ${b.width}x${b.height}`);
    const is320x180 = a.width === KINGS_FRAME_RULE.width && a.height === KINGS_FRAME_RULE.height;
    if (!is320x180) all320x180 = false;
    const size = `${a.width}x${a.height}`;
    const shaA = sha256(bytesA);
    const shaB = sha256(bytesB);
    const sameBytes = shaA === shaB;
    const isJoint = jointSet.has(tick);

    if (sameBytes) {
      rows.push({ tick, frameA: ka, frameB: kb, size, isJoint, sameBytes: true, differing: 0, maxDifference: 0, status: 'same-bytes', ok: true, reason: null });
      continue;
    }

    const diff = diffFramePixels(a.data, b.data, a.width, a.height);
    let ok = false;
    let status = 'failed';
    let reason = null;
    let matchedRedraw = null;

    if (isJoint) {
      reason = `joint frame differs in ${diff.differing} px (max ${diff.maxDifference} of 255); joint frames stay at 0 px difference`;
    } else if (!is320x180 || !rendererOk) {
      reason = `kings-frame tolerance applies only at 320x180 on CPU software drawing (got ${size}, renderers ${JSON.stringify(ra.renderer ?? null)} / ${JSON.stringify(rb.renderer ?? null)}; caps at larger sizes and on a T4 are UNKNOWN)`;
    } else if (diff.differing > KINGS_FRAME_RULE.bodyMaxDifferingPixels) {
      reason = `${diff.differing} pixels differ (allowed at most ${KINGS_FRAME_RULE.bodyMaxDifferingPixels})`;
    } else if (diff.maxDifference > KINGS_FRAME_RULE.bodyMaxChannelDifference) {
      reason = `largest difference ${diff.maxDifference} of 255 (allowed at most ${KINGS_FRAME_RULE.bodyMaxChannelDifference})`;
    } else {
      const candidates = redrawsByTick.get(tick) ?? [];
      if (candidates.length === 0) {
        reason = 'no redraw of that tick alone was provided to prove it reproduces the chunk bytes';
      } else {
        matchedRedraw = candidates.find((c) => c.sha256 === shaB) ?? null;
        if (!matchedRedraw) {
          reason = 'redraw of that tick alone does not reproduce the chunk bytes';
        } else {
          ok = true;
          status = 'tolerated';
        }
      }
    }

    const firstPx = diff.pixels[0] ?? null;
    const row = {
      tick,
      frameA: ka,
      frameB: kb,
      size,
      isJoint,
      sameBytes: false,
      differing: diff.differing,
      maxDifference: diff.maxDifference,
      pixel: firstPx ? { x: firstPx.x, y: firstPx.y } : null,
      delta: diff.maxDifference,
      channelDeltas: firstPx ? firstPx.channelDeltas : null,
      redrawMatchesChunkBytes: matchedRedraw !== null,
      redrawFolder: matchedRedraw?.dir ?? null,
      status,
      ok,
      reason,
    };
    rows.push(row);
    if (status === 'tolerated') {
      toleratedFrames.push({
        tick,
        pixel: row.pixel,
        delta: row.delta,
        channelDeltas: row.channelDeltas,
        oneRunRgba: firstPx?.a ?? null,
        chunkRgba: firstPx?.b ?? null,
        redrawMatchesChunkBytes: true,
        redrawFolder: matchedRedraw.dir,
      });
    } else if (!ok) {
      failedFrames.push(row);
    }
  }

  const pieceFrames = rb.onlyTicks?.framesOfThePiece ?? rb.framesWritten ?? ra.framesWritten ?? rows.length;
  const toleratedCap = pieceFrames > 0 ? maxToleratedFrames(pieceFrames) : 0;
  const withinCap = toleratedFrames.length <= toleratedCap;
  const jointRows = rows.filter((r) => r.isJoint);
  const jointFailures = jointRows.filter((r) => r.differing > 0);
  const ok = rows.length > 0 && failedFrames.length === 0 && jointFailures.length === 0 && withinCap;

  return {
    rule: KINGS_FRAME_RULE,
    ruleApplies: all320x180 && rendererOk,
    capsAtLargerSizes: 'UNKNOWN',
    capsOnT4: 'UNKNOWN',
    a: { folder: oneRunDir, eye: ra.eyes?.map((e) => e.name), tier: ra.tier, size: ra.size, renderer: ra.renderer, isCpuSoftware: rendererAOk },
    b: { folder: chunkDir, eye: rb.eyes?.map((e) => e.name), tier: rb.tier, size: rb.size, renderer: rb.renderer, isCpuSoftware: rendererBOk },
    pieceFrames,
    sharedTicks: rows.length,
    sameBytes: rows.filter((r) => r.sameBytes).length,
    passing: rows.filter((r) => r.ok).length,
    jointTicks: resolvedJointTicks,
    jointFramesChecked: jointRows.length,
    jointFramesAllZeroPx: jointFailures.length === 0,
    toleratedFrames,
    toleratedCount: toleratedFrames.length,
    maxTolerated: toleratedCap,
    withinToleratedCap: withinCap,
    failedFrames,
    worst: rows.reduce((w, r) => (!w || r.differing > w.differing || (r.differing === w.differing && r.maxDifference > w.maxDifference) ? r : w), null),
    ok,
    rows,
  };
}
