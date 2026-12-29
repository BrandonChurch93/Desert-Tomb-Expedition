#!/usr/bin/env node
// node tools/record-walk.mjs --ticks 300 --size 1920x1080 --fps 60 --tier rough --out <file.mp4>
//                            [--from-tick N] [--frames-dir <dir>] [--seed N]
//                            [--camera <name> | --cuts <tick:name,...>] [--camera-file <file.json>]
//                            [--kings-schedule <file.json>]
//
// Records the first-person walk of the built page as a silent clip, one frame at a time, so no frame is dropped
// (Job 494zx, Ruling 538xy). The page is opened in capture mode (scene blockout): its full-route performer stands at
// the Dig Camp start at tick 0. For each frame the walk is stepped to that frame's tick, drawn once, and the drawn
// pixels are read back whole. Nothing is drawn over a frame.
//
//   --ticks      game ticks the clip covers (config clock.tickHz ticks a second)
//   --size       WIDTHxHEIGHT of every frame
//   --fps        frames a second of the clip; frame k shows tick from-tick + round(k * tickHz / fps)
//   --tier       rough, preview or film (config tiers)
//   --out        the clip: H.264 in an MP4, no sound stream (needs ffmpeg with libx264 on the machine)
//   --from-tick  the tick of the first frame (default 0); the walk is stepped there undrawn, so a long take can be
//                recorded in parts and joined
//   --frames-dir raw-frames mode: every frame is written there as frame-000000.png, to be encoded later
//                (with --out as well, both are written; with --frames-dir alone, ffmpeg is not needed)
//
//   --camera     the eye every frame is drawn through (Order 495ar): walker (the default: the walker's own eye, the
//                recorder as it was) or a named film camera of src/capture/filmShots.ts (S01 to S13b), or a name of
//                the --camera-file. A film camera runs its whole move over the piece: its start at the first frame,
//                its end at the last frame of the piece drawn at film.fps (Ruling 538zy: the camera is placed by
//                tick, never by frame number; a clip of more frames a second holds the end on the ticks after it)
//   --cuts       several eyes in one run, as tick:name pairs in rising tick order, for example
//                7920:walker,7980:S04,8040:walker. Each holds from its tick to the tick before the next one; the first
//                tick must be --from-tick. A film camera runs its whole move over its own stretch
//   --move-fps   the frames a second whose frames a camera's move spans (default: config film.fps)
//   --only-ticks draw only these ticks of the piece (Order 495cf(b), a chunk): single ticks and ranges
//                first-last/step, rising, for example 7920-8128/2,8130. The piece stays what --from-tick, --ticks and
//                --fps make it (its frames, its eyes, each camera's move); the run starts by the piece-start rule at
//                the first tick listed, steps the walk undrawn over the ticks left out, and names each frame by its
//                number in the piece. Raw frames only (--frames-dir)
//                A run whose first tick lies past the first frame its page draws in the one run of the piece
//                draws that frame once first, at its tick and with its eye, and keeps nothing of it (the lead-in)
//   --no-words   a film take (Order 197): the game's floating words (take lines, door-seal lines, the door-hold line)
//                are not drawn; the page is told so each time it opens (window.__DTE__.setWorldWords(false)), the
//                run stops if the page does not answer that they are off, and the record says so. Without this flag
//                the words are drawn as the game draws them
//   --film-fill  a film take (Order 200): the film's fill light at this strength (a number above 0), for a shot the
//                walk shows before it lights the room; the page is told so each time it opens
//                (window.__DTE__.setFilmFill), the run stops if the page does not answer that strength, and the
//                record says so. Without this flag no light is added: the room is as dark as the game has it
//   --move-part  a:b (Order 200): the piece shows the part a to b of its camera's move (0 its start, 1 its end)
//                instead of the whole move, so the shots of one camera can share one move and not each start it
//                again. With one camera only (--camera, not --cuts)
//   --camera-file a JSON file of proposed cameras ({ "cameras": [{ "id", "startPos", "endPos", "startLookAt",
//                "endLookAt", "vfovDeg" }] }), sampled by the same rule as the film cameras; a name found there wins
//
//   --kings-schedule the piece-start rule (Order 495aw): a schedule written by tools/film-kings-scout.mjs. On the way
//                to the first tick (and to the tick of a page opened afresh) the walk is drawn, unrecorded and through
//                the walker's eye, at the ticks the schedule gives, so every Gallery king wears the model a run that
//                draws every tick has there; the kings' table of the page is then read, and the piece is refused if a
//                king wears another model (tools/lib/film-kings.mjs). Without this flag the run-up draws nothing, as
//                it always did
//
// The way back to the walker's eye: the page has no call that takes a set camera off again, so when a stretch at the
// walker's eye follows a film camera the page is opened afresh and the walk is stepped, undrawn, to that tick. The
// walk is the same at every tick however it was reached, so those frames are the ones a run at the walker's eye
// alone draws.
//
// Launch flags come from outside: DTE_CHROMIUM_ARGS (space-separated) is added after the repo's own flags of
// tools/lib/browser.mjs, so a switch given there wins; DTE_CHROMIUM_DROP_ARGS (space-separated) names flags of the
// repo's own list to leave out of this one launch; DTE_CHROMIUM names another browser (tools/lib/browser.mjs).
// With none of them set, the software path of the repo is used unchanged. The log and the record name the WebGL
// renderer, so a run shows what it drew on.
//
// Beside the output a record is written (<out>.record.json, or record.json in the frames folder): the command, the
// page code, frames asked and frames written, the tick of each end, seconds a frame, and the file's sha256.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHROMIUM_FLAGS, launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { loadConfig } from './lib/config.mjs';
import { baseRecord, checkDisk, codeHash, writeJson } from './lib/record.mjs';
import { args, nowS, parseSize, writePng } from './lib/session.mjs';
import { kingsMismatch, kingsStartRule, readKingsSchedule } from './lib/film-kings.mjs';

