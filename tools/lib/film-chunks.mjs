// Order 495cf(b): a piece drawn in chunks.
//
// A piece that would run too long in one go is drawn as several runs of tools/record-walk.mjs, each with the piece's
// own command and --only-ticks: the piece stays what it is (its frames, its eye, its camera's move by tick, Ruling
// 538zy), and a run draws the ticks it is given. Each run starts alone by the piece-start rule
// (tools/lib/film-kings.mjs) at its first tick, steps the walk undrawn over the ticks left out, and names each frame
// by its number in the piece, so the chunks' frames go side by side into the piece's folder.
//
// A chunk that starts past the piece's first tick is led in by one draw at that first tick, never kept (the recorder's
// lead-in): a page keeps some of what its first draw settled, and the one run's first draw is the piece's first frame.
// The start allowance of a chunk has to hold that draw too.
//
// The pass of the film's own frames a second (the 30 pass: the frames a 30-frames-a-second piece holds) comes first,
// then the ticks in between (Ruling 538zz). No chunk is planned over 20 minutes at the frame time that was MEASURED on
// the head, size, tier and machine recorded: that time is given, never assumed.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, linkSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const CHUNK_RULE = { maxSeconds: 20 * 60, startSeconds: 60 };
export const PASS_GRID = 'grid';
export const PASS_BETWEEN = 'between';

const pad2 = (n) => String(n).padStart(2, '0');
const frameName = (k) => `frame-${String(k).padStart(6, '0')}.png`;
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

/** The frames one chunk may hold: its start and its frames stay within maxSeconds at the measured frame time. */
export function chunkFrameCount({ frameSeconds, maxSeconds = CHUNK_RULE.maxSeconds, startSeconds = CHUNK_RULE.startSeconds }) {
  for (const [name, v] of [['the frame time', frameSeconds], ['the chunk limit', maxSeconds]]) {
    if (!Number.isFinite(v) || v <= 0) throw new Error(`film-chunks: ${name} must be a number of seconds above 0 (got ${v})`);
  }
  if (!Number.isFinite(startSeconds) || startSeconds < 0 || startSeconds >= maxSeconds) throw new Error(`film-chunks: the start allowance must be 0 or more and under the chunk limit of ${maxSeconds} s (got ${startSeconds})`);
  if (startSeconds + frameSeconds > maxSeconds) throw new Error(`film-chunks: one frame of ${frameSeconds} s after a start of ${startSeconds} s is over the chunk limit of ${maxSeconds} s`);
  return Math.floor((maxSeconds - startSeconds) / frameSeconds);
}

/** Rising ticks as the text --only-ticks reads: runs of one step as first-last/step, the rest one by one. */
export function tickListText(ticks) {
  const parts = []; let i = 0;
  while (i < ticks.length) {
    let j = i; const step = i + 1 < ticks.length ? ticks[i + 1] - ticks[i] : 0;
    if (step > 0) while (j + 1 < ticks.length && ticks[j + 1] - ticks[j] === step) j++;
    if (j > i) { parts.push(step === 1 ? `${ticks[i]}-${ticks[j]}` : `${ticks[i]}-${ticks[j]}/${step}`); i = j + 1; } else { parts.push(String(ticks[i])); i += 1; }
  }
  return parts.join(',');
}

/**
 * The chunks of one piece of a plan (tools/film-run.mjs planFilm): the grid pass first, then the ticks in between.
 * `pieceDir` is the piece's folder in the take; a chunk's frames go to <pieceDir>/chunks/<nn>-<pass>-<first>-<last>.
 */
