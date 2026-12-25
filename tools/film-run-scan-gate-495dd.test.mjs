import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { afterEach, describe, expect, it } from 'vitest';
import {
  SCAN_GATE_EXIT_CODE,
  chunkJobs,
  chunkRuleOf,
  drawInChunks,
  loadPlan,
  scanGateOptionsOf,
} from './film-run.mjs';
import { leadInFor, parseTickList, pickFrames, planCuts, planFrames } from './record-walk.mjs';

const tempDirs = [];
const frameName = (k) => `frame-${String(k).padStart(6, '0')}.png`;
const arg = (command, name) => command[command.indexOf(name) + 1];

function makeTempDir() {
  const d = mkdtempSync(join(tmpdir(), 'film-run-scan-gate-495dd-'));
  tempDirs.push(d);
  return d;
}

function makePngBytes(width, height, { solidRgba = null } = {}) {
  const png = new PNG({ width, height });
  if (solidRgba) {
    for (let i = 0; i < png.data.length; i += 4) {
      png.data[i] = solidRgba[0];
      png.data[i + 1] = solidRgba[1];
      png.data[i + 2] = solidRgba[2];
      png.data[i + 3] = solidRgba[3];
    }
  } else {
    for (let i = 0; i < png.data.length; i += 4) {
      png.data[i] = 20;
      png.data[i + 1] = 16;
      png.data[i + 2] = 12;
      png.data[i + 3] = 255;
    }
    const last = (width * height - 1) * 4;
    png.data[last] = 24;
  }
  return PNG.sync.write(png);
}

/** Stubbed recorder writing real synthetic PNGs (no browser). */
function stubRecorder(calls, { blackFrames = new Set(), drawSecondsByFrame = null, defaultSeconds = 0.5 } = {}) {
  const normalPng = makePngBytes(8, 4);
  const blackPng = makePngBytes(8, 4, { solidRgba: [0, 0, 0, 0] });

  return async (command) => {
    calls.push(command);
    const dir = arg(command, '--frames-dir');
    const fromTick = Number(arg(command, '--from-tick'));
    const ticks = Number(arg(command, '--ticks'));
    const fps = Number(arg(command, '--fps'));
    const plan = planFrames({ ticks, fps, tickHz: 60, fromTick });
    const only = command.includes('--only-ticks') ? parseTickList(arg(command, '--only-ticks')) : null;
    const drawn = pickFrames(plan, only);
    const eye = arg(command, '--camera');
    const lead = leadInFor(planCuts({ plan, camera: eye }), plan, drawn[0]);

    mkdirSync(dir, { recursive: true });
    for (const k of drawn) {
      writeFileSync(join(dir, frameName(k)), blackFrames.has(k) ? blackPng : normalPng);
    }
    const secondsOfEachFrame = drawn.map((k) => (drawSecondsByFrame && drawSecondsByFrame.has(k) ? drawSecondsByFrame.get(k) : defaultSeconds));
    writeFileSync(
      join(dir, 'record.json'),
      JSON.stringify({
        what: 'tools/record-walk.mjs',
        command: `node ${command.join(' ')}`,
        codeHash: 'c0de',
        tier: arg(command, '--tier'),
        seed: 1,
        size: arg(command, '--size'),
        fps,
        tickHz: 60,
        fromTick,
        ticks,
        cameraPlacedBy: 'tick',
        moveFps: 30,
        framesAsked: drawn.length,
        framesWritten: drawn.length,
        onlyTicks: only
          ? { asked: arg(command, '--only-ticks'), framesOfThePiece: plan.length, firstTick: plan[drawn[0]], lastTick: plan[drawn[drawn.length - 1]], frames: drawn }
          : null,
        leadIn: lead ? { draws: [{ tick: lead.tick, frame: lead.frame, eye, beforeTick: plan[drawn[0]], kept: false, seconds: 0.4 }] } : null,
        firstFrameTick: plan[0],
        lastFrameTick: plan[plan.length - 1],
        startState: { tick: plan[drawn[0]] },
        endState: { tick: plan[drawn[drawn.length - 1]] },
        eyes: [{ name: eye, firstCamera: drawn[0] === 0 ? { pos: [0, 0, 0] } : null, lastCamera: drawn[drawn.length - 1] === plan.length - 1 ? { pos: [1, 1, 1] } : null }],
        pieceStart: { rule: 'tools/lib/film-kings.mjs', starts: [{ tick: plan[drawn[0]], covered: true, wrong: [], leadInTick: lead ? lead.tick : null }] },
        secondsOfEachFrame,
        wallSeconds: secondsOfEachFrame.reduce((a, b) => a + b, 0) + 1,
        pageErrors: [],
        renderer: 'synthetic-stub-webgl',
        rawFrames: { folder: 'x', files: drawn.length, name: 'frame-%06d.png' },
      }),
    );
    return 0;
  };
}

afterEach(() => {
  process.exitCode = 0;
  while (tempDirs.length) rmSync(tempDirs.pop(), { recursive: true, force: true });
});