export const RECORDER_GUARD_EXIT_CODE = 4;

/** True iff buf is non-empty and every byte is 0 (RGBA including alpha). */
export function isAllZeroPixels(buf) {
  if (!buf || buf.length === 0) return false;
  for (let i = 0; i < buf.length; i++) if (buf[i] !== 0) return false;
  return true;
}

export function readMemAvailableMb() {
  try {
    const m = /MemAvailable:\s+(\d+)\s+kB/.exec(readFileSync('/proc/meminfo', 'utf8'));
    return m ? Math.floor(Number(m[1]) / 1024) : null;
  } catch { return null; }
}

/** In-recorder read-back guard (Order 495dd Step 2): all-zero always on; --min-draw-seconds optional. No retry. */
export function checkReadbackGuard({ data, frameIndex, tick, drawSeconds, minDrawSeconds = null, memAvailableMb = readMemAvailableMb(), contextLost = null }) {
  const memText = memAvailableMb === null ? 'UNKNOWN' : `${memAvailableMb} MB`;
  const ctxText = contextLost === null ? 'UNKNOWN' : String(contextLost);
  if (isAllZeroPixels(data)) {
    return {
      ok: false, reason: 'all-zero', code: RECORDER_GUARD_EXIT_CODE,
      message: `record-walk: GUARD STOP (all-zero readback): frame ${frameIndex}, tick ${tick}, draw ${drawSeconds.toFixed(3)} s, MemAvailable ${memText}, gl.isContextLost()=${ctxText}`,
    };
  }
  if (minDrawSeconds !== null && drawSeconds < minDrawSeconds) {
    return {
      ok: false, reason: 'fast-draw', code: RECORDER_GUARD_EXIT_CODE,
      message: `record-walk: GUARD STOP (draw ${drawSeconds.toFixed(3)} s < floor ${minDrawSeconds} s): frame ${frameIndex}, tick ${tick}, MemAvailable ${memText}, gl.isContextLost()=${ctxText}`,
    };
  }
  return { ok: true };
}

/** The tick each frame shows: frame k shows fromTick + round(k * tickHz / fps); frames = round(ticks * fps / tickHz). */
export function planFrames({ ticks, fps, tickHz, fromTick = 0 }) {
  for (const [name, v] of [['ticks', ticks], ['fps', fps], ['tickHz', tickHz]]) {
    if (!Number.isFinite(v) || v <= 0) throw new Error(`record-walk: ${name} must be a number above 0 (got ${v})`);
  }
  if (!Number.isInteger(fromTick) || fromTick < 0) throw new Error(`record-walk: --from-tick must be a whole number, 0 or more (got ${fromTick})`);
  const frames = Math.round((ticks * fps) / tickHz);
  if (frames < 1) throw new Error(`record-walk: ${ticks} ticks at ${fps} frames a second give no frame`);
  return Array.from({ length: frames }, (_, k) => fromTick + Math.round((k * tickHz) / fps));
}

/** The ticks of --only-ticks: single ticks and ranges first-last/step, rising. */
export function parseTickList(text) {
  const ticks = [];
  for (const part of String(text).split(',')) {
    const m = /^(\d+)(?:-(\d+)(?:\/(\d+))?)?$/.exec(part.trim());
    if (!m) throw new Error(`record-walk: --only-ticks wants ticks and ranges first-last/step, for example 7920-8128/2,8130 (got "${part}")`);
    const first = Number(m[1]); const last = m[2] === undefined ? first : Number(m[2]); const step = m[3] === undefined ? 1 : Number(m[3]);
    if (last < first || step < 1) throw new Error(`record-walk: the --only-ticks range "${part}" does not rise`);
    for (let t = first; t <= last; t += step) ticks.push(t);
  }
  for (let i = 1; i < ticks.length; i++) if (ticks[i] <= ticks[i - 1]) throw new Error(`record-walk: --only-ticks must rise (${ticks[i - 1]} then ${ticks[i]})`);
  return ticks;
}

/**
 * The frame at which the page that draws frame k makes its first draw in the one run of the piece: the piece's first
 * frame, or the first frame of the latest cut back to the walker's eye (the page opens afresh there).
 *
 * A run that starts alone at a later frame makes one draw there first, never kept: the lead-in (Order 495cf(b), the
 * Lead's mail of 5:59 PM Dec 24, point 4). Some of what a page draws is settled at its first draw and kept; MEASURED on
 * piece 12 (S04), a page that drew first at a later tick stood up to 59 pixels of 320x180 off the one run, by 1 of
 * 255, on every frame after, and a page that drew first at the piece's first tick stood 0 off.
 */
