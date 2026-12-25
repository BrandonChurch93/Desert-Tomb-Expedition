// Order 495cf(b), the lead-in (the Lead's mail of 5:59 PM Dec 24, point 4): a chunk that starts past the piece's first
// tick is led in by ONE draw at the piece's first tick, with the piece's eye, and nothing of that draw is kept.
// MEASURED on piece 12 (S04, ticks 7920 to 8518, 320x180, software-drawn): a page whose first draw was a later tick
// stood up to 59 pixels off the one run (by 1 of 255) on every frame it drew; led in at 7920 it stood 0 off.
// No browser; tiny files of no game in a temporary folder.
import { afterAll, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WALKER_EYE, leadInFor, pageFirstFrame, parseTickList, pickFrames, planCuts, planFrames } from './record-walk.mjs';
import { checkPieceRecord, chunkJobs, chunkRuleOf, drawInChunks, loadPlan } from './film-run.mjs';
import { assemblePiece, checkChunkRecord, manifestLeadInWrong, planChunks } from './lib/film-chunks.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'film-chunk-lead-in-495cf-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const frameName = (k) => `frame-${String(k).padStart(6, '0')}.png`;
const arg = (command, name) => command[command.indexOf(name) + 1];

/** A recorder of no game: what a chunk's run writes, led in (as the recorder now is) or not (as it was). */
function fakeRecorder(calls, { ledIn = true } = {}) {
  return async (command) => {
    calls.push(command);
    const dir = arg(command, '--frames-dir'); const fromTick = Number(arg(command, '--from-tick')); const ticks = Number(arg(command, '--ticks')); const fps = Number(arg(command, '--fps'));
    const plan = planFrames({ ticks, fps, tickHz: 60, fromTick });
    const only = command.includes('--only-ticks') ? parseTickList(arg(command, '--only-ticks')) : null;
    const drawn = pickFrames(plan, only); const eye = arg(command, '--camera');
    const lead = leadInFor(planCuts({ plan, camera: eye }), plan, drawn[0]);
    mkdirSync(dir, { recursive: true });
    for (const k of drawn) writeFileSync(join(dir, frameName(k)), `piece from ${fromTick}, frame ${k}, tick ${plan[k]}`);
    writeFileSync(join(dir, 'record.json'), JSON.stringify({
      what: 'tools/record-walk.mjs', command: `node ${command.join(' ')}`, codeHash: 'c0de', tier: arg(command, '--tier'), seed: 1, size: arg(command, '--size'), fps, tickHz: 60, fromTick, ticks,
      cameraPlacedBy: 'tick', moveFps: 30, framesAsked: drawn.length, framesWritten: drawn.length,
      onlyTicks: only ? { asked: arg(command, '--only-ticks'), framesOfThePiece: plan.length, firstTick: plan[drawn[0]], lastTick: plan[drawn[drawn.length - 1]], frames: drawn } : null,
      leadIn: ledIn && lead ? { draws: [{ tick: lead.tick, frame: lead.frame, eye, beforeTick: plan[drawn[0]], kept: false, seconds: 0.4 }] } : null,
      firstFrameTick: plan[0], lastFrameTick: plan[plan.length - 1], startState: { tick: plan[drawn[0]] }, endState: { tick: plan[drawn[drawn.length - 1]] },
      eyes: [{ name: eye, firstCamera: drawn[0] === 0 ? { pos: [0, 0, 0] } : null, lastCamera: drawn[drawn.length - 1] === plan.length - 1 ? { pos: [1, 1, 1] } : null }],
      pieceStart: { rule: 'tools/lib/film-kings.mjs', starts: [{ tick: plan[drawn[0]], covered: true, wrong: [], leadInTick: ledIn && lead ? lead.tick : null }] },
      secondsOfEachFrame: drawn.map(() => 0.5), wallSeconds: drawn.length * 0.5 + 2, pageErrors: [], renderer: 'no game', rawFrames: { folder: 'x', files: drawn.length, name: 'frame-%06d.png' },
    }));
    return 0;
  };
}

