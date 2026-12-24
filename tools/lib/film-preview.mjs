// The whole-film preview of the film runner (Order 495bm): what kit/08-BUILD-ORDER.md, Phase 6 step 2, asks of
// `npm run film` beyond the silent picture. Read by tools/film-run.mjs.
//
//   the take      the walk the pieces are drawn from, held against the take `npm run perform` recorded
//   the default   the view whole.film of config/showcase.json: its tier and its format (formats.preview)
//   the sound     the mixed sound that exists is put under the picture; the picture's packets are copied, not encoded
//                 again. With no mix the preview has no sound stream and says so
//   the opening   the prompt opening is in the preview when film.promptText no longer reads "asked at the rough cut"
//                 and its frames are handed in; otherwise the preview is the Without Prompt cut and says so. The body
//                 is encoded once, and both cuts carry those same packets
//   the name      export.files.previewWholeFilm with its two-digit number, which never repeats
//
// Nothing here makes a sound or calls a service: a mix is a file somebody hands in (`npm run mix`).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const PROMPT_NOT_GIVEN = 'asked at the rough cut';
export const WHOLE_FILM_VIEW = 'whole.film';
export const PERFORM_REPORT = 'out/work/perform/report.json';
/** The walk the built page plays in capture when no take is loaded (src/core/engine.ts, buildFullRouteScript). */
export const PAGE_WALK = 'page';
export const PERFORM_WALK = 'perform';

/** The tier, size and frame rate the view whole.film is made at (config views and formats). */
export function wholeFilmView(config) {
  const view = config?.views?.[WHOLE_FILM_VIEW];
  if (!view || typeof view.tier !== 'string' || typeof view.format !== 'string') throw new Error(`film-preview: config views has no ${WHOLE_FILM_VIEW} with a tier and a format`);
  const key = view.format.replace(/^formats\./, ''); const f = config?.formats?.[key];
  if (!f || !Number.isInteger(f.width) || !Number.isInteger(f.height) || !Number.isInteger(f.fps)) throw new Error(`film-preview: config formats has no ${key} with a width, a height and a frame rate`);
  if (!config?.tiers?.[view.tier]) throw new Error(`film-preview: config tiers has no ${view.tier}`);
  return { tier: view.tier, size: `${f.width}x${f.height}`, fps: f.fps, format: view.format };
}

/**
 * The take `npm run perform` recorded, from its report (out/work/perform/report.json): the pass that counts, its
 * ticks and where it ends. `wrong` lists what makes it unfit to cut a film from.
 */
export function performTake(report, config) {
  if (!report || typeof report !== 'object') return { found: false, ok: false, wrong: [`no report of npm run perform (${PERFORM_REPORT})`] };
  const w = report.wholeTake ?? {}; const pass = w.activePass === 'fallback' ? w.fallback : w.firstPass; const wrong = [];
  if (!pass) wrong.push('the report holds no whole take');
  if (report.seed !== config.seed) wrong.push(`the take was made with seed ${report.seed}, the config's seed is ${config.seed}`);
  if (report.tickHz !== config.clock.tickHz) wrong.push(`the take runs at ${report.tickHz} ticks a second, clock.tickHz is ${config.clock.tickHz}`);
  if (pass && pass.finished !== true) wrong.push('the take did not finish');
  if (pass && pass.setBackCount !== 0) wrong.push(`the take holds ${pass.setBackCount} set-backs`);
  if (pass && !Number.isInteger(pass.totalTicks)) wrong.push('the take tells no whole number of ticks');
  return { found: true, ok: wrong.length === 0, wrong, pass: w.activePass ?? null, totalTicks: pass?.totalTicks ?? null, seconds: pass?.durationSeconds ?? null, endStateId: pass?.endStateId ?? null, seed: report.seed ?? null, tickHz: report.tickHz ?? null };
}

/**
 * Is the film cut from the take of `npm run perform`? The shot map says which walk its first ticks were measured on
 * (walk: "perform", or nothing: the page's own full route), and every tick it shows must lie inside the take.
 */
export function takeNote(shotMap, take, lastTickShown) {
  const name = 'the film is cut from the take of npm run perform';
  if (!take.found || !take.ok) return { name, ok: false, detail: take.wrong.join('; ') };
  const about = `the take of npm run perform is the ${take.pass === 'fallback' ? 'fallback' : 'first'} pass: ${take.totalTicks} ticks, ending in ${take.endStateId}`;
  if (shotMap.walk !== PERFORM_WALK) return { name, ok: false, detail: `the first ticks of the shot map were measured on the page's own full route (last moving tick ${shotMap.walkLastMovingTick}), which is the walk the recorder steps; ${about}. The built page has no call that plays that take, so the recorder cannot draw it` };
  if (lastTickShown > take.totalTicks) return { name, ok: false, detail: `the film shows tick ${lastTickShown}; ${about}` };
  return { name, ok: true, detail: about };
}