export function pageFirstFrame(cuts, k) {
  let first = cuts[0].firstFrame; let cameraSet = false;
  for (const c of cuts) {
    if (c.firstFrame > k) break;
    if (c.name !== WALKER_EYE) cameraSet = true;
    else if (cameraSet) { first = c.firstFrame; cameraSet = false; }
  }
  return first;
}

/** The lead-in of a run whose first drawn frame is k: the frame and tick of the one discarded draw, or null when k is the page's own first frame. */
export function leadInFor(cuts, plan, k) {
  const f = pageFirstFrame(cuts, k);
  return f < k ? { frame: f, tick: plan[f] } : null;
}

/** The frames of the plan a run draws: all of them, or those whose ticks --only-ticks lists (each must be a frame's tick). */
export function pickFrames(plan, onlyTicks = null) {
  if (!onlyTicks) return plan.map((_, k) => k);
  const at = new Map(); plan.forEach((t, k) => { if (!at.has(t)) at.set(t, k); });
  const missing = onlyTicks.filter((t) => !at.has(t));
  if (missing.length) throw new Error(`record-walk: --only-ticks names ${missing.length} tick${missing.length === 1 ? '' : 's'} the piece shows no frame at (${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ', ...' : ''}); its frames stand at ticks ${plan[0]} to ${plan[plan.length - 1]}`);
  return onlyTicks.map((t) => at.get(t));
}

export const WALKER_EYE = 'walker';

/**
 * The stretches of a piece, one for each eye: `--camera name` is one stretch over all frames, `--cuts tick:name,...`
 * is one for each pair. Each stretch holds the frames (indices into `plan`) it covers; a stretch with no frame is an error.
 */
export function planCuts({ plan, camera, cuts, movePlan = plan }) {
  if (camera !== undefined && cuts !== undefined) throw new Error('record-walk: give --camera or --cuts, not both');
  const first = plan[0]; const last = plan[plan.length - 1];
  let pairs;
  if (cuts === undefined) pairs = [{ tick: first, name: String(camera ?? WALKER_EYE) }];
  else {
    pairs = String(cuts).split(',').map((part) => {
      const m = /^(\d+):([A-Za-z0-9_.-]+)$/.exec(part.trim());
      if (!m) throw new Error(`record-walk: --cuts wants tick:name pairs, for example 7920:walker,7980:S04 (got "${part}")`);
      return { tick: Number(m[1]), name: m[2] };
    });
    if (pairs[0].tick !== first) throw new Error(`record-walk: the first cut must stand at the first frame's tick ${first} (got ${pairs[0].tick})`);
    for (let i = 1; i < pairs.length; i++) {
      if (pairs[i].tick <= pairs[i - 1].tick) throw new Error(`record-walk: --cuts ticks must rise (${pairs[i - 1].tick} then ${pairs[i].tick})`);
    }
    if (pairs[pairs.length - 1].tick > last) throw new Error(`record-walk: the cut at tick ${pairs[pairs.length - 1].tick} lies past the last frame's tick ${last}`);
  }
  return pairs.map((c, i) => {
    const until = i + 1 < pairs.length ? pairs[i + 1].tick : Infinity;
    const frames = []; for (let k = 0; k < plan.length; k++) if (plan[k] >= c.tick && plan[k] < until) frames.push(k);
    if (!frames.length) throw new Error(`record-walk: the cut ${c.tick}:${c.name} holds no frame`);
    // Ruling 538zy: a camera's move spans the ticks this stretch shows when drawn at the move's own frames a second.
    const grid = movePlan.filter((t) => t >= c.tick && t < until);
    const moveFirstTick = grid.length ? grid[0] : plan[frames[0]]; const moveLastTick = grid.length ? grid[grid.length - 1] : moveFirstTick;
    return { name: c.name, fromTick: c.tick, firstFrame: frames[0], lastFrame: frames[frames.length - 1], firstTick: plan[frames[0]], lastTick: plan[frames[frames.length - 1]], frames: frames.length, moveFirstTick, moveLastTick };
  });
}

/**
 * How far along its move a film camera stands at a tick (Ruling 538zy): 0 at the stretch's first move tick, 1 at its
 * last, held at 0 before and at 1 after (0 for a span of one tick). A function of the tick alone, so a tick shows the
 * same camera at any frames a second. At the move's own frames a second this is, bit for bit, the old rule by frame
 * number: (k - firstFrame) / (lastFrame - firstFrame).
 */