export function planChunks(piece, { fps, gridFps, tickHz, frameSeconds, maxSeconds = CHUNK_RULE.maxSeconds, startSeconds = CHUNK_RULE.startSeconds, pieceDir = null }) {
  const per = fps / gridFps;
  if (!Number.isInteger(per) || per < 1 || !Number.isInteger(tickHz / fps)) throw new Error(`film-chunks: ${fps} frames a second is not a whole number of frames for each of the film's ${gridFps}, on whole ticks of ${tickHz}`);
  const most = chunkFrameCount({ frameSeconds, maxSeconds, startSeconds });
  const tickOf = (k) => piece.firstTick + Math.round((k * tickHz) / fps);
  const all = Array.from({ length: piece.frames }, (_, k) => k);
  const passes = [[PASS_GRID, all.filter((k) => k % per === 0)], [PASS_BETWEEN, all.filter((k) => k % per !== 0)]];
  const at = piece.command.indexOf('--frames-dir');
  if (at < 0 || at + 1 >= piece.command.length) throw new Error(`film-chunks: piece ${piece.n} has no --frames-dir in its command`);
  const dir = pieceDir ?? piece.command[at + 1];
  const chunks = [];
  for (const [pass, frames] of passes) {
    for (let i = 0; i < frames.length; i += most) {
      const part = frames.slice(i, i + most); const ticks = part.map(tickOf); const n = chunks.length + 1;
      const folder = `chunks/${pad2(n)}-${pass}-${ticks[0]}-${ticks[ticks.length - 1]}`;
      const onlyTicks = tickListText(ticks);
      const command = [...piece.command]; command[at + 1] = join(dir, folder); command.push('--only-ticks', onlyTicks);
      chunks.push({ n, pass, frames: part, count: part.length, firstFrame: part[0], lastFrame: part[part.length - 1], firstTick: ticks[0], lastTick: ticks[ticks.length - 1], onlyTicks, folder, estimateSeconds: startSeconds + part.length * frameSeconds, command });
    }
  }
  return chunks;
}

/** Whether a piece needs chunks: more than one pass, or one run over the limit. */
export function needsChunks(piece, { fps, gridFps, frameSeconds, maxSeconds = CHUNK_RULE.maxSeconds, startSeconds = CHUNK_RULE.startSeconds }) {
  return fps !== gridFps || startSeconds + piece.frames * frameSeconds > maxSeconds;
}

/** After a chunk is drawn: its record against the plan. Returns the list of what is wrong (empty when it passes). */
export function checkChunkRecord(chunk, record, piece, plan, { kingsExpected = false, dir = null, leadInExpected = false } = {}) {
  const wrong = [];
  const want = (ok, text) => { if (!ok) wrong.push(text); };
  want(record.framesAsked === chunk.count && record.framesWritten === chunk.count, `frames asked ${record.framesAsked}, written ${record.framesWritten}, the chunk needs ${chunk.count}`);
  want(Array.isArray(record.pageErrors) && record.pageErrors.length === 0, `page errors ${Array.isArray(record.pageErrors) ? record.pageErrors.length : 'not told'}`);
  want(record.fromTick === piece.firstTick && record.ticks === piece.ticks, `the piece is ticks ${record.fromTick} on for ${record.ticks}, planned ${piece.firstTick} on for ${piece.ticks}`);
  const only = record.onlyTicks;
  want(only && Array.isArray(only.frames) && only.frames.length === chunk.count && only.frames.every((k, i) => k === chunk.frames[i]) && only.firstTick === chunk.firstTick && only.lastTick === chunk.lastTick,
    `the ticks drawn are ${only ? `${only.firstTick} to ${only.lastTick} (${only.frames?.length} frames)` : 'not told'}, planned ${chunk.firstTick} to ${chunk.lastTick} (${chunk.count} frames)`);
  want(Array.isArray(record.eyes) && record.eyes.length === 1 && record.eyes[0].name === piece.eye, `eye ${Array.isArray(record.eyes) ? record.eyes.map((e) => e.name).join(', ') : 'not told'}, planned ${piece.eye}`);
  want(record.fps === plan.fps && record.tickHz === plan.tickHz && record.size === plan.size && record.tier === plan.tier, `${record.size}, ${record.fps} frames a second, tier ${record.tier}; planned ${plan.size}, ${plan.fps}, tier ${plan.tier}`);
  want(record.cameraPlacedBy === 'tick' && record.moveFps === plan.gridFps, `the camera is placed by ${record.cameraPlacedBy ?? 'frame number'} over ${record.moveFps ?? 'its own'} frames a second; a chunk needs it by tick over ${plan.gridFps}`);
  if (kingsExpected) {
    const ps = record.pieceStart;
    want(ps && Array.isArray(ps.starts) && ps.starts.length >= 1 && ps.starts[0].tick === chunk.firstTick && ps.starts.every((s) => !s.wrong || s.wrong.length === 0), 'the piece-start rule was not applied at the chunk\'s first tick, or a king wore the wrong model at the start');
  }
  if (leadInExpected) {
    const led = record.leadIn?.draws ?? [];
    if (chunk.firstTick === piece.firstTick) want(led.length === 0, `a chunk at the piece's first tick was led in by ${led.length} draw${led.length === 1 ? '' : 's'}; it needs none`);
    else want(led.length === 1 && led[0].tick === piece.firstTick && led[0].beforeTick === chunk.firstTick && led[0].kept === false && led[0].eye === piece.eye,
      `the lead-in is ${led.length ? led.map((d) => `tick ${d.tick} before ${d.beforeTick}, eye ${d.eye}${d.kept === false ? '' : ', kept'}`).join('; ') : 'not told'}; a chunk that starts at tick ${chunk.firstTick} needs one draw at the piece's first tick ${piece.firstTick}, eye ${piece.eye}, not kept`);
  }
  if (dir) { const missing = chunk.frames.filter((k) => !existsSync(join(dir, frameName(k)))); want(missing.length === 0, `${missing.length} of the chunk's frames are not in its folder`); }
  return wrong;
}

