// Order 495cf(b): a piece drawn in chunks. The recorder's --only-ticks, the chunk plan (the 30 pass first, then the
// ticks in between; no chunk planned over 20 minutes at the measured frame time), the check of a chunk's record, the
// putting together with its manifest, and the runner taking a stopped draw up where it stopped.
// No browser; tiny files of no game in a temporary folder.
import { afterAll, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { moveT, parseTickList, pickFrames, planCuts, planFrames, planMoveTicks } from './record-walk.mjs';
import { checkPieceRecord, chunkJobs, chunkRuleOf, drawInChunks, framesOf, loadPlan, main } from './film-run.mjs';
import { CHUNK_RULE, PASS_BETWEEN, PASS_GRID, assemblePiece, checkChunkRecord, chunkFrameCount, needsChunks, planChunks, tickListText } from './lib/film-chunks.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'film-chunks-495cf-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const frameName = (k) => `frame-${String(k).padStart(6, '0')}.png`;
const arg = (command, name) => command[command.indexOf(name) + 1];

/** A recorder of no game: writes what a chunk's run of tools/record-walk.mjs writes, from the command alone. */
function fakeRecorder(calls, { failAt = null } = {}) {
  return async (command) => {
    calls.push(command);
    if (failAt !== null && calls.length === failAt) return 1;
    const dir = arg(command, '--frames-dir'); const fromTick = Number(arg(command, '--from-tick')); const ticks = Number(arg(command, '--ticks')); const fps = Number(arg(command, '--fps'));
    const plan = planFrames({ ticks, fps, tickHz: 60, fromTick });
    const only = command.includes('--only-ticks') ? parseTickList(arg(command, '--only-ticks')) : null;
    const drawn = pickFrames(plan, only);
    mkdirSync(dir, { recursive: true });
    for (const k of drawn) writeFileSync(join(dir, frameName(k)), `piece from ${fromTick}, frame ${k}, tick ${plan[k]}`);
    writeFileSync(join(dir, 'record.json'), JSON.stringify({
      what: 'tools/record-walk.mjs', command: `node ${command.join(' ')}`, codeHash: 'c0de', tier: arg(command, '--tier'), seed: 1, size: arg(command, '--size'), fps, tickHz: 60, fromTick, ticks,
      cameraPlacedBy: 'tick', moveFps: 30, framesAsked: drawn.length, framesWritten: drawn.length,
      onlyTicks: only ? { asked: arg(command, '--only-ticks'), framesOfThePiece: plan.length, firstTick: plan[drawn[0]], lastTick: plan[drawn[drawn.length - 1]], frames: drawn } : null,
      firstFrameTick: plan[0], lastFrameTick: plan[plan.length - 1], startState: { tick: plan[drawn[0]] }, endState: { tick: plan[drawn[drawn.length - 1]] },
      eyes: [{ name: arg(command, '--camera'), firstCamera: drawn[0] === 0 ? { pos: [0, 0, 0] } : null, lastCamera: drawn[drawn.length - 1] === plan.length - 1 ? { pos: [1, 1, 1] } : null }],
      pieceStart: { rule: 'tools/lib/film-kings.mjs', starts: [{ tick: plan[drawn[0]], covered: true, wrong: [] }] },
      secondsOfEachFrame: drawn.map(() => 0.5), wallSeconds: drawn.length * 0.5 + 2, pageErrors: [], renderer: 'no game', rawFrames: { folder: 'x', files: drawn.length, name: 'frame-%06d.png' },
    }));
    return 0;
  };
}

describe('Order 495cf(b): the recorder draws the ticks it is given', () => {
  it('reads single ticks and ranges, rising', () => {
    expect(parseTickList('7920-7928/2,7931')).toEqual([7920, 7922, 7924, 7926, 7928, 7931]);
    expect(parseTickList('5')).toEqual([5]); expect(parseTickList('5-7')).toEqual([5, 6, 7]);
    expect(() => parseTickList('7-5')).toThrow(/does not rise/);
    expect(() => parseTickList('5,5')).toThrow(/must rise/);
    expect(() => parseTickList('5-9/0')).toThrow(/does not rise/);
    expect(() => parseTickList('a-b')).toThrow(/--only-ticks wants/);
  });

  it('keeps the piece whole: a tick listed is a frame of the piece under its own number, and a tick the piece has no frame at is an error', () => {
    const plan = planFrames({ ticks: 120, fps: 30, tickHz: 60, fromTick: 780 });
    expect(pickFrames(plan)).toEqual(plan.map((_, k) => k));
    expect(pickFrames(plan, parseTickList('800-808/2'))).toEqual([10, 11, 12, 13, 14]);
    expect(() => pickFrames(plan, [781])).toThrow(/shows no frame at \(781\)/);
    expect(() => pickFrames(plan, [900])).toThrow(/780 to 898/);
  });

  it('a chunk\'s frames stand where the whole piece has them: the camera\'s move is the piece\'s, not the chunk\'s', () => {
    const whole = planFrames({ ticks: 120, fps: 60, tickHz: 60, fromTick: 780 });
    const [cut] = planCuts({ plan: whole, camera: 'T-B', movePlan: planMoveTicks({ ticks: 120, moveFps: 30, tickHz: 60, fromTick: 780 }) });
    const drawn = pickFrames(whole, parseTickList('841-859/2'));
    expect(drawn[0]).toBe(61);
    for (const k of drawn) { expect(moveT(cut, whole[k])).toBe((whole[k] - 780) / 118); expect(moveT(cut, whole[k])).toBeGreaterThan(0.5); }
  });

  it('the recorder steps to the first tick listed by the piece-start rule, draws the listed frames alone and says so in its record', () => {
    const src = readFileSync(new URL('./record-walk.mjs', import.meta.url), 'utf8');
    expect(src).toContain('await runUpTo(plan[firstDrawn]);');
    expect(src).toContain('for (const k of drawn) {');
    expect(src).toContain('framesAsked: drawn.length,');
    expect(src).toContain("if (onlyTicks && outPath) throw new Error('record-walk: --only-ticks writes raw frames only");
    expect(src).toContain('if (written !== drawn.length) process.exitCode = 1;');
  });
});

describe('Order 495cf(b): the chunk plan', () => {
  const at30 = loadPlan({}); const at60 = loadPlan({ fps: 60 });
  const rule = { frameSeconds: 11.4 };

  it('the limit is 20 minutes with a minute for the start; the frame time is given, never assumed', () => {
    expect(CHUNK_RULE).toEqual({ maxSeconds: 1200, startSeconds: 60 });
    expect(chunkFrameCount({ frameSeconds: 11.4 })).toBe(100);
    expect(chunkFrameCount({ frameSeconds: 23, startSeconds: 0 })).toBe(52);
    expect(() => chunkFrameCount({})).toThrow(/frame time/);
    expect(() => chunkFrameCount({ frameSeconds: 0 })).toThrow(/above 0/);
    expect(() => chunkFrameCount({ frameSeconds: 1500 })).toThrow(/over the chunk limit/);
    expect(() => chunkFrameCount({ frameSeconds: 5, startSeconds: 1200 })).toThrow(/start allowance/);
    expect(() => chunkRuleOf({ 'chunk-minutes': '10' })).toThrow(/go with --chunk-frame-seconds/);
    expect(chunkRuleOf({})).toBe(null);
    expect(chunkRuleOf({ 'chunk-frame-seconds': '11.4' })).toEqual({ frameSeconds: 11.4, maxSeconds: 1200, startSeconds: 60, passes: [PASS_GRID, PASS_BETWEEN] });
    expect(chunkRuleOf({ 'chunk-frame-seconds': '2', 'chunk-minutes': '5', 'chunk-start-seconds': '30', pass: 'grid' })).toEqual({ frameSeconds: 2, maxSeconds: 300, startSeconds: 30, passes: [PASS_GRID] });
    expect(() => chunkRuleOf({ 'chunk-frame-seconds': '2', pass: 'between' })).toThrow(/--pass takes grid/);
  });

  it('writes rising ticks as the recorder reads them', () => {
    for (const ticks of [[5], [5, 6, 7], [780, 782, 784], [781, 783, 785, 790], [1, 2, 4, 6, 9]]) expect(parseTickList(tickListText(ticks))).toEqual(ticks);
    expect(tickListText([780, 782, 784])).toBe('780-784/2'); expect(tickListText([5, 6, 7])).toBe('5-7'); expect(tickListText([5])).toBe('5');
  });

  it('at 30 a short piece is one run and piece 12 (300 frames, 58 minutes at 11.4 s) is three chunks of at most 20 minutes', () => {
    const p3 = at30.pieces[2]; const p12 = at30.pieces[11];
    expect(needsChunks(p3, { fps: 30, gridFps: 30, ...rule })).toBe(false);
    expect(needsChunks(p12, { fps: 30, gridFps: 30, ...rule })).toBe(true);
    const chunks = planChunks(p12, { fps: 30, gridFps: 30, tickHz: 60, ...rule, pieceDir: '/take/pieces/12-m4-s2' });
    expect(chunks.map((c) => [c.n, c.pass, c.onlyTicks, c.count])).toEqual([[1, 'grid', '7920-8118/2', 100], [2, 'grid', '8120-8318/2', 100], [3, 'grid', '8320-8518/2', 100]]);
    for (const c of chunks) {
      expect(c.estimateSeconds).toBeLessThanOrEqual(1200);
      expect(c.command.slice(0, p12.command.length - 1)).toEqual(p12.command.slice(0, -1));
      expect(arg(c.command, '--frames-dir')).toBe(`/take/pieces/12-m4-s2/${c.folder}`);
      expect(arg(c.command, '--only-ticks')).toBe(c.onlyTicks);
      expect(c.folder).toBe(`chunks/0${c.n}-grid-${c.firstTick}-${c.lastTick}`);
    }
  });

  it('at 60 every piece goes in chunks: the 30 pass first, with the very ticks of the 30 piece, then the ticks in between; every frame once; none over the limit', () => {
    let chunksSeen = 0;
    for (let i = 0; i < at60.pieces.length; i++) {
      const p = at60.pieces[i]; const p30 = at30.pieces[i];
      expect(needsChunks(p, { fps: 60, gridFps: 30, ...rule })).toBe(true);
      const chunks = planChunks(p, { fps: 60, gridFps: 30, tickHz: 60, ...rule });
      const passes = chunks.map((c) => c.pass);
      expect(passes.lastIndexOf(PASS_GRID)).toBeLessThan(passes.indexOf(PASS_BETWEEN));
      const ticksOf = (pass) => chunks.filter((c) => c.pass === pass).flatMap((c) => parseTickList(c.onlyTicks));
      expect(ticksOf(PASS_GRID)).toEqual(planFrames({ ticks: p30.ticks, fps: 30, tickHz: 60, fromTick: p30.firstTick }));
      expect(ticksOf(PASS_BETWEEN)).toEqual(ticksOf(PASS_GRID).map((t) => t + 1));
      expect(chunks.flatMap((c) => c.frames).sort((x, y) => x - y)).toEqual(Array.from({ length: p.frames }, (_, k) => k));
      const whole = planFrames({ ticks: p.ticks, fps: 60, tickHz: 60, fromTick: p.firstTick });
      for (const c of chunks) {
        expect(c.estimateSeconds).toBeLessThanOrEqual(1200); expect(c.count).toBeLessThanOrEqual(100);
        expect(pickFrames(whole, parseTickList(arg(c.command, '--only-ticks')))).toEqual(c.frames);
        expect(arg(c.command, '--fps')).toBe('60'); expect(arg(c.command, '--from-tick')).toBe(String(p.firstTick)); expect(arg(c.command, '--ticks')).toBe(String(p.ticks));
      }
      chunksSeen += chunks.length;
    }
    expect(chunksSeen).toBeGreaterThan(2 * at60.pieces.length - 1);
    expect(() => planChunks(at60.pieces[0], { fps: 45, gridFps: 30, tickHz: 60, ...rule })).toThrow(/not a whole number/);
  });
});

describe('Order 495cf(b): a chunk\'s record, and the piece put together', () => {
  const plan = loadPlan({ fps: 60, takeDir: join(tmp, 'take-a') });
  const piece = plan.pieces[2]; const pieceDir = join(tmp, 'take-a', 'pieces', piece.folder);
  const chunks = planChunks(piece, { fps: 60, gridFps: 30, tickHz: 60, frameSeconds: 30, pieceDir });
  const calls = []; const run = fakeRecorder(calls);

  it('four chunks of at most 38 frames: two in the 30 pass, two in between', () => {
    expect(chunks.map((c) => [c.pass, c.count, c.onlyTicks])).toEqual([['grid', 38, '780-854/2'], ['grid', 22, '856-898/2'], ['between', 38, '781-855/2'], ['between', 22, '857-899/2']]);
  });

  it('a chunk\'s record passes when it holds the chunk\'s frames, started by the piece-start rule at its first tick, the camera by tick', async () => {
    for (const c of chunks) await run(c.command);
    const c = chunks[1]; const dir = join(pieceDir, c.folder); const good = () => readJson(join(dir, 'record.json'));
    expect(checkChunkRecord(c, good(), piece, plan, { kingsExpected: true, dir })).toEqual([]);
    expect(checkChunkRecord(c, { ...good(), framesWritten: c.count - 1 }, piece, plan).length).toBe(1);
    expect(checkChunkRecord(c, { ...good(), pageErrors: ['x'] }, piece, plan).length).toBe(1);
    expect(checkChunkRecord(c, { ...good(), onlyTicks: null }, piece, plan).length).toBe(1);
    expect(checkChunkRecord(chunks[0], good(), piece, plan).length).toBeGreaterThanOrEqual(1);
    expect(checkChunkRecord(c, { ...good(), ticks: piece.ticks + 2 }, piece, plan).length).toBe(1);
    expect(checkChunkRecord(c, { ...good(), cameraPlacedBy: undefined }, piece, plan).length).toBe(1);
    expect(checkChunkRecord(c, { ...good(), moveFps: 60 }, piece, plan).length).toBe(1);
    expect(checkChunkRecord(c, { ...good(), pieceStart: { starts: [{ tick: piece.firstTick, wrong: [] }] } }, piece, plan, { kingsExpected: true }).length).toBe(1);
    expect(checkChunkRecord(c, { ...good(), pieceStart: { starts: [{ tick: c.firstTick, wrong: [{ id: 'king2' }] }] } }, piece, plan, { kingsExpected: true }).length).toBe(1);
    rmSync(join(dir, frameName(c.frames[3])));
    expect(checkChunkRecord(c, good(), piece, plan, { dir })).toEqual(['1 of the chunk\'s frames are not in its folder']);
    await run(c.command);
  });

  it('put together: every frame under its number in the piece, a manifest of tick ranges and hashes, and a record the runner passes', () => {
    const { manifest, record } = assemblePiece({ pieceDir, piece, plan, chunks, frameSeconds: 30 });
    for (let k = 0; k < piece.frames; k++) expect(readFileSync(join(pieceDir, frameName(k)), 'utf8')).toBe(`piece from 780, frame ${k}, tick ${780 + k}`);
    expect(readJson(join(pieceDir, 'chunks.json'))).toEqual(manifest);
    expect(manifest.rule).toMatchObject({ maxChunkSeconds: 1200, startSeconds: 60, frameSeconds: 30 });
    expect(manifest.chunks.map((c) => [c.pass, c.firstTick, c.lastTick, c.frames])).toEqual([['grid', 780, 854, 38], ['grid', 856, 898, 22], ['between', 781, 855, 38], ['between', 857, 899, 22]]);
    for (const c of manifest.chunks) {
      expect(c.recordSha256).toBe(sha256(readFileSync(join(pieceDir, c.folder, 'record.json'))));
      expect(c.pieceStart[0].tick).toBe(c.firstTick);
      for (const f of c.frameSha256) { expect(f.tick).toBe(780 + f.frame); expect(f.sha256).toBe(sha256(readFileSync(join(pieceDir, frameName(f.frame))))); }
    }
    expect(manifest.chunks.flatMap((c) => c.frameSha256).length).toBe(piece.frames);
    expect(checkPieceRecord(piece, record, plan, { kingsExpected: true })).toEqual([]);
    expect(record.pieceStart.starts.map((s) => s.tick)).toEqual([780, 856, 781, 857]);
    expect(record.secondsOfEachFrame.length).toBe(piece.frames);
    expect(record.eyes[0].firstCamera).toEqual({ pos: [0, 0, 0] }); expect(record.eyes[0].lastCamera).toEqual({ pos: [1, 1, 1] });
    expect(record.chunked).toMatchObject({ manifest: 'chunks.json', chunks: 4 });
  });

  it('a chunk that is missing is an error, not a piece with a hole', () => {
    const other = join(tmp, 'take-hole', 'pieces', piece.folder);
    const some = planChunks(piece, { fps: 60, gridFps: 30, tickHz: 60, frameSeconds: 30, pieceDir: other });
    return (async () => {
      const r = fakeRecorder([]); for (const c of some) await r(c.command);
      expect(() => assemblePiece({ pieceDir: other, piece, plan, chunks: some.slice(0, 3), frameSeconds: 30 })).toThrow(/hold 98 frames, the piece needs 120/);
    })();
  });
});

describe('Order 495cf(b): the runner draws in chunks and takes a stopped draw up again', () => {
  const takeDir = join(tmp, 'take-b');
  const plan = loadPlan({ fps: 60, takeDir });
  const rule = chunkRuleOf({ 'chunk-frame-seconds': '30' });
  const pieces = [plan.pieces[2], plan.pieces[3]];
  const jobsNow = () => chunkJobs(plan, pieces, rule, takeDir);

  it('the 30 pass of every piece is drawn before any tick in between; a run that fails stops the draw and keeps what passed', async () => {
    const calls = [];
    const ok = await drawInChunks({ plan, jobs: jobsNow(), rule, redo: false, kingsExpected: true, run: fakeRecorder(calls, { failAt: 6 }) });
    expect(ok).toBe(false); process.exitCode = 0;
    expect(calls.map((c) => arg(c, '--only-ticks'))).toEqual(['780-854/2', '856-898/2', '960-1034/2', '1036-1078/2', '781-855/2', '857-899/2']);
    expect(existsSync(join(takeDir, 'pieces', pieces[0].folder, 'record.json'))).toBe(false);
  });

  it('started again, the chunks that pass are left alone, the rest are drawn, and both pieces are put together', async () => {
    const calls = [];
    const ok = await drawInChunks({ plan, jobs: jobsNow(), rule, redo: false, kingsExpected: true, run: fakeRecorder(calls) });
    expect(ok).toBe(true);
    expect(calls.map((c) => arg(c, '--only-ticks'))).toEqual(['857-899/2', '961-1035/2', '1037-1079/2']);
    for (const p of pieces) {
      const dir = join(takeDir, 'pieces', p.folder);
      expect(checkPieceRecord(p, readJson(join(dir, 'record.json')), plan, { kingsExpected: true })).toEqual([]);
      expect(readdirSync(dir).filter((f) => f.endsWith('.png')).length).toBe(p.frames);
      expect(readJson(join(dir, 'chunks.json')).chunks.length).toBe(4);
    }
    const again = [];
    expect(await drawInChunks({ plan, jobs: jobsNow(), rule, redo: false, kingsExpected: true, run: fakeRecorder(again) })).toBe(true);
    expect(again.length).toBe(0);
  });

  it('--pass grid draws the 30 pass alone and leaves the piece without a record until the rest is drawn', async () => {
    const dirC = join(tmp, 'take-c'); const planC = loadPlan({ fps: 60, takeDir: dirC }); const grid = chunkRuleOf({ 'chunk-frame-seconds': '30', pass: 'grid' });
    const calls = []; const p = planC.pieces[2];
    expect(await drawInChunks({ plan: planC, jobs: chunkJobs(planC, [p], grid, dirC), rule: grid, redo: false, kingsExpected: true, run: fakeRecorder(calls) })).toBe(true);
    expect(calls.map((c) => arg(c, '--only-ticks'))).toEqual(['780-854/2', '856-898/2']);
    expect(existsSync(join(dirC, 'pieces', p.folder, 'record.json'))).toBe(false);
    const both = chunkRuleOf({ 'chunk-frame-seconds': '30' }); const more = [];
    expect(await drawInChunks({ plan: planC, jobs: chunkJobs(planC, [p], both, dirC), rule: both, redo: false, kingsExpected: true, run: fakeRecorder(more) })).toBe(true);
    expect(more.map((c) => arg(c, '--only-ticks'))).toEqual(['781-855/2', '857-899/2']);
    expect(existsSync(join(dirC, 'pieces', p.folder, 'record.json'))).toBe(true);
  });

  it('the judge compares a chunk\'s folder with a whole piece\'s at the ticks both hold', async () => {
    const png = (v) => { const p = new PNG({ width: 2, height: 2 }); p.data.fill(v); return PNG.sync.write(p); };
    const whole = join(tmp, 'judge-whole'); const chunk = join(tmp, 'judge-chunk'); mkdirSync(whole); mkdirSync(chunk);
    for (let k = 0; k < 6; k++) writeFileSync(join(whole, frameName(k)), png(10 * k));
    writeFileSync(join(whole, 'record.json'), JSON.stringify({ framesWritten: 6, fromTick: 100, tickHz: 60, fps: 30 }));
    for (const k of [3, 4]) writeFileSync(join(chunk, frameName(k)), png(10 * k));
    const chunkRecord = { framesWritten: 2, fromTick: 100, tickHz: 60, fps: 30, onlyTicks: { frames: [3, 4] } };
    writeFileSync(join(chunk, 'record.json'), JSON.stringify(chunkRecord));
    expect(framesOf(chunkRecord)).toEqual([{ tick: 106, k: 3 }, { tick: 108, k: 4 }]);
    expect(framesOf({ framesWritten: 2, fromTick: 100, tickHz: 60, fps: 30 })).toEqual([{ tick: 100, k: 0 }, { tick: 102, k: 1 }]);
    const r = await main(['--judge', whole, chunk]);
    expect(r.sharedTicks).toBe(2); expect(r.sameBytes).toBe(2); expect(r.passing).toBe(2);
    expect(process.exitCode ?? 0).toBe(0);
  });
});
