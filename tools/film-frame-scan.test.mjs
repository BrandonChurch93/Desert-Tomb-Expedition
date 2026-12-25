import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { PNG } from 'pngjs';
import {
  DEFAULT_MIN_DRAW_SECONDS,
  checkOneColourRgba,
  formatScanReport,
  parseAllowList,
  parseRecorderLog,
  scanFrames,
  summarizeDrawTimes,
} from './film-frame-scan.mjs';

const tempDirs = [];

function makeTempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'film-frame-scan-'));
  tempDirs.push(dir);
  return dir;
}

function writeSolidPng(filePath, width, height, rgba) {
  const png = new PNG({ width, height });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = rgba[0];
    png.data[i + 1] = rgba[1];
    png.data[i + 2] = rgba[2];
    png.data[i + 3] = rgba[3];
  }
  writeFileSync(filePath, PNG.sync.write(png));
}

function writeVaryingPng(filePath, width, height, baseRgba = [16, 24, 32, 255], bumpPixel = [17, 24, 32, 255]) {
  const png = new PNG({ width, height });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = baseRgba[0];
    png.data[i + 1] = baseRgba[1];
    png.data[i + 2] = baseRgba[2];
    png.data[i + 3] = baseRgba[3];
  }
  // Vary a single pixel (last pixel) to verify full-frame scan without sampling blind spots
  const last = (width * height - 1) * 4;
  png.data[last] = bumpPixel[0];
  png.data[last + 1] = bumpPixel[1];
  png.data[last + 2] = bumpPixel[2];
  png.data[last + 3] = bumpPixel[3];
  writeFileSync(filePath, PNG.sync.write(png));
}