describe('Order 495cf(b), the lead-in: where the page of a frame draws first in the one run', () => {
  const plan = planFrames({ ticks: 600, fps: 30, tickHz: 60, fromTick: 7920 });

  it('a piece of one eye: the piece\'s first frame, whatever frame the run starts at', () => {
    const cuts = planCuts({ plan, camera: 'S04' });
    for (const k of [0, 1, 122, 244, 299]) expect(pageFirstFrame(cuts, k)).toBe(0);
    expect(leadInFor(cuts, plan, 0)).toBe(null);
    expect(leadInFor(cuts, plan, 122)).toEqual({ frame: 0, tick: 7920 });
    expect(leadInFor(cuts, plan, 244)).toEqual({ frame: 0, tick: 7920 });
    const walker = planCuts({ plan });
    expect(walker[0].name).toBe(WALKER_EYE);
    expect(leadInFor(walker, plan, 0)).toBe(null);
    expect(leadInFor(walker, plan, 150)).toEqual({ frame: 0, tick: 7920 });
  });

  it('at 60 frames a second the in-between ticks are led in at the piece\'s first tick too', () => {
    const p60 = planFrames({ ticks: 600, fps: 60, tickHz: 60, fromTick: 7920 });
    const cuts = planCuts({ plan: p60, camera: 'S04' });
    expect(leadInFor(cuts, p60, 1)).toEqual({ frame: 0, tick: 7920 });
    expect(leadInFor(cuts, p60, 489)).toEqual({ frame: 0, tick: 7920 });
  });

  it('a cut back to the walker\'s eye opens the page afresh: frames from there on are led in at that cut\'s first frame, and that frame itself needs none', () => {
    const cuts = planCuts({ plan, cuts: '7920:S04,8100:walker,8300:S05,8400:S04' });
    const at = (tick) => plan.indexOf(tick);
    expect(pageFirstFrame(cuts, at(8098))).toBe(0);
    expect(leadInFor(cuts, plan, at(8100))).toBe(null);
    expect(leadInFor(cuts, plan, at(8102))).toEqual({ frame: at(8100), tick: 8100 });
    // A film camera after the walker's eye is set on the same page: no fresh page, the lead-in stays at the cut back.
    expect(leadInFor(cuts, plan, at(8300))).toEqual({ frame: at(8100), tick: 8100 });
    expect(leadInFor(cuts, plan, at(8500))).toEqual({ frame: at(8100), tick: 8100 });
    // The walker's eye first, a camera after: one page from the piece's first frame.
    const other = planCuts({ plan, cuts: '7920:walker,8100:S04' });
    expect(leadInFor(other, plan, at(8200))).toEqual({ frame: 0, tick: 7920 });
  });
});

