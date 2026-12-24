#!/usr/bin/env node
// node tools/record-walk.mjs --ticks 300 --size 1920x1080 --fps 60 --tier rough --out <file.mp4>
//                            [--from-tick N] [--frames-dir <dir>] [--seed N]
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
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHROMIUM_FLAGS, launch } from './lib/browser.mjs';
import { serveDist, ensureBuiltAsync } from './lib/serve.mjs';
import { loadConfig } from './lib/config.mjs';
import { baseRecord, checkDisk, codeHash, writeJson } from './lib/record.mjs';
import { args, nowS, parseSize, writePng } from './lib/session.mjs';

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
    await page.goto(`${server.url}?mode=capture&tier=${tier}&scene=blockout${seed === null ? '' : `&seed=${seed}`}`);
    await page.evaluate(() => window.__DTE__.ready);
    await call('setFormat', size.width, size.height, fps);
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
    // To the first frame's tick, undrawn.
    while (tick < plan[0]) { const n = Math.min(600, plan[0] - tick); await call('step', n); tick += n; }
    const snap = async () => { const s = await call('state'); return { tick: s.tick, stateId: s.stateId, areaId: s.areaId, walker: [s.walker.x, s.walker.y, s.walker.z] }; };
    startState = await snap();
    if (startState.tick !== plan[0]) throw new Error(`record-walk: the walk stands at tick ${startState.tick}, the first frame asks tick ${plan[0]}`);

    if (outPath) enc = openEncoder(outPath, size.width, size.height, fps);
    for (let k = 0; k < plan.length; k++) {
      const t0 = nowS();
      if (plan[k] > tick) { await call('step', plan[k] - tick); tick = plan[k]; }
      await call('draw');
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
