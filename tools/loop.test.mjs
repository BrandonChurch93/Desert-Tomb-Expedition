import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import {
  computeAspectCrop,
  exportPortfolioLoop,
  resolveLoopOutputNames,
  validateLoopDuration,
} from './loop.mjs';

const TEST_CONFIG = {
  film: {
    fps: 30,
    finalResolution: '4K only',
    loop: { minSeconds: 6, maxSeconds: 9, crops: ['4:3', '1:1'] },
  },
  export: {
    files: {
      portfolioLoop: 'Desert Tomb Expedition - Portfolio Looping Video - <Res>.mp4',
      portfolioScreenshot: 'Desert Tomb Expedition - Portfolio Screenshot - <Res>.png',
    },
  },
  repo: { hostedFileMaxMb: 10 },
};

function makeSolidPng(filePath, width, height, rgb) {
  const png = new PNG({ width, height });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = rgb[0];
    png.data[i + 1] = rgb[1];
    png.data[i + 2] = rgb[2];
    png.data[i + 3] = 255;
  }
  writeFileSync(filePath, PNG.sync.write(png));
}

describe('tools/loop.mjs portfolio loop exporter (Order 495bg)', () => {
  it('validates 6..9 s loop bounds, computes even-pixel 4:3 & 1:1 crops, and resolves kit names', () => {
    expect(validateLoopDuration(5.9, TEST_CONFIG).ok).toBe(false);
    expect(validateLoopDuration(6.0, TEST_CONFIG).ok).toBe(true);
    expect(validateLoopDuration(9.0, TEST_CONFIG).ok).toBe(true);
    expect(validateLoopDuration(9.1, TEST_CONFIG).ok).toBe(false);

    expect(computeAspectCrop(3840, 2160, '4:3')).toMatchObject({ width: 2880, height: 2160, x: 480, y: 0 });
    expect(computeAspectCrop(3840, 2160, '1:1')).toMatchObject({ width: 2160, height: 2160, x: 840, y: 0 });

    const names = resolveLoopOutputNames(TEST_CONFIG, '3840x2160');
    expect(names.masterLoop).toBe('Desert Tomb Expedition - Portfolio Looping Video - 3840x2160.mp4');
    expect(names.screenshot).toBe('Desert Tomb Expedition - Portfolio Screenshot - 3840x2160.png');
    expect(names.webCopy720).toBe('Desert Tomb Expedition - Portfolio Looping Video - 1280x720.mp4');
  });

  it('exports silent master loop, frame-0 screenshot, 4:3 & 1:1 crops, <=10 MB 720p web copy, and PASS closure from a closing synthetic MP4', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-loop-mp4-'));
    try {
      const srcMp4 = join(dir, 'closed-source.mp4');
      // 8 s synthetic clip with audio (to prove -an strips audio) whose colour is constant/closed across [1s, 7s]
      execFileSync('ffmpeg', [
        '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'lavfi', '-i', 'color=c=0x886633:s=160x90:r=30:d=8',
        '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8',
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
        srcMp4,
      ]);

      const outDir = join(dir, 'out');
      const report = exportPortfolioLoop({
        input: srcMp4,
        start: 1,
        duration: 6,
        fps: 30,
        outDir,
        keepRes: true,
        config: TEST_CONFIG,
      });

      expect(report.ok).toBe(true);
      expect(report.master.audioStreams).toBe(0);
      expect(report.master.durationSec).toBeGreaterThanOrEqual(5.95);
      expect(report.master.durationSec).toBeLessThanOrEqual(6.05);
      expect(existsSync(report.screenshot.path)).toBe(true);
      expect(report.webCopy720.ok).toBe(true);
      expect(report.webCopy720.width).toBe(1280);
      expect(report.webCopy720.height).toBe(720);
      expect(report.webCopy720.audioStreams).toBe(0);
      expect(report.crops).toHaveLength(2);
      expect(report.crops[0]).toMatchObject({ aspect: '4:3', width: 120, height: 90, audioStreams: 0 });
      expect(report.crops[1]).toMatchObject({ aspect: '1:1', width: 90, height: 90, audioStreams: 0 });
      expect(report.closure.ok).toBe(true);
      expect(report.closure.mae).toBeLessThan(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('detects and fails non-closing loops honestly when last frame diverges from first frame', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-loop-open-'));
    try {
      const a = join(dir, 'a.mp4');
      const b = join(dir, 'b.mp4');
      const src = join(dir, 'open-source.mp4');
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:s=160x90:r=30:d=3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', a]);
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=white:s=160x90:r=30:d=3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', b]);
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', a, '-i', b, '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0[v]', '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', src]);

      const report = exportPortfolioLoop({
        input: src,
        start: 0,
        duration: 6,
        fps: 30,
        outDir: join(dir, 'out'),
        keepRes: true,
        config: TEST_CONFIG,
      });

      expect(report.closure.ok).toBe(false);
      expect(report.closure.mae).toBeGreaterThan(150);
      expect(report.ok).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('exports from a frame-folder input and closes cleanly when first and last frames match', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-loop-frames-'));
    try {
      const framesDir = join(dir, 'frames');
      mkdirSync(framesDir, { recursive: true });
      // 6 seconds @ 10 fps = 60 frames with closed cosine brightness curve
      const fps = 10;
      const total = 60;
      for (let i = 0; i < total; i += 1) {
        const phase = (2 * Math.PI * i) / (total - 1);
        const v = Math.round(128 + 60 * Math.cos(phase));
        makeSolidPng(join(framesDir, `frame-${String(i).padStart(4, '0')}.png`), 128, 72, [v, v, v]);
      }

      const report = exportPortfolioLoop({
        input: framesDir,
        start: 0,
        duration: 6,
        fps,
        outDir: join(dir, 'out'),
        keepRes: true,
        config: TEST_CONFIG,
      });

      expect(report.ok).toBe(true);
      expect(report.input.kind).toBe('frames');
      expect(report.master.audioStreams).toBe(0);
      expect(report.closure.ok).toBe(true);
      expect(report.closure.mae).toBeLessThan(3);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
