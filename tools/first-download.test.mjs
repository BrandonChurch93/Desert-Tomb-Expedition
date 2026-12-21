import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CAP_BYTES,
  DEFAULT_RUNS,
  evaluateFirstDownload,
  formatFirstDownloadLine,
  parseArgs,
} from './first-download.mjs';

describe('tools/first-download.mjs (Ruling 510b LF)', () => {
  it('parses CLI arguments with LF defaults', () => {
    const def = parseArgs([]);
    expect(def.runs).toBe(DEFAULT_RUNS);
    expect(def.capBytes).toBe(DEFAULT_CAP_BYTES);
    expect(def.json).toBe(false);

    const custom = parseArgs(['--dist', 'custom-dist', '--runs', '1', '--cap', '14900000', '--json']);
    expect(custom.distDir.endsWith('custom-dist')).toBe(true);
    expect(custom.runs).toBe(1);
    expect(custom.capBytes).toBe(14_900_000);
    expect(custom.json).toBe(true);
  });

  it('passes and formats one output line when max bytes <= cap and errors == 0', () => {
    const summary = evaluateFirstDownload(
      [
        { preSpawnBytes: 14_739_909, preSpawnFilesWithBytes: 115, consoleErrorsCount: 0, unsettledCount: 0 },
        { preSpawnBytes: 14_739_909, preSpawnFilesWithBytes: 115, consoleErrorsCount: 0, unsettledCount: 0 },
        { preSpawnBytes: 14_739_909, preSpawnFilesWithBytes: 115, consoleErrorsCount: 0, unsettledCount: 0 },
      ],
      15_000_000,
    );
    expect(summary.pass).toBe(true);
    expect(summary.marginBytes).toBe(260_091);
    const line = formatFirstDownloadLine(summary);
    expect(line).toBe(
      'FIRST_DOWNLOAD PASS max=14739909 B min=14739909 B runs=14739909,14739909,14739909 files=115 margin=+260091 B cap=15000000 B errors=0',
    );
    expect(line.includes('\n')).toBe(false);
  });

  it('fails with negative margin when max bytes exceeds cap', () => {
    const summary = evaluateFirstDownload(
      [
        { preSpawnBytes: 14_890_000, preSpawnFilesWithBytes: 115, consoleErrorsCount: 0, unsettledCount: 0 },
        { preSpawnBytes: 14_905_000, preSpawnFilesWithBytes: 116, consoleErrorsCount: 0, unsettledCount: 0 },
      ],
      14_900_000,
    );
    expect(summary.pass).toBe(false);
    expect(summary.marginBytes).toBe(-5000);
    const line = formatFirstDownloadLine(summary);
    expect(line).toContain('FIRST_DOWNLOAD FAIL');
    expect(line).toContain('files=115-116');
    expect(line).toContain('margin=-5000 B');
  });
});
