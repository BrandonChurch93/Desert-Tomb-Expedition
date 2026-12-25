// Tests for the kings-frame compare rule (Lead ruling, Dec 24, 2026):
// At 320x180 on CPU software drawing:
//   - the four joint frames (chunk-boundary frames) stay at 0 px difference;
//   - a body frame passes if byte-identical, OR if <= 1 px differs by <= 8 of 255 AND a single-tick redraw reproduces the chunk bytes;
//   - every tolerated frame is listed (tick, pixel, delta);
//   - at most 1 tolerated frame per 60 frames of a piece, rounded up;
//   - caps at larger sizes and on a T4 are UNKNOWN (no tolerance granted).
import { afterAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { main } from './film-run.mjs';
import {
  KINGS_FRAME_RULE,
  diffFramePixels,
  isCpuSoftwareRenderer,
  jointTicksFromChunks,
  judgeKingsFolders,
  maxToleratedFrames,
} from './lib/film-kings-rule.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'film-kings-frame-rule-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const CPU_RENDERER = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';
const T4_RENDERER = 'ANGLE (NVIDIA, NVIDIA Tesla T4 (0x00001EB8) Direct3D11 vs_5_0 ps_5_0)';
const frameName = (k) => `frame-${String(k).padStart(6, '0')}.png`;

function makePng(width, height, base = 80, edits = []) {
  const png = new PNG({ width, height });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = base;
    png.data[i + 1] = base;
    png.data[i + 2] = base;
    png.data[i + 3] = 255;
  }
  for (const e of edits) {
    const idx = (e.y * width + e.x) * 4;
    if (e.r !== undefined) png.data[idx] = e.r;
    if (e.g !== undefined) png.data[idx + 1] = e.g;
    if (e.b !== undefined) png.data[idx + 2] = e.b;
    if (e.a !== undefined) png.data[idx + 3] = e.a;
  }
  return PNG.sync.write(png);
}

/** Builds a synthetic piece comparison pair (oneRun, chunk, optional single-tick redraws) in tmp. */
function buildCase(name, {
  width = 320,
  height = 180,
  pieceFrames = 120,
  fromTick = 16581,
  fps = 30,
  tickHz = 60,
  rendererA = CPU_RENDERER,
  rendererB = CPU_RENDERER,
  chunks = [
    { n: 1, pass: 'grid', firstTick: 16581, lastTick: 16669, frames: 45 },
    { n: 2, pass: 'grid', firstTick: 16671, lastTick: 16759, frames: 45 },
    { n: 3, pass: 'grid', firstTick: 16761, lastTick: 16819, frames: 30 },
  ],
  frameEdits = new Map(), // frame index k -> { oneRun?: edits[], chunk?: edits[], redraw?: edits[] | 'match-chunk' | 'none' }
  onlyIndices = null, // optional subset of frame indices to write (for fast tests)
} = {}) {
  const root = join(tmp, name);
  const oneRunDir = join(root, 'one_run');
  const chunkDir = join(root, 'chunks');
  mkdirSync(oneRunDir, { recursive: true });
  mkdirSync(chunkDir, { recursive: true });

  const indices = onlyIndices ?? Array.from({ length: pieceFrames }, (_, k) => k);
  const basePng = makePng(width, height, 40);
  const redrawDirs = [];

  for (const k of indices) {
    const spec = frameEdits.get(k);
    const bufA = spec?.oneRun ? makePng(width, height, 40, spec.oneRun) : basePng;
    const bufB = spec?.chunk ? makePng(width, height, 40, spec.chunk) : basePng;
    writeFileSync(join(oneRunDir, frameName(k)), bufA);
    writeFileSync(join(chunkDir, frameName(k)), bufB);

    if (spec && spec.redraw && spec.redraw !== 'none') {
      const tick = fromTick + Math.round((k * tickHz) / fps);
      const rDir = join(root, `redraw_${tick}`);
      mkdirSync(rDir, { recursive: true });
      const bufR = spec.redraw === 'match-chunk' ? bufB : makePng(width, height, 40, spec.redraw);
      writeFileSync(join(rDir, frameName(k)), bufR);
      writeFileSync(join(rDir, 'record.json'), JSON.stringify({
        size: `${width}x${height}`,
        tier: 'preview',
        renderer: rendererB,
        fps,
        tickHz,
        fromTick,
        framesWritten: 1,
        onlyTicks: { asked: `${tick}-${tick}/2`, framesOfThePiece: pieceFrames, firstTick: tick, lastTick: tick, frames: [k] },
      }));
      redrawDirs.push(rDir);
    }
  }

  const baseRec = {
    size: `${width}x${height}`,
    tier: 'preview',
    fps,
    tickHz,
    fromTick,
    framesWritten: indices.length,
    ...(onlyIndices ? { onlyTicks: { framesOfThePiece: pieceFrames, frames: indices } } : {}),
  };
  writeFileSync(join(oneRunDir, 'record.json'), JSON.stringify({ ...baseRec, renderer: rendererA }));
  writeFileSync(join(chunkDir, 'record.json'), JSON.stringify({ ...baseRec, renderer: rendererB, chunked: { manifest: 'chunks.json', chunks: chunks.length } }));
  writeFileSync(join(chunkDir, 'chunks.json'), JSON.stringify({ chunks }));
  return { oneRunDir, chunkDir, redrawDirs };
}

