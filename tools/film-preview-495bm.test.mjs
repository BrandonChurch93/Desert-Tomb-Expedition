// Order 495bm: the film runner's five kit gaps (the take of npm run perform, the preview tier as the default, sound,
// the prompt opening and the Without Prompt cut, the preview's name and number) and the 60 frames a second question.
// No browser. The last block encodes a few tiny frames with ffmpeg and makes no sound but a test tone of its own.
import { afterAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { filmCameraIds, loadPlan, main, makePreview, planFilm } from './film-run.mjs';
import { PROMPT_NOT_GIVEN, checkMix, frameHashes, highestPreviewNumber, performTake, planCuts, previewFileName, previewNumbersSeen, probe, promptState, takeNote, wholeFilmView } from './lib/film-preview.mjs';
import { readKingsSchedule } from './lib/film-kings.mjs';
import { planFrames } from './record-walk.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const cutList = readJson('cut/cut-list.json');
const config = readJson('config/showcase.json');
const shotMap = readJson('tools/film-shot-map.json');
const cameraIds = filmCameraIds(readFileSync(join(ROOT, 'src/capture/filmShots.ts'), 'utf8'));
const fileCameraIds = readJson(shotMap.cameraFile).cameras.map((c) => c.id);
const failed = (p) => p.checks.filter((c) => !c.ok).map((c) => c.name);
const kingsSchedule = readKingsSchedule(join(ROOT, shotMap.kingsSchedule));
const planAt = (more) => planFilm({ cutList, config, shotMap, cameraIds, fileCameraIds, kingsSchedule, ...more });
const withPrompt = (text) => ({ ...config, film: { ...config.film, promptText: text } });
const report = (change = () => {}) => {
  const pass = (ticks) => ({ finished: true, endStateId: 'escape_canyon_mouth', totalTicks: ticks, durationSeconds: ticks / 60, setBackCount: 0 });
  const r = { seed: config.seed, tickHz: config.clock.tickHz, wholeTake: { firstPass: pass(29349), fallbackApplied: true, fallback: pass(39763), activePass: 'fallback' } };
  change(r); return r;
};

describe('gap 2: the preview tier and formats.preview are the default', () => {
  it('reads the view whole.film from the config', () => {
    expect(wholeFilmView(config)).toEqual({ tier: 'preview', size: `${config.formats.preview.width}x${config.formats.preview.height}`, fps: config.formats.preview.fps, format: 'formats.preview' });
    expect(() => wholeFilmView({ ...config, views: {} })).toThrow(/whole\.film/);
  });
  it('plans at that tier and size when none is named, and every piece\'s command asks for them', () => {
    const p = loadPlan(); const v = wholeFilmView(config);
    expect(failed(p)).toEqual([]);
    expect([p.tier, p.size, p.fps, p.isPreview]).toEqual([v.tier, v.size, v.fps, true]);
    for (const x of p.pieces) { expect(x.command[x.command.indexOf('--tier') + 1]).toBe(v.tier); expect(x.command[x.command.indexOf('--size') + 1]).toBe(v.size); }
    expect(p.notes.find((n) => n.name === 'drawn as the view whole.film').ok).toBe(true);
  });
  it('still plans the film tier when it is named, and that is not a preview', () => {
    const p = loadPlan({ tier: 'film', size: '1920x1080' });
    expect(failed(p)).toEqual([]);
    expect([p.tier, p.size, p.isPreview]).toEqual(['film', '1920x1080', false]);
    expect(p.notes.find((n) => n.name === 'drawn as the view whole.film').ok).toBe(false);
  });
});

describe('the question: 60 frames a second with the same 32 piece boundaries', () => {
  const p30 = planAt({}); const p60 = planAt({ fps: 60 });
  it('holds at 60, and no piece moves: the same first tick, the same ticks, the same last tick', () => {
    expect(failed(p60)).toEqual([]);
    expect(p60.pieces.length).toBe(32);
    expect(p60.pieces.map((x) => [x.shot, x.firstTick, x.ticks, x.lastTick, x.seconds, x.eye])).toEqual(p30.pieces.map((x) => [x.shot, x.firstTick, x.ticks, x.lastTick, x.seconds, x.eye]));
  });
  it('draws two frames for each frame of the grid, and every frame of the 30 plan is a frame of the 60 plan', () => {
    expect(p60.totals.frames).toBe(2 * p30.totals.frames);
    expect(p60.totals.frames).toBe(2 * cutList.totals.frames);
    p60.pieces.forEach((x, i) => {
      const y = p30.pieces[i];
      expect(x.frames).toBe(2 * y.frames);
      const at60 = planFrames({ ticks: x.ticks, fps: 60, tickHz: config.clock.tickHz, fromTick: x.firstTick });
      const at30 = planFrames({ ticks: y.ticks, fps: 30, tickHz: config.clock.tickHz, fromTick: y.firstTick });
      expect(at60.length).toBe(x.frames);
      expect(at60[at60.length - 1]).toBe(x.lastTick); // at 60 every tick of the piece is a frame
      expect(x.lastFrameTick).toBe(x.lastTick);
      expect(at30.every((t, k) => at60[2 * k] === t)).toBe(true);
      expect(x.command[x.command.indexOf('--fps') + 1]).toBe('60');
    });
  });
  it('refuses a rate the clock or the grid cannot hold', () => {
    for (const fps of [20, 45, 50, 120]) expect(failed(planAt({ fps }))).toContain('the clock fits the film');
  });
});

describe('gap 1: the take of npm run perform', () => {
  it('reads the pass that counts from the report', () => {
    expect(performTake(report(), config)).toMatchObject({ found: true, ok: true, pass: 'fallback', totalTicks: 39763, endStateId: 'escape_canyon_mouth' });
    expect(performTake(report((r) => { r.wholeTake.activePass = 'first_pass'; }), config)).toMatchObject({ ok: true, totalTicks: 29349 });
  });
  it('says what makes a take unfit', () => {
    expect(performTake(null, config)).toMatchObject({ found: false, ok: false });
    expect(performTake(report((r) => { r.seed += 1; }), config).wrong.join()).toMatch(/seed/);
    expect(performTake(report((r) => { r.tickHz = 30; }), config).wrong.join()).toMatch(/ticks a second/);
    expect(performTake(report((r) => { r.wholeTake.fallback.finished = false; }), config).wrong.join()).toMatch(/did not finish/);
    expect(performTake(report((r) => { r.wholeTake.fallback.setBackCount = 2; }), config).wrong.join()).toMatch(/set-backs/);
  });
  it('says no while the shot map\'s ticks are the page\'s own route, and yes only for a map measured on the take', () => {
    const take = performTake(report(), config);
    expect(takeNote(shotMap, take, 24533)).toMatchObject({ ok: false });
    expect(takeNote(shotMap, take, 24533).detail).toMatch(/39763 ticks/);
    expect(takeNote({ ...shotMap, walk: 'perform' }, take, 24533).ok).toBe(true);
    expect(takeNote({ ...shotMap, walk: 'perform' }, take, 39764).ok).toBe(false);
    expect(takeNote({ ...shotMap, walk: 'perform' }, performTake(null, config), 10).ok).toBe(false);
  });
  it('puts the answer in the plan as a note, which never fails the plan', () => {
    const p = planAt({ performReport: report() });
    expect(p.ok).toBe(true);
    expect(p.cutFromPerformTake).toBe(false);
    expect(p.take.totalTicks).toBe(39763);
    expect(planAt({ performReport: null }).cutFromPerformTake).toBe(false);
    expect(planAt({}).cutFromPerformTake).toBe(null); // not asked
    expect(planAt({ shotMap: { ...shotMap, walk: 'perform' }, performReport: report() }).cutFromPerformTake).toBe(true);
  });
});

describe('gap 4: the prompt opening and the Without Prompt cut', () => {
  const body = cutList.totals.frames; const fps = config.film.fps;
  it('knows whether Brandon\'s text is in', () => {
    expect(config.film.promptText === PROMPT_NOT_GIVEN ? promptState(config).given : true).toBe(config.film.promptText !== PROMPT_NOT_GIVEN);
    expect(promptState(withPrompt(PROMPT_NOT_GIVEN))).toEqual({ given: false, text: null });
    expect(promptState(withPrompt('  '))).toEqual({ given: false, text: null });
    expect(promptState(withPrompt('a test line, not the prompt'))).toEqual({ given: true, text: 'a test line, not the prompt' });
  });
  it('makes the Without Prompt cut, and says so, while the text is not in', () => {
    const c = planCuts({ config: withPrompt(PROMPT_NOT_GIVEN), cutList, fps, bodyFrames: body });
    expect(c.ok).toBe(true);
    expect(c.cuts).toEqual([{ cut: 'Without Prompt', what: 'The Whole Film', openingFrames: 0, bodyFrames: body, frames: body }]);
    expect(c.says).toMatch(/Without Prompt cut/); expect(c.says).toContain(PROMPT_NOT_GIVEN);
  });
  it('takes no opening while the text is not in', () => {
    const c = planCuts({ config: withPrompt(PROMPT_NOT_GIVEN), cutList, fps, bodyFrames: body, openingFrames: 90 });
    expect(c.ok).toBe(false); expect(c.wrong.join()).toMatch(/never written for him/);
  });
  it('makes both cuts when the text is in and an opening is handed in, with the same body', () => {
    const c = planCuts({ config: withPrompt('a test line, not the prompt'), cutList, fps, bodyFrames: body, openingFrames: 300 });
    expect(c.ok).toBe(true);
    expect(c.cuts.map((x) => [x.cut, x.openingFrames, x.bodyFrames, x.frames])).toEqual([['With Prompt', 300, body, 300 + body], ['Without Prompt', 0, body, body]]);
  });
  it('makes the Without Prompt cut, and says why, when the text is in but no opening is handed in', () => {
    const c = planCuts({ config: withPrompt('a test line, not the prompt'), cutList, fps, bodyFrames: body });
    expect(c.cuts.map((x) => x.cut)).toEqual(['Without Prompt']); expect(c.says).toMatch(/no opening was handed in/);
  });
  it('refuses an opening longer than the cut list allows', () => {
    const most = cutList.limits.maxPromptOpeningSeconds * fps;
    expect(planCuts({ config: withPrompt('x'), cutList, fps, bodyFrames: body, openingFrames: most }).ok).toBe(true);
    expect(planCuts({ config: withPrompt('x'), cutList, fps, bodyFrames: body, openingFrames: most + 1 }).ok).toBe(false);
    expect(planCuts({ config: withPrompt('x'), cutList, fps, bodyFrames: body, openingFrames: 0 }).ok).toBe(false);
  });
});

describe('gap 5: the preview\'s file name and number', () => {
  const v = wholeFilmView(config);
  it('is the config\'s own name with a two-digit number', () => {
    expect(previewFileName(config, { number: 5, size: v.size, fps: v.fps })).toBe(config.export.files.previewWholeFilm.replace('<NN>', '05'));
    expect(previewFileName(config, { number: 5, size: v.size, fps: v.fps })).toBe('Desert Tomb Expedition - Preview 05 - The Whole Film - 1280x720.mp4');
    expect(previewFileName(config, { number: 6, size: v.size, fps: v.fps, what: 'The Whole Film Without Prompt' })).toBe('Desert Tomb Expedition - Preview 06 - The Whole Film Without Prompt - 1280x720.mp4');
    for (const number of [0, 100, 1.5, NaN]) expect(() => previewFileName(config, { number, size: v.size, fps: v.fps })).toThrow(/01 to 99/);
  });
  it('carries the size and rate the file really has', () => {
    expect(previewFileName(config, { number: 7, size: '1920x1080', fps: 30 })).toBe('Desert Tomb Expedition - Preview 07 - The Whole Film - 1920x1080.mp4');
    expect(previewFileName(config, { number: 7, size: '1920x1080', fps: 60 })).toBe('Desert Tomb Expedition - Preview 07 - The Whole Film - 1920x1080 60fps.mp4');
    expect(previewFileName(config, { number: 7, size: v.size, fps: 60 })).toBe('Desert Tomb Expedition - Preview 07 - The Whole Film - 1280x720 60fps.mp4');
  });
  it('finds the highest number already named', () => {
    expect(highestPreviewNumber([])).toBe(0);
    expect(highestPreviewNumber(['Desert Tomb Expedition - Preview 02 - Blockout Walk - 1280x720.mp4', 'Status 325: Preview 04: Camp to the Burial Chamber and Back; Preview 04 - Dig Camp', 'Preview 123', 'preview 09'])).toBe(4);
  });
});

describe('gap 3: the sound that exists', () => {
  it('takes a mix as long as the body, to within one frame, and nothing else', () => {
    const mix = (s, more = {}) => ({ video: 0, soundStreams: 1, soundSeconds: s, ...more });
    expect(checkMix(mix(164), 164, 30)).toEqual([]);
    expect(checkMix(mix(164.03), 164, 30)).toEqual([]);
    expect(checkMix(mix(164.05), 164, 30).join()).toMatch(/more than one frame apart/);
    expect(checkMix(mix(120), 164, 30).length).toBe(1);
    expect(checkMix(mix(164, { soundStreams: 0 }), 164, 30).join()).toMatch(/0 sound streams/);
    expect(checkMix(mix(164, { video: 1 }), 164, 30).join()).toMatch(/holds a picture/);
  });
});

describe('the preview files, made from tiny frames (ffmpeg)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'film-preview-495bm-'));
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));
  const W = 64; const H = 36; const FPS = 30; const BODY = 12; const OPENING = 6;
  const frames = (dir, n, shade) => {
    mkdirSync(dir, { recursive: true });
    for (let k = 0; k < n; k++) {
      const png = new PNG({ width: W, height: H });
      for (let i = 0; i < W * H; i++) { const x = i % W; png.data[i * 4] = (shade + k * 17 + x * 3) % 256; png.data[i * 4 + 1] = (k * 29 + (i / W | 0) * 5) % 256; png.data[i * 4 + 2] = shade; png.data[i * 4 + 3] = 255; }
      writeFileSync(join(dir, `frame-${String(k).padStart(6, '0')}.png`), PNG.sync.write(png));
    }
    return dir;
  };
  // A root of its own: the config (with or without a prompt text), the cut list and the shot map; no preview is named in it.
  const rootWith = (name, promptText) => {
    const root = join(tmp, name); mkdirSync(join(root, 'config'), { recursive: true }); mkdirSync(join(root, 'tools'), { recursive: true }); mkdirSync(join(root, 'cut'), { recursive: true });
    writeFileSync(join(root, 'config/showcase.json'), JSON.stringify(withPrompt(promptText)));
    writeFileSync(join(root, 'tools/film-shot-map.json'), JSON.stringify({ cutList: 'cut/cut-list.json' }));
    cpSync(join(ROOT, 'cut/cut-list.json'), join(root, 'cut/cut-list.json'));
    return root;
  };
  const ff = (argv) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...argv], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(String(r.stderr)); };
  const bodyOf = (take) => { mkdirSync(take, { recursive: true }); const out = join(take, 'preview-body.mp4'); ff(['-framerate', String(FPS), '-i', join(frames(join(take, 'row'), BODY, 40), 'frame-%06d.png'), '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out]); return out; };
  const plan = { fps: FPS, size: `${W}x${H}`, tier: 'preview', isPreview: true, view: wholeFilmView(config), maxSeconds: config.film.maxSeconds, totals: { frames: BODY, seconds: BODY / FPS }, take: null, cutFromPerformTake: false };
  const tone = (file, seconds) => { ff(['-f', 'lavfi', '-i', `sine=frequency=440:duration=${seconds}`, '-c:a', 'pcm_s16le', file]); return file; };
  const quiet = { log: () => {} };

  it('with no prompt text and no mix: one file, the Without Prompt cut, no sound stream, and it says both', () => {
    const root = rootWith('a', PROMPT_NOT_GIVEN); const take = join(tmp, 'take-a'); const body = bodyOf(take);
    const r = makePreview({ plan, takeDir: take, body, root, ...quiet });
    expect(r.ok).toBe(true);
    expect(r.files.map((f) => [f.file, f.cut, f.frames, f.soundStreams, f.bodyTheSameFrameForFrame])).toEqual([[`Desert Tomb Expedition - Preview 01 - The Whole Film - ${W}x${H}.mp4`, 'Without Prompt', BODY, 0, true]]);
    expect(r.says).toMatch(/Without Prompt cut/); expect(r.sound).toMatch(/^none/);
    expect(existsSync(join(take, 'preview', r.files[0].file))).toBe(true);
    expect(JSON.parse(readFileSync(join(take, 'preview/preview.json'), 'utf8')).files.length).toBe(1);
    // made again, it takes the next number: a number never repeats
    const again = makePreview({ plan, takeDir: take, body, root, ...quiet });
    expect(again.files[0].number).toBe('02');
    expect(() => makePreview({ plan, takeDir: take, body, root, number: 2, ...quiet })).toThrow(/never repeats/);
  });

  it('with a mix: one sound stream under the same picture, frame for frame', () => {
    const root = rootWith('b', PROMPT_NOT_GIVEN); const take = join(tmp, 'take-b'); const body = bodyOf(take);
    const r = makePreview({ plan, takeDir: take, body, root, sound: tone(join(tmp, 'mix.wav'), BODY / FPS), number: 9, ...quiet });
    expect(r.ok).toBe(true);
    expect(r.files.map((f) => [f.number, f.cut, f.frames, f.soundStreams, f.soundCodec, f.bodyTheSameFrameForFrame])).toEqual([['09', 'Without Prompt', BODY, 1, 'aac', true]]);
    expect(frameHashes(join(take, 'preview', r.files[0].file))).toEqual(frameHashes(body));
    expect(r.sound).toMatch(/UNKNOWN until Brandon has heard it/);
  });

  it('refuses a mix that is not as long as the body, and a mix that is not there', () => {
    const root = rootWith('c', PROMPT_NOT_GIVEN); const take = join(tmp, 'take-c'); const body = bodyOf(take);
    expect(() => makePreview({ plan, takeDir: take, body, root, sound: tone(join(tmp, 'long.wav'), 1), ...quiet })).toThrow(/more than one frame apart/);
    expect(() => makePreview({ plan, takeDir: take, body, root, sound: join(tmp, 'none.wav'), ...quiet })).toThrow(/not there/);
    expect(readdirSync(join(take, 'preview')).filter((f) => f.endsWith('.mp4'))).toEqual([]);
  });

  it('with the prompt text in and an opening: the With Prompt cut and the Without Prompt cut, the body the same in both', () => {
    const root = rootWith('d', 'a test line, not the prompt'); const take = join(tmp, 'take-d'); const body = bodyOf(take);
    const opening = frames(join(tmp, 'opening'), OPENING, 200);
    const r = makePreview({ plan, takeDir: take, body, root, opening, sound: tone(join(tmp, 'mix-d.wav'), BODY / FPS), ...quiet });
    expect(r.ok).toBe(true);
    expect(r.files.map((f) => [f.number, f.cut, f.openingFrames, f.frames, f.soundStreams, f.bodyTheSameFrameForFrame])).toEqual([['01', 'With Prompt', OPENING, OPENING + BODY, 1, true], ['02', 'Without Prompt', 0, BODY, 1, true]]);
    expect(r.files[1].file).toBe(`Desert Tomb Expedition - Preview 02 - The Whole Film Without Prompt - ${W}x${H}.mp4`);
    const withP = frameHashes(join(take, 'preview', r.files[0].file)); const without = frameHashes(join(take, 'preview', r.files[1].file));
    expect(withP.length).toBe(OPENING + BODY); expect(withP.slice(OPENING)).toEqual(without); expect(without).toEqual(frameHashes(body));
    expect(probe(join(take, 'preview', r.files[0].file)).rate).toBe(`${FPS}/1`);
  });

  it('takes no opening while the prompt text is not in', () => {
    const root = rootWith('e', PROMPT_NOT_GIVEN); const take = join(tmp, 'take-e'); const body = bodyOf(take);
    expect(() => makePreview({ plan, takeDir: take, body, root, opening: frames(join(tmp, 'opening-e'), 3, 90), ...quiet })).toThrow(/never written for him/);
  });
});

describe('through the runner: the whole row of a take, joined (tiny frames of no game; ffmpeg)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'film-join-495bm-'));
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));
  const SIZE = '32x18'; const [W, H] = [32, 18];
  // A take whose pieces were "drawn" here: frames of flat colour, and for each piece the record the recorder would write.
  const drawTake = (take, plan) => {
    const stock = Array.from({ length: 8 }, (_, k) => { const png = new PNG({ width: W, height: H }); for (let i = 0; i < W * H; i++) { png.data[i * 4] = 30 * k; png.data[i * 4 + 1] = (i % W) * 7; png.data[i * 4 + 2] = 255 - 30 * k; png.data[i * 4 + 3] = 255; } return PNG.sync.write(png); });
    for (const p of plan.pieces) {
      const dir = join(take, 'pieces', p.folder); mkdirSync(dir, { recursive: true });
      for (let k = 0; k < p.frames; k++) writeFileSync(join(dir, `frame-${String(k).padStart(6, '0')}.png`), stock[(p.n + k) % stock.length]);
      writeFileSync(join(dir, 'record.json'), JSON.stringify({ framesAsked: p.frames, framesWritten: p.frames, pageErrors: [], fromTick: p.firstTick, firstFrameTick: p.firstTick, lastFrameTick: p.lastFrameTick, eyes: [{ name: p.eye }], fps: plan.fps, tickHz: plan.tickHz, size: plan.size, tier: plan.tier, codeHash: 'a test', seed: null, renderer: 'none: a test', pieceStart: { starts: [{ tick: p.firstTick, wrong: [] }] }, ...(p.fill === null ? {} : { filmFill: { strength: p.fill } }), ...(p.movePart === null ? {} : { movePart: { from: p.movePart[0], to: p.movePart[1] } }) })); // Order 200: each piece drawn with its row's fill and part of the move
    }
    return take;
  };
  const quietly = async (argv) => { const log = console.log; const lines = []; console.log = (...x) => lines.push(x.join(' ')); const before = process.exitCode; try { await main(argv); } finally { console.log = log; } const failedRun = process.exitCode === 1; process.exitCode = before; return { lines, failedRun }; };
  const mp4s = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mp4')).sort() : []);

  it('at the preview tier with Review stop 1 released: the whole-film preview, by its name and its next number', async () => {
    const plan = loadPlan({ size: SIZE }); const take = drawTake(join(tmp, 'take-preview'), plan);
    const next = highestPreviewNumber(previewNumbersSeen(ROOT)) + 1;
    const r = await quietly(['--join', '--take', take, '--size', SIZE, '--review-stop-1-released']);
    expect(r.failedRun).toBe(false);
    expect(mp4s(take)).toEqual(['preview-body.mp4']);
    const name = `Desert Tomb Expedition - Preview ${String(next).padStart(2, '0')} - The Whole Film - ${SIZE}.mp4`;
    expect(mp4s(join(take, 'preview'))).toEqual([name]);
    const record = JSON.parse(readFileSync(join(take, 'preview/preview.json'), 'utf8'));
    expect(record.ok).toBe(true);
    expect(record.files.map((f) => [f.file, f.frames, f.framesASecond, f.soundStreams, f.bodyTheSameFrameForFrame])).toEqual([[name, cutList.totals.frames, `${config.film.fps}/1`, 0, true]]);
    expect(record.files[0].cut).toBe('Without Prompt'); // no opening was handed in, whatever film.promptText reads
    expect(record.says).toMatch(/Without Prompt cut/);
    expect(record.sound).toMatch(/^none/);
    expect(record.cutFromPerformTake).toBe(false);
    expect(record.files[0].seconds).toBe(cutList.totals.seconds);
    expect(record.files[0].seconds).toBeLessThanOrEqual(config.film.maxSeconds);
  }, 120000);

  it('without the release: a test clip and no preview (no film take is kept before Review stop 1)', async () => {
    const plan = loadPlan({ size: SIZE }); const take = drawTake(join(tmp, 'take-held'), plan);
    const r = await quietly(['--join', '--take', take, '--size', SIZE, '--sound', join(tmp, 'no.wav')]);
    expect(r.failedRun).toBe(false);
    expect(mp4s(take)).toEqual([`test-${plan.pieces[0].shot}-to-${plan.pieces[plan.pieces.length - 1].shot}.mp4`]);
    expect(existsSync(join(take, 'preview'))).toBe(false);
    expect(r.lines.join('\n')).toMatch(/they were not used/);
  }, 120000);

  it('pieces of two builds: refused as ever, joined as a test clip with --mixed-code, never as a film take (Order 197)', async () => {
    const plan = loadPlan({ size: SIZE, tier: 'film', fps: 60 }); const take = drawTake(join(tmp, 'take-mixed'), plan);
    for (const n of [1, 4]) { // pieces 1 and 4 redrawn from another build of the page
      const rec = join(take, 'pieces', plan.pieces[n - 1].folder, 'record.json');
      writeFileSync(rec, JSON.stringify({ ...JSON.parse(readFileSync(rec, 'utf8')), codeHash: 'a later build', floatingWords: 'not drawn (--no-words, Order 197)' }));
    }
    const argv = ['--join', '--take', take, '--size', SIZE, '--tier', 'film', '--fps', '60'];
    await expect(quietly(argv)).rejects.toThrow(/codeHash is not the same in every piece/);
    await expect(quietly([...argv, '--mixed-code', '--review-stop-1-released'])).rejects.toThrow(/a test clip only/);
    const r = await quietly([...argv, '--mixed-code']);
    expect(r.failedRun).toBe(false);
    expect(r.lines.join('\n')).toMatch(/--mixed-code: 2 builds of the page: a later buil pieces 1,4; a test pieces 2,3,5,/);
    const name = `test-${plan.pieces[0].shot}-to-${plan.pieces[plan.pieces.length - 1].shot}.mp4`;
    expect(mp4s(take)).toEqual([name]);
    const manifest = JSON.parse(readFileSync(join(take, 'manifest-test.json'), 'utf8'));
    expect([manifest.mixedCode, manifest.frames, manifest.framesInFile, manifest.framesASecond, manifest.soundStreams]).toEqual([true, cutList.totals.frames * 2, cutList.totals.frames * 2, '60/1', 0]);
    expect(manifest.builds.map((b) => [b.codeHash, b.pieces.length])).toEqual([['a later build', 2], ['a test', plan.pieces.length - 2]]);
  }, 120000);

  it('at the film tier with the release: the film body as before, and no preview', async () => {
    const plan = loadPlan({ size: SIZE, tier: 'film' }); const take = drawTake(join(tmp, 'take-film'), plan);
    const r = await quietly(['--join', '--take', take, '--size', SIZE, '--tier', 'film', '--review-stop-1-released']);
    expect(r.failedRun).toBe(false);
    expect(mp4s(take)).toEqual(['film-body.mp4']);
    expect(existsSync(join(take, 'preview'))).toBe(false);
  }, 120000);

  it('at 60 frames a second: the preview holds twice the frames, and its name says so', async () => {
    const plan = loadPlan({ size: SIZE, fps: 60 }); const take = drawTake(join(tmp, 'take-60'), plan);
    const r = await quietly(['--join', '--take', take, '--size', SIZE, '--fps', '60', '--review-stop-1-released', '--number', '77']);
    expect(r.failedRun).toBe(false);
    const record = JSON.parse(readFileSync(join(take, 'preview/preview.json'), 'utf8'));
    expect(record.files.map((f) => [f.file, f.frames, f.framesASecond, f.seconds])).toEqual([[`Desert Tomb Expedition - Preview 77 - The Whole Film - ${SIZE} 60fps.mp4`, 2 * cutList.totals.frames, '60/1', cutList.totals.seconds]]);
  }, 120000);
});