describe('Order 495cf(b), the lead-in: the recorder draws it once and keeps nothing of it', () => {
  const src = readFileSync(new URL('./record-walk.mjs', import.meta.url), 'utf8');
  const from = src.indexOf('const drawLeadIn = async (lead, target) => {'); const to = src.indexOf('const runUpTo = async (target) => {');
  const body = src.slice(from, to);

  it('one draw at the lead-in\'s tick with the eye of that frame; no pixels read, no frame written, no frame counted', () => {
    expect(from).toBeGreaterThan(0); expect(to).toBeGreaterThan(from);
    expect(body).toContain('await stepTo(lead.tick);');
    expect(body.split("await call('draw');").length - 1).toBe(1);
    expect(body).toContain('if (c.name !== WALKER_EYE) await setEye(c, lead.frame);');
    // The lead-in's camera is set by the very lines that set a kept frame's: by tick, once in the file.
    const eye = src.slice(src.indexOf('const setEye = async (cut, k) => {'), from);
    expect(eye).toContain('const t = moveT(cut, plan[k]);');
    expect(eye).toContain("await call('setCamera', cam.pos, cam.lookAt, cam.vfovDeg);");
    expect(src.split("await call('setCamera'").length - 1).toBe(1);
    expect(src).toContain('const cam = await setEye(cut, k);');
    for (const kept of ['pixels(', 'writePng', 'enc.', 'written', 'seconds.push', 'framesDir']) expect(body).not.toContain(kept);
    expect(body).toContain('kept: false');
  });

  it('every run-up asks for it, in tick order with the warm-up draws, and the kings\' table is still checked after', () => {
    const run = src.slice(to, src.indexOf('await runUpTo(plan[firstDrawn]);'));
    expect(run).toContain('const lead = leadInFor(cuts, plan, plan.indexOf(target));');
    expect(run).toContain('if (!kingsSchedule) { if (lead) await drawLeadIn(lead, target); await stepTo(target); return; }');
    expect(run).toContain("for (const w of want.warmTicks) { if (!led && w >= lead.tick) { await drawLeadIn(lead, target); led = true; } await stepTo(w); await call('draw'); }");
    expect(run.indexOf('if (!led) await drawLeadIn(lead, target);')).toBeLessThan(run.indexOf('start.wrong = kingsMismatch(want.isLow, table);'));
    expect(run).toContain('leadInTick: lead ? lead.tick : null');
    expect(src).toContain('leadIn: leadIns.length ? {');
  });

  it('a run from the piece\'s first frame, and the one run, are led in by nothing: no call is added to them', () => {
    const plan = planFrames({ ticks: 120, fps: 30, tickHz: 60, fromTick: 780 });
    const cuts = planCuts({ plan, camera: 'T-B' });
    expect(leadInFor(cuts, plan, pickFrames(plan, null)[0])).toBe(null);
    expect(leadInFor(cuts, plan, pickFrames(plan, parseTickList('780-838/2'))[0])).toBe(null);
  });
});