/**
 * Ruling 538zw: the film keeps the page's built-in route (the engine's autopilot); the take of `npm run perform` is
 * not used for the film. The note says so in the plan, and names where that take would plug in if Brandon overrules.
 */
export const ROUTE_RULING = '538zw';
export function routeNote(shotMap) {
  const builtIn = shotMap.walk !== PERFORM_WALK;
  return {
    name: `the film's walk is the page's built-in route (Ruling ${ROUTE_RULING})`, ok: builtIn, route: builtIn ? 'built-in' : PERFORM_WALK,
    detail: `${builtIn ? `the engine's autopilot, last moving tick ${shotMap.walkLastMovingTick}; the take of npm run perform is not used for the film` : `the shot map names the walk "${PERFORM_WALK}", which Ruling ${ROUTE_RULING} does not allow`}. `
      + `Where that take would plug in if Brandon overrules: one engine call that starts it at tick 0, offered on window.__DTE__ (src/capture/interface.ts); then the recorder's --walk ${PERFORM_WALK}, "walk": "${PERFORM_WALK}" in the shot map, and all 32 first ticks and the kings' schedule picked again on that take`,
  };
}

/** Whether Brandon's prompt text is in (the test of film.promptNote), and the text. */
export function promptState(config) {
  const text = config?.film?.promptText;
  const given = typeof text === 'string' && text.trim() !== '' && text !== PROMPT_NOT_GIVEN;
  return { given, text: given ? text : null };
}

/**
 * The cuts a whole-film preview holds. With the prompt text in and an opening handed in: the With Prompt cut (the
 * preview) and the Without Prompt cut beside it. Otherwise the preview is the Without Prompt cut and says why.
 */
export function planCuts({ config, cutList, fps, bodyFrames, openingFrames = null }) {
  const prompt = promptState(config); const maxOpening = cutList.limits.maxPromptOpeningSeconds * fps; const wrong = [];
  if (openingFrames !== null) {
    if (!prompt.given) wrong.push(`an opening was handed in, but film.promptText still reads "${PROMPT_NOT_GIVEN}": the text is Brandon's and is never written for him`);
    if (!Number.isInteger(openingFrames) || openingFrames < 1) wrong.push('the opening holds no frames');
    if (openingFrames > maxOpening) wrong.push(`the opening is ${openingFrames} frames; the cut list allows ${maxOpening} (${cutList.limits.maxPromptOpeningSeconds} s at ${fps} a second)`);
    if ((openingFrames + bodyFrames) / fps > config.film.maxSeconds) wrong.push(`opening and body are ${(openingFrames + bodyFrames) / fps} s; film.maxSeconds is ${config.film.maxSeconds}`);
  }
  if (wrong.length) return { ok: false, wrong, cuts: [] };
  if (prompt.given && openingFrames !== null) {
    return { ok: true, wrong, says: 'the With Prompt cut: the prompt opening, a hard cut, then the body; the Without Prompt cut stands beside it', cuts: [
      { cut: 'With Prompt', what: 'The Whole Film', openingFrames, bodyFrames, frames: openingFrames + bodyFrames },
      { cut: 'Without Prompt', what: 'The Whole Film Without Prompt', openingFrames: 0, bodyFrames, frames: bodyFrames }] };
  }
  const why = prompt.given ? 'film.promptText is in, but no opening was handed in (--opening <frames folder>)' : `film.promptText still reads "${PROMPT_NOT_GIVEN}"`;
  return { ok: true, wrong, says: `the Without Prompt cut: ${why}`, cuts: [{ cut: 'Without Prompt', what: 'The Whole Film', openingFrames: 0, bodyFrames, frames: bodyFrames }] };
}

const two = (n) => String(n).padStart(2, '0');

/** The highest preview number named in a list of texts (file names, lines of kit/PROGRESS.md); 0 when none. */
export function highestPreviewNumber(texts) {
  let top = 0;
  for (const t of texts) for (const m of String(t).matchAll(/\bPreview (\d{2})\b/g)) top = Math.max(top, Number(m[1]));
  return top;
}