export function moveT(cut, tick) {
  const span = cut.moveLastTick - cut.moveFirstTick;
  if (!(span > 0)) return 0;
  const t = (tick - cut.moveFirstTick) / span;
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

/** Order 200: --move-part a:b, the part of a camera's move one piece shows; 0 <= a < b <= 1. */
export function parseMovePart(text) {
  const m = /^(0|1|0?\.\d+):(0|1|0?\.\d+)$/.exec(String(text).trim());
  const a = m ? Number(m[1]) : NaN; const b = m ? Number(m[2]) : NaN;
  if (!m || !(a >= 0 && b <= 1 && a < b)) throw new Error(`record-walk: --move-part wants a:b with 0 <= a < b <= 1, for example 0:0.5 (got "${text}")`);
  return [a, b];
}

/** Order 200: where along the whole move a piece stands that shows only a part of it; without a part, t itself (bit for bit). */
export function partT(part, t) {
  return part ? part[0] + (part[1] - part[0]) * t : t;
}

/** The ticks a camera's move is laid over: the frames of the same ticks drawn at moveFps (at least one). */
export function planMoveTicks({ ticks, moveFps, tickHz, fromTick = 0 }) {
  if (!Number.isFinite(moveFps) || moveFps <= 0) throw new Error(`record-walk: --move-fps must be a number above 0 (got ${moveFps})`);
  const frames = Math.max(1, Math.round((ticks * moveFps) / tickHz));
  return Array.from({ length: frames }, (_, k) => fromTick + Math.round((k * tickHz) / moveFps));
}

/** A camera of the --camera-file at t in [0, 1]: the rule of sampleFilmShotCamera in src/capture/filmShots.ts (an eased straight move). */
export function sampleFileCamera(spec, t) {
  const x = Math.max(0, Math.min(1, t)); const s = x * x * (3 - 2 * x);
  const lerp = (a, b) => (s === 0 ? a : s === 1 ? b : a + (b - a) * s);
  const v = (a, b) => [lerp(a[0], b[0]), lerp(a[1], b[1]), lerp(a[2], b[2])];
  return { t: x, pos: v(spec.startPos, spec.endPos), lookAt: v(spec.startLookAt, spec.endLookAt), vfovDeg: spec.vfovDeg };
}

/** The cameras of a --camera-file by id; each needs its two ends, its two targets and its lens. */
export function readCameraFile(path) {
  const doc = JSON.parse(readFileSync(path, 'utf8'));
  const list = Array.isArray(doc) ? doc : doc.cameras;
  if (!Array.isArray(list)) throw new Error(`record-walk: ${path} holds no "cameras" list`);
  const byId = new Map();
  const is3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n));
  for (const c of list) {
    if (!c || typeof c.id !== 'string' || !is3(c.startPos) || !is3(c.endPos) || !is3(c.startLookAt) || !is3(c.endLookAt) || !Number.isFinite(c.vfovDeg)) {
      throw new Error(`record-walk: a camera of ${path} lacks id, startPos, endPos, startLookAt, endLookAt or vfovDeg (${JSON.stringify(c?.id)})`);
    }
    if (c.id === WALKER_EYE || byId.has(c.id)) throw new Error(`record-walk: camera name "${c.id}" of ${path} is taken`);
    byId.set(c.id, c);
  }
  return byId;
}

/** Launch flags handed in from outside (DTE_CHROMIUM_ARGS, space-separated). None when unset. */
export function outsideLaunchArgs(env = process.env) {
  return String(env.DTE_CHROMIUM_ARGS || '').split(/\s+/).filter(Boolean);
}

/** Flags of the repo's own list to leave out of this launch (DTE_CHROMIUM_DROP_ARGS, space-separated). None when unset. */
export function droppedLaunchArgs(env = process.env) {
  return String(env.DTE_CHROMIUM_DROP_ARGS || '').split(/\s+/).filter(Boolean);
}

/** The ffmpeg arguments of the clip: raw RGBA frames in, H.264 in an MP4 out, no sound stream. */
export function encoderArgs(outPath, width, height, fps) {
  return [
    '-y', '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', `${width}x${height}`, '-framerate', String(fps),
    '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', outPath,
  ];
}