describe('Order 495cf(b), the lead-in: the runner asks for it of every chunk past the piece\'s first tick', () => {
  const takeDir = join(tmp, 'take-a');
  const plan = loadPlan({ fps: 60, takeDir });
  const piece = plan.pieces[2]; const pieceDir = join(takeDir, 'pieces', piece.folder);
  const chunks = planChunks(piece, { fps: 60, gridFps: 30, tickHz: 60, frameSeconds: 30, pieceDir });

  it('a chunk\'s record: none at the piece\'s first tick, one at that tick for every other chunk, with the piece\'s eye, not kept', async () => {
    for (const c of chunks) await fakeRecorder([])(c.command);
    const rec = (c) => readJson(join(pieceDir, c.folder, 'record.json'));
    const opts = { kingsExpected: true, leadInExpected: true };
    expect(chunks.map((c) => c.firstTick)).toEqual([780, 856, 781, 857]);
    for (const c of chunks) expect(checkChunkRecord(c, rec(c), piece, plan, opts)).toEqual([]);
    expect(rec(chunks[0]).leadIn).toBe(null);
    for (const c of chunks.slice(1)) expect(rec(c).leadIn.draws).toEqual([{ tick: 780, frame: 0, eye: piece.eye, beforeTick: c.firstTick, kept: false, seconds: 0.4 }]);
    const c = chunks[1]; const draw = rec(c).leadIn.draws[0];
    const withLead = (draws) => ({ ...rec(c), leadIn: draws ? { draws } : null });
    expect(checkChunkRecord(c, withLead(null), piece, plan, opts)).toEqual([`the lead-in is not told; a chunk that starts at tick 856 needs one draw at the piece's first tick 780, eye ${piece.eye}, not kept`]);
    expect(checkChunkRecord(c, withLead([{ ...draw, tick: 782 }]), piece, plan, opts).length).toBe(1);
    expect(checkChunkRecord(c, withLead([{ ...draw, beforeTick: 858 }]), piece, plan, opts).length).toBe(1);
    expect(checkChunkRecord(c, withLead([{ ...draw, kept: true }]), piece, plan, opts).length).toBe(1);
    expect(checkChunkRecord(c, withLead([{ ...draw, eye: WALKER_EYE }]), piece, plan, opts).length).toBe(1);
    expect(checkChunkRecord(c, withLead([draw, draw]), piece, plan, opts).length).toBe(1);
    expect(checkChunkRecord(chunks[0], { ...rec(chunks[0]), leadIn: { draws: [draw] } }, piece, plan, opts).length).toBe(1);
  });

  it('put together, the list of chunks tells each lead-in, and a list without them is told as wrong', () => {
    const { manifest } = assemblePiece({ pieceDir, piece, plan, chunks, frameSeconds: 30 });
    expect(manifest.chunks.map((c) => c.leadIn && c.leadIn.map((d) => [d.tick, d.beforeTick, d.kept]))).toEqual([null, [[780, 856, false]], [[780, 781, false]], [[780, 857, false]]]);
    expect(manifestLeadInWrong(manifest, piece)).toEqual([]);
    const bare = { ...manifest, chunks: manifest.chunks.map((c) => ({ ...c, leadIn: null })) };
    expect(manifestLeadInWrong(bare, piece)).toEqual([2, 3, 4].map((n) => `chunk ${n} (ticks ${chunks[n - 1].firstTick} to ${chunks[n - 1].lastTick}) was not led in by one draw at the piece's first tick 780`));
    expect(manifestLeadInWrong({}, piece).length).toBe(1);
  });

  it('the runner stops at the first chunk past the piece\'s first tick that was not led in, and says why', async () => {
    const dir = join(tmp, 'take-b'); const p = loadPlan({ fps: 60, takeDir: dir }); const rule = chunkRuleOf({ 'chunk-frame-seconds': '30' });
    const calls = []; const said = []; const error = console.error; console.error = (line) => said.push(String(line));
    let ok;
    try { ok = await drawInChunks({ plan: p, jobs: chunkJobs(p, [p.pieces[2]], rule, dir), rule, redo: false, kingsExpected: true, leadInExpected: true, run: fakeRecorder(calls, { ledIn: false }) }); } finally { console.error = error; }
    expect(ok).toBe(false); process.exitCode = 0;
    expect(calls.map((c) => arg(c, '--only-ticks'))).toEqual(['780-854/2', '856-898/2']);
    expect(said.join('\n')).toMatch(/chunk 2 of 4 .* FAILS .*the lead-in is not told; a chunk that starts at tick 856 needs one draw at the piece's first tick 780/);
  });

  it('chunks drawn before the lead-in are drawn anew, a piece put together from them is put together anew, and what is led in is left alone', async () => {
    const dir = join(tmp, 'take-c'); const p = loadPlan({ fps: 60, takeDir: dir }); const rule = chunkRuleOf({ 'chunk-frame-seconds': '30' });
    const jobs = () => chunkJobs(p, [p.pieces[2]], rule, dir); const pdir = join(dir, 'pieces', p.pieces[2].folder);
    const old = [];
    expect(await drawInChunks({ plan: p, jobs: jobs(), rule, redo: false, kingsExpected: true, run: fakeRecorder(old, { ledIn: false }) })).toBe(true);
    expect(old.length).toBe(4);
    expect(manifestLeadInWrong(readJson(join(pdir, 'chunks.json')), p.pieces[2]).length).toBe(3);
    const now = [];
    expect(await drawInChunks({ plan: p, jobs: jobs(), rule, redo: false, kingsExpected: true, leadInExpected: true, run: fakeRecorder(now) })).toBe(true);
    expect(now.map((c) => arg(c, '--only-ticks'))).toEqual(['856-898/2', '781-855/2', '857-899/2']);
    expect(manifestLeadInWrong(readJson(join(pdir, 'chunks.json')), p.pieces[2])).toEqual([]);
    expect(checkPieceRecord(p.pieces[2], readJson(join(pdir, 'record.json')), p, { kingsExpected: true })).toEqual([]);
    const again = [];
    expect(await drawInChunks({ plan: p, jobs: jobs(), rule, redo: false, kingsExpected: true, leadInExpected: true, run: fakeRecorder(again) })).toBe(true);
    expect(again.length).toBe(0);
    expect(existsSync(join(pdir, frameName(119)))).toBe(true);
  });

  it('the runner\'s own draw asks for the lead-in', () => {
    const src = readFileSync(new URL('./film-run.mjs', import.meta.url), 'utf8');
    expect(src).toContain('drawInChunks({ plan, jobs, rule: chunkRule, redo: a.redo === true, kingsExpected, run: runNode, leadInExpected: true })');
  });
});