/** The name of a whole-film preview file: the config's own pattern, its number, and the size it really has. */
export function previewFileName(config, { number, size, fps, what = 'The Whole Film' }) {
  if (!Number.isInteger(number) || number < 1 || number > 99) throw new Error(`film-preview: preview number ${number} is not 01 to 99`);
  const files = config?.export?.files ?? {}; const view = wholeFilmView(config);
  const template = what === 'The Whole Film' ? files.previewWholeFilm : files.preview;
  if (typeof template !== 'string' || !template.includes('<NN>')) throw new Error('film-preview: config export.files has no preview name with <NN>');
  let name = template.replace('<NN>', two(number)).replace('<What>', what);
  // The pattern is written for formats.preview. A preview made at another size or rate carries its own, so the name never says what the file is not.
  if (size !== view.size || fps !== view.fps) name = name.replace(view.size, fps === view.fps ? size : `${size} ${fps}fps`);
  if (name.includes('<')) throw new Error(`film-preview: the name still holds a blank: ${name}`);
  return name;
}

/** Every file name under the given folders (to a depth), and the text of kit/PROGRESS.md: where preview numbers are named. */
export function previewNumbersSeen(root, { folders = ['out', 'deliver'], depth = 4 } = {}) {
  const texts = [];
  const walk = (dir, d) => { let names = []; try { names = readdirSync(dir); } catch { return; } for (const n of names) { texts.push(n); if (d > 0 && n !== 'pieces' && n !== 'row' && n !== 'row-test' && n !== 'node_modules') { const p = join(dir, n); try { if (statSync(p).isDirectory()) walk(p, d - 1); } catch { /* gone */ } } } };
  for (const f of folders) walk(join(root, f), depth);
  const progress = join(root, 'kit/PROGRESS.md'); if (existsSync(progress)) texts.push(readFileSync(progress, 'utf8'));
  return texts;
}

const run = (cmd, argv) => { const r = spawnSync(cmd, argv, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); if (r.status !== 0) throw new Error(`film-preview: ${cmd} failed: ${String(r.stderr || r.error).slice(0, 400)}`); return r.stdout; };

/** Streams of a media file: the video's counted frames and rate, the sound streams and their length. */
export function probe(file) {
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,codec_name,nb_read_frames,r_frame_rate,width,height,duration,sample_rate,channels:format=duration', '-of', 'json', file]));
  const video = j.streams.filter((s) => s.codec_type === 'video'); const sound = j.streams.filter((s) => s.codec_type === 'audio');
  return { video: video.length, frames: video.length === 1 ? Number(video[0].nb_read_frames) : -1, rate: video.length === 1 ? video[0].r_frame_rate : 'none', size: video.length === 1 ? `${video[0].width}x${video[0].height}` : 'none', soundStreams: sound.length, soundSeconds: sound.length ? Number(sound[0].duration ?? j.format?.duration) : 0, soundCodec: sound.length ? sound[0].codec_name : null, seconds: Number(j.format?.duration) };
}

/** One hash line for each decoded frame of the picture, in order: equal lists are equal pictures, frame for frame. */
export function frameHashes(file) {
  return run('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:v:0', '-f', 'framehash', '-hash', 'sha256', '-']).split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(',').pop().trim());
}

export const ENCODE = ['-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p'];

/** Encodes a folder of frames (frame-000000.png on) once, without sound. */
export function encodeFrames(dir, fps, out) {
  run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(dir, 'frame-%06d.png'), ...ENCODE, '-movflags', '+faststart', out]);
  return out;
}

/** The opening and the body end to end, packets copied: the body is not encoded again. */
export function joinOpening(opening, body, listFile, out) {
  run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-an', '-c', 'copy', '-movflags', '+faststart', out]);
  return out;
}

/**
 * Is a mix fit to go under a picture of that length? The kit keeps body and sound the same in both cuts, so a mix
 * is as long as the body, to within one frame; it is never stretched or cut to fit.
 */
export function checkMix(mix, bodySeconds, fps) {
  const wrong = [];
  if (mix.soundStreams !== 1) wrong.push(`the mix holds ${mix.soundStreams} sound streams, one is asked`);
  if (mix.video !== 0) wrong.push('the mix holds a picture');
  if (mix.soundStreams >= 1 && Math.abs(mix.soundSeconds - bodySeconds) > 1 / fps) wrong.push(`the mix is ${mix.soundSeconds} s long, the body ${bodySeconds} s: more than one frame apart`);
  return wrong;
}

/**
 * Puts a mix under a silent picture. The picture's packets are copied. `delaySeconds` holds the mix back (the prompt
 * opening carries no sound, and the music starts on frame 0 of the body).
 */
export function putSoundUnder(picture, mix, out, { delaySeconds = 0 } = {}) {
  const ms = Math.round(delaySeconds * 1000);
  const sound = ms > 0 ? ['-filter_complex', `[1:a]adelay=${ms}:all=1[a]`, '-map', '0:v:0', '-map', '[a]'] : ['-map', '0:v:0', '-map', '1:a:0'];
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', picture, '-i', mix, ...sound, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out]);
  return out;
}
