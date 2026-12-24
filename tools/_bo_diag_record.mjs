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
//                its end at the last
//   --cuts       several eyes in one run, as tick:name pairs in rising tick order, for example
//                7920:walker,7980:S04,8040:walker. Each holds from its tick to the tick before the next one; the first
//                tick must be --from-tick. A film camera runs its whole move over its own stretch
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

export const WALKER_EYE = 'walker';

/**
 * The stretches of a piece, one for each eye: `--camera name` is one stretch over all frames, `--cuts tick:name,...`
 * is one for each pair. Each stretch holds the frames (indices into `plan`) it covers; a stretch with no frame is an error.
 */
export function planCuts({ plan, camera, cuts }) {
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
    return { name: c.name, fromTick: c.tick, firstFrame: frames[0], lastFrame: frames[frames.length - 1], firstTick: plan[frames[0]], lastTick: plan[frames[frames.length - 1]], frames: frames.length };
  });
}

/** How far along its move a film camera stands at frame k of its stretch: 0 at the first frame, 1 at the last (0 for a stretch of one frame). */
export function moveT(cut, k) {
  return cut.lastFrame > cut.firstFrame ? (k - cut.firstFrame) / (cut.lastFrame - cut.firstFrame) : 0;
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
  const cuts = planCuts({ plan, camera: a.camera, cuts: a.cuts });
  const cameraFile = a['camera-file'] ? resolve(String(a['camera-file'])) : null;
  const fileCameras = cameraFile ? readCameraFile(cameraFile) : new Map();
  const anyCamera = cuts.some((c) => c.name !== WALKER_EYE);
  const kingsSchedule = a['kings-schedule'] ? readKingsSchedule(resolve(String(a['kings-schedule']))) : null;
  const pieceStarts = [];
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
  let written = 0; let enc = null; let startState = null; let endState = null; let renderer = 'UNKNOWN';
  try {
    const openWalk = async () => {
      await page.goto(`${server.url}?mode=${process.env.BJ_MODE || 'capture'}&tier=${tier}&scene=blockout${seed === null ? '' : `&seed=${seed}`}`);
      await page.evaluate(() => window.__DTE__.ready);
      await call('setFormat', size.width, size.height, fps);
      if (process.env.BJ_MODE === 'live') { const r = await page.evaluate(() => { const e = window.__DTE__; const before = e.state().tick; e.sessionTestStart(); const i = e.info(); return { tickBefore: before, tick: e.state().tick, info: JSON.stringify(i).slice(0, 400), search: location.search }; }); console.log(`BO live page: ${JSON.stringify(r)}`); }
    };
    await page.addInitScript(() => { const t = new EventTarget(); window.__bjObs = []; t.addEventListener('observe', (e) => { window.__bjObs.push(e.detail); }); window.__THREE_DEVTOOLS__ = t; });
    const bjScene = async (tag) => { if (!process.env.BJ_DUMP) return; const d = await page.evaluate(() => {
      const obs = window.__bjObs || []; const scenes = obs.filter((o) => o && o.isScene); const renderer = obs.find((o) => o && o.isWebGLRenderer);
      const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
      const tex = (t) => (t ? `${t.name || ''}|${t.image ? `${t.image.width || 0}x${t.image.height || 0}` : ''}|map${t.mapping}|rt${t.isRenderTargetTexture ? 1 : 0}` : null);
      const val = (v) => (typeof v === 'number' || typeof v === 'boolean' ? v : v && v.isTexture ? tex(v) : v && v.isColor ? v.getHex() : v && typeof v.toArray === 'function' ? v.toArray().slice(0, 16) : Array.isArray(v) && v.length <= 16 && v.every((x) => typeof x === 'number') ? v : v === null ? null : undefined);
      const meshes = []; const lights = [];
      scenes.forEach((scene, si) => scene.traverse((o) => {
        let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) { vis = false; break; }
        const path = []; for (let q = o; q && path.length < 7; q = q.parent) path.push(q.name || q.type);
        if (o.isLight) { lights.push({ si, path: path.join('<'), vis, type: o.type, intensity: o.intensity, color: o.color && o.color.getHex(), pos: o.getWorldPosition ? o.position.toArray() : null, layers: o.layers.mask }); return; }
        if (!o.isMesh && !o.isPoints && !o.isSprite) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m, mi) => { if (!m) return;
          const mp = renderer ? renderer.properties.get(m) : null; const u = {}; const src = m.uniforms || (mp && mp.uniforms) || {};
          for (const k of Object.keys(src)) { const x = val(src[k] && src[k].value); if (x !== undefined) u[k] = x; }
          const fh = (arr) => { if (!arr) return null; let h = 0; for (let i = 0; i < arr.length; i++) h = (h * 31 + Math.round(arr[i] * 1e5)) | 0; return h; };
          meshes.push({ mw: Array.from(o.matrixWorld.elements).map((x) => Math.round(x * 1e5) / 1e5), inst: o.isInstancedMesh ? fh(o.instanceMatrix.array) : null, instCount: o.isInstancedMesh ? o.count : null, bones: o.isSkinnedMesh && o.skeleton ? fh(o.skeleton.boneMatrices) : null, morph: o.morphTargetInfluences ? fh(o.morphTargetInfluences) : null, posHash: o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count < 20000 ? fh(o.geometry.attributes.position.array) : null, si, path: path.join('<'), mi, vis, layers: o.layers.mask, verts: o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : 0, mat: m.type, matName: m.name, matVisible: m.visible, envMap: tex(m.envMap), envMapIntensity: m.envMapIntensity, map: tex(m.map), lightMap: tex(m.lightMap), emissiveMap: tex(m.emissiveMap), normalMap: tex(m.normalMap), roughnessMap: tex(m.roughnessMap), aoMap: tex(m.aoMap), color: m.color ? m.color.getHex() : null, emissive: m.emissive ? m.emissive.getHex() : null, emissiveIntensity: m.emissiveIntensity, lightMapIntensity: m.lightMapIntensity, metalness: m.metalness, roughness: m.roughness, version: m.version, programs: mp && mp.programs ? mp.programs.size : 0, curKey: mp && mp.currentProgram ? hash(String(mp.currentProgram.cacheKey)) : null, u });
        });
      }));
      return { scenes: scenes.length, haveRenderer: !!renderer, meshes, lights };
    }); (await import('node:fs')).writeFileSync(`${process.env.BJ_DUMP}.scene.${tag}.json`, JSON.stringify(d)); };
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
    // To a tick, undrawn.
    const stepTicks = (count) => (process.env.BO_OLDSTEP ? call('step', count) : page.evaluate((n) => { let t = -1; for (let i = 0; i < n; i++) t = window.__DTE__.step(1); return t; }, count));
    const bjScan = []; const stepTo = async (target) => { const chunk = process.env.BJ_SCAN ? 20 : 600; while (tick < target) { const n = Math.min(chunk, target - tick); await stepTicks(n); tick += n; if (process.env.BJ_SCAN) { const st = await call('state'); bjScan.push([st.tick, st.areaId, st.walker.x, st.walker.z]); (await import('node:fs')).writeFileSync(process.env.BJ_SCAN, JSON.stringify(bjScan)); } } };
    // The piece-start rule: with a kings' schedule, the way to a first tick draws (unrecorded, at the walker's eye)
    // where the schedule says, then checks the kings' table. Without one it is the undrawn run-up, unchanged.
    const runUpTo = async (target) => {
      if (!kingsSchedule) { await stepTo(target); return; }
      const readKings = () => page.evaluate(() => (typeof window.__DTE_KING_LOD_STATE__ === 'function' ? window.__DTE_KING_LOD_STATE__() : []));
      // The tier the table reads as the page opens decides: rough follows the schedule, any other tier is all full models.
      const want = kingsStartRule(kingsSchedule, target, (await readKings()).map((k) => k.tier));
      if (process.env.BJ_WARM !== undefined) want.warmTicks = process.env.BJ_WARM.split(',').filter(Boolean).map(Number); // diagnosis only, never committed
      for (const w of want.warmTicks) { await stepTo(w); await call('draw'); } if (process.env.BJ_EVERY) { const t0 = Date.now(); let n = 0; while (tick < target - 1) { await call('step', 1); tick += 1; await call('draw'); n += 1; if (n % 100 === 0) console.log(`BJ_EVERY ${n} draws, tick ${tick}, ${Math.round((Date.now() - t0) / n)} ms a draw`); } console.log(`BJ_EVERY done ${n} draws to tick ${tick}`); }
      await stepTo(target);
      const start = { tick: target, covered: want.covered, warmTicks: want.warmTicks, by: want.by, tableTierAtOpen: want.tableTier };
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
    const boT0 = Date.now(); await runUpTo(plan[0]); console.log(`BO run-up to tick ${plan[0]}: ${((Date.now() - boT0) / 1000).toFixed(1)} s (${process.env.BO_OLDSTEP ? 'steps of up to 600 ticks' : 'one tick a call'})`);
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
    let cut = cuts[0]; let cameraSet = false;
    const snap = async () => { const s = await call('state'); return { tick: s.tick, stateId: s.stateId, areaId: s.areaId, walker: [s.walker.x, s.walker.y, s.walker.z] }; };
    const bjDump = async (tag) => { if (!process.env.BJ_DUMP) return; const d = await page.evaluate(() => ({ deferred: window.__DTE__.deferredLoadStatus(), kings: typeof window.__DTE_KING_LOD_STATE__ === 'function' ? window.__DTE_KING_LOD_STATE__() : [], inv: window.__DTE__.meshInventory().filter((r) => /gallery|king/i.test(JSON.stringify(r))) })); (await import('node:fs')).writeFileSync(`${process.env.BJ_DUMP}.${tag}.json`, JSON.stringify(d, null, 1)); };
    startState = await snap();
    await bjDump('start');
    let bjSceneStartDone = false;
    if (startState.tick !== plan[0]) throw new Error(`record-walk: the walk stands at tick ${startState.tick}, the first frame asks tick ${plan[0]}`);

    if (outPath) enc = openEncoder(outPath, size.width, size.height, fps);
    for (let k = 0; k < plan.length; k++) {
      const t0 = nowS();
      if (k > cut.lastFrame) {
        cut = cuts[cuts.indexOf(cut) + 1];
        if (cut.name === WALKER_EYE && cameraSet) {
          // Back to the walker's eye: the page opened afresh, the walk stepped undrawn to this frame's tick.
          await openWalk();
          tick = (await call('state')).tick;
          if (tick !== 0) throw new Error(`record-walk: the walk opens at tick ${tick}, not 0`);
          await runUpTo(plan[k]);
          cameraSet = false; cut.pageOpenedAfresh = true;
        }
      }
      if (plan[k] > tick) { await stepTicks(plan[k] - tick); tick = plan[k]; }
      if (cut.name !== WALKER_EYE) {
        const t = moveT(cut, k);
        const cam = fileCameras.has(cut.name) ? sampleFileCamera(fileCameras.get(cut.name), t) : await call('filmCamera', cut.name, t);
        await call('setCamera', cam.pos, cam.lookAt, cam.vfovDeg);
        cameraSet = true;
        if (k === cut.firstFrame) cut.firstCamera = { pos: cam.pos, lookAt: cam.lookAt, vfovDeg: cam.vfovDeg };
        if (k === cut.lastFrame) cut.lastCamera = { pos: cam.pos, lookAt: cam.lookAt, vfovDeg: cam.vfovDeg };
      }
      await call('draw');
      if (process.env.BJ_DUMP_EACH) await bjScene(`f${plan[k]}`);
      const px = await pixels();
      if (px.width !== size.width || px.height !== size.height || px.data.length !== size.width * size.height * 4) {
        throw new Error(`record-walk: frame ${k} came back ${px.width}x${px.height} with ${px.data.length} bytes, not ${size.width}x${size.height}`);
      }
      if (enc) await enc.writeFrame(px.data);
      if (framesDir) writePng(join(framesDir, `frame-${String(k).padStart(6, '0')}.png`), px);
      written += 1;
      seconds.push(nowS() - t0);
      if (k < 3 || (k + 1) % 20 === 0 || k === plan.length - 1) {
        console.log(`record-walk: frame ${k + 1} of ${plan.length}, tick ${plan[k]}, ${seconds[k].toFixed(3)} s; ${(nowS() - tStart).toFixed(1)} s so far`);
      }
    }
    endState = await snap();
    await bjDump('end');
    await bjScene('end');
    if (endState.tick !== plan[plan.length - 1]) throw new Error(`record-walk: the walk ended at tick ${endState.tick}, the last frame asks tick ${plan[plan.length - 1]}`);
  } finally {
    if (enc) { try { await enc.finish(); } catch (e) { console.error(String(e.message || e)); process.exitCode = 1; } }
    await b.browser.close();
    await server.close();
  }

  const pageErrors = b.consoleLines.filter((l) => l.startsWith('[pageerror]'));
  const sorted = [...seconds].sort((x, y) => x - y);
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const record = baseRecord({
    what: 'tools/record-walk.mjs',
    command: `node tools/record-walk.mjs ${argv.join(' ')}`,
    codeHash: code,
    tier, seed, size: `${size.width}x${size.height}`, fps, tickHz, fromTick, ticks,
    framesAsked: plan.length,
    framesWritten: written,
    firstFrameTick: plan[0],
    lastFrameTick: plan[plan.length - 1],
    startState, endState,
    eyes: cuts.map((c) => ({ name: c.name, source: c.source ?? 'the walker\'s eye', firstTick: c.firstTick, lastTick: c.lastTick, frames: c.frames, firstCamera: c.firstCamera ?? null, lastCamera: c.lastCamera ?? null, pageOpenedAfresh: c.pageOpenedAfresh === true })),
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
  console.log(`record-walk: frames asked ${plan.length}, frames written ${written}; ${record.wallSeconds} s; page errors ${pageErrors.length}; record ${recordPath}`);
  if (written !== plan.length) process.exitCode = 1;
  else if (pageErrors.length && !process.exitCode) process.exitCode = 3;
  return record;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