describe('kings-frame compare rule (320x180, CPU software drawing)', () => {
  it('declares exact rule limits and marks larger sizes and T4 caps as UNKNOWN', () => {
    expect(KINGS_FRAME_RULE).toMatchObject({
      size: '320x180',
      jointMaxDifferingPixels: 0,
      bodyMaxDifferingPixels: 1,
      bodyMaxChannelDifference: 8,
      redrawMustMatchChunkBytes: true,
      maxToleratedPerFrames: 60,
      capsAtLargerSizes: 'UNKNOWN',
      capsOnT4: 'UNKNOWN',
    });
    expect(isCpuSoftwareRenderer(CPU_RENDERER)).toBe(true);
    expect(isCpuSoftwareRenderer(T4_RENDERER)).toBe(false);
    expect(isCpuSoftwareRenderer(null)).toBe(false);
    expect(maxToleratedFrames(60)).toBe(1);
    expect(maxToleratedFrames(61)).toBe(2);
    expect(maxToleratedFrames(120)).toBe(2);
    expect(maxToleratedFrames(300)).toBe(5);
  });

  it('derives the four chunk-boundary joint frames from chunks.json', () => {
    const ticks = jointTicksFromChunks({
      chunks: [
        { n: 1, pass: 'grid', firstTick: 16581, lastTick: 16669, frames: 45 },
        { n: 2, pass: 'grid', firstTick: 16671, lastTick: 16759, frames: 45 },
        { n: 3, pass: 'grid', firstTick: 16761, lastTick: 16819, frames: 30 },
      ],
    });
    expect(ticks).toEqual([16669, 16671, 16759, 16761]);
  });

  it('passes a 1 px delta <= 8 body frame when a single-tick redraw reproduces the chunk bytes, and lists (tick, pixel, delta)', () => {
    const { oneRunDir, chunkDir, redrawDirs } = buildCase('pass-1px-delta5', {
      onlyIndices: [44, 45, 77, 89, 90],
      frameEdits: new Map([
        [77, { oneRun: [{ x: 118, y: 104, r: 14, g: 11, b: 13 }], chunk: [{ x: 118, y: 104, r: 11, g: 8, b: 8 }], redraw: 'match-chunk' }],
      ]),
    });
    const r = judgeKingsFolders(oneRunDir, chunkDir, { redrawDirs });
    expect(r.ok).toBe(true);
    expect(r.jointTicks).toEqual([16669, 16671, 16759, 16761]);
    expect(r.jointFramesChecked).toBe(4);
    expect(r.jointFramesAllZeroPx).toBe(true);
    expect(r.toleratedCount).toBe(1);
    expect(r.maxTolerated).toBe(2);
    expect(r.toleratedFrames).toEqual([
      expect.objectContaining({ tick: 16735, pixel: { x: 118, y: 104 }, delta: 5, redrawMatchesChunkBytes: true }),
    ]);
    expect(r.capsAtLargerSizes).toBe('UNKNOWN');
    expect(r.capsOnT4).toBe('UNKNOWN');
  });

  it('fails a 2 px differing body frame even when delta <= 8 and single-tick redraw matches chunk bytes', async () => {
    const { oneRunDir, chunkDir, redrawDirs } = buildCase('fail-2px', {
      onlyIndices: [44, 45, 77, 89, 90],
      frameEdits: new Map([
        [77, {
          oneRun: [{ x: 118, y: 104, r: 40 }, { x: 119, y: 104, r: 40 }],
          chunk: [{ x: 118, y: 104, r: 41 }, { x: 119, y: 104, r: 41 }],
          redraw: 'match-chunk',
        }],
      ]),
    });
    const r = judgeKingsFolders(oneRunDir, chunkDir, { redrawDirs });
    expect(r.ok).toBe(false);
    expect(r.failedFrames.length).toBe(1);
    expect(r.failedFrames[0].tick).toBe(16735);
    expect(r.failedFrames[0].differing).toBe(2);
    expect(r.failedFrames[0].reason).toMatch(/2 pixels differ/);

    const prev = process.exitCode;
    process.exitCode = 0;
    try {
      const cli = await main(['--judge', oneRunDir, chunkDir, '--kings-frame-rule', '--redraw', redrawDirs[0]]);
      expect(cli.ok).toBe(false);
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = prev;
    }
  });

  it('fails a 9-of-255 differing body frame even when only 1 px differs and single-tick redraw matches chunk bytes', async () => {
    const { oneRunDir, chunkDir, redrawDirs } = buildCase('fail-9of255', {
      onlyIndices: [44, 45, 77, 89, 90],
      frameEdits: new Map([
        [77, {
          oneRun: [{ x: 118, y: 104, r: 40 }],
          chunk: [{ x: 118, y: 104, r: 49 }],
          redraw: 'match-chunk',
        }],
      ]),
    });
    const r = judgeKingsFolders(oneRunDir, chunkDir, { redrawDirs });
    expect(r.ok).toBe(false);
    expect(r.failedFrames.length).toBe(1);
    expect(r.failedFrames[0].tick).toBe(16735);
    expect(r.failedFrames[0].maxDifference).toBe(9);
    expect(r.failedFrames[0].reason).toMatch(/largest difference 9 of 255/);

    const prev = process.exitCode;
    process.exitCode = 0;
    try {
      const cli = await main(['--judge', oneRunDir, chunkDir, '--kings-frame-rule', '--redraw', redrawDirs[0]]);
      expect(cli.ok).toBe(false);
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = prev;
    }
  });

  it('keeps the four joint frames strictly at 0 px difference (1 px by 1 of 255 on a joint frame fails)', () => {
    const { oneRunDir, chunkDir, redrawDirs } = buildCase('fail-joint', {
      onlyIndices: [44, 45, 77, 89, 90],
      frameEdits: new Map([
        [44, { oneRun: [{ x: 10, y: 10, r: 40 }], chunk: [{ x: 10, y: 10, r: 41 }], redraw: 'match-chunk' }],
      ]),
    });
    const r = judgeKingsFolders(oneRunDir, chunkDir, { redrawDirs });
    expect(r.ok).toBe(false);
    expect(r.jointFramesAllZeroPx).toBe(false);
    expect(r.failedFrames[0].tick).toBe(16669);
    expect(r.failedFrames[0].reason).toMatch(/joint frame/);
  });

  it('fails a 1 px body frame when no single-tick redraw is given or the redraw does not reproduce chunk bytes', () => {
    const noRedraw = buildCase('fail-no-redraw', {
      onlyIndices: [44, 45, 77, 89, 90],
      frameEdits: new Map([
        [77, { oneRun: [{ x: 10, y: 10, r: 40 }], chunk: [{ x: 10, y: 10, r: 45 }], redraw: 'none' }],
      ]),
    });
    const r1 = judgeKingsFolders(noRedraw.oneRunDir, noRedraw.chunkDir);
    expect(r1.ok).toBe(false);
    expect(r1.failedFrames[0].reason).toMatch(/no redraw/);

    const wrongRedraw = buildCase('fail-wrong-redraw', {
      onlyIndices: [44, 45, 77, 89, 90],
      frameEdits: new Map([
        [77, { oneRun: [{ x: 10, y: 10, r: 40 }], chunk: [{ x: 10, y: 10, r: 45 }], redraw: [{ x: 10, y: 10, r: 40 }] }],
      ]),
    });
    const r2 = judgeKingsFolders(wrongRedraw.oneRunDir, wrongRedraw.chunkDir, { redrawDirs: wrongRedraw.redrawDirs });
    expect(r2.ok).toBe(false);
    expect(r2.failedFrames[0].reason).toMatch(/does not reproduce the chunk bytes/);
  });

  it('enforces the piece cap of at most 1 tolerated frame per 60 frames, rounded up', () => {
    const over = buildCase('fail-over-cap', {
      pieceFrames: 120, // cap = ceil(120/60) = 2
      onlyIndices: [10, 20, 30, 44, 45, 89, 90],
      frameEdits: new Map([
        [10, { chunk: [{ x: 1, y: 1, r: 44 }], redraw: 'match-chunk' }],
        [20, { chunk: [{ x: 2, y: 2, r: 44 }], redraw: 'match-chunk' }],
        [30, { chunk: [{ x: 3, y: 3, r: 44 }], redraw: 'match-chunk' }],
      ]),
    });
    const r = judgeKingsFolders(over.oneRunDir, over.chunkDir, { redrawDirs: over.redrawDirs });
    expect(r.toleratedCount).toBe(3);
    expect(r.maxTolerated).toBe(2);
    expect(r.withinToleratedCap).toBe(false);
    expect(r.ok).toBe(false);
  });

  it('does not tolerate differing frames at larger sizes or on a T4 GPU (caps UNKNOWN)', () => {
    const larger = buildCase('fail-larger-size', {
      width: 640,
      height: 360,
      onlyIndices: [44, 45, 77, 89, 90],
      frameEdits: new Map([
        [77, { chunk: [{ x: 10, y: 10, r: 45 }], redraw: 'match-chunk' }],
      ]),
    });
    const rLarge = judgeKingsFolders(larger.oneRunDir, larger.chunkDir, { redrawDirs: larger.redrawDirs });
    expect(rLarge.ok).toBe(false);
    expect(rLarge.ruleApplies).toBe(false);
    expect(rLarge.failedFrames[0].reason).toMatch(/UNKNOWN/);

    const onT4 = buildCase('fail-t4', {
      rendererA: T4_RENDERER,
      rendererB: T4_RENDERER,
      onlyIndices: [44, 45, 77, 89, 90],
      frameEdits: new Map([
        [77, { chunk: [{ x: 10, y: 10, r: 45 }], redraw: 'match-chunk' }],
      ]),
    });
    const rT4 = judgeKingsFolders(onT4.oneRunDir, onT4.chunkDir, { redrawDirs: onT4.redrawDirs });
    expect(rT4.ok).toBe(false);
    expect(rT4.ruleApplies).toBe(false);
    expect(rT4.failedFrames[0].reason).toMatch(/UNKNOWN/);
  });

  it('diffFramePixels reports exact (x, y) and channel deltas', () => {
    const a = new Uint8Array(4 * 3 * 4).fill(10);
    const b = new Uint8Array(4 * 3 * 4).fill(10);
    const idx = (2 * 4 + 3) * 4; // (x=3, y=2)
    b[idx] = 15;
    b[idx + 2] = 12;
    const d = diffFramePixels(a, b, 4, 3);
    expect(d.differing).toBe(1);
    expect(d.maxDifference).toBe(5);
    expect(d.pixels[0]).toMatchObject({ x: 3, y: 2, delta: 5, channelDeltas: { r: 5, g: 0, b: 2, a: 0 } });
  });
});
