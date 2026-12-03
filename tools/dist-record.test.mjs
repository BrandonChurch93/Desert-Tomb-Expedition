// The build record that ships names no machine (tools/build.mjs, tools/dist-check.mjs).
import { describe, expect, it } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { machineNamedIn } from './dist-check.mjs';

describe('the build record in a built site', () => {
  it('is let through when it names no machine, and when there is none', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-record-'));
    expect(machineNamedIn(dir)).toBe(false);
    writeFileSync(join(dir, 'build-record.json'), JSON.stringify({ project: 'x', commit: 'abc', codeHash: 'def' }));
    expect(machineNamedIn(dir)).toBe(false);
  });
  it('is caught when it carries the machine that built it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dte-record-'));
    writeFileSync(join(dir, 'build-record.json'), JSON.stringify({ project: 'x', machine: { hostname: 'h', cpuModel: 'c' } }));
    expect(machineNamedIn(dir)).toBe(true);
  });
});