/** A piece put together (its chunks.json): the chunks past the piece's first tick that were not led in. Empty when all were. */
export function manifestLeadInWrong(manifest, piece) {
  const rows = Array.isArray(manifest?.chunks) ? manifest.chunks : null;
  if (!rows) return ['the piece has no list of chunks'];
  return rows.filter((c) => c.firstTick !== piece.firstTick && !(Array.isArray(c.leadIn) && c.leadIn.length === 1 && c.leadIn[0].tick === piece.firstTick && c.leadIn[0].kept === false))
    .map((c) => `chunk ${c.n} (ticks ${c.firstTick} to ${c.lastTick}) was not led in by one draw at the piece's first tick ${piece.firstTick}`);
}

/**
 * Puts the chunks' frames into the piece's folder under their numbers in the piece, writes chunks.json (the tick
 * ranges and the hashes) and the piece's record.json, which tools/film-run.mjs then checks as it checks any piece.
 */
export function assemblePiece({ pieceDir, piece, plan, chunks, frameSeconds, maxSeconds = CHUNK_RULE.maxSeconds, startSeconds = CHUNK_RULE.startSeconds }) {
  const records = chunks.map((c) => readJson(join(pieceDir, c.folder, 'record.json')));
  const seen = new Set(); const seconds = new Array(piece.frames).fill(null); const rows = [];
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i]; const r = records[i]; const from = join(pieceDir, c.folder); const hashes = [];
    c.frames.forEach((k, j) => {
      if (seen.has(k)) throw new Error(`film-chunks: frame ${k} of piece ${piece.n} is in two chunks`);
      seen.add(k);
      const src = join(from, frameName(k)); const dst = join(pieceDir, frameName(k));
      if (existsSync(dst)) rmSync(dst);
      try { linkSync(src, dst); } catch { copyFileSync(src, dst); }
      hashes.push({ frame: k, tick: piece.firstTick + Math.round((k * plan.tickHz) / plan.fps), sha256: sha256(readFileSync(dst)) });
      seconds[k] = Array.isArray(r.secondsOfEachFrame) ? r.secondsOfEachFrame[j] ?? null : null;
    });
    rows.push({ n: c.n, pass: c.pass, folder: c.folder, onlyTicks: c.onlyTicks, firstTick: c.firstTick, lastTick: c.lastTick, frames: c.count, firstFrame: c.firstFrame, lastFrame: c.lastFrame,
      plannedSeconds: c.estimateSeconds, wallSeconds: r.wallSeconds ?? null, recordSha256: sha256(readFileSync(join(from, 'record.json'))), pieceStart: r.pieceStart?.starts ?? null, leadIn: r.leadIn?.draws ?? null, frameSha256: hashes });
  }
  if (seen.size !== piece.frames) throw new Error(`film-chunks: the chunks of piece ${piece.n} hold ${seen.size} frames, the piece needs ${piece.frames}`);
  const manifest = {
    what: 'a piece drawn in chunks (Order 495cf(b)): tools/record-walk.mjs --only-ticks, one run a chunk',
    piece: piece.n, shot: piece.shot, eye: piece.eye, firstTick: piece.firstTick, lastFrameTick: piece.lastFrameTick, frames: piece.frames,
    framesASecond: plan.fps, filmFramesASecond: plan.gridFps, size: plan.size, tier: plan.tier,
    rule: { maxChunkSeconds: maxSeconds, startSeconds, frameSeconds, frameSecondsSays: 'the frame time given to the runner as MEASURED on the head, size, tier and machine recorded' },
    order: 'the pass of the film\'s own frames a second first, then the ticks in between',
    chunks: rows,
  };
  writeFileSync(join(pieceDir, 'chunks.json'), JSON.stringify(manifest, null, 1) + '\n');
  const first = records[chunks.findIndex((c) => c.frames.includes(0))]; const last = records[chunks.findIndex((c) => c.frames.includes(piece.frames - 1))];
  const timed = seconds.filter((s) => Number.isFinite(s)); const sorted = [...timed].sort((x, y) => x - y); const r3 = (v) => Math.round(v * 1000) / 1000;
  const record = {
    ...first,
    what: 'tools/film-run.mjs: a piece drawn in chunks (tools/record-walk.mjs --only-ticks); see chunks.json',
    command: null, onlyTicks: null,
    chunked: { manifest: 'chunks.json', chunks: chunks.length, commands: chunks.map((c, i) => records[i].command ?? null) },
    framesAsked: piece.frames, framesWritten: seen.size,
    startState: first.startState, endState: last.endState,
    eyes: (first.eyes ?? []).map((e, i) => ({ ...e, firstCamera: e.firstCamera ?? null, lastCamera: last.eyes?.[i]?.lastCamera ?? null })),
    pieceStart: first.pieceStart ? { ...first.pieceStart, starts: records.flatMap((r) => r.pieceStart?.starts ?? []) } : null,
    secondsPerFrame: timed.length ? { mean: r3(timed.reduce((x, y) => x + y, 0) / timed.length), median: r3(sorted[Math.floor(sorted.length / 2)]), min: r3(sorted[0]), max: r3(sorted[sorted.length - 1]), first: r3(seconds[0] ?? timed[0]) } : null,
    secondsOfEachFrame: seconds,
    wallSeconds: r3(records.reduce((x, r) => x + (r.wallSeconds ?? 0), 0)),
    pageErrors: records.flatMap((r) => r.pageErrors ?? []),
    rawFrames: first.rawFrames ? { ...first.rawFrames, folder: pieceDir.slice(pieceDir.lastIndexOf('/') + 1), files: seen.size } : null,
  };
  writeFileSync(join(pieceDir, 'record.json'), JSON.stringify(record, null, 1) + '\n');
  return { manifest, record, records };
}

/** Makes the folder a chunk is drawn into, empty. */
export function freshChunkDir(dir) {
  if (existsSync(dir)) rmSync(dir, { recursive: true });
  mkdirSync(dir, { recursive: true });
}