describe('tools/film-run.mjs scan gate (Order 495dd Step 1)', () => {
  it('black chunk fails with SCAN_GATE_EXIT_CODE, is not kept, and leaves earlier verified chunks untouched', async () => {
    const dir = makeTempDir();
    const plan = loadPlan({ fps: 60, takeDir: dir });
    const rule = chunkRuleOf({ 'chunk-frame-seconds': '30' });
    const jobs = chunkJobs(plan, [plan.pieces[2]], rule, dir);
    // Piece 03 has 4 chunks; chunk 2 (grid) starts at frame 76 (tick 856)
    const badFrame = jobs[0].chunks[1].frames[0];
    const calls = [];
    const errors = [];
    const origError = console.error;
    console.error = (...args) => errors.push(args.join(' '));
    let ok;
    try {
      ok = await drawInChunks({
        plan,
        jobs,
        rule,
        redo: false,
        kingsExpected: true,
        leadInExpected: true,
        run: stubRecorder(calls, { blackFrames: new Set([badFrame]) }),
      });
    } finally {
      console.error = origError;
    }

    expect(ok).toBe(false);
    expect(process.exitCode).toBe(SCAN_GATE_EXIT_CODE);
    expect(calls).toHaveLength(2);
    // Chunk 1 stayed verified & untouched; chunk 2's record.json was removed so it is NOT kept
    expect(existsSync(join(jobs[0].dir, jobs[0].chunks[0].folder, 'record.json'))).toBe(true);
    expect(existsSync(join(jobs[0].dir, jobs[0].chunks[1].folder, 'record.json'))).toBe(false);
    expect(existsSync(join(jobs[0].dir, 'record.json'))).toBe(false);
    expect(errors.join('\n')).toContain(`[one-colour] ${frameName(badFrame)}`);

    // Re-running with clean frames leaves chunk 1 alone and finishes cleanly
    process.exitCode = 0;
    const retryCalls = [];
    const retryOk = await drawInChunks({
      plan,
      jobs: chunkJobs(plan, [plan.pieces[2]], rule, dir),
      rule,
      redo: false,
      kingsExpected: true,
      leadInExpected: true,
      run: stubRecorder(retryCalls),
    });
    expect(retryOk).toBe(true);
    // Only chunks 2, 3, 4 drawn; chunk 1 was kept untouched
    expect(retryCalls).toHaveLength(3);
  });

  it('normal chunk passes and assembles the piece', async () => {
    const dir = makeTempDir();
    const plan = loadPlan({ fps: 60, takeDir: dir });
    const rule = chunkRuleOf({ 'chunk-frame-seconds': '30' });
    const jobs = chunkJobs(plan, [plan.pieces[2]], rule, dir);
    const calls = [];
    const ok = await drawInChunks({
      plan,
      jobs,
      rule,
      redo: false,
      kingsExpected: true,
      leadInExpected: true,
      run: stubRecorder(calls),
    });
    expect(ok).toBe(true);
    expect(calls).toHaveLength(4);
    expect(existsSync(join(jobs[0].dir, 'record.json'))).toBe(true);
  });

  it('allow-listed black frame passes when passed through scanGateOptionsOf', async () => {
    const dir = makeTempDir();
    const plan = loadPlan({ fps: 60, takeDir: dir });
    const rule = chunkRuleOf({ 'chunk-frame-seconds': '30' });
    const jobs = chunkJobs(plan, [plan.pieces[2]], rule, dir);
    const allowedFrame = jobs[0].chunks[1].frames[0];
    const scanOpts = scanGateOptionsOf({ allow: String(allowedFrame) });
    const calls = [];
    const ok = await drawInChunks({
      plan,
      jobs,
      rule,
      redo: false,
      kingsExpected: true,
      leadInExpected: true,
      scan: scanOpts,
      run: stubRecorder(calls, { blackFrames: new Set([allowedFrame]) }),
    });
    expect(ok).toBe(true);
    expect(existsSync(join(jobs[0].dir, 'record.json'))).toBe(true);
  });

  it('draw-time floor is off by default (fast GPU draws pass)', async () => {
    const dir = makeTempDir();
    const plan = loadPlan({ fps: 60, takeDir: dir });
    const rule = chunkRuleOf({ 'chunk-frame-seconds': '30' });
    const jobs = chunkJobs(plan, [plan.pieces[2]], rule, dir);
    const scanOpts = scanGateOptionsOf({});
    expect(scanOpts.minDrawSeconds).toBe(null);

    const calls = [];
    const ok = await drawInChunks({
      plan,
      jobs,
      rule,
      redo: false,
      kingsExpected: true,
      leadInExpected: true,
      scan: scanOpts,
      run: stubRecorder(calls, { defaultSeconds: 0.015 }),
    });
    expect(ok).toBe(true);
  });

  it('draw-time floor fails a fast draw when explicitly enabled', async () => {
    const dir = makeTempDir();
    const plan = loadPlan({ fps: 60, takeDir: dir });
    const rule = chunkRuleOf({ 'chunk-frame-seconds': '30' });
    const jobs = chunkJobs(plan, [plan.pieces[2]], rule, dir);
    const fastFrame = jobs[0].chunks[0].frames[2];
    const scanOpts = scanGateOptionsOf({ 'min-draw-seconds': '0.25' });
    expect(scanOpts.minDrawSeconds).toBe(0.25);

    const calls = [];
    const errors = [];
    const origError = console.error;
    console.error = (...args) => errors.push(args.join(' '));
    let ok;
    try {
      ok = await drawInChunks({
        plan,
        jobs,
        rule,
        redo: false,
        kingsExpected: true,
        leadInExpected: true,
        scan: scanOpts,
        run: stubRecorder(calls, { drawSecondsByFrame: new Map([[fastFrame, 0.04]]) }),
      });
    } finally {
      console.error = origError;
    }

    expect(ok).toBe(false);
    expect(process.exitCode).toBe(SCAN_GATE_EXIT_CODE);
    expect(existsSync(join(jobs[0].dir, jobs[0].chunks[0].folder, 'record.json'))).toBe(false);
    expect(errors.join('\n')).toContain(`[under-floor] frame=${fastFrame}`);
  });
});