afterEach(() => {
  while (tempDirs.length) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('tools/film-frame-scan.mjs (Order 495db)', () => {
  it('fails when an all-black frame (0,0,0) is present', () => {
    const dir = makeTempDir();
    writeVaryingPng(join(dir, 'frame-000167.png'), 16, 9);
    writeSolidPng(join(dir, 'frame-000168.png'), 16, 9, [0, 0, 0, 255]);
    writeVaryingPng(join(dir, 'frame-000169.png'), 16, 9);

    const res = scanFrames({ framesDir: dir });
    expect(res.ok).toBe(false);
    expect(res.framesScanned).toBe(3);
    expect(res.oneColour).toHaveLength(1);
    expect(res.oneColour[0].file).toBe('frame-000168.png');
    expect(res.oneColour[0].rgba).toEqual([0, 0, 0, 255]);
  });

  it('fails when a one-colour frame that is not black is present', () => {
    const dir = makeTempDir();
    writeVaryingPng(join(dir, 'frame-000000.png'), 16, 9);
    writeSolidPng(join(dir, 'frame-000001.png'), 16, 9, [42, 99, 128, 255]);

    const res = scanFrames({ framesDir: dir });
    expect(res.ok).toBe(false);
    expect(res.oneColour).toHaveLength(1);
    expect(res.oneColour[0].file).toBe('frame-000001.png');
    expect(res.oneColour[0].rgba).toEqual([42, 99, 128, 255]);
  });

  it('passes on a normal set of varying frames', () => {
    const dir = makeTempDir();
    writeVaryingPng(join(dir, 'frame-000000.png'), 16, 9, [30, 20, 10, 255], [40, 25, 12, 255]);
    writeVaryingPng(join(dir, 'frame-000001.png'), 16, 9, [31, 20, 10, 255], [42, 26, 13, 255]);
    writeVaryingPng(join(dir, 'frame-000002.png'), 16, 9, [32, 21, 10, 255], [44, 27, 14, 255]);

    const res = scanFrames({ framesDir: dir });
    expect(res.ok).toBe(true);
    expect(res.framesScanned).toBe(3);
    expect(res.oneColourCount).toBe(0);
    expect(res.undecodable).toHaveLength(0);
    expect(res.sizeMismatch).toHaveLength(0);
  });

  it('passes on a very dark frame that still varies (Gallery before fires light)', () => {
    const dir = makeTempDir();
    // All (0,0,0,255) except a single pixel at (1,0,0,255)
    writeVaryingPng(join(dir, 'frame-000000.png'), 32, 18, [0, 0, 0, 255], [1, 0, 0, 255]);
    writeVaryingPng(join(dir, 'frame-000001.png'), 32, 18, [1, 1, 1, 255], [2, 1, 1, 255]);

    const res = scanFrames({ framesDir: dir });
    expect(res.ok).toBe(true);
    expect(res.oneColourCount).toBe(0);
  });

  it('passes when an all-black frame is allow-listed by frame number or tick number', () => {
    const dir = makeTempDir();
    writeVaryingPng(join(dir, 'frame-000000.png'), 16, 9);
    writeSolidPng(join(dir, 'frame-000001.png'), 16, 9, [0, 0, 0, 255]);
    writeVaryingPng(join(dir, 'frame-000002.png'), 16, 9);

    // By frame number
    const byFrame = scanFrames({ framesDir: dir, allow: parseAllowList('1') });
    expect(byFrame.ok).toBe(true);
    expect(byFrame.oneColourCount).toBe(1);
    expect(byFrame.allowedOneColourCount).toBe(1);
    expect(byFrame.disallowedOneColourCount).toBe(0);

    // By tick number from a recorder JSON log (frame 1 -> tick 1002)
    const logPath = join(dir, 'record.json');
    writeFileSync(
      logPath,
      JSON.stringify({
        fromTick: 1000,
        tickHz: 60,
        fps: 30,
        secondsOfEachFrame: [3.1, 3.2, 3.3],
      }),
    );
    const byTick = scanFrames({ framesDir: dir, logPath, allow: parseAllowList('1002') });
    expect(byTick.ok).toBe(true);
    expect(byTick.allowedOneColourCount).toBe(1);
    expect(byTick.allowedOneColour[0].tick).toBe(1002);
  });

  it('fails on an undecodable PNG file', () => {
    const dir = makeTempDir();
    writeVaryingPng(join(dir, 'frame-000000.png'), 16, 9);
    writeFileSync(join(dir, 'frame-000001.png'), Buffer.from('not-a-valid-png-file'));

    const res = scanFrames({ framesDir: dir });
    expect(res.ok).toBe(false);
    expect(res.undecodable).toHaveLength(1);
    expect(res.undecodable[0].file).toBe('frame-000001.png');
  });

  it('fails when a frame differs in dimensions from the first decodable frame', () => {
    const dir = makeTempDir();
    writeVaryingPng(join(dir, 'frame-000000.png'), 16, 9);
    writeVaryingPng(join(dir, 'frame-000001.png'), 32, 18);

    const res = scanFrames({ framesDir: dir });
    expect(res.ok).toBe(false);
    expect(res.sizeMismatch).toHaveLength(1);
    expect(res.sizeMismatch[0]).toMatchObject({
      file: 'frame-000001.png',
      width: 32,
      height: 18,
      expectedWidth: 16,
      expectedHeight: 9,
    });
  });

  it('checks draw-time floor on both text logs and JSON records, with configurable floor', () => {
    const dir = makeTempDir();
    writeVaryingPng(join(dir, 'frame-000167.png'), 16, 9);
    writeVaryingPng(join(dir, 'frame-000168.png'), 16, 9);
    writeVaryingPng(join(dir, 'frame-000169.png'), 16, 9);

    const textLog = join(dir, 'recorder.log');
    writeFileSync(
      textLog,
      [
        'record-walk: frame 168 of 300, tick 11000, 3.310 s; 550.0 s so far',
        'record-walk: frame 169 of 300, tick 11002, 0.050 s; 550.1 s so far',
        'record-walk: frame 170 of 300, tick 11004, 3.290 s; 553.4 s so far',
      ].join('\n'),
    );

    // Default floor (0.25 s) catches the 0.050 s frame
    const failRes = scanFrames({ framesDir: dir, logPath: textLog });
    expect(failRes.minDrawSeconds).toBe(DEFAULT_MIN_DRAW_SECONDS);
    expect(failRes.ok).toBe(false);
    expect(failRes.underFloor).toHaveLength(1);
    expect(failRes.underFloor[0]).toMatchObject({ frame: 168, displayFrame: 169, tick: 11002, seconds: 0.05 });

    // Overriding the floor (e.g. GPU fast draw floor 0.01 s) passes and reports shortest + median
    const passRes = scanFrames({ framesDir: dir, logPath: textLog, minDrawSeconds: 0.01 });
    expect(passRes.ok).toBe(true);
    expect(passRes.drawStats.shortestSeconds).toBeCloseTo(0.05, 5);
    expect(passRes.drawStats.medianSeconds).toBeCloseTo(3.29, 5);
  });

  it('CLI exits 0 with counts on clean run and exits 1 listing failures on bad run', () => {
    const dir = makeTempDir();
    writeVaryingPng(join(dir, 'frame-000000.png'), 16, 9);
    writeVaryingPng(join(dir, 'frame-000001.png'), 16, 9);
    const logPath = join(dir, 'record.json');
    writeFileSync(logPath, JSON.stringify({ secondsOfEachFrame: [3.1, 3.5] }));

    const script = join(process.cwd(), 'tools/film-frame-scan.mjs');
    const out = execFileSync(process.execPath, [script, '--frames-dir', dir, '--log', logPath], {
      encoding: 'utf8',
    });
    expect(out).toContain('frames scanned: 2');
    expect(out).toContain('one-colour frames: 0');
    expect(out).toContain('shortest draw time: 3.100 s');
    expect(out).toContain('median draw time: 3.300 s');

    // Add an all-black frame and verify exit code 1
    writeSolidPng(join(dir, 'frame-000002.png'), 16, 9, [0, 0, 0, 255]);
    let exitCode = 0;
    let stderr = '';
    try {
      execFileSync(process.execPath, [script, '--frames-dir', dir, '--log', logPath], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      exitCode = err.status;
      stderr = String(err.stderr || '');
    }
    expect(exitCode).toBe(1);
    expect(stderr).toContain('[one-colour] frame-000002.png');
  });

  it('unit helpers parseRecorderLog, checkOneColourRgba, summarizeDrawTimes, formatScanReport behave cleanly', () => {
    expect(checkOneColourRgba(Buffer.from([0, 0, 0, 255, 0, 0, 0, 255]), 2, 1).isOneColour).toBe(true);
    expect(checkOneColourRgba(Buffer.from([0, 0, 0, 255, 0, 0, 1, 255]), 2, 1).isOneColour).toBe(false);
    expect(summarizeDrawTimes([{ seconds: 4 }, { seconds: 1 }, { seconds: 2 }, { seconds: 3 }])).toEqual({
      count: 4,
      shortestSeconds: 1,
      medianSeconds: 2.5,
    });
    const parsed = parseRecorderLog('record-walk: frame 1 of 10, tick 0, 2.500 s; 2.5 s so far');
    expect(parsed.entries).toEqual([{ frame: 0, displayFrame: 1, tick: 0, seconds: 2.5 }]);
    expect(
      formatScanReport({
        ok: true,
        framesScanned: 2,
        oneColourCount: 0,
        allowedOneColourCount: 0,
        disallowedOneColourCount: 0,
        undecodable: [],
        sizeMismatch: [],
        oneColour: [],
        underFloor: [],
        minDrawSeconds: 0.25,
        drawStats: { count: 0, shortestSeconds: null, medianSeconds: null },
      }),
    ).toContain('PASS');
  });
});