function openEncoder(outPath, width, height, fps) {
  const proc = spawn('ffmpeg', encoderArgs(outPath, width, height, fps), { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = '';
  proc.stderr.on('data', (c) => { err = (err + c.toString()).slice(-4000); });
  const done = new Promise((ok, no) => {
    proc.on('error', (e) => no(new Error(`ffmpeg could not be started (${e.message}); use --frames-dir for raw frames`)));
    proc.on('close', (code) => (code === 0 ? ok() : no(new Error(`ffmpeg exited ${code}: ${err.slice(-600)}`))));
  });
  done.catch(() => {});
  return {
    writeFrame: (buf) => new Promise((ok, no) => {
      proc.stdin.write(buf, (e) => (e ? no(e) : ok()));
    }),
    async finish() { proc.stdin.end(); await done; },
  };
}

const sha256File = (path) => new Promise((ok, no) => {
  const h = createHash('sha256');
  createReadStream(path).on('data', (d) => h.update(d)).on('error', no).on('end', () => ok(h.digest('hex')));
});

export async function main(argv = process.argv.slice(2)) {
  const a = args(argv);
  const config = loadConfig({ quiet: true });
  const tickHz = Number(config.clock.tickHz);
  const size = parseSize(a.size, null);
  if (!size) throw new Error('record-walk: --size WIDTHxHEIGHT is needed, for example --size 1920x1080');
  const fps = Number(a.fps ?? 60);
  const ticks = Number(a.ticks);
  const fromTick = Number(a['from-tick'] ?? 0);
  const tier = String(a.tier || 'rough');
  if (!config.tiers[tier] || typeof config.tiers[tier] !== 'object') throw new Error(`record-walk: --tier ${tier} is not a tier of the config`);
  const seed = a.seed !== undefined ? Number(a.seed) : null;
  const outPath = a.out ? resolve(String(a.out)) : null;
  const framesDir = a['frames-dir'] ? resolve(String(a['frames-dir'])) : null;
  if (!outPath && !framesDir) throw new Error('record-walk: give --out <file.mp4>, --frames-dir <dir>, or both');
  const plan = planFrames({ ticks, fps, tickHz, fromTick });
  const moveFps = Number(a['move-fps'] ?? config.film?.fps ?? fps);
  const cuts = planCuts({ plan, camera: a.camera, cuts: a.cuts, movePlan: moveFps === fps ? plan : planMoveTicks({ ticks, moveFps, tickHz, fromTick }) });
  const onlyTicks = a['only-ticks'] !== undefined ? parseTickList(a['only-ticks']) : null;
  if (onlyTicks && outPath) throw new Error('record-walk: --only-ticks writes raw frames only: give --frames-dir, not --out');
  const drawn = pickFrames(plan, onlyTicks); const firstDrawn = drawn[0]; const lastDrawn = drawn[drawn.length - 1];
  const cameraFile = a['camera-file'] ? resolve(String(a['camera-file'])) : null;
  const fileCameras = cameraFile ? readCameraFile(cameraFile) : new Map();
  const anyCamera = cuts.some((c) => c.name !== WALKER_EYE);
  const kingsSchedule = a['kings-schedule'] ? readKingsSchedule(resolve(String(a['kings-schedule']))) : null;
  const noWords = a['no-words'] === true;
  if (a['no-words'] !== undefined && !noWords) throw new Error(`record-walk: --no-words takes no value (got "${a['no-words']}")`);
  const filmFill = a['film-fill'] !== undefined ? Number(a['film-fill']) : null;
  if (filmFill !== null && !(Number.isFinite(filmFill) && filmFill > 0)) throw new Error(`record-walk: --film-fill must be a number above 0 (got "${a['film-fill']}")`);
  const movePart = a['move-part'] !== undefined ? parseMovePart(a['move-part']) : null;
  if (movePart && (a.cuts !== undefined || !anyCamera)) throw new Error('record-walk: --move-part goes with one film camera (--camera <name>), not with --cuts or the walker\'s eye');
  const minDrawSeconds = a['min-draw-seconds'] !== undefined ? Number(a['min-draw-seconds']) : null;
  if (minDrawSeconds !== null && (!Number.isFinite(minDrawSeconds) || minDrawSeconds <= 0)) {
    throw new Error(`record-walk: --min-draw-seconds must be a positive number (got ${a['min-draw-seconds']})`);
  }
  const pieceStarts = []; const leadIns = [];
  if (outPath) mkdirSync(dirname(outPath), { recursive: true });
  if (framesDir) mkdirSync(framesDir, { recursive: true });

  checkDisk(config, 0);
  const code = codeHash();
  const rebuilt = await ensureBuiltAsync(code, { quiet: false });
  const server = await serveDist({ ensureFresh: false, code });
  const extraArgs = outsideLaunchArgs();
  const dropped = droppedLaunchArgs();
  // Only for this process: the list in tools/lib/browser.mjs is not edited.
  for (const flag of dropped) { const at = CHROMIUM_FLAGS.indexOf(flag); if (at >= 0) CHROMIUM_FLAGS.splice(at, 1); }
  const launchFlags = [...CHROMIUM_FLAGS, ...extraArgs];
  const b = await launch({ width: Math.min(size.width, 1920), height: Math.min(size.height, 1080), extraArgs });
  const page = b.page;
  const call = (name, ...aa) => page.evaluate(([n, x]) => window.__DTE__[n](...x), [name, aa]);
  const pixels = async () => {
    const chunk = 6 * 1024 * 1024; let from = 0; let length = Infinity; let width = 0; let height = 0; const parts = [];
    while (from < length) {
      const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]);
      length = r.length; width = r.width; height = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to;
    }
    return { width, height, data: Buffer.concat(parts) };
  };
  const tStart = nowS();
  const seconds = [];
  let written = 0; let enc = null; let startState = null; let endState = null; let renderer = 'UNKNOWN'; let guardFail = null;
  try {
    const openWalk = async () => {
      await page.goto(`${server.url}?mode=capture&tier=${tier}&scene=blockout${seed === null ? '' : `&seed=${seed}`}`);
      await page.evaluate(() => window.__DTE__.ready);
      await call('setFormat', size.width, size.height, fps);
      if (filmFill !== null) {
        const held = await page.evaluate((v) => (typeof window.__DTE__.setFilmFill === 'function' ? window.__DTE__.setFilmFill(v) : 'no setFilmFill in this page'), filmFill);
        if (held !== filmFill) throw new Error(`record-walk: --film-fill: the page did not set the fill light to ${filmFill} (it answered ${JSON.stringify(held)})`);
      }
      if (noWords) {
        const shown = await page.evaluate(() => (typeof window.__DTE__.setWorldWords === 'function' ? window.__DTE__.setWorldWords(false) : 'no setWorldWords in this page'));
        if (shown !== false) throw new Error(`record-walk: --no-words: the page did not turn the floating words off (it answered ${JSON.stringify(shown)})`);
      }
    };
    await openWalk();
    try {
      renderer = await page.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 'no webgl2';
        const x = gl.getExtension('WEBGL_debug_renderer_info');
        const r = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        return String(r);
      });
    } catch { /* stays UNKNOWN */ }
    const info = await call('info');
    console.log(`record-walk: page code ${code.slice(0, 12)}${rebuilt ? ' (rebuilt)' : ''}; ${size.width}x${size.height}, ${fps} frames a second, tier ${tier} (${info.samples} samples a frame); ${plan.length} frames for ticks ${plan[0]} to ${plan[plan.length - 1]}; renderer ${renderer}; outside launch flags ${extraArgs.length ? extraArgs.join(' ') : 'none'}; left out ${dropped.length ? dropped.join(' ') : 'none'}`);

    let tick = (await call('state')).tick;
    if (tick !== 0) throw new Error(`record-walk: the walk opens at tick ${tick}, not 0`);
    // Order 495bo: the scene is told of every tick. The page's `step` hands the walk's state to the scene once, at
    // the end of a call; since Ruling 538zl the scene of a stepped capture page keeps the walk's time, and what it
    // notes at a tick (the moment the Gallery's small scorpions start to run, for one) would otherwise hang on how
    // the steps were cut and on what was drawn before. One tick a call: the same scene at a tick, whatever came before.
    const stepTicks = (count) => page.evaluate((n) => { let t = -1; for (let i = 0; i < n; i++) t = window.__DTE__.step(1); return t; }, count);
    // To a tick, undrawn.
    const stepTo = async (target) => { while (tick < target) { const n = Math.min(600, target - tick); await stepTicks(n); tick += n; } };
    // The piece-start rule: with a kings' schedule, the way to a first tick draws (unrecorded, at the walker's eye)
    // where the schedule says, then checks the kings' table. Without one it is the undrawn run-up, unchanged.
    // The lead-in: a run that starts alone past its page's first frame draws that first frame once, at its tick and
    // with its eye, as the one run does, and keeps nothing of it: no pixels are read, no file is written.
    let cameraSet = false;
    // The one place a film camera is set for frame k of the piece: for a frame that is kept and for the lead-in alike.
    const setEye = async (cut, k) => {
      const t = moveT(cut, plan[k]);
      const at = partT(movePart, t); // Order 200: the part of the move this piece shows; without --move-part, t itself
      const cam = fileCameras.has(cut.name) ? sampleFileCamera(fileCameras.get(cut.name), at) : await call('filmCamera', cut.name, at);
      if (!cam) throw new Error(`record-walk: no camera is named "${cut.name}" (frame ${k}, tick ${plan[k]})`);
      await call('setCamera', cam.pos, cam.lookAt, cam.vfovDeg);
      cameraSet = true;
      return cam;
    };
    const drawLeadIn = async (lead, target) => {
      await stepTo(lead.tick);
      const t0 = nowS();
      const c = cuts.find((x) => lead.frame >= x.firstFrame && lead.frame <= x.lastFrame);
      if (c.name !== WALKER_EYE) await setEye(c, lead.frame);
      await call('draw');
      const row = { tick: lead.tick, frame: lead.frame, eye: c.name, beforeTick: target, kept: false, seconds: Math.round((nowS() - t0) * 1000) / 1000 };
      leadIns.push(row);
      console.log(`record-walk: lead-in before tick ${target}: one draw at tick ${lead.tick} (the page's first frame in the one run, eye ${c.name}), not kept; ${row.seconds.toFixed(3)} s`);
    };
    const runUpTo = async (target) => {
      const lead = leadInFor(cuts, plan, plan.indexOf(target));
      if (!kingsSchedule) { if (lead) await drawLeadIn(lead, target); await stepTo(target); return; }
      const readKings = () => page.evaluate(() => (typeof window.__DTE_KING_LOD_STATE__ === 'function' ? window.__DTE_KING_LOD_STATE__() : []));
      // The tier the table reads as the page opens decides: rough follows the schedule, any other tier is all full models.
      const want = kingsStartRule(kingsSchedule, target, (await readKings()).map((k) => k.tier));
      // In tick order: the warm-up draws before the lead-in's tick, the lead-in, the warm-up draws from it on. The
      // kings' table is checked below as ever, so a lead-in that moved a king's model stops the run.
      let led = !lead;
      for (const w of want.warmTicks) { if (!led && w >= lead.tick) { await drawLeadIn(lead, target); led = true; } await stepTo(w); await call('draw'); }
      if (!led) await drawLeadIn(lead, target);
      await stepTo(target);
      const start = { tick: target, covered: want.covered, warmTicks: want.warmTicks, by: want.by, tableTierAtOpen: want.tableTier, leadInTick: lead ? lead.tick : null };
      if (!want.covered) start.why = want.why;
      else {
        const table = await readKings();
        start.kings = table.length; start.onLighterModel = table.filter((k) => k.isLow).length; start.tableTier = [...new Set(table.map((k) => k.tier))];
        start.wrong = kingsMismatch(want.isLow, table);
        if (start.tableTier.join(', ') !== want.tableTier) throw new Error(`record-walk: the kings' table read tier ${want.tableTier} as the page opened and reads ${start.tableTier.join(', ') || 'nothing'} at tick ${target}`);
      }
      pieceStarts.push(start);
      console.log(`record-walk: piece start at tick ${target}: ${want.warmTicks.length} warm-up draws${want.covered ? `; ${start.kings} kings, ${start.onLighterModel} on the lighter model; ${start.wrong.length ? 'NOT as the continuous run has them' : want.by === 'tier' ? `all on the full model, as tier ${want.tableTier} keeps them` : 'as the schedule has them'}` : `; ${want.why}`}`);
      if (want.covered && start.wrong.length) throw new Error(`record-walk: at tick ${target} these kings do not wear the model the continuous run has: ${start.wrong.map((x) => `${x.id} (schedule ${x.expected}, page ${x.read})`).join(', ')}`);
    };
    await runUpTo(plan[firstDrawn]);
    // The eyes of this run. The film cameras are asked of the page only when one is named, so a run at the walker's
    // eye makes the calls it always made.
    if (anyCamera) {
      const known = new Set((await call('filmCameras')).map((c) => c.id));
      for (const c of cuts) {
        if (c.name === WALKER_EYE) { c.source = 'the walker\'s eye'; continue; }
        if (fileCameras.has(c.name)) c.source = `camera file ${cameraFile.slice(cameraFile.lastIndexOf('/') + 1)}`;
        else if (known.has(c.name)) c.source = 'src/capture/filmShots.ts';
        else throw new Error(`record-walk: no camera is named "${c.name}"; the film cameras are ${[...known].join(', ')}${fileCameras.size ? `; the camera file holds ${[...fileCameras.keys()].join(', ')}` : ''}; the walker's eye is "${WALKER_EYE}"`);
      }
      console.log(`record-walk: eyes ${cuts.map((c) => `${c.name} for ticks ${c.firstTick} to ${c.lastTick} (${c.frames} frames, ${c.source})`).join('; ')}`);
    }
    let cut = cuts[0];
    const snap = async () => { const s = await call('state'); return { tick: s.tick, stateId: s.stateId, areaId: s.areaId, walker: [s.walker.x, s.walker.y, s.walker.z] }; };
    startState = await snap();
    if (startState.tick !== plan[firstDrawn]) throw new Error(`record-walk: the walk stands at tick ${startState.tick}, the first frame asks tick ${plan[firstDrawn]}`);

    if (outPath) enc = openEncoder(outPath, size.width, size.height, fps);
    for (const k of drawn) {
      const t0 = nowS();
      if (k > cut.lastFrame) {
        while (k > cut.lastFrame) cut = cuts[cuts.indexOf(cut) + 1];
        if (cut.name === WALKER_EYE && cameraSet) {
          // Back to the walker's eye: the page opened afresh, the walk stepped undrawn to this frame's tick.
          await openWalk();
          tick = (await call('state')).tick;
          if (tick !== 0) throw new Error(`record-walk: the walk opens at tick ${tick}, not 0`);
          cameraSet = false;
          await runUpTo(plan[k]);
          cut.pageOpenedAfresh = true;
        }
      }
      if (plan[k] > tick) { await stepTicks(plan[k] - tick); tick = plan[k]; }
      if (cut.name !== WALKER_EYE) {
        const cam = await setEye(cut, k);
        if (k === cut.firstFrame) cut.firstCamera = { pos: cam.pos, lookAt: cam.lookAt, vfovDeg: cam.vfovDeg };
        if (k === cut.lastFrame) cut.lastCamera = { pos: cam.pos, lookAt: cam.lookAt, vfovDeg: cam.vfovDeg };
      }
      await call('draw');
      const px = await pixels();
      if (px.width !== size.width || px.height !== size.height || px.data.length !== size.width * size.height * 4) {
        throw new Error(`record-walk: frame ${k} came back ${px.width}x${px.height} with ${px.data.length} bytes, not ${size.width}x${size.height}`);
      }
      const drawSeconds = nowS() - t0;
      if (isAllZeroPixels(px.data) || (minDrawSeconds !== null && drawSeconds < minDrawSeconds)) {
        let contextLost = null;
        try { contextLost = await page.evaluate(() => { const c = document.querySelector('canvas'); const g = c && (c.getContext('webgl2') || c.getContext('webgl')); return g ? g.isContextLost() : null; }); } catch { /* UNKNOWN */ }
        guardFail = checkReadbackGuard({ data: px.data, frameIndex: k, tick: plan[k], drawSeconds, minDrawSeconds, contextLost });
        console.error(guardFail.message);
        break;
      }
      if (enc) await enc.writeFrame(px.data);
      if (framesDir) writePng(join(framesDir, `frame-${String(k).padStart(6, '0')}.png`), px);
      written += 1;
      seconds.push(nowS() - t0);
      if (written <= 3 || written % 20 === 0 || k === lastDrawn) {
        console.log(`record-walk: frame ${k + 1} of ${plan.length}, tick ${plan[k]}, ${seconds[written - 1].toFixed(3)} s; ${(nowS() - tStart).toFixed(1)} s so far`);
      }
    }
    if (!guardFail) {
      endState = await snap();
      if (filmFill !== null) {
        const held = await page.evaluate(() => (typeof window.__DTE__.filmFill === 'function' ? window.__DTE__.filmFill() : null));
        if (held !== filmFill) throw new Error(`record-walk: --film-fill: at the end of the run the page's fill light is ${JSON.stringify(held)}, not ${filmFill}`);
      }
      if (noWords) {
        const w = await page.evaluate(() => (typeof window.__DTE__.worldWords === 'function' ? window.__DTE__.worldWords() : null));
        if (!w || w.groupShown !== false) throw new Error(`record-walk: --no-words: at the end of the run the page's floating words are ${w ? 'drawn again' : 'not readable'}`);
      }
      if (endState.tick !== plan[lastDrawn]) throw new Error(`record-walk: the walk ended at tick ${endState.tick}, the last frame asks tick ${plan[lastDrawn]}`);
    }
  } finally {
    if (enc) { try { await enc.finish(); } catch (e) { console.error(String(e.message || e)); process.exitCode = 1; } }
    await b.browser.close();
    await server.close();
  }
  if (guardFail) { process.exitCode = guardFail.code; return null; }

  const pageErrors = b.consoleLines.filter((l) => l.startsWith('[pageerror]'));
  const sorted = [...seconds].sort((x, y) => x - y);
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const record = baseRecord({
    what: 'tools/record-walk.mjs',
    command: `node tools/record-walk.mjs ${argv.join(' ')}`,
    codeHash: code,
    tier, seed, size: `${size.width}x${size.height}`, fps, tickHz, fromTick, ticks,
    cameraPlacedBy: 'tick', moveFps,
    filmFill: filmFill !== null ? { strength: filmFill, note: 'a film-only fill light (--film-fill, Order 200); the game has none' } : 'none: lit as the game lights it',
    movePart: movePart ? { from: movePart[0], to: movePart[1], note: 'the part of the camera\'s move this piece shows (--move-part, Order 200)' } : 'the whole move',
    floatingWords: noWords ? 'not drawn (--no-words, Order 197)' : 'drawn as the game draws them',
    framesAsked: drawn.length,
    framesWritten: written,
    onlyTicks: onlyTicks ? { asked: String(a['only-ticks']), framesOfThePiece: plan.length, firstTick: plan[firstDrawn], lastTick: plan[lastDrawn], frames: drawn } : null,
    leadIn: leadIns.length ? { why: 'a run that starts alone past its page\'s first frame draws that frame once first, as the one run does; nothing of it is kept (Order 495cf(b))', draws: leadIns } : null,
    firstFrameTick: plan[0],
    lastFrameTick: plan[plan.length - 1],
    startState, endState,
    eyes: cuts.map((c) => ({ name: c.name, source: c.source ?? 'the walker\'s eye', firstTick: c.firstTick, lastTick: c.lastTick, frames: c.frames, moveFirstTick: c.moveFirstTick, moveLastTick: c.moveLastTick, firstCamera: c.firstCamera ?? null, lastCamera: c.lastCamera ?? null, pageOpenedAfresh: c.pageOpenedAfresh === true })),
    pieceStart: kingsSchedule ? { rule: 'tools/lib/film-kings.mjs', schedule: { file: kingsSchedule.file, sha256: kingsSchedule.sha256, fromTick: kingsSchedule.fromTick, toTick: kingsSchedule.toTick, changes: kingsSchedule.flips.length }, starts: pieceStarts } : null,
    cameraFile: cameraFile ? { file: cameraFile.slice(cameraFile.lastIndexOf('/') + 1), sha256: await sha256File(cameraFile) } : null,
    secondsPerFrame: seconds.length
      ? { mean: r3(seconds.reduce((x, y) => x + y, 0) / seconds.length), median: r3(sorted[Math.floor(sorted.length / 2)]), min: r3(sorted[0]), max: r3(sorted[sorted.length - 1]), first: r3(seconds[0]) }
      : null,
    secondsOfEachFrame: seconds.map(r3),
    wallSeconds: r3(nowS() - tStart),
    pageErrors,
    chromium: b.chromiumInfo,
    outsideLaunchFlags: extraArgs,
    droppedLaunchFlags: dropped,
    launchFlags,
    renderer,
    sound: 'none: the clip has no sound stream',
    clip: outPath && existsSync(outPath) ? { file: outPath.slice(outPath.lastIndexOf('/') + 1), bytes: statSync(outPath).size, sha256: await sha256File(outPath), encoder: `ffmpeg ${encoderArgs('<out>', size.width, size.height, fps).join(' ')}` } : null,
    rawFrames: framesDir ? { folder: framesDir.slice(framesDir.lastIndexOf('/') + 1), files: written, name: 'frame-%06d.png', encodeLater: `ffmpeg -framerate ${fps} -i frame-%06d.png -an -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart <out.mp4>` } : null,
  });
  const recordPath = outPath ? `${outPath}.record.json` : join(framesDir, 'record.json');
  writeJson(recordPath, record);
  console.log(`record-walk: frames asked ${drawn.length}, frames written ${written}; ${record.wallSeconds} s; page errors ${pageErrors.length}; record ${recordPath}`);
  if (written !== drawn.length) process.exitCode = 1;
  else if (pageErrors.length && !process.exitCode) process.exitCode = 3;
  return record;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
