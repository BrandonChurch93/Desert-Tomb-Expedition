import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  GATE_LONG_TIMEOUT_MS,
  formatRunFailure,
  runGateCommand,
} from './lib/gate-run.mjs';

const ROOT = resolve(import.meta.dirname, '..');

describe('gate-run helper and phase gate timeouts', () => {
  it('uses a 15-minute (900,000 ms) limit for tests and builds', () => {
    expect(GATE_LONG_TIMEOUT_MS).toBe(15 * 60 * 1000);
  });

  it('reports a command cut at its time limit with elapsed seconds in distinct words from a failing test', () => {
    const res = runGateCommand(
      ROOT,
      process.execPath,
      ['-e', 'setTimeout(() => {}, 5000)'],
      200,
    );
    expect(res.timedOut).toBe(true);
    expect(res.code).toBeNull();
    expect(res.elapsedMs).toBeGreaterThanOrEqual(150);

    const msg = formatRunFailure('npm test', res);
    expect(msg).toMatch(/npm test was cut at its time limit after \d+(?:\.\d+)? seconds/);
    expect(msg).not.toMatch(/failed/i);
    expect(msg).not.toMatch(/exit null/i);
  });

  it('reports a non-zero exit as a failure distinct from a timeout', () => {
    const res = runGateCommand(
      ROOT,
      process.execPath,
      ['-e', 'process.exit(1)'],
      5000,
    );
    expect(res.timedOut).toBe(false);
    expect(res.code).toBe(1);

    const msg = formatRunFailure('npm test', res);
    expect(msg).toBe('npm test failed (exit 1)');
    expect(msg).not.toMatch(/cut at its time limit/i);
  });

  it('returns exit 0 and timedOut=false for a passing command', () => {
    const res = runGateCommand(
      ROOT,
      process.execPath,
      ['-e', 'process.exit(0)'],
      5000,
    );
    expect(res.timedOut).toBe(false);
    expect(res.code).toBe(0);
  });

  it('wires GATE_LONG_TIMEOUT_MS and formatRunFailure into every phase gate with run()', () => {
    const gates = [
      'tools/gates/phase-0.mjs',
      'tools/gates/phase-1.mjs',
      'tools/gates/phase-2.mjs',
      'tools/gates/phase-3.mjs',
    ];
    for (const rel of gates) {
      const src = readFileSync(resolve(ROOT, rel), 'utf8');
      expect(src, `${rel} should import runGateCommand`).toContain("from '../lib/gate-run.mjs'");
      expect(src, `${rel} should pass GATE_LONG_TIMEOUT_MS to npm test`).toMatch(
        /run\(\s*root,\s*'npm',\s*\['test'(?:,[^\]]*)?\],\s*GATE_LONG_TIMEOUT_MS,?\s*\)/,
      );
      expect(src, `${rel} should format failures with formatRunFailure`).toContain('formatRunFailure(');
      if (src.includes("['run', 'build']")) {
        expect(src, `${rel} should pass GATE_LONG_TIMEOUT_MS to npm run build`).toMatch(
          /run\(root,\s*'npm',\s*\['run',\s*'build'\],\s*GATE_LONG_TIMEOUT_MS\)/,
        );
      }
    }
  });
});
